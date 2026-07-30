"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { recordAudit } from "@/lib/audit";
import { authoriseAdmin, authoriseStaff, authoriseSuperAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { toSafeError } from "@/lib/utils/errors";
import { fail, ok, parseInput, type ActionResult } from "@/lib/utils/result";
import {
  enquiryAssignSchema,
  enquiryNoteSchema,
  enquirySchema,
  enquiryStatusSchema,
} from "@/lib/validations/enquiry";
import { permanentDeleteSchema } from "@/lib/validations/profile";
import { uuid } from "@/lib/validations/common";

/**
 * Public enquiry submission.
 *
 * Goes through the `submit_enquiry` database function rather than an INSERT.
 * That function is the only thing with write access to the table (there is no
 * anon INSERT policy), and it applies the rate limit and normalisation where
 * they cannot be skipped by calling the API directly.
 */
export async function submitEnquiry(
  input: unknown,
): Promise<ActionResult<{ enquiryNumber: string }>> {
  const parsed = parseInput(enquirySchema, input);

  if (!parsed.ok) return parsed.result;

  const values = parsed.data;

  // The honeypot is validated by the schema (max length 0), so reaching here
  // with content in it is impossible — this is the belt to that braces.
  if (values.website) {
    return fail("Submission rejected.");
  }

  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for") ?? "";
  const ip =
    forwarded.split(",")[0]?.trim() || requestHeaders.get("x-real-ip") || null;

  // Rate-limit bucket: IP plus email, so one noisy network cannot lock out a
  // shared office and one address cannot cycle through IPs.
  const rateKey = `${ip ?? "unknown"}:${values.email}`;

  const supabase = await createClient();

  const { data, error } = await supabase.rpc("submit_enquiry", {
    p_full_name: values.fullName,
    p_email: values.email,
    p_message: values.message,
    p_phone: values.phone ?? null,
    p_country: values.country ?? null,
    p_package_id: values.packageId ?? null,
    p_destination_id: values.destinationId ?? null,
    p_travel_start: values.travelStartDate ?? null,
    p_travel_end: values.travelEndDate ?? null,
    p_adults: values.adults,
    p_children: values.children,
    p_budget: values.estimatedBudget ?? null,
    p_currency: values.currency,
    p_contact_method: values.preferredContactMethod,
    p_source: values.source,
    p_consent: values.consent,
    p_rate_key: rateKey,
    p_ip: ip,
    p_user_agent: requestHeaders.get("user-agent"),
  });

  if (error) {
    return fail(toSafeError("enquiries.submit", error));
  }

  const enquiryNumber = data?.[0]?.enquiry_number;

  if (!enquiryNumber) {
    return fail("We could not record that enquiry. Please try again.");
  }

  // The admin list is server-rendered, so it needs an explicit invalidation to
  // show the new enquiry without a hard refresh.
  revalidatePath("/admin/enquiries");
  revalidatePath("/admin");

  return ok(
    { enquiryNumber },
    "Thank you — we have your enquiry and will reply within one working day.",
  );
}

/** Staff and above: move an enquiry along the pipeline. */
export async function updateEnquiryStatus(
  input: unknown,
): Promise<ActionResult> {
  const auth = await authoriseStaff();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(enquiryStatusSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: before } = await supabase
    .from("enquiries")
    .select("status, enquiry_number")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!before) return fail("We could not find that enquiry.");

  const { error } = await supabase
    .from("enquiries")
    .update({
      status: parsed.data.status,
      // Touching the status is the moment we last engaged with the enquirer.
      last_contacted_at:
        parsed.data.status === "contacted" ? new Date().toISOString() : undefined,
    })
    .eq("id", parsed.data.id);

  if (error) return fail(toSafeError("enquiries.status", error));

  await recordAudit({
    action:
      parsed.data.status === "spam"
        ? "enquiry.marked_spam"
        : "enquiry.status_updated",
    entity: "enquiry",
    entityId: parsed.data.id,
    before: { status: before.status },
    after: { status: parsed.data.status },
  });

  revalidatePath("/admin/enquiries");
  revalidatePath(`/admin/enquiries/${parsed.data.id}`);

  return ok(undefined, `Marked as ${parsed.data.status.replace(/_/g, " ")}.`);
}

