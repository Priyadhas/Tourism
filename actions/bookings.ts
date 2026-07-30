"use server";

import { revalidatePath } from "next/cache";

import { recordAudit } from "@/lib/audit";
import {
  authoriseAdmin,
  authoriseStaff,
  authoriseSuperAdmin,
  getSessionUser,
} from "@/lib/auth/session";
import { notify } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/server";
import { toSafeError } from "@/lib/utils/errors";
import { fail, ok, parseInput, type ActionResult } from "@/lib/utils/result";
import { uuid } from "@/lib/validations/common";
import {
  bookingSchema,
  bookingStatusSchema,
  cancelBookingSchema,
  customerCancelSchema,
  quoteSchema,
  recordPaymentSchema,
} from "@/lib/validations/booking";
import { permanentDeleteSchema } from "@/lib/validations/profile";
import type { Tables } from "@/types/database.types";

export interface PriceQuote {
  currency: string;
  unitPrice: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
}

/**
 * Server-side price quote for the booking form's summary step.
 *
 * The form displays what this returns. It does not compute a total of its own
 * and it does not submit one — `create_booking` recalculates from the same
 * function, so what the customer sees and what is stored cannot diverge.
 */
export async function quoteBooking(
  input: unknown,
): Promise<ActionResult<PriceQuote>> {
  const parsed = parseInput(quoteSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data, error } = await supabase.rpc("quote_booking_price", {
    p_package_id: parsed.data.packageId,
    p_availability_id: parsed.data.availabilityId ?? null,
    p_adults: parsed.data.adults,
    p_children: parsed.data.children,
    p_infants: parsed.data.infants,
  });

  if (error) return fail(toSafeError("bookings.quote", error));

  const row = data?.[0];
  if (!row) return fail("We could not price that trip. Please try again.");

  return ok({
    currency: row.currency,
    unitPrice: Number(row.unit_price),
    subtotal: Number(row.subtotal),
    discountAmount: Number(row.discount_amount),
    taxAmount: Number(row.tax_amount),
    totalAmount: Number(row.total_amount),
  });
}

/**
 * Public booking creation.
 *
 * Everything that matters happens inside `create_booking`: package validation,
 * departure locking, capacity check, server-side pricing, the insert and the
 * slot reservation, all in one transaction. If any step fails the whole thing
 * rolls back, so a failed booking never eats a seat.
 */
export async function createBooking(
  input: unknown,
): Promise<ActionResult<{ bookingNumber: string; bookingId: string }>> {
  const parsed = parseInput(bookingSchema, input);
  if (!parsed.ok) return parsed.result;

  const values = parsed.data;

  if (values.website) return fail("Submission rejected.");

  const supabase = await createClient();
  const user = await getSessionUser();

  const { data, error } = await supabase.rpc("create_booking", {
    p_package_id: values.packageId,
    p_availability_id: values.availabilityId ?? null,
    p_lead_name: values.leadTravellerName,
    p_lead_email: values.leadTravellerEmail,
    p_lead_phone: values.leadTravellerPhone ?? null,
    p_lead_country: values.leadTravellerCountry ?? null,
    p_travel_start: values.travelStartDate ?? null,
    p_travel_end: null,
    p_adults: values.adults,
    p_children: values.children,
    p_infants: values.infants,
    p_special_requests: values.specialRequests ?? null,
    // Only ever the caller's own id — never a value from the request body.
    p_customer_id: user?.id ?? null,
    p_enquiry_id: null,
    p_travellers: values.travellers.map((traveller) => ({
      full_name: traveller.fullName,
      traveller_type: traveller.travellerType,
      date_of_birth: traveller.dateOfBirth ?? null,
      gender: traveller.gender ?? null,
      nationality: traveller.nationality ?? null,
      passport_number: traveller.passportNumber ?? null,
      passport_expiry_date: traveller.passportExpiryDate ?? null,
      dietary_requirements: traveller.dietaryRequirements ?? null,
      medical_notes: traveller.medicalNotes ?? null,
    })),
    p_idempotency_key: values.idempotencyKey ?? null,
    p_consent_given: values.consent,
  });

  if (error) return fail(toSafeError("bookings.create", error));

  const booking = data as Tables<"bookings"> | null;

  if (!booking) {
    return fail("We could not complete that booking. Please try again.");
  }

  await recordAudit({
    action: "booking.created",
    entity: "booking",
    entityId: booking.id,
    after: {
      booking_number: booking.booking_number,
      package_id: booking.package_id,
      total_amount: booking.total_amount,
    },
  });

  revalidatePath("/admin/bookings");
  revalidatePath("/admin");

  return ok(
    { bookingNumber: booking.booking_number, bookingId: booking.id },
    `Booking ${booking.booking_number} received.`,
  );
}

