"use server";

import { revalidatePath } from "next/cache";

import { recordAudit } from "@/lib/audit";
import {
  authoriseAdmin,
  authoriseSuperAdmin,
  getSessionUser,
} from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { toSafeError } from "@/lib/utils/errors";
import { fail, ok, parseInput, type ActionResult } from "@/lib/utils/result";
import { uuid } from "@/lib/validations/common";
import {
  adminProfileSchema,
  eraseCustomerSchema,
  profileSchema,
  setAccountStatusSchema,
} from "@/lib/validations/profile";

/**
 * A customer editing their own details.
 *
 * Role and account status are absent from the schema, and the
 * `guard_profile_privileged_columns` trigger refuses them regardless — so this
 * cannot become a privilege-escalation path even if the schema were widened.
 */
export async function updateOwnProfile(input: unknown): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) return fail("Please sign in to update your details.");

  const parsed = parseInput(profileSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone ?? null,
      country: parsed.data.country ?? null,
    })
    .eq("id", user.id);

  if (error) return fail(toSafeError("customers.updateOwn", error));

  revalidatePath("/account");

  return ok(undefined, "Your details have been updated.");
}

/** Admin editing a customer's safe fields. Still no role, still no status. */
export async function updateCustomerProfile(
  input: unknown,
): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(adminProfileSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: before } = await supabase
    .from("profiles")
    .select("full_name, phone, country, role")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!before) return fail("We could not find that customer.");

  // An admin editing another admin is a staff-management action; it belongs in
  // /admin/staff where a super admin performs it.
  if (before.role !== "customer" && auth.user.profile.role !== "super_admin") {
    return fail("Only a super admin can edit a staff-side account.");
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone ?? null,
      country: parsed.data.country ?? null,
    })
    .eq("id", parsed.data.id);

  if (error) return fail(toSafeError("customers.update", error));

  await recordAudit({
    action: "customer.updated",
    entity: "profile",
    entityId: parsed.data.id,
    before: {
      full_name: before.full_name,
      phone: before.phone,
      country: before.country,
    },
    after: {
      full_name: parsed.data.fullName,
      phone: parsed.data.phone,
      country: parsed.data.country,
    },
  });

  revalidatePath(`/admin/customers/${parsed.data.id}`);
  revalidatePath("/admin/customers");

  return ok(undefined, "Customer details updated.");
}

/**
 * Disable or reactivate an account.
 *
 * A disabled profile is treated as signed out everywhere: `getSessionUser`
 * returns null for it and `current_user_role()` returns NULL, so their RLS
 * access collapses to anonymous on the next request.
 */
export async function setCustomerActive(input: unknown): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(setAccountStatusSchema, input);
  if (!parsed.ok) return parsed.result;

  if (parsed.data.id === auth.user.id) {
    return fail("You cannot deactivate your own account.");
  }

  const supabase = await createClient();

  const { data: target } = await supabase
    .from("profiles")
    .select("role, is_active, email")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!target) return fail("We could not find that account.");

  if (target.role === "super_admin" && auth.user.profile.role !== "super_admin") {
    return fail("Only a super admin can change a super admin's account.");
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      is_active: parsed.data.isActive,
      deactivated_reason: parsed.data.isActive
        ? null
        : (parsed.data.reason ?? null),
    })
    .eq("id", parsed.data.id);

  if (error) return fail(toSafeError("customers.setActive", error));

  // The audit_profile_role_change trigger also records this; the explicit entry
  // carries the reason, which the trigger cannot see.
  await recordAudit({
    action: parsed.data.isActive ? "customer.reactivated" : "customer.deactivated",
    entity: "profile",
    entityId: parsed.data.id,
    after: { is_active: parsed.data.isActive, reason: parsed.data.reason },
  });

  revalidatePath(`/admin/customers/${parsed.data.id}`);
  revalidatePath("/admin/customers");
  revalidatePath("/admin/staff");

  return ok(
    undefined,
    parsed.data.isActive ? "Account reactivated." : "Account disabled.",
  );
}

