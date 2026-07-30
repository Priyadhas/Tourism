import type { Metadata } from "next";
import Link from "next/link";
import { Ticket } from "lucide-react";

import { CancelBookingButton } from "@/components/account/cancel-booking-button";
import { EmptyState } from "@/components/shared/states";
import { PageHero } from "@/components/shared/page-hero";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { buildMetadata } from "@/lib/seo";
import { cn, formatPrice, formatShortDate, photo } from "@/lib/utils";

export const metadata: Metadata = buildMetadata({
  title: "My bookings",
  description: "Track the trips you have booked with Wanderly.",
  path: "/my-bookings",
  noIndex: true,
});

/**
 * A customer's own bookings.
 *
 * The query below has no `customer_id` filter, and does not need one: the
 * `bookings_select_own` policy restricts it to `customer_id = auth.uid()`.
 * Filtering here as well would be belt-and-braces; relying on it *instead* of
 * RLS would be the mistake.
 */
export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-[#f6e6c9] text-[#8a5a12]",
  under_review: "bg-emerald/10 text-emerald",
  confirmed: "bg-emerald/15 text-emerald",
  completed: "bg-forest/10 text-forest",
  cancelled: "bg-coral-100 text-coral-600",
  rejected: "bg-coral-100 text-coral-600",
  refunded: "bg-ivory-dark text-olive",
};

export default async function MyBookingsPage() {
  await requireUser("/my-bookings");

  const supabase = await createClient();

  const { data: bookings } = await supabase
    .from("bookings")
    .select(
      `id, booking_number, travel_start_date, travel_end_date, booking_status,
       payment_status, total_amount, amount_paid, currency,
       number_of_adults, number_of_children, number_of_infants,
       special_requests, cancellation_reason, created_at,
       package:tour_packages!bookings_package_id_fkey (title, slug)`,
    )
    .order("travel_start_date", { ascending: false });

  const rows = bookings ?? [];
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <PageHero
        eyebrow="Your account"
        title="My bookings"
        description="Everything you have booked with us, and where each one has got to."
        image={{
          src: photo("1476514525535-07fb3b4ae5f1", 2000),
          alt: "A winding road through mountains at first light",
        }}
        crumbs={[
          { name: "Home", href: "/" },
          { name: "My bookings", href: "/my-bookings" },
        ]}
      />

      <section className="section-y">
        <div className="container-page">
          {rows.length === 0 ? (
            <EmptyState
              icon={<Ticket className="size-6" aria-hidden="true" />}
              title="No bookings yet"
              description="When you book a trip it will appear here, with its status and everything you need for the journey."
              action={{ label: "Browse tours", href: "/tours" }}
            />
          ) : (
            <ul className="mx-auto max-w-3xl space-y-5">
              {rows.map((booking) => {
                const travellers =
                  booking.number_of_adults +
                  booking.number_of_children +
                  booking.number_of_infants;

                // Mirrors the RLS predicate and the trigger: pending or under
                // review, and travelling in the future.
                const cancellable =
                  ["pending", "under_review"].includes(booking.booking_status) &&
                  booking.travel_start_date > today;

                return (
                  <li
                    key={booking.id}
                    className="rounded-xl bg-white p-6 shadow-soft"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h2 className="font-display text-xl leading-tight text-forest">
                          {booking.package?.title ?? "Trip"}
                        </h2>
                        <p className="mt-1 font-mono text-xs text-muted-foreground">
                          {booking.booking_number}
                        </p>
                      </div>

                      <span
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap",
                          STATUS_STYLES[booking.booking_status] ??
                            "bg-ivory-dark text-charcoal",
                        )}
                      >
                        {booking.booking_status.replace(/_/g, " ")}
                      </span>
                    </div>

                    <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
                      <div>
                        <dt className="text-muted-foreground">Travelling</dt>
                        <dd className="mt-0.5 text-charcoal">
                          {formatShortDate(booking.travel_start_date)}
                          {booking.travel_end_date
                            ? ` – ${formatShortDate(booking.travel_end_date)}`
                            : ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Travellers</dt>
                        <dd className="mt-0.5 text-charcoal">{travellers}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Total</dt>
                        <dd className="mt-0.5 text-charcoal">
                          {formatPrice(Number(booking.total_amount))}
                          {Number(booking.amount_paid) > 0 ? (
                            <span className="block text-xs text-muted-foreground">
                              {formatPrice(Number(booking.amount_paid))} paid
                            </span>
                          ) : null}
                        </dd>
                      </div>
                    </dl>

                    {booking.cancellation_reason ? (
                      <p className="mt-4 rounded-md bg-ivory px-4 py-3 text-sm text-muted-foreground">
                        {booking.cancellation_reason}
                      </p>
                    ) : null}

                    <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border-subtle pt-4">
                      {booking.package ? (
                        <Link
                          href={`/tours/${booking.package.slug}`}
                          className="text-sm font-medium text-emerald underline underline-offset-4"
                        >
                          View the trip
                        </Link>
                      ) : null}

                      {cancellable ? (
                        <CancelBookingButton
                          bookingId={booking.id}
                          bookingNumber={booking.booking_number}
                        />
                      ) : null}

                      <Link
                        href="/contact"
                        className="text-sm text-muted-foreground underline underline-offset-4 hover:text-forest"
                      >
                        Need to change something?
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
