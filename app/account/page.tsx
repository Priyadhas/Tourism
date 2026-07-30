import type { Metadata } from "next";
import Link from "next/link";

import { AccountForm } from "@/components/account/account-form";
import { signOut } from "@/actions/auth";
import { PageHero } from "@/components/shared/page-hero";
import { buttonClasses } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { buildMetadata } from "@/lib/seo";
import { formatDate, photo } from "@/lib/utils";

export const metadata: Metadata = buildMetadata({
  title: "Your account",
  description: "Manage your Wanderly account details.",
  path: "/account",
  noIndex: true,
});

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireUser("/account");
  const supabase = await createClient();

  // Counts only — `head: true` avoids pulling rows just to show a number.
  const [bookings, saved] = await Promise.all([
    supabase.from("bookings").select("id", { count: "exact", head: true }),
    supabase.from("saved_trips").select("id", { count: "exact", head: true }),
  ]);

  return (
    <>
      <PageHero
        eyebrow="Your account"
        title={user.profile.full_name || "Your account"}
        description="Your details, your bookings and your shortlist."
        image={{
          src: photo("1570077188670-e3a8d69ac5ff", 2000),
          alt: "Oia village glowing above the Santorini caldera at dusk",
        }}
        crumbs={[
          { name: "Home", href: "/" },
          { name: "Account", href: "/account" },
        ]}
      />

      <section className="section-y">
        <div className="container-page">
          <div className="mx-auto grid max-w-4xl gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
            <div className="rounded-xl bg-white p-6 shadow-soft sm:p-8">
              <h2 className="font-display text-xl text-forest">Your details</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Signed in as {user.email} · member since{" "}
                {formatDate(user.profile.created_at.slice(0, 10))}
              </p>

              <div className="mt-6">
                <AccountForm
                  fullName={user.profile.full_name ?? ""}
                  phone={user.profile.phone ?? ""}
                  country={user.profile.country ?? ""}
                />
              </div>

              <div className="mt-8 border-t border-border-subtle pt-6">
                <h3 className="text-[0.8125rem] font-medium text-charcoal">
                  Email and password
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Your email address and password are held by our authentication
                  provider, not in this dashboard — nobody at Wanderly can read
                  your password.
                </p>
                <Link
                  href="/forgot-password"
                  className="mt-3 inline-block text-sm font-medium text-emerald underline underline-offset-4"
                >
                  Change your password
                </Link>
              </div>
            </div>

            <aside className="space-y-4">
              <div className="rounded-xl bg-white p-5 shadow-soft">
                <p className="text-[0.75rem] font-medium tracking-wide text-muted-foreground uppercase">
                  Bookings
                </p>
                <p className="mt-2 font-display text-2xl text-forest">
                  {bookings.count ?? 0}
                </p>
                <Link
                  href="/my-bookings"
                  className="mt-3 inline-block text-sm font-medium text-emerald underline underline-offset-4"
                >
                  View bookings
                </Link>
              </div>

              <div className="rounded-xl bg-white p-5 shadow-soft">
                <p className="text-[0.75rem] font-medium tracking-wide text-muted-foreground uppercase">
                  Saved trips
                </p>
                <p className="mt-2 font-display text-2xl text-forest">
                  {saved.count ?? 0}
                </p>
                <Link
                  href="/saved-trips"
                  className="mt-3 inline-block text-sm font-medium text-emerald underline underline-offset-4"
                >
                  View shortlist
                </Link>
              </div>

              <form action={signOut}>
                <button
                  type="submit"
                  className={buttonClasses("outline", "md", "w-full")}
                >
                  Sign out
                </button>
              </form>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
