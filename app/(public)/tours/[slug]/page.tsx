import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  Ban,
  Check,
  Clock,
  Globe,
  MapPin,
  Signal,
  Users,
} from "lucide-react";

import { BookingWizard } from "@/components/forms/booking-wizard";
import { FAQAccordion } from "@/components/shared/faq-accordion";
import { FavouriteButton } from "@/components/shared/favourite-button";
import { JsonLd } from "@/components/shared/json-ld";
import { PageHero } from "@/components/shared/page-hero";
import { PhotoGrid } from "@/components/shared/photo-grid";
import { Rating } from "@/components/shared/rating";
import { Reveal } from "@/components/shared/reveal";
import { Itinerary } from "@/components/tours/itinerary";
import { TourCard } from "@/components/tours/tour-card";
import { getDestinationBySlug } from "@/lib/data/destinations";
import {
  getPackageBySlug,
  getPackageSlugs,
  getRelatedPackages,
} from "@/lib/data/packages";
import {
  absoluteUrl,
  breadcrumbSchema,
  buildMetadata,
  faqSchema,
} from "@/lib/seo";
import { cn, formatDate, formatPrice, formatShortDate } from "@/lib/utils";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Pre-render the published packages, then revalidate. A package published in
 * the dashboard is served on demand and cached from then on — publishing also
 * calls revalidatePath, so the change is live straight away.
 */
export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  const slugs = await getPackageSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const tour = await getPackageBySlug(slug);

  if (!tour) {
    return buildMetadata({
      title: "Tour not found",
      description: "This tour could not be found.",
      path: `/tours/${slug}`,
      noIndex: true,
    });
  }

  return buildMetadata({
    title: tour.title,
    description: `${tour.summary} ${tour.durationDays} days from ${formatPrice(tour.price)} per person.`,
    path: `/tours/${tour.slug}`,
    image: tour.heroImage.src,
    imageAlt: tour.heroImage.alt,
  });
}

const sectionHeading =
  "font-display text-[clamp(1.5rem,1.2rem+1.2vw,2.25rem)] leading-tight text-forest";

const statusStyles: Record<string, string> = {
  available: "bg-emerald/10 text-emerald-600",
  limited: "bg-coral-100 text-coral-600",
  "sold-out": "bg-ivory-dark text-olive",
};

const statusLabel: Record<string, string> = {
  available: "Available",
  limited: "Limited places",
  "sold-out": "Sold out",
};

