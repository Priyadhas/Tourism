"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { recordAudit } from "@/lib/audit";
import { siteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth/session";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validations/auth";
import { fail, ok, parseInput, type ActionResult } from "@/lib/utils/result";
import { toSafeError } from "@/lib/utils/errors";

const ADMIN_ROLES = new Set(["super_admin", "admin", "staff"]);

/**
 * Admin sign-in.
 *
 * The password check is only step one. After Supabase authenticates the
 * credentials we re-read the profile server-side to confirm the account is
 * staff-side and still active — a valid password on a customer account, or on
 * a deactivated admin, must not open the dashboard.
 */
export async function signInAdmin(
  _prev: ActionResult<{ redirectTo: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = parseInput(signInSchema, {
    email: formData.get("email"),
    password: formData.get("password"),
    rememberMe: formData.get("rememberMe") === "on",
    next: formData.get("next"),
  });

  if (!parsed.ok) return parsed.result;

  const { email, password, next } = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    // Deliberately generic: distinguishing "no such account" from "wrong
    // password" tells an attacker which addresses are worth attacking.
    await recordAudit({
      action: "admin.login_failed",
      entity: "session",
      after: { email },
    });

    return fail("Those details did not match an account.");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, is_active, deleted_at, full_name")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile || !ADMIN_ROLES.has(profile.role)) {
    // Not staff — end the session rather than leaving them signed in on a
    // page they cannot use.
    await supabase.auth.signOut();
    await recordAudit({
      action: "admin.login_failed",
      entity: "session",
      actorId: data.user.id,
      after: { email, reason: "not_staff" },
    });
    return fail("This account does not have access to the admin area.");
  }

  if (!profile.is_active || profile.deleted_at !== null) {
    await supabase.auth.signOut();
    await recordAudit({
      action: "admin.login_failed",
      entity: "session",
      actorId: data.user.id,
      after: { email, reason: "inactive" },
    });
    return fail(
      "This account has been deactivated. Speak to a super admin to restore it.",
    );
  }

  await recordAudit({
    action: "admin.login",
    entity: "session",
    entityId: profile.id,
    after: { role: profile.role },
  });

  revalidatePath("/admin", "layout");

  return ok({ redirectTo: next ?? "/admin" }, `Welcome back.`);
}

/** Customer sign-in for the public site. */
export async function signInCustomer(
  _prev: ActionResult<{ redirectTo: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = parseInput(signInSchema, {
    email: formData.get("email"),
    password: formData.get("password"),
    rememberMe: formData.get("rememberMe") === "on",
    next: formData.get("next"),
  });

  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return fail("Those details did not match an account.");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_active, deleted_at, role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile?.is_active || profile.deleted_at !== null) {
    await supabase.auth.signOut();
    return fail("This account is no longer active.");
  }

  revalidatePath("/", "layout");

  // Staff landing on the customer login still belong in the dashboard.
  const destination = ADMIN_ROLES.has(profile.role)
    ? "/admin"
    : (parsed.data.next ?? "/account");

  return ok({ redirectTo: destination });
}

export async function signUpCustomer(
  _prev: ActionResult<{ redirectTo: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = parseInput(signUpSchema, {
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone") || undefined,
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    acceptTerms: formData.get("acceptTerms") === "on",
  });

  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: siteUrl("/auth/callback"),
      // Read by the handle_new_user trigger for the profile row. The trigger
      // hard-codes role='customer' and ignores anything role-shaped here.
      data: {
        full_name: parsed.data.fullName,
        phone: parsed.data.phone ?? "",
      },
    },
  });

  if (error) {
    // "User already registered" would confirm an address exists, so it is
    // folded into the generic path along with everything else.
    if (error.message.toLowerCase().includes("already")) {
      return ok(
        { redirectTo: "/login" },
        "Check your inbox to finish setting up your account.",
      );
    }
    return fail(toSafeError("auth.signUp", error));
  }

  return ok(
    { redirectTo: "/login" },
    "Check your inbox to confirm your email address.",
  );
}

/**
 * Password reset request.
 *
 * Always reports success. Whether the address exists is exactly the fact an
 * attacker is probing for, so the response cannot depend on it.
 */
export async function requestPasswordReset(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = parseInput(forgotPasswordSchema, {
    email: formData.get("email"),
  });

  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    { redirectTo: siteUrl("/auth/callback?next=/reset-password") },
  );

  if (error) {
    // Logged for operators, invisible to the caller.
    console.error("[auth.resetPassword]", error.message);
  }

  return ok(
    undefined,
    "If that address has an account, a reset link is on its way.",
  );
}

export async function updatePassword(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = parseInput(resetPasswordSchema, {
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  // The recovery link has already established a session; without one there is
  // nothing to update and the request is rejected.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return fail("That reset link has expired. Request a new one.");
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return fail(toSafeError("auth.updatePassword", error));
  }

  return ok(undefined, "Your password has been updated.");
}

export async function signOut(): Promise<void> {
  const user = await getSessionUser();
  const supabase = await createClient();

  if (user) {
    await recordAudit({
      action: "admin.logout",
      entity: "session",
      entityId: user.id,
    });
  }

  await supabase.auth.signOut();

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signOutAdmin(): Promise<void> {
  const user = await getSessionUser();
  const supabase = await createClient();

  if (user) {
    await recordAudit({
      action: "admin.logout",
      entity: "session",
      entityId: user.id,
    });
  }

  await supabase.auth.signOut();

  revalidatePath("/admin", "layout");
  redirect("/admin/login");
}
