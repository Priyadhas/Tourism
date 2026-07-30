"use server";

import { revalidatePath } from "next/cache";

import { recordAudit } from "@/lib/audit";
import { authoriseSuperAdmin } from "@/lib/auth/session";
import { siteUrl } from "@/lib/env";
import { canManageUserWithRole } from "@/lib/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { toSafeError } from "@/lib/utils/errors";
import { fail, ok, parseInput, type ActionResult } from "@/lib/utils/result";
import { inviteStaffSchema, updateRoleSchema } from "@/lib/validations/auth";
import { uuid } from "@/lib/validations/common";

/**
 * Staff management. Super admin only, every action.
 *
 * These are the only places in the codebase that use the service-role client,
 * and each one authorises the caller *before* reaching for it. Creating an auth
 * user genuinely needs elevated access; nothing else here does more than it
 * must.
 */

export async function inviteStaff(
  input: unknown,
): Promise<ActionResult<{ userId: string }>> {
  const auth = await authoriseSuperAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(inviteStaffSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  // If a profile already exists, promote it rather than creating a duplicate
  // auth user — which would fail anyway on the unique email constraint.
  const { data: existing } = await supabase
    .from("profiles")
    .select("id, role, full_name")
    .eq("email", parsed.data.email)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("profiles")
      .update({ role: parsed.data.role, is_active: true, deleted_at: null })
      .eq("id", existing.id);

    if (error) return fail(toSafeError("staff.promote", error));

    await recordAudit({
      action: "role.updated",
      entity: "profile",
      entityId: existing.id,
      before: { role: existing.role },
      after: { role: parsed.data.role },
    });

    revalidatePath("/admin/staff");

    return ok(
      { userId: existing.id },
      `${parsed.data.email} now has ${parsed.data.role.replace(/_/g, " ")} access.`,
    );
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return fail(
      "Staff invitations need the service-role key. Add SUPABASE_SERVICE_ROLE_KEY " +
        "to your environment and try again.",
    );
  }

  // inviteUserByEmail sends a set-password link rather than us choosing one,
  // so no password ever passes through this codebase.
  const { data, error } = await admin.auth.admin.inviteUserByEmail(
    parsed.data.email,
    {
      redirectTo: siteUrl("/auth/callback?next=/reset-password"),
      data: { full_name: parsed.data.fullName },
    },
  );

  if (error || !data.user) {
    return fail(toSafeError("staff.invite", error));
  }

  // The handle_new_user trigger created the profile with role 'customer'
  // (it never trusts metadata). Set the real role here, as a super admin.
  const { error: roleError } = await supabase
    .from("profiles")
    .update({
      role: parsed.data.role,
      full_name: parsed.data.fullName,
      is_active: true,
    })
    .eq("id", data.user.id);

  if (roleError) {
    return fail(
      "The invitation was sent, but the role could not be set. " +
        "Set it from the staff list once they appear.",
    );
  }

  await recordAudit({
    action: "staff.invited",
    entity: "profile",
    entityId: data.user.id,
    after: { email: parsed.data.email, role: parsed.data.role },
  });

  revalidatePath("/admin/staff");

  return ok(
    { userId: data.user.id },
    `Invitation sent to ${parsed.data.email}.`,
  );
}

/**
 * Change someone's role.
 *
 * The database enforces this too: `guard_profile_privileged_columns` raises
 * unless the actor is a super admin, so a mis-scoped call fails at the table.
 */
export async function updateUserRole(input: unknown): Promise<ActionResult> {
  const auth = await authoriseSuperAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(updateRoleSchema, input);
  if (!parsed.ok) return parsed.result;

  if (parsed.data.userId === auth.user.id) {
    return fail(
      "You cannot change your own role. Ask another super admin to do it.",
    );
  }

  const supabase = await createClient();

  const { data: target } = await supabase
    .from("profiles")
    .select("id, role, email, full_name")
    .eq("id", parsed.data.userId)
    .maybeSingle();

  if (!target) return fail("We could not find that account.");

  if (!canManageUserWithRole(auth.user.profile.role, target.role)) {
    return fail("You do not have permission to change that account's role.");
  }

  // Demoting the last super admin would lock everyone out of role management
  // and permanent deletion, with no way back short of the SQL editor.
  if (target.role === "super_admin" && parsed.data.role !== "super_admin") {
    const { count } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "super_admin")
      .eq("is_active", true)
      .is("deleted_at", null);

    if ((count ?? 0) <= 1) {
      return fail(
        "This is the only active super admin. Promote someone else first.",
      );
    }
  }

  const { error } = await supabase
    .from("profiles")
    .update({ role: parsed.data.role })
    .eq("id", parsed.data.userId);

  if (error) return fail(toSafeError("staff.updateRole", error));

  // The audit_profile_role_change trigger records this at the database level
  // too, so the trail survives even if this action is bypassed.
  revalidatePath("/admin/staff");
  revalidatePath("/admin/audit-logs");

  return ok(
    undefined,
    `${target.full_name ?? target.email} is now ${parsed.data.role.replace(/_/g, " ")}.`,
  );
}

/**
 * Revoke staff access.
 *
 * Demotes to `customer` rather than deleting the account: the person may own
 * enquiry assignments and audit entries, and deleting them would null those out.
 */
export async function revokeStaffAccess(id: string): Promise<ActionResult> {
  const auth = await authoriseSuperAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  if (parsed.data === auth.user.id) {
    return fail("You cannot revoke your own access.");
  }

  const supabase = await createClient();

  const { data: target } = await supabase
    .from("profiles")
    .select("role, email, full_name")
    .eq("id", parsed.data)
    .maybeSingle();

  if (!target) return fail("We could not find that account.");

  if (target.role === "customer") {
    return fail("That account does not have staff access.");
  }

  if (target.role === "super_admin") {
    const { count } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "super_admin")
      .eq("is_active", true)
      .is("deleted_at", null);

    if ((count ?? 0) <= 1) {
      return fail("This is the only active super admin. Promote someone else first.");
    }
  }

  const { error } = await supabase
    .from("profiles")
    .update({ role: "customer", is_active: false })
    .eq("id", parsed.data);

  if (error) return fail(toSafeError("staff.revoke", error));

  await recordAudit({
    action: "staff.removed",
    entity: "profile",
    entityId: parsed.data,
    before: { role: target.role },
    after: { role: "customer", is_active: false },
  });

  revalidatePath("/admin/staff");

  return ok(
    undefined,
    `Staff access revoked for ${target.full_name ?? target.email}.`,
  );
}

/** Staff-side accounts for the assignment dropdown and the staff table. */
export async function listStaff() {
  const auth = await authoriseSuperAdmin();
  if (!auth.ok) return [];

  const supabase = await createClient();

  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, is_active, created_at, deleted_at")
    .in("role", ["super_admin", "admin", "staff"])
    .order("role", { ascending: true })
    .order("full_name", { ascending: true });

  return data ?? [];
}
