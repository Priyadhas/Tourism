import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  BriefcaseBusiness,
  Clock,
  Coins,
  Plane,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";

import { BlogCard } from "@/components/blog/blog-card";
import { FAQAccordion } from "@/components/shared/faq-accordion";
import { JsonLd } from "@/components/shared/json-ld";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { blogPosts } from "@/data/blog";
import { getDestinations } from "@/lib/data/destinations";
import { generalFaqs } from "@/data/site-content";
import { breadcrumbSchema, buildMetadata, faqSchema } from "@/lib/seo";
import { photo } from "@/lib/utils";

export const metadata: Metadata = buildMetadata({
  title: "Travel guide",
  description:
    "Practical advice before you travel — when to book, what to pack, insurance and health, money abroad, and the country-by-country notes our specialists give over the phone.",
  path: "/travel-guide",
  image: photo("1504609773096-104ff2c73ba4", 1200),
  imageAlt: "Travel notebook, camera, compass and film laid out on a wooden table",
});

const crumbs = [
  { name: "Home", href: "/" },
  { name: "Travel guide", href: "/travel-guide" },
];

const guides = [
  {
    title: "When to book",
    icon: Clock,
    points: [
      "Peak-season group departures fill five to six months ahead; Inca Trail permits sooner still.",
      "Shoulder-season trips are usually bookable eight to ten weeks out.",
      "Flights are typically cheapest 10 – 14 weeks before departure on long-haul routes.",
    ],
  },
  {
    title: "Insurance and health",
    icon: ShieldCheck,
    points: [
      "Insurance is required on every trip and must cover medical repatriation.",
      "Trekking policies must state the maximum altitude on your route.",
      "See a travel clinic six weeks before departure for vaccinations and antimalarials.",
    ],
  },
  {
    title: "Money abroad",
    icon: Coins,
    points: [
      "Carry a small amount of local cash for markets, tips and rural transport.",
      "Tell your bank you are travelling, and take a second card kept separately.",
      "Always choose to be charged in the local currency, not your own.",
    ],
  },
  {
    title: "Packing",
    icon: BriefcaseBusiness,
    points: [
      "Broken-in walking shoes matter more than anything else on the list.",
      "A shell layer belongs in every day pack above 2,000m, whatever the forecast.",
      "Carry one change of clothes and all medication in hand luggage.",
    ],
  },
  {
    title: "Flights and transfers",
    icon: Plane,
    points: [
      "We do not sell flights, so our advice on routings is independent.",
      "Allow three hours minimum for connections when checking bags through.",
      "Tell us your flight numbers as soon as you book so transfers can track them.",
    ],
  },
  {
    title: "Before you fly",
    icon: Stethoscope,
    points: [
      "Check passport validity — six months beyond your return date for most countries.",
      "Photograph your passport, insurance and visas and store them offline.",
      "Download offline maps for every place you are staying.",
    ],
  },
];

export const revalidate = 300;

