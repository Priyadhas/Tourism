import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarRange, MapPin } from "lucide-react";

import { FavouriteButton } from "@/components/shared/favourite-button";
import { Rating } from "@/components/shared/rating";
import { cn, formatPrice } from "@/lib/utils";
import type { Destination } from "@/types";

interface DestinationCardProps {
  destination: Destination;
  /**
   * `feature` is the taller editorial treatment, `compact` trims the copy,
   * `mini` is the small supporting tile, and `fill` drops the intrinsic
   * aspect ratio so the card takes the height of its grid cell.
   */
  layout?: "standard" | "feature" | "compact" | "mini" | "fill";
  priority?: boolean;
  className?: string;
}

export function DestinationCard({
  destination,
  layout = "standard",
  priority = false,
  className,
}: DestinationCardProps) {
  const feature = layout === "feature";
  const fill = layout === "fill";
  const mini = layout === "mini";
  const compact = layout === "compact" || fill || mini;

  return (
    <article
      className={cn(
        "group relative isolate h-full overflow-hidden rounded-xl bg-forest text-white shadow-soft transition-shadow duration-500 hover:shadow-lifted",
        className,
      )}
    >
      {/* Spacer sets the card's intrinsic height; the image then covers the
          whole card, so cards stretched by a taller neighbour stay filled.
          `fill` cards take their height from the grid row instead. */}
      <div
        aria-hidden="true"
        className={cn(
          "w-full",
          fill
            ? "aspect-4/3 lg:aspect-auto lg:h-full"
            : feature
              ? "aspect-4/5 sm:aspect-3/4"
              : mini
                ? "aspect-4/5"
                : compact
                  ? "aspect-4/3"
                  : "aspect-4/5",
        )}
      />

      <Image
        src={destination.cardImage.src}
        alt={destination.cardImage.alt}
        fill
        priority={priority}
        sizes={
          feature
            ? "(max-width: 640px) 100vw, (max-width: 1024px) 60vw, 46vw"
            : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 30vw"
        }
        className="-z-10 object-cover transition-transform duration-[900ms] ease-[var(--ease-out-soft)] group-hover:scale-[1.06]"
      />
      <div
        className={cn("absolute inset-0 -z-10", fill || mini ? "scrim-card" : "scrim-bottom")}
        aria-hidden="true"
      />

      <div className={cn("absolute top-4 right-4 z-20", mini && "hidden")}>
        <FavouriteButton
          id={destination.slug}
          type="destination"
          label={`${destination.name}, ${destination.country}`}
        />
      </div>

      <div
        className={cn(
          "absolute inset-x-0 bottom-0 flex flex-col",
          mini ? "gap-1 p-4" : fill ? "gap-2 p-5" : "gap-3 p-6 sm:p-7",
        )}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-[0.6875rem] font-semibold tracking-[0.16em] text-sand uppercase">
            <MapPin className="size-3" aria-hidden="true" />
            {destination.country}
          </span>
          {!mini ? (
            <Rating
              value={destination.rating}
              reviewCount={destination.reviewCount}
              tone="light"
              showStars={false}
            />
          ) : null}
        </div>

        <h3
          className={cn(
            "leading-tight text-white",
            feature
              ? "text-3xl sm:text-[2.5rem]"
              : mini
                ? "text-lg"
                : fill
                  ? "text-xl"
                  : "text-2xl",
          )}
        >
          <Link
            href={`/destinations/${destination.slug}`}
            className="before:absolute before:inset-0 before:z-0 before:content-['']"
          >
            {destination.name}
          </Link>
        </h3>

        {!compact ? (
          <p
            className={cn(
              "max-w-md text-sm leading-relaxed text-white/80",
              feature ? "line-clamp-3" : "line-clamp-2",
            )}
          >
            {destination.shortDescription}
          </p>
        ) : null}

        {mini ? (
          <p className="text-[0.8125rem] text-white/75">
            from{" "}
            <span className="font-display text-base text-white">
              {formatPrice(destination.priceFrom)}
            </span>
          </p>
        ) : (
          <>
            <p className="mt-1 inline-flex items-center gap-1.5 text-[0.8125rem] text-white/72">
              <CalendarRange className="size-3.5" aria-hidden="true" />
              Best: {destination.bestTimeToVisit.window.split(",")[0]}
            </p>

            <div className="mt-2 flex items-end justify-between gap-4 border-t border-white/18 pt-4">
              <p className="text-sm text-white/75">
                from{" "}
                <span className="font-display text-xl text-white">
                  {formatPrice(destination.priceFrom)}
                </span>
              </p>
              <span
                aria-hidden="true"
                className="grid size-10 shrink-0 place-items-center rounded-full border border-white/35 transition-all duration-300 ease-[var(--ease-out-soft)] group-hover:border-coral group-hover:bg-coral group-hover:text-charcoal"
              >
                <ArrowUpRight className="size-4" />
              </span>
            </div>
          </>
        )}
      </div>
    </article>
  );
}
