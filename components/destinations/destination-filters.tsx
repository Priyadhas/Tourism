"use client";

import { useMemo, useState } from "react";

import { DestinationGrid } from "@/components/destinations/destination-grid";
import { destinationCategories } from "@/data/destinations";
import { cn, pluralise } from "@/lib/utils";
import type { Destination, DestinationCategory } from "@/types";

type Filter = DestinationCategory | "all";

interface FilterableDestinationsProps {
  destinations: Destination[];
  variant?: "editorial" | "uniform" | "screen";
  screenColumns?: 3 | 4;
  showCount?: boolean;
  className?: string;
}

export function FilterableDestinations({
  destinations,
  variant = "editorial",
  screenColumns = 3,
  showCount = false,
  className,
}: FilterableDestinationsProps) {
  const [active, setActive] = useState<Filter>("all");

  const filtered = useMemo(
    () =>
      active === "all"
        ? destinations
        : destinations.filter((destination) =>
            destination.categories.includes(active),
          ),
    [active, destinations],
  );

  const screen = variant === "screen";

  return (
    <div className={cn(screen && "flex min-h-0 flex-col", className)}>
      <div
        className={cn(
          "no-scrollbar -mx-5 overflow-x-auto px-5 md:mx-0 md:px-0",
          screen ? "mb-5" : "mb-8",
        )}
      >
        <div
          role="tablist"
          aria-label="Filter destinations by type"
          className="flex w-max items-center gap-2 md:w-auto md:flex-wrap"
        >
          {destinationCategories.map((category) => {
            const isActive = active === category.value;

            return (
              <button
                key={category.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActive(category.value)}
                className={cn(
                  "min-h-10 rounded-full border px-5 text-[0.9375rem] transition-[background-color,border-color,color] duration-300",
                  isActive
                    ? "border-forest bg-forest text-white"
                    : "border-border-subtle bg-white text-charcoal hover:border-forest/45 hover:text-forest",
                )}
              >
                {category.label}
              </button>
            );
          })}
        </div>
      </div>

      {showCount ? (
        <p aria-live="polite" className={cn("text-sm text-muted-foreground", screen ? "mb-4" : "mb-6")}>
          Showing {filtered.length}{" "}
          {pluralise(filtered.length, "destination")}
          {active !== "all" ? ` in ${active}` : ""}
        </p>
      ) : null}

      <DestinationGrid
        destinations={filtered}
        variant={variant}
        screenColumns={screenColumns}
        className={screen ? "min-h-0 flex-1" : undefined}
        emptyAction={
          <button
            type="button"
            onClick={() => setActive("all")}
            className="min-h-11 rounded-full border border-forest/25 px-6 text-[0.9375rem] font-medium text-forest transition-colors hover:border-forest/60 hover:bg-forest/5"
          >
            Clear filters
          </button>
        }
      />
    </div>
  );
}
