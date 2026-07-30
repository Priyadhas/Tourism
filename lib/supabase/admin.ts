import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import { env, serverEnv } from "@/lib/env";
import type { Database } from "@/types/database.types";

/**
 * Service-role Supabase client. **Bypasses Row Level Security entirely.**
 *
 * The `server-only` import above makes importing this module from a Client
 * Component a build error, so the key can never be bundled for the browser.
 *
 * Rules for using it:
 *
 *   * Only inside a Server Action or Route Handler that has already verified
 *     the caller's role with `requireRole()` from lib/auth/session.ts.
 *   * Only for operations that genuinely need elevated access — creating auth
 *     users for staff invitations, reading across customers for analytics,
 *     processing provider webhooks, running erasure flows.
 *   * Never as a shortcut around an RLS policy that is failing. If a legitimate
 *     operation is blocked, fix the policy.
 *
 * Everything else should use `lib/supabase/server.ts`, so RLS stays in play as
 * a second line of defence behind the application's own checks.
 */
export function createAdminClient() {
  const { SUPABASE_SERVICE_ROLE_KEY } = serverEnv();

  return createSupabaseClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
      global: {
        headers: { "X-Client-Info": "wanderly-admin" },
      },
    },
  );
}
