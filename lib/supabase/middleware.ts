import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { env } from "@/lib/env";
import type { AppRole, Database } from "@/types/database.types";

/** Roles permitted anywhere under /admin. */
const ADMIN_AREA_ROLES: AppRole[] = ["super_admin", "admin", "staff"];

/** Signed-in customer areas. */
const CUSTOMER_ROUTES = ["/account", "/my-bookings"];

/**
 * Refreshes the Supabase session on every request and gates the admin area.
 *
 * Two things matter here:
 *
 *  1. `supabase.auth.getUser()` is called, not `getSession()`. getUser()
 *     revalidates the token with Supabase; getSession() only decodes whatever
 *     cookie was sent, which a client can forge.
 *
 *  2. The role is read from `public.profiles`, never from JWT user metadata.
 *     Metadata is user-writable in some flows; the profiles row is not.
 *
 * This is a convenience gate that keeps unauthorised users out of the UI. It is
 * NOT the security boundary — every Server Action re-checks the role, and RLS
 * enforces access at the database. See lib/auth/session.ts.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isAdminRoute =
    pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminLogin = pathname.startsWith("/admin/login");
  const isAuthCallback = pathname.startsWith("/auth/");
  const isCustomerRoute = CUSTOMER_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  // ---------------------------------------------------------------- admin
  if (isAdminRoute && !isAdminLogin && !isAuthCallback) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      // Bounce back to the requested page after a successful sign-in.
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_active, deleted_at")
      .eq("id", user.id)
      .maybeSingle();

    const authorised =
      profile !== null &&
      profile.is_active &&
      profile.deleted_at === null &&
      ADMIN_AREA_ROLES.includes(profile.role);

    if (!authorised) {
      const url = request.nextUrl.clone();
      url.pathname = "/unauthorized";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  // Already signed in as staff and sitting on the login page: go to the
  // dashboard rather than showing a form that will just bounce.
  if (isAdminLogin && user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_active, deleted_at")
      .eq("id", user.id)
      .maybeSingle();

    if (
      profile &&
      profile.is_active &&
      profile.deleted_at === null &&
      ADMIN_AREA_ROLES.includes(profile.role)
    ) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  // ------------------------------------------------------------- customer
  if (isCustomerRoute && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Private pages must never be cached by a shared proxy: a cached
  // /my-bookings response would leak one customer's data to the next visitor.
  if (isAdminRoute || isCustomerRoute) {
    response.headers.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, private",
    );
  }

  return response;
}
