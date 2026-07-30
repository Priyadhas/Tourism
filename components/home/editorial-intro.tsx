import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Reveal } from "@/components/shared/reveal";
import { photo } from "@/lib/utils";

export function EditorialIntro() {
  return (
    <section id="journeys" className="section-screen scroll-mt-24">
      <div className="container-page grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <p className="eyebrow text-emerald">Why travel with us</p>
          <h2 className="mt-4 text-[clamp(1.875rem,1.35rem+2.2vw,3.25rem)] leading-[1.06] text-forest">
            Journeys worth remembering
          </h2>
          <p className="mt-5 max-w-lg text-[1.0625rem] leading-relaxed text-muted-foreground">
            From quiet coastal escapes to vibrant city adventures, discover
            places selected for their beauty, culture, character, and
            unforgettable experiences.
          </p>
          <p className="mt-3 max-w-lg text-[0.9375rem] leading-relaxed text-muted-foreground">
            Every itinerary is built by someone who has walked it — which is why
            you will find fewer places on our trips than on most, and more time
            in each of them.
          </p>

          <dl className="mt-7 flex flex-wrap gap-x-9 gap-y-3">
            {[
              { value: "64", label: "destinations" },
              { value: "7", label: "continents" },
              { value: "12", label: "travellers, max" },
            ].map((stat) => (
              <div key={stat.label}>
                <dt className="sr-only">{stat.label}</dt>
                <dd className="font-display text-[1.75rem] leading-none text-forest">
                  {stat.value}
                  <span className="ml-2 font-sans text-sm text-muted-foreground">
                    {stat.label}
                  </span>
                </dd>
              </div>
            ))}
          </dl>

          <Link
            href="/destinations"
            className="group mt-8 inline-flex items-center gap-3 text-[0.9375rem] font-medium text-forest transition-colors hover:text-emerald"
          >
            Explore all destinations
            <span className="grid size-10 place-items-center rounded-full border border-forest/25 transition-all duration-300 ease-[var(--ease-out-soft)] group-hover:translate-x-0.5 group-hover:border-emerald group-hover:bg-emerald group-hover:text-white">
              <ArrowRight className="size-4" aria-hidden="true" />
            </span>
          </Link>
        </Reveal>

        <Reveal delay={0.1}>
          {/* Layered composition: one anchor image with two overlapping
              supporting frames, sized in percentages so it scales cleanly. */}
          <div className="relative mx-auto w-full max-w-[34rem] lg:max-w-none">
            <div className="relative aspect-4/5 w-full overflow-hidden rounded-lg shadow-lifted sm:aspect-4/5 sm:w-[76%] lg:max-h-[62svh]">
              <Image
                src={photo("1476514525535-07fb3b4ae5f1", 1200)}
                alt="The bow of a wooden rowing boat on a still green alpine lake ringed by rock faces"
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 48vw, 30vw"
                className="object-cover"
              />
              <div
                className="scrim-bottom absolute inset-0 opacity-70"
                aria-hidden="true"
              />
              <p className="absolute bottom-4 left-4 rounded-full bg-white/92 px-4 py-1.5 text-[0.8125rem] font-medium text-forest shadow-soft backdrop-blur-sm">
                Lago di Braies, Italy
              </p>
            </div>

            <div className="absolute top-[7%] right-0 hidden aspect-3/4 w-[30%] overflow-hidden rounded-lg shadow-lifted ring-6 ring-ivory sm:block">
              <Image
                src={photo("1533105079780-92b9be482077", 700)}
                alt="Whitewashed steps descending between terracotta walls towards the Aegean Sea"
                fill
                sizes="12vw"
                className="object-cover"
              />
            </div>

            <div className="absolute right-0 bottom-0 aspect-square w-[42%] overflow-hidden rounded-lg shadow-lifted ring-6 ring-ivory sm:w-[38%]">
              <Image
                src={photo("1523805009345-7448845a9e53", 800)}
                alt="A giraffe browsing an acacia tree in golden savannah light"
                fill
                sizes="(max-width: 640px) 42vw, 16vw"
                className="object-cover"
              />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
