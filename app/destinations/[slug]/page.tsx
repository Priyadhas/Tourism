import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  CalendarRange,
  Clock,
  Coins,
  Languages,
  Lightbulb,
  MapPin,
  Sun,
  Utensils,
} from "lucide-react";

import { DestinationCard } from "@/components/destinations/destination-card";
import { EnquiryButton } from "@/components/forms/enquiry-button";
import { FAQAccordion } from "@/components/shared/faq-accordion";
import { FavouriteButton } from "@/components/shared/favourite-button";
import { JsonLd } from "@/components/shared/json-ld";
import { MapPlaceholder } from "@/components/shared/map-placeholder";
import { PageHero } from "@/components/shared/page-hero";
import { PhotoGrid } from "@/components/shared/photo-grid";
import { Rating } from "@/components/shared/rating";
import { Reveal } from "@/components/shared/reveal";
import { TourCard } from "@/components/tours/tour-card";
import { ButtonLink } from "@/components/ui/button";
import {
  getDestinationBySlug,
  getDestinationSlugs,
  getRelatedDestinations,
} from "@/lib/data/destinations";
import { getPackagesByDestination } from "@/lib/data/packages";
import {
  absoluteUrl,
  breadcrumbSchema,
  buildMetadata,
  faqSchema,
} from "@/lib/seo";
import { formatPrice } from "@/lib/utils";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Pre-render the published destinations at build time, then revalidate.
 * A destination added in the dashboard is served on demand and cached from
 * then on, so new content does not need a redeploy.
 */
export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  const slugs = await getDestinationSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const destination = await getDestinationBySlug(slug);

  if (!destination) {
    return buildMetadata({
      title: "Destination not found",
      description: "This destination could not be found.",
      path: `/destinations/${slug}`,
      noIndex: true,
    });
  }

  return buildMetadata({
    title: `${destination.name}, ${destination.country}`,
    description: `${destination.shortDescription} Best time to visit: ${destination.bestTimeToVisit.window}. Trips from ${formatPrice(destination.priceFrom)} per person.`,
    path: `/destinations/${destination.slug}`,
    image: destination.heroImage.src,
    imageAlt: destination.heroImage.alt,
  });
}

const sectionHeading = "font-display text-[clamp(1.5rem,1.2rem+1.2vw,2.25rem)] leading-tight text-forest";

