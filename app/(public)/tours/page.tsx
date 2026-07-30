import type { Metadata } from "next";

import { JsonLd } from "@/components/shared/json-ld";
import { PageHero } from "@/components/shared/page-hero";
import { TourBrowser } from "@/components/tours/tour-browser";
import { getDestinationOptions } from "@/lib/data/destinations";
import { getAllPackages } from "@/lib/data/packages";
import { absoluteUrl, breadcrumbSchema, buildMetadata } from "@/lib/seo";
import { photo } from "@/lib/utils";

export const metadata: Metadata = buildMetadata({
  title: "Tours",
  description:
    "Small-group and private tours across eight destinations — walking weeks in the Alps, island journeys in Indonesia and Greece, and cultural routes through Japan and Peru.",
  path: "/tours",
  image: photo("1551632811-561732d1e306", 1200),
  imageAlt: "Two trekkers following a mountain path towards jagged peaks",
});

const crumbs = [
  { name: "Home", href: "/" },
  { name: "Tours", href: "/tours" },
];

interface PageProps {
  searchParams: Promise<{ destination?: string; theme?: string }>;
}

export const revalidate = 300;

export default async function ToursPage({ searchParams }: PageProps) {
  const { destination = "", theme = "" } = await searchParams;

  const [tours, destinationOptions] = await Promise.all([
    getAllPackages(),
    getDestinationOptions(),
  ]);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema(crumbs),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Wanderly tours",
            numberOfItems: tours.length,
            itemListElement: tours.map((tour, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: tour.title,
              url: absoluteUrl(`/tours/${tour.slug}`),
            })),
          },
        ]}
      />

      <PageHero
        eyebrow="Tours"
        title="Journeys with a shape to them"
        description="Small groups, local guides and itineraries that stay put long enough to be worth the flight. Every tour can also run privately on your own dates."
        image={{
          src: photo("1551632811-561732d1e306", 2400),
          alt: "Two trekkers with backpacks following a mountain trail towards jagged snow-covered peaks",
        }}
        crumbs={crumbs}
      />

      <section className="section-screen">
        <div className="container-page flex min-h-0 w-full flex-1 flex-col">
          <TourBrowser
            tours={tours}
            destinations={destinationOptions}
            initialDestination={destination}
            initialTheme={theme}
            fitToScreen
          />
        </div>
      </section>
    </>
  );
}
