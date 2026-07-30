"use client";

import { Heart, Trash2 } from "lucide-react";

import { DestinationCard } from "@/components/destinations/destination-card";
import { CardGridSkeleton, EmptyState } from "@/components/shared/states";
import { TourCard } from "@/components/tours/tour-card";
import { useSavedTrips } from "@/hooks/use-saved-trips";
import { pluralise } from "@/lib/utils";
import type { Destination, Tour } from "@/types";

interface SavedTripsClientProps {
  /** The live catalogue, loaded by the Server Component above. */
  destinations: Destination[];
  tours: Tour[];
  /** Slugs saved against the signed-in account, if there is one. */
  accountSaved: { packages: string[]; destinations: string[] };
}

/**
 * The shortlist.
 *
 * Two sources are merged: this device's localStorage (so a signed-out visitor
 * keeps their picks) and the signed-in account's saved rows (so they follow
 * the person between devices). Signing in syncs the former into the latter —
 * see `syncSavedTrips` — after which the two agree.
 */
export function SavedTripsClient({
  destinations,
  tours,
  accountSaved,
}: SavedTripsClientProps) {
  const { items, hydrated, clear } = useSavedTrips();

  if (!hydrated) {
    return <CardGridSkeleton count={3} />;
  }

  const savedDestinationSlugs = new Set([
    ...accountSaved.destinations,
    ...items.filter((item) => item.type === "destination").map((item) => item.id),
  ]);

  const savedTourSlugs = new Set([
    ...accountSaved.packages,
    ...items.filter((item) => item.type === "tour").map((item) => item.id),
  ]);

  const savedDestinations = destinations.filter((destination) =>
    savedDestinationSlugs.has(destination.slug),
  );
  const savedTours = tours.filter((tour) => savedTourSlugs.has(tour.slug));

  const total = savedDestinations.length + savedTours.length;
  const hasAccountSaves =
    accountSaved.destinations.length > 0 || accountSaved.packages.length > 0;

  if (total === 0) {
    return (
      <EmptyState
        icon={<Heart className="size-6" aria-hidden="true" />}
        title="Nothing saved yet"
        description="Tap the heart on any destination or tour and it will be waiting here. Sign in and your shortlist follows you between devices."
        action={{ label: "Browse destinations", href: "/destinations" }}
      />
    );
  }

  return (
    <div className="space-y-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {total} saved {pluralise(total, "item")}
          {hasAccountSaves
            ? " — synced to your account."
            : " — stored on this device only."}
        </p>
        <button
          type="button"
          onClick={clear}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border-subtle px-5 text-sm font-medium text-charcoal transition-colors hover:border-coral-600 hover:text-coral-600"
        >
          <Trash2 className="size-4" aria-hidden="true" />
          Clear this device
        </button>
      </div>

      {savedDestinations.length > 0 ? (
        <section>
          <h2 className="font-display text-2xl text-forest">
            Saved destinations
          </h2>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {savedDestinations.map((destination) => (
              <li key={destination.slug}>
                <DestinationCard destination={destination} className="h-full" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {savedTours.length > 0 ? (
        <section>
          <h2 className="font-display text-2xl text-forest">Saved tours</h2>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {savedTours.map((tour) => (
              <li key={tour.slug}>
                <TourCard tour={tour} className="h-full" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
