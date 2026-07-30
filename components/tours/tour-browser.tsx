"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";

import { EmptyState } from "@/components/shared/states";
import { Reveal } from "@/components/shared/reveal";
import { TourCard } from "@/components/tours/tour-card";
import { Field, Select } from "@/components/ui/field";
import { experiences } from "@/data/experiences";
import { tourDifficulties } from "@/data/tours";
import { cn, pluralise } from "@/lib/utils";
import type { SortOption, Tour } from "@/types";

interface TourBrowserProps {
  tours: Tour[];
  /**
   * Destination options for the filter. Passed in from the Server Component
   * that already loaded the catalogue, so this Client Component never needs a
   * database round trip of its own.
   */
  destinations: { slug: string; name: string; country: string }[];
  initialDestination?: string;
  initialTheme?: string;
  /** Fit the browser to the height of a full-screen section. */
  fitToScreen?: boolean;
}

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "recommended", label: "Recommended" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Highest rated" },
  { value: "duration", label: "Duration: shortest first" },
];

export function TourBrowser({
  tours,
  destinations,
  initialDestination = "",
  initialTheme = "",
  fitToScreen = false,
}: TourBrowserProps) {
  const [destination, setDestination] = useState(initialDestination);
  const [theme, setTheme] = useState(initialTheme);
  const [difficulty, setDifficulty] = useState("");
  const [duration, setDuration] = useState("");
  const [sort, setSort] = useState<SortOption>("recommended");

  const filtered = useMemo(() => {
    const result = tours.filter((tour) => {
      if (destination && tour.destinationSlug !== destination) return false;
      if (theme && !tour.themes.includes(theme)) return false;
      if (difficulty && tour.difficulty !== difficulty) return false;
      if (duration === "short" && tour.durationDays > 5) return false;
      if (duration === "medium" && (tour.durationDays < 6 || tour.durationDays > 8))
        return false;
      if (duration === "long" && tour.durationDays < 9) return false;
      return true;
    });

    switch (sort) {
      case "price-asc":
        return [...result].sort((a, b) => a.price - b.price);
      case "price-desc":
        return [...result].sort((a, b) => b.price - a.price);
      case "rating":
        return [...result].sort((a, b) => b.rating - a.rating);
      case "duration":
        return [...result].sort((a, b) => a.durationDays - b.durationDays);
      default:
        return [...result].sort(
          (a, b) => Number(b.featured) - Number(a.featured) || b.rating - a.rating,
        );
    }
  }, [tours, destination, theme, difficulty, duration, sort]);

  const hasFilters = Boolean(destination || theme || difficulty || duration);

  function reset() {
    setDestination("");
    setTheme("");
    setDifficulty("");
    setDuration("");
    setSort("recommended");
  }

  return (
    <div className={cn(fitToScreen && "section-fill flex min-h-0 flex-col")}>
      <div
        className={cn(
          "shrink-0 rounded-xl bg-white shadow-soft",
          fitToScreen ? "p-5" : "p-5 sm:p-6",
        )}
      >
        <div className="mb-3 flex items-center gap-2 text-[0.8125rem] font-medium text-forest">
          <SlidersHorizontal className="size-4 text-emerald" aria-hidden="true" />
          Refine
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Destination" htmlFor="filter-destination">
            <Select
              id="filter-destination"
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
            >
              <option value="">All destinations</option>
              {destinations.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.name}, {item.country}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Experience" htmlFor="filter-theme">
            <Select
              id="filter-theme"
              value={theme}
              onChange={(event) => setTheme(event.target.value)}
            >
              <option value="">All experiences</option>
              {experiences.map((experience) => (
                <option key={experience.slug} value={experience.slug}>
                  {experience.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Difficulty" htmlFor="filter-difficulty">
            <Select
              id="filter-difficulty"
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value)}
            >
              <option value="">Any</option>
              {tourDifficulties.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Duration" htmlFor="filter-duration">
            <Select
              id="filter-duration"
              value={duration}
              onChange={(event) => setDuration(event.target.value)}
            >
              <option value="">Any length</option>
              <option value="short">Up to 5 days</option>
              <option value="medium">6 – 8 days</option>
              <option value="long">9 days or more</option>
            </Select>
          </Field>

          <Field label="Sort by" htmlFor="filter-sort">
            <Select
              id="filter-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortOption)}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {hasFilters ? (
          <button
            type="button"
            onClick={reset}
            className="mt-4 text-sm font-medium text-emerald underline underline-offset-4"
          >
            Clear all filters
          </button>
        ) : null}
      </div>

      <p
        aria-live="polite"
        className={cn(
          "text-sm text-muted-foreground",
          fitToScreen ? "mt-5 mb-4 shrink-0" : "mt-8 mb-6",
        )}
      >
        {filtered.length} {pluralise(filtered.length, "tour")} available
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          title="No tours match those filters"
          description="Nothing in our current collection fits that combination. Widen a filter, or tell us what you had in mind and we will build it."
          onReset={
            <button
              type="button"
              onClick={reset}
              className="min-h-11 rounded-full border border-forest/25 px-6 text-[0.9375rem] font-medium text-forest transition-colors hover:border-forest/60 hover:bg-forest/5"
            >
              Clear filters
            </button>
          }
        />
      ) : fitToScreen ? (
        <ul className="section-fill grid grid-cols-1 gap-4 sm:grid-cols-2 lg:auto-rows-[minmax(0,1fr)] lg:grid-cols-4">
          {filtered.map((tour, index) => (
            <Reveal
              as="li"
              key={tour.slug}
              delay={(index % 4) * 0.05}
              className="min-w-0 lg:h-full"
            >
              <TourCard
                tour={tour}
                layout="fill"
                priority={index < 4}
                className="h-full lg:max-h-[44svh]"
              />
            </Reveal>
          ))}
        </ul>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tour, index) => (
            <Reveal as="li" key={tour.slug} delay={(index % 3) * 0.06}>
              <TourCard tour={tour} priority={index < 3} className="h-full" />
            </Reveal>
          ))}
        </ul>
      )}
    </div>
  );
}