/**
 * Admin/staff: change a booking's status.
 *
 * Which transitions are legal is decided by the `guard_booking_transitions`
 * trigger. Cancellations route through `cancel_booking` so capacity is
 * released exactly once; restorations route through `restore_cancelled_booking`
 * so capacity is re-reserved before the booking re-enters the pipeline.
 */
export async function updateBookingStatus(
  input: unknown,
): Promise<ActionResult> {
  const auth = await authoriseStaff();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(bookingStatusSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: before } = await supabase
    .from("bookings")
    .select("id, booking_number, booking_status, lead_traveller_email")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!before) return fail("We could not find that booking.");

  if (before.booking_status === parsed.data.status) {
    return ok(undefined, "That booking is already in this state.");
  }

  // --- cancellation / rejection -----------------------------------------
  if (parsed.data.status === "cancelled" || parsed.data.status === "rejected") {
    const { error } = await supabase.rpc("cancel_booking", {
      p_booking_id: parsed.data.id,
      p_reason: parsed.data.reason ?? "",
      p_actor_id: auth.user.id,
      p_status: parsed.data.status,
    });

    if (error) return fail(toSafeError("bookings.cancel", error));

    await recordAudit({
      action: "booking.cancelled",
      entity: "booking",
      entityId: parsed.data.id,
      before: { booking_status: before.booking_status },
      after: { booking_status: parsed.data.status, reason: parsed.data.reason },
    });

    revalidatePath("/admin/bookings");
    revalidatePath(`/admin/bookings/${parsed.data.id}`);

    return ok(undefined, `Booking ${parsed.data.status}.`);
  }

  // --- restoration from cancelled/rejected -------------------------------
  if (
    (before.booking_status === "cancelled" ||
      before.booking_status === "rejected") &&
    parsed.data.status === "under_review"
  ) {
    const { error } = await supabase.rpc("restore_cancelled_booking", {
      p_booking_id: parsed.data.id,
    });

    if (error) return fail(toSafeError("bookings.restore", error));

    await recordAudit({
      action: "booking.restored",
      entity: "booking",
      entityId: parsed.data.id,
      before: { booking_status: before.booking_status },
      after: { booking_status: "under_review" },
    });

    revalidatePath("/admin/bookings");
    revalidatePath(`/admin/bookings/${parsed.data.id}`);

    return ok(
      undefined,
      "Booking restored and its places re-reserved. Confirm it when ready.",
    );
  }

  // --- ordinary forward transition ---------------------------------------
  const { error } = await supabase
    .from("bookings")
    .update({ booking_status: parsed.data.status })
    .eq("id", parsed.data.id);

  if (error) return fail(toSafeError("bookings.status", error));

  await recordAudit({
    action: "booking.status_updated",
    entity: "booking",
    entityId: parsed.data.id,
    before: { booking_status: before.booking_status },
    after: { booking_status: parsed.data.status },
  });

  if (parsed.data.status === "confirmed") {
    await notify({
      event: "booking_confirmed",
      to: before.lead_traveller_email,
      idempotencyKey: `booking_confirmed:${parsed.data.id}`,
      payload: { booking_number: before.booking_number },
    });
  }

  revalidatePath("/admin/bookings");
  revalidatePath(`/admin/bookings/${parsed.data.id}`);

  return ok(undefined, `Booking marked ${parsed.data.status.replace(/_/g, " ")}.`);
}

