import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";

import { JsonLd } from "@/components/shared/json-ld";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { WhyTravelWithUs } from "@/components/home/why-travel-with-us";
import { breadcrumbSchema, buildMetadata, travelAgencySchema } from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import { photo } from "@/lib/utils";

export const metadata: Metadata = buildMetadata({
  title: "About Wanderly",
  description:
    "Wanderly has designed small-group and tailor-made journeys since 2013. How we choose destinations, how we pay our guides, and what we will not do.",
  path: "/about",
  image: photo("1469474968028-56623f02e42e", 1200),
  imageAlt: "A walker standing on a rocky outcrop above a misty mountain valley",
});

const crumbs = [
  { name: "Home", href: "/" },
  { name: "About", href: "/about" },
];

const numbers = [
  { value: "2013", label: "Founded in London" },
  { value: "64", label: "Destinations we cover" },
  { value: "12", label: "Max group size" },
  { value: "94%", label: "Travellers who rebook" },
];

const commitments = [
  {
    title: "Guides are employed, not gig workers",
    description:
      "Every lead guide is on a retained contract with paid off-season months. It is the single biggest reason our guides stay for years rather than seasons.",
  },
  {
    title: "Porters and crew are weighed in, and paid above the minimum",
    description:
      "On trekking itineraries we enforce load limits at every checkpoint and pay above the legal floor. It costs more. We would rather you knew why.",
  },
  {
    title: "We do not sell flights",
    description:
      "So our advice about routings, airlines and connections has nothing riding on it. We will tell you when a cheaper itinerary is the better one.",
  },
  {
    title: "Group sizes stay small even when demand does not",
    description:
      "Twelve is the ceiling on almost everything we run. When a departure fills we open another one rather than adding seats.",
  },
];

export default function AboutPage() {
  return (
    <>
      <JsonLd data={[breadcrumbSchema(crumbs), travelAgencySchema()]} />

      <PageHero
        eyebrow="About Wanderly"
        title="Go further. Feel more."
        description="We have been designing journeys since 2013 — small groups, local guides, and itineraries built around the days rather than the checklist."
        image={{
          src: photo("1469474968028-56623f02e42e", 2200),
          alt: "A walker standing on a rocky outcrop above a misty, sunlit mountain valley",
        }}
        crumbs={crumbs}
      />

      <section className="section-y">
        <div className="container-page grid gap-12 lg:grid-cols-2 lg:items-start lg:gap-16">
          <Reveal>
            <p className="eyebrow text-emerald">Our story</p>
            <h2 className="mt-4 font-display text-[clamp(1.875rem,1.4rem+2vw,3rem)] leading-tight text-forest">
              It started with a badly planned trip
            </h2>
            <div className="mt-6 space-y-4 text-[1.0625rem] leading-relaxed text-muted-foreground">
              <p>
                In 2012 our founders spent eleven days in Peru and saw nine
                places. They came home exhausted, with a camera full of
                photographs of things they could barely remember standing in
                front of.
              </p>
              <p>
                Wanderly started the following year on a simple premise: fewer
                places, longer in each, and a guide who lives there. It is not a
                complicated idea. It is just unusual enough that people notice.
              </p>
              <p>
                Twelve years on we work in 64 destinations with around forty
                lead guides, most of whom have been with us for more than five
                years. Roughly nine in ten of our bookings now come from
                somebody who has travelled with us before, or been told to by
                someone who has.
              </p>
            </div>

            <Link
              href="/contact"
              className="group mt-8 inline-flex items-center gap-3 text-[0.9375rem] font-medium text-forest transition-colors hover:text-emerald"
            >
              Talk to a travel expert
              <span className="grid size-10 place-items-center rounded-full border border-forest/25 transition-all duration-300 group-hover:border-emerald group-hover:bg-emerald group-hover:text-white">
                <ArrowRight className="size-4" aria-hidden="true" />
              </span>
            </Link>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="relative aspect-4/3 overflow-hidden rounded-xl shadow-lifted">
              <Image
                src={photo("1508672019048-805c876b67e2", 1200)}
                alt="A person sitting at the end of a wooden jetty on a still mountain lake"
                fill
                sizes="(max-width: 1024px) 100vw, 46vw"
                className="object-cover"
              />
            </div>

            <dl className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4 lg:gap-4">
              {numbers.map((number) => (
                <div key={number.label}>
                  <dt className="sr-only">{number.label}</dt>
                  <dd>
                    <span className="block font-display text-[2rem] leading-none text-forest lg:text-[2.25rem]">
                      {number.value}
                    </span>
                    <span className="mt-2 block text-[0.8125rem] leading-snug text-muted-foreground">
                      {number.label}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      <WhyTravelWithUs />

      <section className="on-dark bg-forest text-white">
        <div className="container-page section-y">
          <SectionHeading
            eyebrow="What we commit to"
            title="Four things we will not compromise on"
            description="Written down so you can hold us to them."
            tone="light"
            className="mb-12"
          />

          <ul className="grid gap-x-10 gap-y-10 md:grid-cols-2">
            {commitments.map((commitment, index) => (
              <Reveal as="li" key={commitment.title} delay={index * 0.06}>
                <p className="font-display text-2xl leading-snug text-white">
                  <span className="mr-3 text-sand">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {commitment.title}
                </p>
                <p className="mt-3 max-w-lg leading-relaxed text-white/72">
                  {commitment.description}
                </p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-y">
        <div className="container-page">
          <SectionHeading
            eyebrow="Find us"
            title="Where we work from"
            description={`Our office is in ${siteConfig.contact.address.city}, and our guides are everywhere else.`}
            link={{ label: "Contact us", href: "/contact" }}
            className="mb-10"
          />

          <div className="grid gap-6 sm:grid-cols-3">
            {[
              {
                src: photo("1486299267070-83823f5448dd", 900),
                alt: "The Houses of Parliament and Big Ben beside the River Thames in London",
                label: "London — head office",
              },
              {
                src: photo("1493976040374-85c8e12f0c0e", 900),
                alt: "A stone lane in Kyoto's Higashiyama district at dusk",
                label: "Kyoto — Asia desk",
              },
              {
                src: photo("1580060839134-75a5edca2e99", 900),
                alt: "An aerial view of Cape Town beneath Table Mountain",
                label: "Cape Town — Africa desk",
              },
            ].map((office) => (
              <figure
                key={office.label}
                className="overflow-hidden rounded-xl bg-white shadow-soft"
              >
                <div className="relative aspect-4/3">
                  <Image
                    src={office.src}
                    alt={office.alt}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>
                <figcaption className="p-5 text-[0.9375rem] font-medium text-forest">
                  {office.label}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
