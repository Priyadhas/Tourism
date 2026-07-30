import { NextResponse, type NextRequest } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRoleKey } from "@/lib/env";

/**
 * Payment provider webhook — the integration point for a future provider.
 *
 * This is intentionally the *only* place a payment can be marked successful.
 * A browser redirect back from a checkout page proves nothing: the user can
 * craft that URL. A signed webhook from the provider is the authority.
 *
 * To wire up a provider (Stripe, Adyen, Razorpay, …):
 *
 *   1. Set PAYMENT_WEBHOOK_SECRET in the environment.
 *   2. Replace `verifySignature` below with the provider's own verification —
 *      most give you a helper that takes the raw body and a signature header.
 *      Verify against the RAW body, before any JSON parsing.
 *   3. Map the provider's event names in `handleEvent`.
 *
 * Until then the route returns 501 rather than pretending to work.
 */
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;

  if (!secret || !hasServiceRoleKey()) {
    return NextResponse.json(
      { error: "Payment webhooks are not configured." },
      { status: 501 },
    );
  }

  // The raw body is read once and kept as a string: signature verification must
  // run against exactly the bytes the provider signed, not a re-serialised
  // object.
  const rawBody = await request.text();
  const signature = request.headers.get("x-webhook-signature") ?? "";

  if (!verifySignature(rawBody, signature, secret)) {
    // Never say which part failed.
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let event: { type?: string; data?: Record<string, unknown> };

  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  try {
    await handleEvent(event);
  } catch (error) {
    console.error("[payments.webhook]", error);
    // 500 so the provider retries — the outcome must not be lost.
    return NextResponse.json({ error: "Processing failed." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

/**
 * Placeholder verification.
 *
 * Replace with the provider's implementation. It must be a constant-time
 * comparison of an HMAC over the raw body — a plain `===` on a computed digest
 * leaks timing information.
 */
function verifySignature(...args: [string, string, string]): boolean {
  void args;

  // Deliberately refuses everything until a real implementation is supplied,
  // so a half-configured deployment cannot accept unsigned payment events.
  return false;
}

/**
 * Record the payment and re-derive the booking's settlement.
 *
 * `amount_paid` and `payment_status` are recomputed from the payment rows
 * rather than taken from the event, so the aggregate can never disagree with
 * the transactions behind it.
 */
async function handleEvent(event: {
  type?: string;
  data?: Record<string, unknown>;
}) {
  if (!event.type || !event.data) return;

  const supabase = createAdminClient();

  const bookingId = String(event.data.booking_id ?? "");
  const providerPaymentId = String(event.data.id ?? "");

  if (!bookingId || !providerPaymentId) return;

  const succeeded = event.type.endsWith("succeeded");
  const failed = event.type.endsWith("failed");

  if (!succeeded && !failed) return;

  // Upsert on (provider, provider_payment_id): a provider that delivers the
  // same event twice must not create two payment rows.
  await supabase.from("payments").upsert(
    {
      booking_id: bookingId,
      provider: String(event.data.provider ?? "unknown"),
      provider_payment_id: providerPaymentId,
      amount: Number(event.data.amount ?? 0),
      currency: String(event.data.currency ?? "USD").toUpperCase(),
      status: succeeded ? "succeeded" : "failed",
      payment_method: String(event.data.payment_method ?? ""),
      paid_at: succeeded ? new Date().toISOString() : null,
      failure_reason: failed ? String(event.data.failure_reason ?? "") : null,
    },
    { onConflict: "provider,provider_payment_id" },
  );

  if (!succeeded) return;

  const { data: payments } = await supabase
    .from("payments")
    .select("amount")
    .eq("booking_id", bookingId)
    .eq("status", "succeeded")
    .is("deleted_at", null);

  const paid = (payments ?? []).reduce(
    (sum, payment) => sum + Number(payment.amount),
    0,
  );

  const { data: booking } = await supabase
    .from("bookings")
    .select("total_amount")
    .eq("id", bookingId)
    .maybeSingle();

  if (!booking) return;

  await supabase
    .from("bookings")
    .update({
      amount_paid: paid,
      payment_status: paid >= Number(booking.total_amount) ? "paid" : "partially_paid",
    })
    .eq("id", bookingId);
}
