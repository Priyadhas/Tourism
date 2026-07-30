import type { Metadata } from "next";

import { JsonLd } from "@/components/shared/json-ld";
import { PageHero } from "@/components/shared/page-hero";
import { getDestinations } from "@/lib/data/destinations";
import { getAllPackages } from "@/lib/data/packages";
import { getSavedSlugs } from "@/actions/saved-trips";
import { breadcrumbSchema, buildMetadata } from "@/lib/seo";
import { photo } from "@/lib/utils";

import { SavedTripsClient } from "./saved-trips-client";

export const metadata: Metadata = buildMetadata({
  title: "Saved trips",
  description:
    "Every destination and tour you have saved, kept on this device. Come back to them when you are ready to plan.",
  path: "/saved-trips",
  noIndex: true,
});

const crumbs = [
  { name: "Home", href: "/" },
  { name: "Saved trips", href: "/saved-trips" },
];

export const revalidate = 300;

export default async function SavedTripsPage() {
  // The catalogue is loaded here, in a Server Component, so the shortlist
  // component stays a thin client-side view over localStorage plus whatever
  // the signed-in account has saved.
  const [destinations, tours, savedOnAccount] = await Promise.all([
    getDestinations(),
    getAllPackages(),
    getSavedSlugs(),
  ]);

  return (
    <>
      <JsonLd data={breadcrumbSchema(crumbs)} />

      <PageHero
        eyebrow="Your shortlist"
        title="Saved trips"
        description="Everything you have hearted, in one place. Saved trips live on this device, so there is nothing to sign in to."
        image={{
          src: photo("1533158307587-828f0a76ef46", 2000),
          alt: "A scattered pile of printed travel photographs on a table",
        }}
        crumbs={crumbs}
      />

      <section className="section-y">
        <div className="container-page">
          <SavedTripsClient
            destinations={destinations}
            tours={tours}
            accountSaved={savedOnAccount}
          />
        </div>
      </section>
    </>
  );
}
