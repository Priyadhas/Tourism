import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRoleKey } from "@/lib/env";
import { errorMessage } from "@/lib/utils/errors";

/**
 * Transactional email integration point.
 *
 * No provider is wired up yet, and that is deliberate — the shape below is what
 * a provider plugs into. Three rules hold regardless of which one you pick:
 *
 *   1. A failed notification never fails the business operation. A booking that
 *      was created is created, even if the confirmation email bounces.
 *   2. Every send carries an idempotency key, so a retried request cannot email
 *      the same customer twice.
 *   3. Provider credentials are read from server-only env vars and never
 *      travel to the browser.
 *
 * Events are queued into `notification_outbox` inside the same transaction as
 * the business event (see create_booking / submit_enquiry in migration 003), so
 * nothing is lost if the process dies between "booking saved" and "email sent".
 */

export type NotificationEvent =
  | "enquiry_received"
  | "enquiry_assigned"
  | "booking_received"
  | "booking_confirmed"
  | "booking_cancelled"
  | "payment_recorded"
  | "travel_reminder";

export interface NotificationMessage {
  event: NotificationEvent;
  to: string;
  /** Deduplication key, e.g. `booking_confirmed:<booking_id>`. */
  idempotencyKey: string;
  payload: Record<string, unknown>;
}

export interface NotificationProvider {
  readonly name: string;
  send(message: NotificationMessage): Promise<{ id: string }>;
}

/**
 * The default provider: records the intent and does nothing else.
 *
 * Swap this for a real implementation (Resend, Postmark, SES) by exporting one
 * that satisfies NotificationProvider and returning it from `getProvider()`.
 */
const loggingProvider: NotificationProvider = {
  name: "logging",
  async send(message) {
    console.info(
      `[notifications] ${message.event} → ${maskEmail(message.to)} ` +
        `(${message.idempotencyKey}) — no provider configured, not sent`,
    );
    return { id: `log-${message.idempotencyKey}` };
  },
};

function getProvider(): NotificationProvider {
  // When you add a provider:
  //
  //   const { EMAIL_PROVIDER_API_KEY } = serverEnv();
  //   if (EMAIL_PROVIDER_API_KEY) return createResendProvider(EMAIL_PROVIDER_API_KEY);
  //
  return loggingProvider;
}

/**
 * Queue a notification.
 *
 * Returns void and swallows its own errors on purpose: callers are business
 * operations that have already succeeded by the time they reach this line.
 */
export async function notify(message: NotificationMessage): Promise<void> {
  try {
    if (!hasServiceRoleKey()) {
      console.info(
        `[notifications] ${message.event} skipped — no service-role key configured`,
      );
      return;
    }

    const supabase = createAdminClient();

    // `on conflict do nothing` on idempotency_key: a retried request queues
    // nothing new, so the customer is never emailed twice.
    const { error } = await supabase
      .from("notification_outbox")
      .upsert(
        {
          event: message.event,
          recipient_email: message.to,
          payload: message.payload as never,
          idempotency_key: message.idempotencyKey,
          status: "pending",
        },
        { onConflict: "idempotency_key", ignoreDuplicates: true },
      );

    if (error) {
      console.error("[notifications] queue failed", message.event, error.message);
    }
  } catch (error) {
    console.error("[notifications] queue threw", errorMessage(error));
  }
}

/**
 * Drain the outbox. Call from a cron route or a background worker.
 *
 * Left unscheduled for now; the queue is the durable part, and the schedule is
 * an operational decision rather than an application one.
 */
export async function flushOutbox(limit = 25): Promise<{ sent: number; failed: number }> {
  if (!hasServiceRoleKey()) return { sent: 0, failed: 0 };

  const supabase = createAdminClient();
  const provider = getProvider();

  const { data: pending, error } = await supabase
    .from("notification_outbox")
    .select("*")
    .eq("status", "pending")
    .lt("attempts", 5)
    .order("created_at", { ascending: true })
    .limit(limit);

  if (error || !pending) {
    console.error("[notifications] outbox read failed", error?.message);
    return { sent: 0, failed: 0 };
  }

  let sent = 0;
  let failed = 0;

  for (const row of pending) {
    try {
      await provider.send({
        event: row.event as NotificationEvent,
        to: row.recipient_email,
        idempotencyKey: row.idempotency_key,
        payload: (row.payload ?? {}) as Record<string, unknown>,
      });

      await supabase
        .from("notification_outbox")
        .update({ status: "sent", sent_at: new Date().toISOString() })
        .eq("id", row.id);

      sent += 1;
    } catch (error) {
      failed += 1;
      await supabase
        .from("notification_outbox")
        .update({
          attempts: row.attempts + 1,
          last_error: errorMessage(error).slice(0, 500),
          status: row.attempts + 1 >= 5 ? "failed" : "pending",
        })
        .eq("id", row.id);

      console.error("[notifications] send failed", row.event, errorMessage(error));
    }
  }

  return { sent, failed };
}

/** Keeps addresses out of logs at full fidelity. */
function maskEmail(email: string): string {
  const [name = "", domain = ""] = email.split("@");
  const visible = name.slice(0, 2);
  return `${visible}${"*".repeat(Math.max(name.length - 2, 1))}@${domain}`;
}
