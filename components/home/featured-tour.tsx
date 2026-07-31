import Image from "next/image";
import {
  BedDouble,
  CalendarCheck,
  Check,
  Clock,
  MapPin,
  Plane,
  Signal,
  Users,
  Utensils,
} from "lucide-react";

import { EnquiryButton } from "@/components/forms/enquiry-button";
import { Rating } from "@/components/shared/rating";
import { Reveal } from "@/components/shared/reveal";
import { ButtonLink } from "@/components/ui/button";
import type { Tour } from "@/types";
import { cn, formatPrice, formatShortDate } from "@/lib/utils";

const benefitIcons = [BedDouble, Plane, Utensils, MapPin, CalendarCheck, Check];

export function FeaturedTour({ tour }: { tour: Tour }) {
  const itineraryPreview = tour.itinerary.slice(0, 4);

  // Benefits are optional on a package; highlights are not. Falling back keeps
  // the second column populated rather than showing a heading over nothing.
  const highlights = (
    tour.benefits.length > 0 ? tour.benefits : tour.highlights
  ).slice(0, 4);

  return (
    <section className="on-dark bg-forest text-white">
      <div className="container-page section-screen">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
          <Reveal className="relative">
            <div className="relative aspect-4/5 overflow-hidden rounded-xl shadow-panel sm:aspect-16/10 lg:aspect-4/5 lg:max-h-[64svh]">
              <Image
                src={tour.heroImage.src}
                alt={tour.heroImage.alt}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              <div
                className="absolute inset-0 bg-linear-to-t from-forest/60 to-transparent"
                aria-hidden="true"
              />
            </div>

            <div className="glass-panel absolute right-5 -bottom-6 hidden rounded-lg px-6 py-4 shadow-lifted sm:block">
              <p className="text-xs text-muted-foreground">Next departure</p>
              <p className="mt-1 font-display text-lg text-forest">
                {formatShortDate(tour.departures[1].date)}
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <p className="eyebrow text-sand">Featured journey</p>
            <h2 className="mt-3 text-[clamp(1.75rem,1.3rem+1.8vw,2.875rem)] leading-[1.06] text-white">
              {tour.title}
            </h2>

            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/75">
              <span className="inline-flex items-center gap-2">
                <MapPin className="size-4 text-sand" aria-hidden="true" />
                {tour.location}
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock className="size-4 text-sand" aria-hidden="true" />
                {tour.durationDays} days / {tour.durationNights} nights
              </span>
              <Rating
                value={tour.rating}
                reviewCount={tour.reviewCount}
                tone="light"
                showStars={false}
              />
            </div>

            <p className="mt-4 max-w-xl text-[0.9375rem] leading-relaxed text-white/80">
              {tour.summary}
            </p>

            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-white/12 py-5 sm:grid-cols-4">
              <div>
                <dt className="text-xs tracking-[0.14em] text-white/55 uppercase">
                  From
                </dt>
                <dd className="mt-1 font-display text-2xl text-white">
                  {formatPrice(tour.price)}
                </dd>
              </div>
              <div>
                <dt className="text-xs tracking-[0.14em] text-white/55 uppercase">
                  Difficulty
                </dt>
                <dd className="mt-1.5 inline-flex items-center gap-1.5 text-[0.9375rem] text-white">
                  <Signal className="size-4 text-sand" aria-hidden="true" />
                  {tour.difficulty}
                </dd>
              </div>
              <div>
                <dt className="text-xs tracking-[0.14em] text-white/55 uppercase">
                  Group size
                </dt>
                <dd className="mt-1.5 inline-flex items-center gap-1.5 text-[0.9375rem] text-white">
                  <Users className="size-4 text-sand" aria-hidden="true" />
                  {tour.groupSize.min}–{tour.groupSize.max}
                </dd>
              </div>
              <div>
                <dt className="text-xs tracking-[0.14em] text-white/55 uppercase">
                  Location
                </dt>
                <dd className="mt-1.5 text-[0.9375rem] text-white">
                  {tour.country}
                </dd>
              </div>
            </dl>

            {/*
              Each column renders only when it has something in it. A package
              with no benefits recorded used to leave its heading stranded over
              empty space, which read as a broken layout rather than as absent
              data. When only one column has content it takes the full width
              instead of leaving a visible hole beside it.
            */}
            {itineraryPreview.length > 0 || highlights.length > 0 ? (
              <div
                className={cn(
                  "mt-6 grid gap-6",
                  itineraryPreview.length > 0 && highlights.length > 0
                    ? "sm:grid-cols-2"
                    : "sm:grid-cols-1",
                )}
              >
                {itineraryPreview.length > 0 ? (
                  <div>
                    <h3 className="eyebrow font-sans text-sand">
                      Itinerary preview
                    </h3>
                    <ol className="mt-3 space-y-2.5">
                      {itineraryPreview.map((day) => (
                        <li key={day.day} className="flex gap-3 text-sm">
                          <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border border-white/25 text-[0.6875rem] font-semibold text-sand">
                            {day.day}
                          </span>
                          <span className="text-white/80">{day.title}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                ) : null}

                {highlights.length > 0 ? (
                  <div>
                    <h3 className="eyebrow font-sans text-sand">
                      {tour.benefits.length > 0
                        ? "Included benefits"
                        : "Trip highlights"}
                    </h3>
                    <ul className="mt-3 space-y-2.5">
                      {highlights.map((item, index) => {
                        const Icon = benefitIcons[index % benefitIcons.length];
                        return (
                          <li
                            key={item}
                            className="flex items-start gap-3 text-sm text-white/80"
                          >
                            <Icon
                              className="mt-0.5 size-4 shrink-0 text-sand"
                              aria-hidden="true"
                            />
                            {item}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={`/tours/${tour.slug}`} variant="light" size="lg">
                View Tour
              </ButtonLink>
              <EnquiryButton
                subject={tour.title}
                packageId={tour.id}
                source="homepage-featured"
              >
                Enquire
              </EnquiryButton>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