export default async function DestinationPage({ params }: PageProps) {
  const { slug } = await params;
  const destination = await getDestinationBySlug(slug);

  if (!destination) notFound();

  const [tours, related] = await Promise.all([
    getPackagesByDestination(destination.slug),
    getRelatedDestinations(destination),
  ]);
  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Destinations", href: "/destinations" },
    { name: destination.name, href: `/destinations/${destination.slug}` },
  ];

  const quickFacts = [
    {
      label: "Best time to visit",
      value: destination.bestTimeToVisit.window,
      icon: CalendarRange,
    },
    { label: "Language", value: destination.language, icon: Languages },
    { label: "Currency", value: destination.currency, icon: Coins },
    {
      label: "Recommended stay",
      value: destination.recommendedDuration,
      icon: Clock,
    },
  ];

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema(crumbs),
          {
            "@context": "https://schema.org",
            "@type": "TouristDestination",
            name: `${destination.name}, ${destination.country}`,
            description: destination.shortDescription,
            url: absoluteUrl(`/destinations/${destination.slug}`),
            image: destination.heroImage.src,
            touristType: destination.categories,
            geo: {
              "@type": "GeoCoordinates",
              latitude: destination.coordinates.lat,
              longitude: destination.coordinates.lng,
            },
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: destination.rating,
              reviewCount: destination.reviewCount,
              bestRating: 5,
            },
            includesAttraction: destination.attractions.map((attraction) => ({
              "@type": "TouristAttraction",
              name: attraction.name,
              description: attraction.description,
            })),
          },
          faqSchema(destination.faqs),
        ]}
      />

      <PageHero
        eyebrow={`${destination.continent} · ${destination.region}`}
        title={destination.name}
        description={destination.tagline}
        image={destination.heroImage}
        crumbs={crumbs}
        size="tall"
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <span className="inline-flex items-center gap-2 text-[0.9375rem] text-white/85">
            <MapPin className="size-4 text-sand" aria-hidden="true" />
            {destination.country}
          </span>
          <Rating
            value={destination.rating}
            reviewCount={destination.reviewCount}
            tone="light"
          />
          <span className="text-[0.9375rem] text-white/85">
            Trips from{" "}
            <span className="font-display text-xl text-white">
              {formatPrice(destination.priceFrom)}
            </span>
          </span>
          <FavouriteButton
            id={destination.slug}
            type="destination"
            label={`${destination.name}, ${destination.country}`}
            variant="overlay"
          />
        </div>
      </PageHero>

      <div className="container-page section-y">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
          <div className="min-w-0 space-y-16 lg:space-y-20">
            {/* Overview */}
            <Reveal as="section">
              <p className="eyebrow text-emerald">Overview</p>
              <h2 className={`mt-4 ${sectionHeading}`}>
                {destination.name} in short
              </h2>
              <div className="mt-6 space-y-4">
                {destination.overview.map((paragraph) => (
                  <p
                    key={paragraph.slice(0, 40)}
                    className="max-w-2xl text-[1.0625rem] leading-relaxed text-muted-foreground"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>

              <dl className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2">
                {quickFacts.map((fact) => (
                  <div key={fact.label} className="flex gap-4">
                    <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-ivory-dark text-emerald">
                      <fact.icon className="size-4.5" aria-hidden="true" />
                    </span>
                    <span>
                      <dt className="text-xs tracking-[0.14em] text-olive uppercase">
                        {fact.label}
                      </dt>
                      <dd className="mt-1 text-[0.9375rem] text-charcoal">
                        {fact.value}
                      </dd>
                    </span>
                  </div>
                ))}
              </dl>
            </Reveal>

            {/* Weather + best time */}
            <Reveal as="section" id="weather" className="scroll-mt-28">
              <p className="eyebrow text-emerald">When to go</p>
              <h2 className={`mt-4 ${sectionHeading}`}>Weather through the year</h2>
              <p className="mt-4 max-w-2xl text-[0.9375rem] leading-relaxed text-muted-foreground">
                {destination.bestTimeToVisit.detail}
              </p>

              <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {destination.weather.map((period) => (
                  <li
                    key={period.months}
                    className="rounded-lg border border-border-subtle bg-white p-5"
                  >
                    <p className="text-xs font-semibold tracking-[0.14em] text-emerald uppercase">
                      {period.months}
                    </p>
                    <p className="mt-3 flex items-center gap-2 font-display text-lg text-forest">
                      <Sun className="size-4 text-coral" aria-hidden="true" />
                      {period.temperature}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {period.summary}
                    </p>
                  </li>
                ))}
              </ul>
            </Reveal>

            {/* Attractions */}
            <Reveal as="section" id="attractions" className="scroll-mt-28">
              <p className="eyebrow text-emerald">Top attractions</p>
              <h2 className={`mt-4 ${sectionHeading}`}>
                What you came here to see
              </h2>
              <ul className="mt-8 divide-y divide-border-subtle border-y border-border-subtle">
                {destination.attractions.map((attraction, index) => (
                  <li key={attraction.name} className="flex gap-6 py-6">
                    <span className="font-display text-2xl text-sand tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3 className="font-display text-xl text-forest">
                        {attraction.name}
                      </h3>
                      <p className="mt-2 max-w-2xl text-[0.9375rem] leading-relaxed text-muted-foreground">
                        {attraction.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>

            {/* Things to do */}
            <Reveal as="section" id="things-to-do" className="scroll-mt-28">
              <p className="eyebrow text-emerald">Things to do</p>
              <h2 className={`mt-4 ${sectionHeading}`}>
                How to fill the days
              </h2>
              <ul className="mt-8 grid gap-5 sm:grid-cols-2">
                {destination.thingsToDo.map((thing) => (
                  <li
                    key={thing.title}
                    className="rounded-lg bg-white p-6 shadow-soft"
                  >
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-ivory-dark px-3 py-1 text-[0.6875rem] font-semibold tracking-[0.12em] text-emerald uppercase">
                      <Clock className="size-3" aria-hidden="true" />
                      {thing.duration}
                    </span>
                    <h3 className="mt-4 font-display text-lg text-forest">
                      {thing.title}
                    </h3>
                    <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
                      {thing.description}
                    </p>
                  </li>
                ))}
              </ul>
            </Reveal>

            {/* Available tours */}
            {tours.length > 0 ? (
              <Reveal as="section" id="tours" className="scroll-mt-28">
                <p className="eyebrow text-emerald">Available tours</p>
                <h2 className={`mt-4 ${sectionHeading}`}>
                  Trips that go there
                </h2>
                <ul className="mt-8 space-y-6">
                  {tours.map((tour) => (
                    <li key={tour.slug}>
                      <TourCard tour={tour} layout="horizontal" />
                    </li>
                  ))}
                </ul>
                <ButtonLink
                  href={`/tours?destination=${destination.slug}`}
                  variant="outline"
                  size="md"
                  className="mt-8"
                >
                  See all tours in {destination.country}
                </ButtonLink>
              </Reveal>
            ) : null}

            {/* Where to stay */}
            <Reveal as="section" id="stay" className="scroll-mt-28">
              <p className="eyebrow text-emerald">Where to stay</p>
              <h2 className={`mt-4 ${sectionHeading}`}>
                Neighbourhoods and properties we use
              </h2>
              <ul className="mt-8 grid gap-6 sm:grid-cols-2">
                {destination.stays.map((stay) => (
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
                        {stay.style}
                      </p>
                      <h3 className="mt-2 font-display text-lg text-forest">
                        {stay.name}
                      </h3>
                      <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
                        {stay.description}
                      </p>
                      <p className="mt-4 text-sm text-charcoal">
                        From{" "}
                        <span className="font-display text-lg text-forest">
                          {formatPrice(stay.priceFrom)}
                        </span>{" "}
                        per night
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>

            {/* Food */}
            <Reveal as="section" id="food" className="scroll-mt-28">
              <p className="eyebrow text-emerald">Local food guide</p>
              <h2 className={`mt-4 ${sectionHeading}`}>What to eat, and where</h2>
              <ul className="mt-8 space-y-5">
                {destination.food.map((dish) => (
                  <li
                    key={dish.name}
                    className="flex gap-5 rounded-lg border border-border-subtle bg-white p-6"
                  >
                    <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-coral-100 text-coral-600">
                      <Utensils className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-lg text-forest">
                        {dish.name}
                      </h3>
                      <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted-foreground">
                        {dish.description}
                      </p>
                      <p className="mt-2 text-sm text-emerald">
                        Where to try: {dish.whereToTry}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>

            {/* Map + tips */}
            <Reveal as="section" id="map" className="scroll-mt-28">
              <div className="grid gap-8 lg:grid-cols-2">
                <div>
                  <p className="eyebrow text-emerald">Where it is</p>
                  <h2 className={`mt-4 ${sectionHeading}`}>On the map</h2>
                  <MapPlaceholder
                    name={`${destination.name}, ${destination.country}`}
                    coordinates={destination.coordinates}
                    className="mt-6"
                  />
                </div>
                <div>
                  <p className="eyebrow text-emerald">Travel tips</p>
                  <h2 className={`mt-4 ${sectionHeading}`}>
                    Worth knowing before you go
                  </h2>
                  <ul className="mt-6 space-y-4">
                    {destination.travelTips.map((tip) => (
                      <li key={tip} className="flex gap-3">
                        <Lightbulb
                          className="mt-0.5 size-4.5 shrink-0 text-coral"
                          aria-hidden="true"
                        />
                        <span className="text-[0.9375rem] leading-relaxed text-muted-foreground">
                          {tip}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Reveal>

            {/* Gallery */}
            <Reveal as="section" id="gallery" className="scroll-mt-28">
              <p className="eyebrow text-emerald">Photo gallery</p>
              <h2 className={`mt-4 mb-8 ${sectionHeading}`}>
                {destination.name} in pictures
              </h2>
              <PhotoGrid images={destination.gallery} />
            </Reveal>

            {/* FAQs */}
            <Reveal as="section" id="faqs" className="scroll-mt-28">
              <p className="eyebrow text-emerald">Frequently asked</p>
              <h2 className={`mt-4 mb-8 ${sectionHeading}`}>
                Questions we get about {destination.name}
              </h2>
              <FAQAccordion items={destination.faqs} />
            </Reveal>
          </div>

          {/* Sticky enquiry panel */}
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-xl bg-forest p-7 text-white shadow-panel on-dark">
              <p className="eyebrow text-sand">Plan this trip</p>
              <p className="mt-3 font-display text-2xl leading-tight">
                Talk to a {destination.name} specialist
              </p>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                Tell us roughly when and for how long. You will get an outline
                itinerary and a price within one working day — no deposit, no
                obligation.
              </p>

              <dl className="mt-6 space-y-3 border-y border-white/12 py-5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-white/60">Trips from</dt>
                  <dd className="font-display text-lg">
                    {formatPrice(destination.priceFrom)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-white/60">Recommended</dt>
                  <dd>{destination.recommendedDuration}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-white/60">Best months</dt>
                  <dd className="text-right">
                    {destination.bestTimeToVisit.window}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 space-y-3">
                <EnquiryButton
                  subject={`${destination.name}, ${destination.country}`}
                  destinationId={destination.id}
                  source="destination-page"
                  className="w-full"
                >
                  Book This Experience
                </EnquiryButton>
                <ButtonLink
                  href="/contact"
                  variant="light"
                  size="lg"
                  className="w-full"
                >
                  Talk to a Travel Expert
                </ButtonLink>
              </div>
            </div>

            <nav
              aria-label="On this page"
              className="mt-6 hidden rounded-xl border border-border-subtle bg-white p-6 lg:block"
            >
              <p className="eyebrow text-olive">On this page</p>
              <ul className="mt-4 space-y-2.5 text-sm">
                {[
                  ["Weather", "#weather"],
                  ["Top attractions", "#attractions"],
                  ["Things to do", "#things-to-do"],
                  ["Available tours", "#tours"],
                  ["Where to stay", "#stay"],
                  ["Local food", "#food"],
                  ["Travel tips", "#map"],
                  ["Gallery", "#gallery"],
                  ["FAQs", "#faqs"],
                ].map(([label, href]) => (
                  <li key={href}>
                    <a
                      href={href}
                      className="text-muted-foreground transition-colors hover:text-emerald"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        </div>
      </div>

      {/* Related destinations */}
      {related.length > 0 ? (
        <section className="section-y bg-ivory-dark/45">
          <div className="container-page">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="eyebrow text-emerald">You might also like</p>
                <h2 className={`mt-3 ${sectionHeading}`}>
                  Related destinations
                </h2>
              </div>
              <Link
                href="/destinations"
                className="text-[0.9375rem] font-medium text-forest transition-colors hover:text-emerald"
              >
                All destinations
              </Link>
            </div>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <li key={item.slug}>
                  <DestinationCard destination={item} className="h-full" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </>
  );
}
