import type { AppRole } from "@/types/database.types";

/**
 * Capability map.
 *
 * This is the single place the role matrix from the spec is written down, so
 * the admin navigation, the action guards and the UI affordances all agree.
 *
 * It is not a security boundary on its own — every action re-checks with
 * `authorise()` and RLS enforces the same rules at the database. This exists so
 * the interface never offers someone a button that will fail.
 */
export type Capability =
  // content
  | "packages.view"
  | "packages.manage"
  | "packages.pricing"
  | "destinations.view"
  | "destinations.manage"
  | "categories.manage"
  | "availability.manage"
  // pipeline
  | "enquiries.view"
  | "enquiries.updateStatus"
  | "enquiries.manage"
  | "enquiries.assign"
  | "bookings.view"
  | "bookings.updateStatus"
  | "bookings.manage"
  | "bookings.payments"
  // people
  | "customers.view"
  | "customers.manage"
  | "customers.erase"
  | "staff.manage"
  | "roles.manage"
  // records
  | "notes.create"
  | "records.archive"
  | "records.restore"
  | "records.deletePermanently"
  | "audit.view"
  | "settings.manage"
  | "analytics.view";

const STAFF: Capability[] = [
  "packages.view",
  "destinations.view",
  "enquiries.view",
  "enquiries.updateStatus",
  "bookings.view",
  "bookings.updateStatus",
  "notes.create",
];

const ADMIN: Capability[] = [
  ...STAFF,
  "packages.manage",
  "packages.pricing",
  "destinations.manage",
  "categories.manage",
  "availability.manage",
  "enquiries.manage",
  "enquiries.assign",
  "bookings.manage",
  "bookings.payments",
  "customers.view",
  "customers.manage",
  "records.archive",
  "records.restore",
  "audit.view",
  "analytics.view",
];

const SUPER_ADMIN: Capability[] = [
  ...ADMIN,
  "customers.erase",
  "staff.manage",
  "roles.manage",
  "records.deletePermanently",
  "settings.manage",
];

const MATRIX: Record<AppRole, Capability[]> = {
  super_admin: SUPER_ADMIN,
  admin: ADMIN,
  staff: STAFF,
  customer: [],
};

export function can(role: AppRole | null, capability: Capability): boolean {
  if (!role) return false;
  return MATRIX[role].includes(capability);
}

export function canAny(
  role: AppRole | null,
  capabilities: Capability[],
): boolean {
  return capabilities.some((capability) => can(role, capability));
}

/** Human label used in the staff table and audit log. */
export const ROLE_LABELS: Record<AppRole, string> = {
  super_admin: "Super admin",
  admin: "Admin",
  staff: "Staff",
  customer: "Customer",
};

/** Roles a given actor is allowed to assign to someone else. */
export function assignableRoles(actor: AppRole | null): AppRole[] {
  // Only a super admin may set roles at all, and only they may mint another
  // super admin. An admin cannot escalate anyone, including themselves.
  if (actor === "super_admin") {
    return ["super_admin", "admin", "staff", "customer"];
  }
  return [];
}

/**
 * Can `actor` act on a user holding `targetRole`?
 *
 * Blocks the "admin deletes a super admin" case from the spec.
 */
export function canManageUserWithRole(
  actor: AppRole | null,
  targetRole: AppRole,
): boolean {
  if (actor === "super_admin") return true;
  if (actor === "admin") return targetRole === "customer" || targetRole === "staff";
  return false;
}