export async function archiveCustomer(id: string): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  if (parsed.data === auth.user.id) {
    return fail("You cannot archive your own account.");
  }

  const supabase = await createClient();

  const { data: target } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", parsed.data)
    .maybeSingle();

  if (!target) return fail("We could not find that customer.");

  if (target.role !== "customer") {
    return fail("Staff accounts are managed from the Staff page.");
  }

  const { error } = await supabase
    .from("profiles")
    .update({ deleted_at: new Date().toISOString(), is_active: false })
    .eq("id", parsed.data);

  if (error) return fail(toSafeError("customers.archive", error));

  await recordAudit({
    action: "customer.archived",
    entity: "profile",
    entityId: parsed.data,
  });

  revalidatePath("/admin/customers");
  revalidatePath("/admin/archive");

  return ok(
    undefined,
    "Customer archived. Their bookings and history are untouched.",
  );
}

export async function restoreCustomer(id: string): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: target } = await supabase
    .from("profiles")
    .select("anonymised_at")
    .eq("id", parsed.data)
    .maybeSingle();

  if (!target) return fail("We could not find that customer.");

  // An anonymised record has nothing left to restore — the personal data is
  // gone by design, and un-archiving it would only create a confusing ghost.
  if (target.anonymised_at) {
    return fail(
      "This record was anonymised at the customer's request and cannot be restored.",
    );
  }

  const { error } = await supabase
    .from("profiles")
    .update({ deleted_at: null, is_active: true })
    .eq("id", parsed.data);

  if (error) return fail(toSafeError("customers.restore", error));

  await recordAudit({
    action: "customer.reactivated",
    entity: "profile",
    entityId: parsed.data,
  });

  revalidatePath("/admin/customers");
  revalidatePath("/admin/archive");

  return ok(undefined, "Customer restored.");
}

/**
 * Data-erasure request (GDPR "right to be forgotten").
 *
 * Deliberately anonymisation rather than deletion. Bookings and payments carry
 * financial records with statutory retention periods; erasing the rows would
 * corrupt reporting and destroy the evidence that the erasure itself was
 * carried out properly. `anonymise_customer()` scrubs every personal field,
 * removes passport and medical data outright, and keeps the money columns.
 */
export async function eraseCustomerData(
  input: unknown,
): Promise<ActionResult<{ bookingsAffected: number; financiallyRetained: number }>> {
  const auth = await authoriseSuperAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(eraseCustomerSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: customer } = await supabase
    .from("profiles")
    .select("id, email, role, anonymised_at")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!customer) return fail("We could not find that customer.");

  if (customer.role !== "customer") {
    return fail("Only customer accounts can be anonymised.");
  }

  if (customer.anonymised_at) {
    return fail("This record has already been anonymised.");
  }

  // Typing the customer's own address is the confirmation: it is specific to
  // this record, so it cannot be performed from muscle memory.
  if (
    parsed.data.confirmEmail.trim().toLowerCase() !==
    (customer.email ?? "").toLowerCase()
  ) {
    return fail("That email does not match this customer's account.");
  }

  const { data, error } = await supabase.rpc("anonymise_customer", {
    p_customer_id: parsed.data.id,
  });

  if (error) return fail(toSafeError("customers.erase", error));

  const summary = (data ?? {}) as {
    bookings_affected?: number;
    financially_retained?: number;
  };

  revalidatePath("/admin/customers");
  revalidatePath(`/admin/customers/${parsed.data.id}`);

  return ok(
    {
      bookingsAffected: summary.bookings_affected ?? 0,
      financiallyRetained: summary.financially_retained ?? 0,
    },
    `Personal data removed. ${summary.financially_retained ?? 0} booking(s) kept ` +
      `their financial totals for statutory reporting.`,
  );
}

export async function addCustomerNote(
  customerId: string,
  note: string,
): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsedId = parseInput(uuid, customerId);
  if (!parsedId.ok) return parsedId.result;

  const trimmed = note.trim();
  if (!trimmed) return fail("Write a note first.");
  if (trimmed.length > 4000) return fail("Notes are limited to 4,000 characters.");

  const supabase = await createClient();

  const { error } = await supabase.from("admin_notes").insert({
    entity_type: "customer",
    entity_id: parsedId.data,
    note: trimmed,
    is_private: true,
    created_by: auth.user.id,
  });

  if (error) return fail(toSafeError("customers.note", error));

  revalidatePath(`/admin/customers/${customerId}`);

  return ok(undefined, "Note added.");
}
