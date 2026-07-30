import "server-only";

import { headers } from "next/headers";

import { createClient } from "@/lib/supabase/server";
import { errorMessage } from "@/lib/utils/errors";
import type { Json } from "@/types/database.types";

/**
 * Audit trail.
 *
 * Writes go through the `log_audit_event` database function, which is the only
 * thing with insert rights on audit_logs. That is what makes the table
 * append-only: there is no UPDATE or DELETE policy for any role, including
 * super admin, so the trail cannot be rewritten from the dashboard.
 */

export type AuditAction =
  | "admin.login"
  | "admin.login_failed"
  | "admin.logout"
  | "package.created"
  | "package.updated"
  | "package.archived"
  | "package.restored"
  | "package.deleted"
  | "package.published"
  | "package.unpublished"
  | "destination.created"
  | "destination.updated"
  | "destination.archived"
  | "destination.restored"
  | "destination.deleted"
  | "category.created"
  | "category.updated"
  | "category.archived"
  | "availability.created"
  | "availability.updated"
  | "availability.deleted"
  | "booking.created"
  | "booking.status_updated"
  | "booking.cancelled"
  | "booking.restored"
  | "booking.archived"
  | "booking.deleted"
  | "booking.payment_recorded"
  | "booking.payment_status_updated"
  // Read events, recorded because the data is special-category.
  | "booking.documents_viewed"
  | "enquiry.status_updated"
  | "enquiry.assigned"
  | "enquiry.converted"
  | "enquiry.archived"
  | "enquiry.restored"
  | "enquiry.deleted"
  | "enquiry.marked_spam"
  | "customer.updated"
  | "customer.deactivated"
  | "customer.reactivated"
  | "customer.archived"
  | "customer.anonymised"
  | "customer.deleted"
  | "role.updated"
  | "staff.invited"
  | "staff.removed"
  | "note.created"
  | "settings.updated"
  // Bulk read of personal data, recorded because an export leaves the system.
  | "data.exported";

export type AuditEntity =
  | "package"
  | "destination"
  | "category"
  | "availability"
  | "booking"
  | "enquiry"
  | "profile"
  | "payment"
  | "note"
  | "settings"
  | "session";

interface AuditInput {
  action: AuditAction;
  entity: AuditEntity;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  /** Set when there is no cookie session — e.g. a failed login attempt. */
  actorId?: string | null;
}

/**
 * Record an audited action.
 *
 * Deliberately never throws: an audit write failing must not roll back a
 * booking confirmation the user has already been told succeeded. Failures are
 * logged loudly instead so they surface in monitoring.
 */
export async function recordAudit(input: AuditInput): Promise<void> {
  try {
    const supabase = await createClient();
    const requestHeaders = await headers();

    // Take the left-most entry: on Vercel that is the original client, and
    // everything after it is proxy chain.
    const forwarded = requestHeaders.get("x-forwarded-for") ?? "";
    const ip =
      forwarded.split(",")[0]?.trim() ||
      requestHeaders.get("x-real-ip") ||
      null;

    const { error } = await supabase.rpc("log_audit_event", {
      p_action: input.action,
      p_entity_type: input.entity,
      p_entity_id: input.entityId ?? null,
      p_old_values: sanitise(input.before),
      p_new_values: sanitise(input.after),
      p_ip_address: ip,
      p_user_agent: requestHeaders.get("user-agent"),
      p_actor_id: input.actorId ?? null,
    });

    if (error) {
      console.error("[audit] write failed", input.action, error.message);
    }
  } catch (error) {
    console.error("[audit] write threw", input.action, errorMessage(error));
  }
}

/**
 * Strip special-category and identity-document fields before they are written
 * to the audit trail.
 *
 * The audit log records *that* something changed and by whom. It is not a
 * place to accumulate a second copy of passport numbers and medical notes.
 */
const REDACTED_KEYS = new Set([
  "passport_number",
  "passport_expiry_date",
  "medical_notes",
  "dietary_requirements",
  "date_of_birth",
  "password",
  "access_token",
  "refresh_token",
  "submitted_ip",
  "submitted_user_agent",
]);

function sanitise(value: unknown): Json | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "object") return { value: String(value) };

  const source = value as Record<string, unknown>;
  const output: Record<string, Json> = {};

  for (const [key, entry] of Object.entries(source)) {
    if (REDACTED_KEYS.has(key)) {
      output[key] = entry == null ? null : "[redacted]";
      continue;
    }

    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      output[key] = sanitise(entry);
      continue;
    }

    output[key] = toJson(entry);
  }

  return output;
}

/** Coerce an unknown leaf value into something jsonb can hold. */
function toJson(value: unknown): Json {
  if (value === null || value === undefined) return null;

  switch (typeof value) {
    case "string":
    case "number":
    case "boolean":
      return value;
    case "object":
      return Array.isArray(value) ? value.map(toJson) : sanitise(value);
    default:
      return String(value);
  }
}

/**
 * Reduce a before/after pair to just the fields that actually changed, so an
 * audit entry for "changed the price" is not 60 unchanged columns.
 */
export function diff<T extends Record<string, unknown>>(
  before: T | null | undefined,
  after: Partial<T>,
): { before: Partial<T>; after: Partial<T> } {
  if (!before) return { before: {}, after };

  const changedBefore: Partial<T> = {};
  const changedAfter: Partial<T> = {};

  for (const key of Object.keys(after) as (keyof T)[]) {
    const from = before[key];
    const to = after[key];

    if (JSON.stringify(from) !== JSON.stringify(to)) {
      changedBefore[key] = from;
      changedAfter[key] = to;
    }
  }

  return { before: changedBefore, after: changedAfter };
}