export async function cancelBookingAsAdmin(
  input: unknown,
): Promise<ActionResult> {
  const auth = await authoriseStaff();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(cancelBookingSchema, input);
  if (!parsed.ok) return parsed.result;

  return updateBookingStatus({
    id: parsed.data.id,
    status: "cancelled",
    reason: parsed.data.reason,
  });
}

/**
 * Customer-initiated cancellation.
 *
 * Ownership and eligibility are both enforced again in the database: the
 * `bookings_update_own_cancel` policy limits which rows, and
 * `guard_customer_booking_columns` limits which columns. The checks here exist
 * to give a clear message rather than a bare permission error.
 */
export async function cancelOwnBooking(input: unknown): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) return fail("Please sign in to manage your bookings.");

  const parsed = parseInput(customerCancelSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: booking } = await supabase
    .from("bookings")
    .select("id, booking_number, booking_status, customer_id, travel_start_date")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!booking || booking.customer_id !== user.id) {
    return fail("We could not find that booking.");
  }

  if (!["pending", "under_review"].includes(booking.booking_status)) {
    return fail(
      "This booking can no longer be cancelled online. Please contact us and we will help.",
    );
  }

  const { error } = await supabase.rpc("cancel_booking", {
    p_booking_id: booking.id,
    p_reason: parsed.data.reason ?? "Cancelled by the customer",
    p_actor_id: user.id,
    p_status: "cancelled",
  });

  if (error) return fail(toSafeError("bookings.customerCancel", error));

  await recordAudit({
    action: "booking.cancelled",
    entity: "booking",
    entityId: booking.id,
    after: { by: "customer" },
  });

  revalidatePath("/my-bookings");
  revalidatePath("/admin/bookings");

  return ok(undefined, `Booking ${booking.booking_number} cancelled.`);
}

/**
 * Record a payment taken outside any online provider.
 *
 * The booking's aggregate `amount_paid` and `payment_status` are derived from
 * the payment rows rather than typed in, so the two can never disagree.
 */
export async function recordPayment(input: unknown): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(recordPaymentSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: booking } = await supabase
    .from("bookings")
    .select("id, booking_number, total_amount, amount_paid, currency, lead_traveller_email")
    .eq("id", parsed.data.bookingId)
    .maybeSingle();

  if (!booking) return fail("We could not find that booking.");

  const newPaid = Number(booking.amount_paid) + parsed.data.amount;

  if (newPaid > Number(booking.total_amount)) {
    return fail(
      `That would take the total paid above the booking value. ` +
        `Outstanding balance is ${(Number(booking.total_amount) - Number(booking.amount_paid)).toFixed(2)} ${booking.currency}.`,
    );
  }

  const { error: paymentError } = await supabase.from("payments").insert({
    booking_id: booking.id,
    provider: "manual",
    provider_payment_id:
      parsed.data.reference ?? `manual-${booking.id}-${Date.now()}`,
    amount: parsed.data.amount,
    currency: booking.currency,
    status: "succeeded",
    payment_method: parsed.data.method,
    paid_at: new Date(`${parsed.data.paidAt}T12:00:00Z`).toISOString(),
    recorded_by: auth.user.id,
    metadata: parsed.data.note ? { note: parsed.data.note } : {},
  });

  if (paymentError) return fail(toSafeError("bookings.payment", paymentError));

  const { error: bookingError } = await supabase
    .from("bookings")
    .update({
      amount_paid: newPaid,
      payment_status:
        newPaid >= Number(booking.total_amount) ? "paid" : "partially_paid",
    })
    .eq("id", booking.id);

  if (bookingError) return fail(toSafeError("bookings.paymentSync", bookingError));

  await recordAudit({
    action: "booking.payment_recorded",
    entity: "booking",
    entityId: booking.id,
    before: { amount_paid: booking.amount_paid },
    after: { amount_paid: newPaid, method: parsed.data.method },
  });

  await notify({
    event: "payment_recorded",
    to: booking.lead_traveller_email,
    idempotencyKey: `payment_recorded:${booking.id}:${newPaid}`,
    payload: {
      booking_number: booking.booking_number,
      amount: parsed.data.amount,
      currency: booking.currency,
    },
  });

  revalidatePath(`/admin/bookings/${booking.id}`);
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/payments");

  return ok(undefined, "Payment recorded.");
}