export default async function TravelGuidePage() {
  const destinations = await getDestinations();

  const planningPosts = blogPosts.slice(0, 3);

  return (
    <>
      <JsonLd data={[breadcrumbSchema(crumbs), faqSchema(generalFaqs)]} />

      <PageHero
        eyebrow="Travel guide"
        title="Everything worth knowing before you go"
        description="The practical advice our specialists give over the phone, written down — plus destination notes for every place we work in."
        image={{
          src: photo("1504609773096-104ff2c73ba4", 2200),
          alt: "A travel notebook, camera, compass and film prints laid out on a wooden table",
        }}
        crumbs={crumbs}
      />

      <section className="section-screen">
        <div className="container-page">
          <SectionHeading
            eyebrow="Before you travel"
            title="Six things to sort early"
            description="In roughly the order they matter. None of it takes long; all of it saves time later."
            size="compact"
            className="mb-9"
          />

          <ul className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {guides.map((guide, index) => (
              <Reveal as="li" key={guide.title} delay={(index % 3) * 0.06}>
                <span className="grid size-12 place-items-center rounded-full border border-emerald/20 bg-emerald/8 text-emerald">
                  <guide.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-xl text-forest">
                  {guide.title}
                </h3>
                <ul className="mt-3 space-y-2">
                  {guide.points.map((point) => (
                    <li
                      key={point}
                      className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-2 size-1.5 shrink-0 rounded-full bg-sand"
                      />
                      {point}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-screen bg-ivory-dark/45">
        <div className="container-page flex min-h-0 w-full flex-1 flex-col">
          <SectionHeading
            eyebrow="Destination notes"
            title="Country guides"
            description="Language, currency, best months and recommended trip length for every destination we work in."
            size="compact"
            className="mb-7"
          />

          {/* The table scrolls inside the panel on shorter screens; the
              masked bottom edge signals that there is more to see. */}
          <div className="section-fill overflow-auto rounded-xl border border-border-subtle bg-white lg:[mask-image:linear-gradient(to_bottom,black_calc(100%-2rem),transparent)]">
            <table className="w-full min-w-3xl border-collapse text-left text-sm">
              <caption className="sr-only">
                Practical details for each Wanderly destination
              </caption>
              <thead>
                <tr className="border-b border-border-subtle bg-ivory/60">
                  {[
                    "Destination",
                    "Best months",
                    "Language",
                    "Currency",
                    "Suggested length",
                  ].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-5 py-4 text-xs font-semibold tracking-[0.12em] text-olive uppercase"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {destinations.map((destination) => (
                  <tr key={destination.slug} className="hover:bg-ivory/50">
                    <th scope="row" className="px-5 py-4 font-normal">
                      <Link
                        href={`/destinations/${destination.slug}`}
                        className="font-medium text-forest transition-colors hover:text-emerald"
                      >
                        {destination.name}
                      </Link>
                      <span className="block text-xs text-muted-foreground">
                        {destination.country}
                      </span>
                    </th>
                    <td className="px-5 py-4 text-muted-foreground">
                      {destination.bestTimeToVisit.window}
                    </td>
                    <td className="px-5 py-4 text-muted-foreground">
                      {destination.language}
                    </td>
                    <td className="px-5 py-4 text-muted-foreground">
                      {destination.currency}
                    </td>
                    <td className="px-5 py-4 text-muted-foreground">
                      {destination.recommendedDuration}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section-screen">
        <div className="container-page grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div>
            <p className="eyebrow text-emerald">Common questions</p>
            <h2 className="mt-4 font-display text-[clamp(1.75rem,1.3rem+1.6vw,2.75rem)] leading-tight text-forest">
              How booking works
            </h2>
            <p className="mt-5 max-w-md text-[0.9375rem] leading-relaxed text-muted-foreground">
              If your question is not here, call us. We would rather spend ten
              minutes on the phone than have you guess.
            </p>
            <Link
              href="/contact"
              className="group mt-8 inline-flex items-center gap-3 text-[0.9375rem] font-medium text-forest transition-colors hover:text-emerald"
            >
              Talk to a travel expert
              <span className="grid size-10 place-items-center rounded-full border border-forest/25 transition-all duration-300 group-hover:border-emerald group-hover:bg-emerald group-hover:text-white">
                <ArrowRight className="size-4" aria-hidden="true" />
              </span>
            </Link>
          </div>

          <FAQAccordion items={generalFaqs} />
        </div>
      </section>

      <section className="section-screen bg-ivory-dark/45">
        <div className="container-page flex min-h-0 w-full flex-1 flex-col">
          <SectionHeading
            eyebrow="From the journal"
            title="Planning reading"
            link={{ label: "All stories", href: "/blog" }}
            size="compact"
            className="mb-7"
          />
          <ul className="section-fill grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-1">
            {planningPosts.map((post) => (
              <li key={post.slug}>
                <BlogCard post={post} fillHeight className="h-full" />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
