import { BackToTop } from "@/components/layout/back-to-top";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { JsonLd } from "@/components/shared/json-ld";
import { travelAgencySchema } from "@/lib/seo";

/**
 * Chrome for the public website.
 *
 * This lives in a route group rather than the root layout so it wraps the
 * marketing and customer pages only. When the header and footer sat at the
 * root they also rendered on /admin, putting the site nav on top of the
 * dashboard sidebar — two logos, two navigations, one screen.
 *
 * `(public)` is a route group, so it contributes nothing to the URL: /about is
 * still /about.
 */
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/* Organisation schema belongs to the public site, not the dashboard. */}
      <JsonLd data={travelAgencySchema()} />
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <BackToTop />
    </>
  );
}