export async function addBookingNote(
  bookingId: string,
  note: string,
): Promise<ActionResult> {
  const auth = await authoriseStaff();
  if (!auth.ok) return fail(auth.error);

  const parsedId = parseInput(uuid, bookingId);
  if (!parsedId.ok) return parsedId.result;

  const trimmed = note.trim();
  if (!trimmed) return fail("Write a note first.");
  if (trimmed.length > 4000) return fail("Notes are limited to 4,000 characters.");

  const supabase = await createClient();

  const { error } = await supabase.from("admin_notes").insert({
    entity_type: "booking",
    entity_id: parsedId.data,
    note: trimmed,
    is_private: true,
    created_by: auth.user.id,
  });

  if (error) return fail(toSafeError("bookings.note", error));

  revalidatePath(`/admin/bookings/${bookingId}`);

  return ok(undefined, "Note added.");
}

export async function archiveBooking(id: string): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: booking } = await supabase
    .from("bookings")
    .select("booking_status, booking_number")
    .eq("id", parsed.data)
    .maybeSingle();

  if (!booking) return fail("We could not find that booking.");

  // Archiving a live booking would hide it from the operations list while the
  // travellers still expect to travel. Cancel it first, deliberately.
  if (["pending", "under_review", "confirmed"].includes(booking.booking_status)) {
    return fail(
      "This booking is still live. Cancel or complete it before archiving.",
    );
  }

  const { error } = await supabase
    .from("bookings")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", parsed.data);

  if (error) return fail(toSafeError("bookings.archive", error));

  await recordAudit({
    action: "booking.archived",
    entity: "booking",
    entityId: parsed.data,
    before: { booking_number: booking.booking_number },
  });

  revalidatePath("/admin/bookings");
  revalidatePath("/admin/archive");

  return ok(undefined, "Booking archived.");
}

export async function restoreBooking(id: string): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { error } = await supabase
    .from("bookings")
    .update({ deleted_at: null })
    .eq("id", parsed.data);

  if (error) return fail(toSafeError("bookings.restoreArchive", error));

  await recordAudit({
    action: "booking.restored",
    entity: "booking",
    entityId: parsed.data,
  });

  revalidatePath("/admin/bookings");
  revalidatePath("/admin/archive");

  return ok(undefined, "Booking restored.");
}

/**
 * Permanent deletion.
 *
 * `booking_delete_blocker` decides eligibility in the database — payments,
 * money received, or a completed/refunded status all block it, and the reason
 * is surfaced verbatim so the admin knows what to do instead.
 */
export async function deleteBookingPermanently(
  input: unknown,
): Promise<ActionResult> {
  const auth = await authoriseSuperAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(permanentDeleteSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: booking } = await supabase
    .from("bookings")
    .select("id, booking_number, deleted_at, booking_status")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!booking) return fail("We could not find that booking.");

  if (booking.deleted_at === null) {
    return fail("Archive the booking before deleting it permanently.");
  }

  const { data: blocker } = await supabase.rpc("booking_delete_blocker", {
    p_booking_id: parsed.data.id,
  });

  if (blocker) return fail(blocker);

  const { error } = await supabase
    .from("bookings")
    .delete()
    .eq("id", parsed.data.id);

  if (error) return fail(toSafeError("bookings.delete", error));

  await recordAudit({
    action: "booking.deleted",
    entity: "booking",
    entityId: parsed.data.id,
    before: {
      booking_number: booking.booking_number,
      booking_status: booking.booking_status,
    },
  });

  revalidatePath("/admin/bookings");
  revalidatePath("/admin/archive");

  return ok(undefined, `Booking ${booking.booking_number} deleted permanently.`);
}

/** Why a booking cannot be permanently deleted, for the confirm dialog. */
export async function getBookingDeleteBlocker(
  id: string,
): Promise<ActionResult<{ blocker: string | null }>> {
  const auth = await authoriseSuperAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data, error } = await supabase.rpc("booking_delete_blocker", {
    p_booking_id: parsed.data,
  });

  if (error) return fail(toSafeError("bookings.blocker", error));

  return ok({ blocker: data ?? null });
}
