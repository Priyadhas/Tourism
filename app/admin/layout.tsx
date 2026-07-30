import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Admin — Wanderly",
    template: "%s | Wanderly admin",
  },
  // The dashboard must never appear in a search index.
  robots: { index: false, follow: false, nocache: true },
};

/**
 * Segment-wide metadata only — no authentication here.
 *
 * Layouts compose rather than replace, so putting the auth gate at this level
 * would also gate /admin/login and send an unauthenticated visitor into a
 * redirect loop. The gate lives one level down in `(dashboard)/layout.tsx`,
 * which wraps every real dashboard route; /admin/login sits outside that group.
 */
export default function AdminSegmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