export default async function TourPage({ params }: PageProps) {
  const { slug } = await params;
  const tour = await getPackageBySlug(slug);

  if (!tour) notFound();

  const [destination, otherTours] = await Promise.all([
    getDestinationBySlug(tour.destinationSlug),
    getRelatedPackages(tour, 3),
  ]);

  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Tours", href: "/tours" },
    { name: tour.title, href: `/tours/${tour.slug}` },
  ];

  const openDepartures = tour.departures.filter(
    (departure) => departure.status !== "sold-out",
  );

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema(crumbs),
          {
            "@context": "https://schema.org",
            "@type": "Trip",
            name: tour.title,
            description: tour.summary,
            url: absoluteUrl(`/tours/${tour.slug}`),
            image: tour.heroImage.src,
            provider: { "@id": `${absoluteUrl("/")}#organisation` },
            itinerary: {
              "@type": "ItemList",
              numberOfItems: tour.itinerary.length,
              itemListElement: tour.itinerary.map((day) => ({
                "@type": "ListItem",
                position: day.day,
                name: day.title,
                description: day.description,
              })),
            },
            offers: {
              "@type": "Offer",
              price: tour.price,
              priceCurrency: "USD",
              availability:
                openDepartures.length > 0
                  ? "https://schema.org/InStock"
                  : "https://schema.org/SoldOut",
              url: absoluteUrl(`/tours/${tour.slug}`),
            },
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: tour.rating,
              reviewCount: tour.reviewCount,
              bestRating: 5,
            },
            review: tour.reviews.map((review) => ({
              "@type": "Review",
              author: { "@type": "Person", name: review.name },
              datePublished: review.date,
              name: review.title,
              reviewBody: review.body,
              reviewRating: {
                "@type": "Rating",
                ratingValue: review.rating,
                bestRating: 5,
              },
            })),
          },
          faqSchema(tour.faqs),
        ]}
      />

      <PageHero
        eyebrow={`${tour.durationDays} days · ${tour.country}`}
        title={tour.title}
        description={tour.summary}
        image={tour.heroImage}
        crumbs={crumbs}
        size="tall"
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <span className="inline-flex items-center gap-2 text-[0.9375rem] text-white/85">
            <MapPin className="size-4 text-sand" aria-hidden="true" />
            {tour.location}
          </span>
          <Rating value={tour.rating} reviewCount={tour.reviewCount} tone="light" />
          <span className="text-[0.9375rem] text-white/85">
            from{" "}
            <span className="font-display text-xl text-white">
              {formatPrice(tour.price)}
            </span>{" "}
            per person
          </span>
          <FavouriteButton id={tour.slug} type="tour" label={tour.title} />
        </div>
      </PageHero>

      <div className="container-page section-y">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-16">
          <div className="min-w-0 space-y-16 lg:space-y-20">
            {/* Key facts */}
            <Reveal as="section">
              <dl className="grid grid-cols-2 gap-6 rounded-xl bg-white p-6 shadow-soft sm:grid-cols-4 sm:p-8">
                {[
                  {
                    label: "Duration",
                    value: `${tour.durationDays} days`,
                    icon: Clock,
                  },
                  {
                    label: "Group size",
                    value: `${tour.groupSize.min}–${tour.groupSize.max}`,
                    icon: Users,
                  },
                  {
                    label: "Difficulty",
                    value: tour.difficulty,
                    icon: Signal,
                  },
                  {
                    label: "Country",
                    value: tour.country,
                    icon: Globe,
                  },
                ].map((fact) => (
                  <div key={fact.label}>
                    <dt className="flex items-center gap-1.5 text-xs tracking-[0.14em] text-olive uppercase">
                      <fact.icon className="size-3.5" aria-hidden="true" />
                      {fact.label}
                    </dt>
                    <dd className="mt-2 font-display text-lg text-forest">
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>

            {/* Overview */}
            <Reveal as="section" id="overview" className="scroll-mt-28">
              <p className="eyebrow text-emerald">Tour overview</p>
              <h2 className={`mt-4 ${sectionHeading}`}>What this trip is</h2>
              <div className="mt-6 space-y-4">
                {tour.overview.map((paragraph) => (
                  <p
                    key={paragraph.slice(0, 40)}
                    className="max-w-2xl text-[1.0625rem] leading-relaxed text-muted-foreground"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>

              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {tour.highlights.map((highlight) => (
                  <li
                    key={highlight}
                    className="flex gap-3 rounded-lg bg-ivory-dark/60 px-5 py-4 text-[0.9375rem] text-charcoal"
                  >
                    <Check
                      className="mt-0.5 size-4 shrink-0 text-emerald"
                      aria-hidden="true"
                    />
                    {highlight}
                  </li>
                ))}
              </ul>
            </Reveal>

            {/* Gallery */}
            <Reveal as="section" id="gallery" className="scroll-mt-28">
              <p className="eyebrow text-emerald">Tour gallery</p>
              <h2 className={`mt-4 mb-8 ${sectionHeading}`}>
                Photographs from this route
              </h2>
              <PhotoGrid images={tour.gallery} />
            </Reveal>

            {/* Itinerary */}
            <Reveal as="section" id="itinerary" className="scroll-mt-28">
              <p className="eyebrow text-emerald">Day by day</p>
              <h2 className={`mt-4 mb-8 ${sectionHeading}`}>The itinerary</h2>
              <Itinerary days={tour.itinerary} />
            </Reveal>

            {/* Included / excluded */}
            <Reveal as="section" id="included" className="scroll-mt-28">
              <p className="eyebrow text-emerald">What&rsquo;s included</p>
              <h2 className={`mt-4 ${sectionHeading}`}>
                Included and not included
              </h2>
              <div className="mt-8 grid gap-8 sm:grid-cols-2">
                <div>
                  <h3 className="text-sm font-semibold tracking-[0.12em] text-emerald uppercase">
                    Included
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {tour.included.map((item) => (
                      <li key={item} className="flex gap-3 text-[0.9375rem] text-charcoal">
                        <Check
                          className="mt-0.5 size-4 shrink-0 text-emerald"
                          aria-hidden="true"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-semibold tracking-[0.12em] text-olive uppercase">
                    Not included
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {tour.excluded.map((item) => (
                      <li
                        key={item}
                        className="flex gap-3 text-[0.9375rem] text-muted-foreground"
                      >
                        <Ban
                          className="mt-0.5 size-4 shrink-0 text-olive"
                          aria-hidden="true"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Reveal>

            {/* Departures */}
            <Reveal as="section" id="dates" className="scroll-mt-28">
              <p className="eyebrow text-emerald">Available dates</p>
              <h2 className={`mt-4 ${sectionHeading}`}>Departures</h2>
              <p className="mt-4 max-w-2xl text-[0.9375rem] text-muted-foreground">
                Prices are per person sharing a twin or double room. Private
                departures on your own dates can be arranged for any group of
                two or more.
              </p>

              <ul className="mt-8 divide-y divide-border-subtle overflow-hidden rounded-xl border border-border-subtle bg-white">
                {tour.departures.map((departure) => (
                  <li
                    key={departure.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6"
                  >
                    <div>
                      <p className="font-display text-lg text-forest">
                        {formatDate(departure.date)}
                      </p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        Returns{" "}
                        {formatShortDate(
                          new Date(
                            new Date(`${departure.date}T00:00:00Z`).getTime() +
                              (tour.durationDays - 1) * 86400000,
                          )
                            .toISOString()
                            .slice(0, 10),
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <span
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-semibold",
                          statusStyles[departure.status],
                        )}
                      >
                        {statusLabel[departure.status]}
                        {departure.spotsLeft
                          ? ` — ${departure.spotsLeft} left`
                          : ""}
                      </span>
                      <span className="font-display text-xl text-forest">
                        {formatPrice(departure.price)}
                      </span>
                      <a
                        href="#enquire"
                        aria-disabled={departure.status === "sold-out"}
                        className={cn(
                          "inline-flex min-h-10 items-center rounded-full px-5 text-sm font-medium transition-colors",
                          departure.status === "sold-out"
                            ? "pointer-events-none border border-border-subtle text-olive"
                            : "bg-forest text-white hover:bg-emerald",
                        )}
                      >
                        {departure.status === "sold-out"
                          ? "Join waitlist"
                          : "Enquire"}
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>

            {/* Accommodation */}
            <Reveal as="section" id="accommodation" className="scroll-mt-28">
              <p className="eyebrow text-emerald">Where you stay</p>
              <h2 className={`mt-4 ${sectionHeading}`}>Accommodation</h2>
              <ul className="mt-8 grid gap-6 sm:grid-cols-2">
                {tour.accommodation.map((stay) => (
                  <li
                    key={stay.name}
                    className="overflow-hidden rounded-lg bg-white shadow-soft"
                  >
                    <div className="relative aspect-16/10">
                      <Image
                        src={stay.image.src}
                        alt={stay.image.alt}
                        fill
                        sizes="(max-width: 640px) 100vw, 340px"
                        className="object-cover"
                      />
                    </div>
                    <div className="p-6">
                      <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-emerald uppercase">
                        {stay.nights} {stay.nights === 1 ? "night" : "nights"} ·{" "}
                        {stay.location}
                      </p>
                      <h3 className="mt-2 font-display text-lg text-forest">
                        {stay.name}
                      </h3>
                      <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
                        {stay.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>

            {/* Guide */}
            <Reveal as="section" id="guide" className="scroll-mt-28">
              <p className="eyebrow text-emerald">Your guide</p>
              <h2 className={`mt-4 ${sectionHeading}`}>
                Who you will be travelling with
              </h2>
              <div className="mt-8 flex flex-col gap-6 rounded-xl bg-white p-6 shadow-soft sm:flex-row sm:items-start sm:p-8">
                <div className="relative size-28 shrink-0 overflow-hidden rounded-full">
                  <Image
                    src={tour.guide.image.src}
                    alt={tour.guide.image.alt}
                    fill
                    sizes="112px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <h3 className="font-display text-xl text-forest">
                    {tour.guide.name}
                  </h3>
                  <p className="mt-1 text-sm text-emerald">{tour.guide.role}</p>
                  <p className="mt-4 max-w-2xl text-[0.9375rem] leading-relaxed text-muted-foreground">
                    {tour.guide.bio}
                  </p>
                  <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3 text-sm">
                    <div>
                      <dt className="text-xs tracking-[0.14em] text-olive uppercase">
                        Languages
                      </dt>
                      <dd className="mt-1 text-charcoal">
                        {tour.guide.languages.join(", ")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs tracking-[0.14em] text-olive uppercase">
                        Guiding since
                      </dt>
                      <dd className="mt-1 text-charcoal">
                        {new Date().getFullYear() - tour.guide.yearsGuiding}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </Reveal>

            {/* Reviews */}
            <Reveal as="section" id="reviews" className="scroll-mt-28">
              <p className="eyebrow text-emerald">Reviews</p>
              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-4">
                <h2 className={sectionHeading}>
                  What travellers said afterwards
                </h2>
                <Rating value={tour.rating} reviewCount={tour.reviewCount} size="md" />
              </div>

              <ul className="mt-8 space-y-5">
                {tour.reviews.map((review) => (
                  <li
                    key={review.id}
                    className="rounded-xl border border-border-subtle bg-white p-6"
                  >
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="relative size-11 shrink-0 overflow-hidden rounded-full">
                        <Image
                          src={review.avatar.src}
                          alt={review.avatar.alt}
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[0.9375rem] font-medium text-forest">
                          {review.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {review.country} ·{" "}
                          <time dateTime={review.date}>
                            {formatDate(review.date, {
                              month: "long",
                              year: "numeric",
                            })}
                          </time>
                        </p>
                      </div>
                      <Rating value={review.rating} className="sm:ml-auto" />
                    </div>
                    <h3 className="mt-4 font-display text-lg text-forest">
                      {review.title}
                    </h3>
                    <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
                      {review.body}
                    </p>
                  </li>
                ))}
              </ul>
            </Reveal>

            {/* FAQ */}
            <Reveal as="section" id="faqs" className="scroll-mt-28">
              <p className="eyebrow text-emerald">Frequently asked</p>
              <h2 className={`mt-4 mb-8 ${sectionHeading}`}>
                Questions about this tour
              </h2>
              <FAQAccordion items={tour.faqs} />
            </Reveal>

            {/* Enquiry form */}
            <Reveal as="section" id="enquire" className="scroll-mt-28">
              <div className="rounded-xl bg-white p-6 shadow-soft sm:p-8">
                <p className="eyebrow text-emerald">Booking enquiry</p>
                <h2 className={`mt-4 ${sectionHeading}`}>
                  Ask about {tour.title}
                </h2>
                <p className="mt-3 max-w-2xl text-[0.9375rem] text-muted-foreground">
                  Nothing is charged and no place is held until you have seen
                  the full itinerary and are happy with it.
                </p>
                <div className="mt-8">
                  <BookingWizard
                    packageId={tour.id ?? ""}
                    packageTitle={tour.title}
                    currency="USD"
                    durationDays={tour.durationDays}
                    minimumPeople={tour.groupSize.min}
                    maximumPeople={tour.groupSize.max}
                    departures={openDepartures.map((departure) => ({
                      id: departure.id,
                      startDate: departure.date,
                      endDate: departure.date,
                      remaining: departure.spotsLeft ?? 0,
                      status:
                        departure.status === "sold-out" ? "sold_out" : departure.status,
                      price: departure.price,
                    }))}
                  />
                </div>
              </div>
            </Reveal>
          </div>

          {/* Sticky booking summary */}
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="on-dark rounded-xl bg-forest p-7 text-white shadow-panel">
              <p className="eyebrow text-sand">Booking summary</p>
              <p className="mt-3 font-display text-2xl leading-tight">
                {tour.title}
              </p>

              <dl className="mt-6 space-y-3 border-y border-white/12 py-5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-white/60">Price from</dt>
                  <dd className="font-display text-xl">
                    {formatPrice(tour.price)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-white/60">Duration</dt>
                  <dd>
                    {tour.durationDays} days / {tour.durationNights} nights
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-white/60">Group size</dt>
                  <dd>
                    {tour.groupSize.min}–{tour.groupSize.max} travellers
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-white/60">Difficulty</dt>
                  <dd>{tour.difficulty}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-white/60">Next departure</dt>
                  <dd>
                    {openDepartures[0]
                      ? formatShortDate(openDepartures[0].date)
                      : "On request"}
                  </dd>
                </div>
              </dl>

              <ul className="mt-5 space-y-2">
                {tour.benefits.slice(0, 4).map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-center gap-2.5 text-sm text-white/80"
                  >
                    <Check className="size-3.5 shrink-0 text-sand" aria-hidden="true" />
                    {benefit}
                  </li>
                ))}
              </ul>

              <a
                href="#enquire"
                className="mt-7 inline-flex min-h-13 w-full items-center justify-center rounded-full bg-coral px-8 text-base font-medium text-charcoal transition-colors hover:bg-coral-600 hover:text-white"
              >
                Book This Experience
              </a>
              <Link
                href="/contact"
                className="mt-3 inline-flex min-h-13 w-full items-center justify-center rounded-full border border-white/45 bg-white/12 px-8 text-base font-medium text-white transition-colors hover:bg-white/22"
              >
                Talk to a Travel Expert
              </Link>

              {destination ? (
                <Link
                  href={`/destinations/${destination.slug}`}
                  className="mt-5 block text-center text-sm text-sand underline underline-offset-4 hover:text-white"
                >
                  Read the {destination.name} destination guide
                </Link>
              ) : null}
            </div>
          </aside>
        </div>
      </div>

      <section className="section-y bg-ivory-dark/45">
        <div className="container-page">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow text-emerald">Keep looking</p>
              <h2 className={`mt-3 ${sectionHeading}`}>Other journeys</h2>
            </div>
            <Link
              href="/tours"
              className="text-[0.9375rem] font-medium text-forest transition-colors hover:text-emerald"
            >
              All tours
            </Link>
          </div>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {otherTours.map((item) => (
              <li key={item.slug}>
                <TourCard tour={item} className="h-full" />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
