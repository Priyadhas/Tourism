import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

/**
 * Supabase Auth callback.
 *
 * Handles email confirmation, magic links, invitations and password recovery.
 * The code is exchanged for a session server-side so the tokens are written as
 * HTTP-only cookies rather than living in a URL fragment the browser can read.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;

  const code = searchParams.get("code");
  const rawNext = searchParams.get("next") ?? "/";
  const authError = searchParams.get("error_description");

  // Only same-origin relative paths. `//evil.com` and absolute URLs are both
  // rejected, so this callback can never be used as an open redirect.
  const next = /^\/(?!\/)/.test(rawNext) ? rawNext : "/";

  if (authError) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("That link has expired. Request a new one.")}`,
    );
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/login`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("[auth.callback]", error.message);
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("We could not sign you in. Please try again.")}`,
    );
  }

  return NextResponse.redirect(`${origin}${next}`);
}
