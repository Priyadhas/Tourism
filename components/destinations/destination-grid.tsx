import { DestinationCard } from "@/components/destinations/destination-card";
import { EmptyState } from "@/components/shared/states";
import { Reveal } from "@/components/shared/reveal";
import { cn } from "@/lib/utils";
import type { Destination } from "@/types";

/**
 * Editorial rhythm: a repeating 4 / 2 / 2 / 4 / 3 / 3 pattern across six
 * columns, so no two rows read the same way.
 */
const SPANS = [
  "lg:col-span-4",
  "lg:col-span-2",
  "lg:col-span-2",
  "lg:col-span-4",
  "lg:col-span-3",
  "lg:col-span-3",
];

const FEATURE_INDEXES = new Set([0, 3]);

interface DestinationGridProps {
  destinations: Destination[];
  /**
   * `editorial` varies card sizes, `uniform` is an even three-column grid,
   * and `screen` fills the height of a full-viewport section.
   */
  variant?: "editorial" | "uniform" | "screen";
  /** Columns used by the `screen` variant from `lg` up. */
  screenColumns?: 3 | 4;
  className?: string;
  emptyAction?: React.ReactNode;
}

export function DestinationGrid({
  destinations,
  variant = "editorial",
  screenColumns = 3,
  className,
  emptyAction,
}: DestinationGridProps) {
  if (destinations.length === 0) {
    return (
      <EmptyState
        title="No destinations match those filters"
        description="Try widening your search — or tell us the kind of trip you have in mind and we will suggest somewhere that fits."
        action={emptyAction ? undefined : { label: "Talk to a travel expert", href: "/contact" }}
        onReset={emptyAction}
      />
    );
  }

  if (variant === "screen") {
    return (
      <ul
        className={cn(
          "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:auto-rows-[minmax(0,1fr)]",
          screenColumns === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3",
          className,
        )}
      >
        {destinations.map((destination, index) => (
          <Reveal
            as="li"
            key={destination.slug}
            delay={(index % 3) * 0.05}
            className="min-w-0 lg:h-full"
          >
            <DestinationCard
              destination={destination}
              layout="fill"
              priority={index < 4}
              className="h-full lg:max-h-[44svh]"
            />
          </Reveal>
        ))}
      </ul>
    );
  }

  if (variant === "uniform") {
    return (
      <ul className={cn("grid gap-6 sm:grid-cols-2 lg:grid-cols-3", className)}>
        {destinations.map((destination, index) => (
          <Reveal as="li" key={destination.slug} delay={(index % 3) * 0.06}>
            <DestinationCard
              destination={destination}
              priority={index < 3}
              className="h-full"
            />
          </Reveal>
        ))}
      </ul>
    );
  }

  return (
    <ul
      className={cn(
        "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-6 lg:gap-6",
        className,
      )}
    >
      {destinations.map((destination, index) => {
        const position = index % SPANS.length;

        return (
          <Reveal
            as="li"
            key={destination.slug}
            delay={(index % 3) * 0.06}
            className={cn(SPANS[position], "min-w-0")}
          >
            <DestinationCard
              destination={destination}
              layout={FEATURE_INDEXES.has(position) ? "feature" : "standard"}
              priority={index < 2}
              className="h-full"
            />
          </Reveal>
        );
      })}
    </ul>
  );
}
