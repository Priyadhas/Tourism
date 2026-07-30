import "server-only";

import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import { env } from "@/lib/env";
import type { Database } from "@/types/database.types";

/**
 * Server-side Supabase client bound to the request's auth cookies.
 *
 * Use this in Server Components, Server Actions and Route Handlers. It carries
 * the signed-in user's identity, so every query is still evaluated against Row
 * Level Security — which is exactly what we want for anything that acts on the
 * user's behalf.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Components cannot set cookies. That is fine: the
            // middleware refreshes the session on every request, so the tokens
            // stay current without this write path.
          }
        },
      },
    },
  );
}

/**
 * Anonymous client for public catalogue reads.
 *
 * Deliberately does NOT touch cookies. Two reasons:
 *
 *  1. `generateStaticParams` and `sitemap()` run at build time, where there is
 *     no request and calling `cookies()` is an error.
 *  2. Reading cookies opts a route out of static rendering. The public
 *     catalogue is identical for every visitor — the `*_select_public` policies
 *     don't vary by session — so paying that cost would buy nothing.
 *
 * Anything that depends on who is asking must use `createClient()` above.
 */
export function createPublicClient() {
  return createSupabaseClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}
