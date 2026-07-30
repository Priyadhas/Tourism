import { createBrowserClient } from "@supabase/ssr";

import { env } from "@/lib/env";
import type { Database } from "@/types/database.types";

/**
 * Browser Supabase client.
 *
 * Uses only the publishable key, so every request it makes is subject to Row
 * Level Security. Reach for this in Client Components that genuinely need a
 * live connection (auth state, realtime, direct storage uploads) — anything
 * that mutates business data should go through a Server Action instead.
 */
export function createClient() {
  return createBrowserClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
