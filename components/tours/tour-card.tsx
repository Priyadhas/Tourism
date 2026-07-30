import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock, MapPin, Signal, Users } from "lucide-react";

import { FavouriteButton } from "@/components/shared/favourite-button";
import { PriceDisplay } from "@/components/shared/price-display";
import { Rating } from "@/components/shared/rating";
import { cn, formatPrice } from "@/lib/utils";
import type { Tour } from "@/types";

interface TourCardProps {
  tour: Tour;
  /**
   * `fill` is the overlay treatment used inside full-screen sections: the
   * image covers the card and the detail sits over a scrim.
   */
  layout?: "vertical" | "horizontal" | "fill";
  priority?: boolean;
  className?: string;
}

export function TourCard({
  tour,
  layout = "vertical",
  priority = false,
  className,
}: TourCardProps) {
  const horizontal = layout === "horizontal";

  if (layout === "fill") {
    return (
      <article
        className={cn(
          "group relative isolate h-full overflow-hidden rounded-xl bg-forest text-white shadow-soft transition-shadow duration-500 hover:shadow-lifted",
          className,
        )}
      >
        <div aria-hidden="true" className="aspect-4/3 w-full lg:aspect-auto lg:h-full" />

        <Image
          src={tour.heroImage.src}
          alt={tour.heroImage.alt}
          fill
          priority={priority}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="-z-10 object-cover transition-transform duration-[900ms] ease-[var(--ease-out-soft)] group-hover:scale-[1.06]"
        />
        <div className="scrim-card absolute inset-0 -z-10" aria-hidden="true" />

        <span className="absolute top-4 left-4 rounded-full bg-white/92 px-3 py-1 text-[0.6875rem] font-semibold tracking-[0.12em] text-forest uppercase backdrop-blur-sm">
          {tour.durationDays} days
        </span>
        <div className="absolute top-3 right-3 z-20">
          <FavouriteButton id={tour.slug} type="tour" label={tour.title} />
        </div>

        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 text-[0.6875rem] font-semibold tracking-[0.16em] text-sand uppercase">
              <MapPin className="size-3" aria-hidden="true" />
              {tour.country}
            </span>
            <Rating
              value={tour.rating}
              reviewCount={tour.reviewCount}
              tone="light"
              showStars={false}
            />
          </div>

          <h3 className="font-display text-lg leading-snug text-white">
            <Link
              href={`/tours/${tour.slug}`}
              className="before:absolute before:inset-0 before:z-0 before:content-['']"
            >
              {tour.title}
            </Link>
          </h3>

          <p className="inline-flex items-center gap-3 text-[0.8125rem] text-white/72">
            <span className="inline-flex items-center gap-1.5">
              <Signal className="size-3.5" aria-hidden="true" />
              {tour.difficulty}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="size-3.5" aria-hidden="true" />
              Max {tour.groupSize.max}
            </span>
          </p>

          <div className="mt-1 flex items-end justify-between gap-4 border-t border-white/18 pt-3">
            <p className="text-sm text-white/75">
              from{" "}
              <span className="font-display text-lg text-white">
                {formatPrice(tour.price)}
              </span>
            </p>
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-full border border-white/35 transition-all duration-300 ease-[var(--ease-out-soft)] group-hover:border-coral group-hover:bg-coral group-hover:text-charcoal"
            >
              <ArrowUpRight className="size-4" />
            </span>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={cn(
        "group relative isolate flex overflow-hidden rounded-xl bg-white shadow-soft transition-shadow duration-500 hover:shadow-lifted",
        horizontal ? "flex-col sm:flex-row" : "h-full flex-col",
        className,
      )}
    >
      <div
        className={cn(
          "relative overflow-hidden",
          horizontal ? "aspect-16/10 sm:aspect-auto sm:w-2/5" : "aspect-16/10 w-full",
        )}
      >
        <Image
          src={tour.heroImage.src}
          alt={tour.heroImage.alt}
          fill
          priority={priority}
          sizes={
            horizontal
              ? "(max-width: 640px) 100vw, 40vw"
              : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          }
          className="object-cover transition-transform duration-[900ms] ease-[var(--ease-out-soft)] group-hover:scale-[1.06]"
        />
        <div className="absolute top-4 left-4 z-20 rounded-full bg-white/92 px-3 py-1 text-[0.6875rem] font-semibold tracking-[0.12em] text-forest uppercase backdrop-blur-sm">
          {tour.durationDays} days
        </div>
        <div className="absolute top-3 right-3 z-20">
          <FavouriteButton id={tour.slug} type="tour" label={tour.title} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-[0.6875rem] font-semibold tracking-[0.16em] text-emerald uppercase">
            <MapPin className="size-3" aria-hidden="true" />
            {tour.country}
          </span>
          <Rating value={tour.rating} reviewCount={tour.reviewCount} showStars={false} />
        </div>

        <h3 className="mt-3 font-display text-[1.375rem] leading-snug text-forest">
          <Link
            href={`/tours/${tour.slug}`}
            className="transition-colors before:absolute before:inset-0 before:content-[''] group-hover:text-emerald"
          >
            {tour.title}
          </Link>
        </h3>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground line-clamp-2">
          {tour.summary}
        </p>

        <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[0.8125rem] text-muted-foreground">
          <li className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5 text-olive" aria-hidden="true" />
            {tour.durationDays} days / {tour.durationNights} nights
          </li>
          <li className="inline-flex items-center gap-1.5">
            <Users className="size-3.5 text-olive" aria-hidden="true" />
            Max {tour.groupSize.max}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <Signal className="size-3.5 text-olive" aria-hidden="true" />
            {tour.difficulty}
          </li>
        </ul>

        <div className="mt-auto flex items-end justify-between gap-4 border-t border-border-subtle pt-5">
          <PriceDisplay
            value={tour.price}
            compareAt={tour.compareAtPrice}
            size="sm"
          />
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-full border border-border-subtle text-forest transition-all duration-300 ease-[var(--ease-out-soft)] group-hover:border-emerald group-hover:bg-emerald group-hover:text-white"
          >
            <ArrowUpRight className="size-4" />
          </span>
        </div>
      </div>
    </article>
  );
}
