import type { Metadata } from "next";

import { FilterableDestinations } from "@/components/destinations/destination-filters";
import { JsonLd } from "@/components/shared/json-ld";
import { PageHero } from "@/components/shared/page-hero";
import { SectionHeading } from "@/components/shared/section-heading";
import { getDestinations } from "@/lib/data/destinations";
import { absoluteUrl, breadcrumbSchema, buildMetadata } from "@/lib/seo";
import { photo } from "@/lib/utils";

// Destinations are edited in the dashboard, so the listing revalidates rather
// than being frozen at build time. Publishing a destination also calls
// revalidatePath("/destinations"), so a change is live immediately.
export const revalidate = 300;

export const metadata: Metadata = buildMetadata({
  title: "Destinations",
  description:
    "Browse every Wanderly destination — from Aegean islands and Alpine valleys to Japanese cities and the Indian Ocean coast, with the best time to visit and prices from.",
  path: "/destinations",
  image: photo("1570077188670-e3a8d69ac5ff", 1200),
  imageAlt: "Oia village above the Santorini caldera at dusk",
});

const crumbs = [
  { name: "Home", href: "/" },
  { name: "Destinations", href: "/destinations" },
];

export default async function DestinationsPage() {
  const destinations = await getDestinations();

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema(crumbs),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Wanderly destinations",
            numberOfItems: destinations.length,
            itemListElement: destinations.map((destination, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: `${destination.name}, ${destination.country}`,
              url: absoluteUrl(`/destinations/${destination.slug}`),
            })),
          },
        ]}
      />

      <PageHero
        eyebrow="Destinations"
        title="Places chosen for what they are like to be in"
        description="Every destination here has been walked, eaten in and slept in by someone on our team. These are the ones we send people back to."
        image={{
          src: photo("1519677100203-a0e668c92439", 2200),
          alt: "Charles Bridge and the red rooftops of Prague at sunset",
        }}
        crumbs={crumbs}
      />

      <section className="section-screen">
        <div className="container-page flex min-h-0 w-full flex-1 flex-col">
          <SectionHeading
            eyebrow={`${destinations.length} destinations`}
            title="Find the one that fits"
            description="Filter by the kind of trip you have in mind — or browse the lot and let something catch you."
            size="compact"
            className="mb-6"
          />
          <FilterableDestinations
            destinations={destinations}
            variant="screen"
            screenColumns={4}
            showCount
            className="section-fill"
          />
        </div>
      </section>
    </>
  );
}
