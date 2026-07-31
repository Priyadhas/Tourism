import { z } from "zod";

/**
 * Environment validation.
 *
 * Public and server variables are validated separately so that importing this
 * module from a Client Component can never pull a secret into the bundle —
 * `serverEnv()` reads `process.env` lazily and throws if called in the browser.
 */

const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .url("NEXT_PUBLIC_SUPABASE_URL must be a full URL, e.g. https://xyz.supabase.co"),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .min(20, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing or too short"),
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
});

/**
 * Next.js inlines `process.env.NEXT_PUBLIC_*` at build time only when it is
 * referenced as a static property path, so these cannot be read dynamically.
 */
const rawPublic = {
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  // Falls back to the legacy anon key so an older project works unchanged.
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_SITE_URL:
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

const parsedPublic = publicSchema.safeParse(rawPublic);

if (!parsedPublic.success) {
  const detail = parsedPublic.error.issues
    .map((issue) => `  • ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");

  // Thrown at import time, on purpose. Next.js inlines NEXT_PUBLIC_* values
  // during the build, so a build without them bakes `undefined` into the client
  // bundle and every page fails at runtime with an opaque error. Failing the
  // build is the louder, cheaper failure.
  throw new Error(
    `Supabase environment is not configured.\n${detail}\n\n` +
      `Local development:\n` +
      `  Copy .env.example to .env.local and fill in the values from\n` +
      `  Supabase → Project Settings → API Keys.\n\n` +
      `Vercel or another host:\n` +
      `  Set these in the project's environment variables — .env.local is\n` +
      `  gitignored, so it never reaches your host. Remember to redeploy:\n` +
      `  env vars are read at build time, not on the running deployment.\n` +
      `  NEXT_PUBLIC_SITE_URL must be the deployed URL, not localhost.`,
  );
}

export const env = parsedPublic.data;

/** True once a real service-role key is present. */
export function hasServiceRoleKey() {
  return (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").length > 20;
}

/**
 * Server-only variables. Throws rather than returning a partial object, so a
 * misconfigured deployment fails loudly at the first privileged call instead of
 * silently degrading to unauthenticated behaviour.
 */
export function serverEnv() {
  if (typeof window !== "undefined") {
    throw new Error(
      "serverEnv() was called in the browser. Server-only secrets must never " +
        "reach a Client Component.",
    );
  }

  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!key || key.length < 20) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not set. Add it to .env.local (and to your " +
        "Vercel project settings) — without the NEXT_PUBLIC_ prefix.",
    );
  }

  if (key.startsWith("sb_publishable_") || key.startsWith("eyJ") === false) {
    // Publishable keys start with sb_publishable_; secret keys start with
    // sb_secret_ (new) or are JWTs beginning eyJ (legacy service_role).
    if (!key.startsWith("sb_secret_")) {
      throw new Error(
        "SUPABASE_SERVICE_ROLE_KEY does not look like a secret key. Expected " +
          "an `sb_secret_...` key or a legacy `service_role` JWT — not the " +
          "publishable key.",
      );
    }
  }

  return {
    SUPABASE_SERVICE_ROLE_KEY: key,
    EMAIL_PROVIDER_API_KEY: process.env.EMAIL_PROVIDER_API_KEY ?? "",
    EMAIL_FROM_ADDRESS:
      process.env.EMAIL_FROM_ADDRESS ?? "hello@wanderly.travel",
    EMAIL_FROM_NAME: process.env.EMAIL_FROM_NAME ?? "Wanderly",
  };
}

/** Absolute URL builder used for auth redirect targets. */
export function siteUrl(path = "") {
  const base = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  return path ? `${base}${path.startsWith("/") ? path : `/${path}`}` : base;
}
