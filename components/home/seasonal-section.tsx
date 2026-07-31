import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarRange, CloudSun, Thermometer } from "lucide-react";

import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { getCurrentSeason, getSeasonalPicks } from "@/data/seasonal";

const SEASON_LABEL: Record<string, string> = {
  spring: "this spring",
  summer: "this summer",
  autumn: "this autumn",
  winter: "this winter",
};

export function SeasonalSection() {
  const season = getCurrentSeason();
  const picks = getSeasonalPicks(season);

  return (
    <section className="section-screen">
      <div className="container-page flex min-h-0 w-full flex-1 flex-col">
        <SectionHeading
          eyebrow={`Recommended ${SEASON_LABEL[season]}`}
          title="Perfect places for this season"
          description="Three destinations that are at their best right now — for weather, for crowds, and for what is happening on the ground."
          link={{ label: "See all destinations", href: "/destinations" }}
          size="compact"
          className="mb-7"
        />

        <ul className="section-fill grid gap-5 md:grid-cols-3 lg:grid-rows-1">
          {picks.map((pick, index) => (
            <Reveal
              as="li"
              key={pick.id}
              delay={index * 0.08}
              className="flex h-full"
            >
              <article className="group flex h-full w-full flex-col overflow-hidden rounded-xl bg-white shadow-soft transition-shadow duration-500 hover:shadow-lifted">
                {/*
                  4/3 rather than 16/10 below lg, and a real floor on desktop.
                  The section is pinned to 100svh, so `flex-1` gave the image
                  only what the text left over — which collapsed it to a band.
                */}
                <div className="relative aspect-4/3 overflow-hidden lg:aspect-auto lg:min-h-56 lg:flex-1">
                  <Image
                    src={pick.image.src}
                    alt={pick.image.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-[900ms] ease-[var(--ease-out-soft)] group-hover:scale-[1.05]"
                  />
                  <span className="absolute top-4 left-4 rounded-full bg-white/92 px-3 py-1 text-[0.6875rem] font-semibold tracking-[0.12em] text-forest uppercase backdrop-blur-sm">
                    {pick.months}
                  </span>
                </div>

                <div className="flex shrink-0 flex-col p-6 lg:p-5">
                  <h3 className="font-display text-xl leading-tight text-forest lg:text-2xl">
                    {pick.destinationName}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {pick.country}
                  </p>

                  <dl className="mt-4 space-y-2.5 text-sm">
                    <div className="flex gap-3">
                      <dt className="sr-only">Weather</dt>
                      <CloudSun
                        className="mt-0.5 size-4 shrink-0 text-olive"
                        aria-hidden="true"
                      />
                      <dd className="text-muted-foreground">{pick.weather}</dd>
                    </div>
                    <div className="flex gap-3">
                      <dt className="sr-only">Temperature</dt>
                      <Thermometer
                        className="mt-0.5 size-4 shrink-0 text-olive"
                        aria-hidden="true"
                      />
                      <dd className="text-muted-foreground">
                        {pick.temperature}
                      </dd>
                    </div>
                    <div className="flex gap-3">
                      <dt className="sr-only">Suggested trip length</dt>
                      <CalendarRange
                        className="mt-0.5 size-4 shrink-0 text-olive"
                        aria-hidden="true"
                      />
                      <dd className="text-muted-foreground">
                        {pick.suggestedDuration}
                      </dd>
                    </div>
                  </dl>

                  <p className="mt-4 border-t border-border-subtle pt-4 text-[0.9375rem] leading-relaxed text-charcoal lg:line-clamp-3">
                    {pick.whyNow}
                  </p>

                  <Link
                    href={`/destinations/${pick.destinationSlug}`}
                    className="group/link mt-5 inline-flex items-center gap-2 text-[0.9375rem] font-medium text-forest transition-colors hover:text-emerald"
                  >
                    Explore {pick.destinationName}
                    <ArrowRight
                      className="size-4 transition-transform group-hover/link:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </article>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
