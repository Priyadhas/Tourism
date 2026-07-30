import Image from "next/image";

import { HeroActions } from "@/components/home/hero-actions";
import { TripSearch } from "@/components/home/trip-search";
import type { Destination } from "@/types";
import { photo } from "@/lib/utils";

export function Hero({ destinations }: { destinations: Destination[] }) {
  return (
    <section
      className="on-dark relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden"
      aria-labelledby="hero-heading"
    >
      <div className="absolute inset-0 -z-10">
        <Image
          src={photo("1507525428034-b723cf961d3e", 2560)}
          alt="A tropical shoreline at sunset, with turquoise water washing over pale sand"
          fill
          priority
          fetchPriority="high"
          sizes="100vw"
          className="object-cover motion-safe:animate-[slow-zoom_24s_var(--ease-in-out-soft)_infinite_alternate]"
        />
        <div className="scrim-hero absolute inset-0" />
      </div>

      <div className="container-page pt-28 pb-8 lg:pt-32 xl:pt-36">
        <div className="max-w-3xl">
          <p className="eyebrow text-sand">
            Curated journeys around the world
          </p>
          <h1
            id="hero-heading"
            className="mt-4 text-[clamp(2.25rem,1.5rem+3.6vw,4.75rem)] leading-[1.03] text-white"
          >
            Find a place that makes you feel alive.
          </h1>
          <p className="mt-5 max-w-xl text-[1.0625rem] leading-relaxed text-white/85">
            Handpicked destinations, unforgettable experiences, and thoughtfully
            designed journeys for travellers who want more than an ordinary
            holiday.
          </p>
          <div className="mt-7">
            <HeroActions />
          </div>
        </div>
      </div>

      <div className="container-page pb-14 sm:pb-16">
        <TripSearch destinations={destinations} />
      </div>

      <a
        href="#journeys"
        aria-label="Scroll to explore"
        className="absolute bottom-3.5 left-1/2 hidden -translate-x-1/2 items-center text-white/65 transition-colors hover:text-white lg:flex"
      >
        <span
          aria-hidden="true"
          className="grid h-8 w-5 place-items-start rounded-full border border-white/45 p-1"
        >
          <span className="block size-1 rounded-full bg-white motion-safe:animate-[scroll-hint_2.2s_var(--ease-in-out-soft)_infinite]" />
        </span>
      </a>
    </section>
  );
}
