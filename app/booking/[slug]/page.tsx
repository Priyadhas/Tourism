import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BookingWizard } from "@/components/forms/booking-wizard";
import { PageHero } from "@/components/shared/page-hero";
import { getPackageBookingContext } from "@/lib/data/packages";
import { buildMetadata } from "@/lib/seo";
import { photo } from "@/lib/utils";

/**
 * Always dynamic. Availability is the whole point of this page — serving a
 * cached copy would offer departures that have since sold out.
 */
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const pkg = await getPackageBookingContext(slug);

  return buildMetadata({
    title: pkg ? `Book ${pkg.title}` : "Book a trip",
    description: pkg
      ? `Reserve your place on ${pkg.title}. Nothing is charged until we confirm availability.`
      : "Reserve your place on a Wanderly trip.",
    path: `/booking/${slug}`,
    // A booking form has no business in a search index.
    noIndex: true,
  });
}

export default async function BookingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const pkg = await getPackageBookingContext(slug);

  // RLS hides unpublished and archived packages, so this covers both "no such
  // package" and "not bookable" with the same response.
  if (!pkg) notFound();

  const today = new Date().toISOString().slice(0, 10);

  const departures = (pkg.availability ?? [])
    .filter((row) => row.start_date >= today)
    .sort((a, b) => a.start_date.localeCompare(b.start_date))
    .map((row) => ({
      id: row.id,
      startDate: row.start_date,
      endDate: row.end_date,
      remaining: Math.max(row.available_slots - row.booked_slots, 0),
      status: row.status,
      price: Number(row.price_override ?? pkg.sale_price ?? pkg.base_price),
    }));

  return (
    <>
      <PageHero
        eyebrow="Booking"
        title={pkg.title}
        description="Six short steps. Nothing is charged until we have confirmed your places."
        image={{
          src: photo("1476514525535-07fb3b4ae5f1", 2000),
          alt: "A winding road through mountains at first light",
        }}
        crumbs={[
          { name: "Home", href: "/" },
          { name: "Tours", href: "/tours" },
          { name: pkg.title, href: `/tours/${pkg.slug}` },
          { name: "Book", href: `/booking/${pkg.slug}` },
        ]}
      />

      <section className="section-y">
        <div className="container-page">
          <div className="mx-auto max-w-3xl">
            <div className="rounded-xl bg-white p-6 shadow-soft sm:p-8">
              <BookingWizard
                packageId={pkg.id}
                packageTitle={pkg.title}
                currency={pkg.currency}
                durationDays={pkg.duration_days}
                minimumPeople={pkg.minimum_people}
                maximumPeople={pkg.maximum_people}
                cancellationPolicy={pkg.cancellation_policy}
                departures={departures}
              />
            </div>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Rather talk it through first?{" "}
              <Link
                href="/contact"
                className="font-medium text-emerald underline underline-offset-4"
              >
                Send us an enquiry
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