/** Admin only: assign an enquiry to a colleague. */
export async function assignEnquiry(input: unknown): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(enquiryAssignSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  if (parsed.data.assignedTo) {
    // Only staff-side accounts can own an enquiry.
    const { data: assignee } = await supabase
      .from("profiles")
      .select("role, is_active, email")
      .eq("id", parsed.data.assignedTo)
      .maybeSingle();

    if (
      !assignee ||
      !assignee.is_active ||
      !["super_admin", "admin", "staff"].includes(assignee.role)
    ) {
      return fail("Enquiries can only be assigned to an active staff member.");
    }
  }

  const { error } = await supabase
    .from("enquiries")
    .update({ assigned_to: parsed.data.assignedTo ?? null })
    .eq("id", parsed.data.id);

  if (error) return fail(toSafeError("enquiries.assign", error));

  await recordAudit({
    action: "enquiry.assigned",
    entity: "enquiry",
    entityId: parsed.data.id,
    after: { assigned_to: parsed.data.assignedTo ?? null },
  });

  revalidatePath(`/admin/enquiries/${parsed.data.id}`);
  revalidatePath("/admin/enquiries");

  return ok(
    undefined,
    parsed.data.assignedTo ? "Enquiry assigned." : "Assignment cleared.",
  );
}

/** Internal note against an enquiry. Never visible to the customer. */
export async function addEnquiryNote(input: unknown): Promise<ActionResult> {
  const auth = await authoriseStaff();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(enquiryNoteSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { error } = await supabase.from("admin_notes").insert({
    entity_type: "enquiry",
    entity_id: parsed.data.entityId,
    note: parsed.data.note,
    is_private: parsed.data.isPrivate,
    created_by: auth.user.id,
  });

  if (error) return fail(toSafeError("enquiries.note", error));

  await recordAudit({
    action: "note.created",
    entity: "enquiry",
    entityId: parsed.data.entityId,
  });

  revalidatePath(`/admin/enquiries/${parsed.data.entityId}`);

  return ok(undefined, "Note added.");
}

/** Archive (soft delete). Reversible, and keeps the record out of default lists. */
export async function archiveEnquiry(id: string): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { error } = await supabase
    .from("enquiries")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", parsed.data)
    .is("deleted_at", null);

  if (error) return fail(toSafeError("enquiries.archive", error));

  await recordAudit({
    action: "enquiry.archived",
    entity: "enquiry",
    entityId: parsed.data,
  });

  revalidatePath("/admin/enquiries");
  revalidatePath("/admin/archive");

  return ok(undefined, "Enquiry archived. You can restore it from Archive.");
}

export async function restoreEnquiry(id: string): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { error } = await supabase
    .from("enquiries")
    .update({ deleted_at: null })
    .eq("id", parsed.data);

  if (error) return fail(toSafeError("enquiries.restore", error));

  await recordAudit({
    action: "enquiry.restored",
    entity: "enquiry",
    entityId: parsed.data,
  });

  revalidatePath("/admin/enquiries");
  revalidatePath("/admin/archive");

  return ok(undefined, "Enquiry restored.");
}

/** Bulk archive from the list view's selection checkboxes. */
export async function bulkArchiveEnquiries(
  ids: string[],
): Promise<ActionResult<{ archived: number }>> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const valid = ids.filter((id) => uuid.safeParse(id).success).slice(0, 200);

  if (valid.length === 0) return fail("Select at least one enquiry.");

  const supabase = await createClient();

  const { error, count } = await supabase
    .from("enquiries")
    .update({ deleted_at: new Date().toISOString() }, { count: "exact" })
    .in("id", valid)
    .is("deleted_at", null);

  if (error) return fail(toSafeError("enquiries.bulkArchive", error));

  await recordAudit({
    action: "enquiry.archived",
    entity: "enquiry",
    after: { bulk: true, count: count ?? valid.length },
  });

  revalidatePath("/admin/enquiries");

  return ok(
    { archived: count ?? valid.length },
    `${count ?? valid.length} enquiries archived.`,
  );
}

/**
 * Permanent deletion. Super admin only, and only for archived records.
 *
 * A converted enquiry is refused: its booking links back to it, and losing the
 * enquiry would break that trail.
 */
export async function deleteEnquiryPermanently(
  input: unknown,
): Promise<ActionResult> {
  const auth = await authoriseSuperAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(permanentDeleteSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: enquiry } = await supabase
    .from("enquiries")
    .select("id, enquiry_number, status, deleted_at, converted_booking_id, email, full_name")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!enquiry) return fail("We could not find that enquiry.");

  if (enquiry.deleted_at === null) {
    return fail("Archive the enquiry before deleting it permanently.");
  }

  if (enquiry.converted_booking_id) {
    return fail(
      "This enquiry produced a booking and is kept for the booking's history. " +
        "It can stay archived, or be anonymised with the customer.",
    );
  }

  const { error } = await supabase
    .from("enquiries")
    .delete()
    .eq("id", parsed.data.id);

  if (error) return fail(toSafeError("enquiries.delete", error));

  await recordAudit({
    action: "enquiry.deleted",
    entity: "enquiry",
    entityId: parsed.data.id,
    before: {
      enquiry_number: enquiry.enquiry_number,
      status: enquiry.status,
    },
  });

  revalidatePath("/admin/enquiries");
  revalidatePath("/admin/archive");

  return ok(undefined, `Enquiry ${enquiry.enquiry_number} deleted permanently.`);
}
