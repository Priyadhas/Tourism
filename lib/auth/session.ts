import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type { AppRole, Tables } from "@/types/database.types";

export type Profile = Tables<"profiles">;

export interface SessionUser {
  id: string;
  email: string;
  profile: Profile;
}

/**
 * The authenticated user and their profile, or null.
 *
 * `cache()` dedupes this across a single render pass, so a layout, a page and
 * three components asking "who is this?" cost one round trip rather than five.
 *
 * Always uses `getUser()`, which revalidates the token against Supabase.
 * `getSession()` merely decodes the cookie and would trust a forged one.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  // A user with no profile row, a deactivated account, or an archived account
  // is treated as signed out everywhere in the app.
  if (!profile || !profile.is_active || profile.deleted_at !== null) {
    return null;
  }

  return { id: user.id, email: user.email ?? profile.email ?? "", profile };
});

/** The caller's role, or null when signed out / inactive. */
export async function getCurrentRole(): Promise<AppRole | null> {
  const user = await getSessionUser();
  return user?.profile.role ?? null;
}

/**
 * Gate a Server Component. Redirects rather than returning null, so a page
 * body can assume it has an authorised user from line one.
 */
export async function requireUser(next?: string): Promise<SessionUser> {
  const user = await getSessionUser();

  if (!user) {
    redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  }

  return user;
}

/**
 * Gate an admin-area Server Component to a set of roles.
 *
 * The middleware already blocks these routes, but that is a UX convenience —
 * this check is what makes the page itself safe, because middleware can be
 * bypassed by any request that does not match its matcher.
 */
export async function requireRole(
  roles: AppRole[],
  next?: string,
): Promise<SessionUser> {
  const user = await getSessionUser();

  if (!user) {
    redirect(
      next ? `/admin/login?next=${encodeURIComponent(next)}` : "/admin/login",
    );
  }

  if (!roles.includes(user.profile.role)) {
    redirect("/unauthorized");
  }

  return user;
}

export const requireStaff = (next?: string) =>
  requireRole(["super_admin", "admin", "staff"], next);

export const requireAdmin = (next?: string) =>
  requireRole(["super_admin", "admin"], next);

export const requireSuperAdmin = (next?: string) =>
  requireRole(["super_admin"], next);

/**
 * Authorisation for Server Actions.
 *
 * Unlike the `require*` helpers this returns a value instead of redirecting:
 * an action needs to answer with an ActionResult, not navigate.
 */
export async function authorise(roles: AppRole[]): Promise<
  | { ok: true; user: SessionUser }
  | { ok: false; error: string }
> {
  const user = await getSessionUser();

  if (!user) {
    return { ok: false, error: "Your session has expired. Please sign in again." };
  }

  if (!roles.includes(user.profile.role)) {
    return { ok: false, error: "You do not have permission to do that." };
  }

  return { ok: true, user };
}

export const authoriseStaff = () =>
  authorise(["super_admin", "admin", "staff"]);
export const authoriseAdmin = () => authorise(["super_admin", "admin"]);
export const authoriseSuperAdmin = () => authorise(["super_admin"]);
