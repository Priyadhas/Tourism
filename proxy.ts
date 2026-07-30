import type { NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/middleware";

/**
 * Next.js 16 renamed the `middleware` convention to `proxy`. Same runtime,
 * same matcher semantics — the export name is what changed.
 */
export default async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    /**
     * Run on every request except static assets and image files, so the auth
     * session is refreshed before it can expire mid-visit.
     *
     * Skipping these keeps the middleware off the hot path for assets, which
     * would otherwise pay for a token refresh on every image request.
     */
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|woff2?)$).*)",
  ],
};
