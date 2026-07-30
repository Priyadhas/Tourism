import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";

import { DestinationCard } from "@/components/destinations/destination-card";
import { ExperienceCard } from "@/components/experiences/experience-card";
import { JsonLd } from "@/components/shared/json-ld";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";
import { getDestinations } from "@/lib/data/destinations";
import { experiences } from "@/data/experiences";
import { getAllPackages } from "@/lib/data/packages";
import { breadcrumbSchema, buildMetadata } from "@/lib/seo";
import { cn, photo, pluralise } from "@/lib/utils";

export const metadata: Metadata = buildMetadata({
  title: "Travel experiences",
  description:
    "Island escapes, mountain adventures, cultural journeys, wildlife expeditions, luxury retreats and romantic gateways — start with how you want the days to feel.",
  path: "/experiences",
  image: photo("1516426122078-c23e76319801", 1200),
  imageAlt: "A safari vehicle crossing golden grassland at sunset",
});

const crumbs = [
  { name: "Home", href: "/" },
  { name: "Experiences", href: "/experiences" },
];

export const revalidate = 300;

export default async function ExperiencesPage() {
  // Loaded once and matched in memory below: the page renders every experience
  // on one screen, so six filtered queries would be six round trips for data
  // one query already covers.
  const [allDestinations, allTours] = await Promise.all([
    getDestinations(),
    getAllPackages(),
  ]);

  return (
    <>
      <JsonLd data={breadcrumbSchema(crumbs)} />

      <PageHero
        eyebrow="Travel experiences"
        title="Choose your kind of adventure"
        description="Six ways of travelling, each with the destinations and tours that suit it best. Most travellers find their trip faster from here than from a map."
        image={{
          src: photo("1502680390469-be75c86b636f", 2200),
          alt: "A surfer riding inside the curl of a clear turquoise wave",
        }}
        crumbs={crumbs}
      />

      {experiences.map((experience, index) => {
        const relatedTours = allTours
          .filter((tour) => tour.themes.includes(experience.slug))
          .slice(0, 2);

        const relatedDestinations = experience.destinationSlugs
          .map((slug) => allDestinations.find((item) => item.slug === slug))
          .filter((item) => item !== undefined)
          .slice(0, 3);

        return (
          <section
            key={experience.slug}
            id={experience.slug}
            className={cn(
              "section-screen scroll-mt-20",
              index % 2 === 1 && "bg-ivory-dark/45",
            )}
          >
            <div className="container-page grid min-h-0 w-full flex-1 gap-8 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-14">
              <Reveal
                className={cn("lg:min-h-0", index % 2 === 1 && "lg:order-2")}
              >
                <ExperienceCard
                  experience={experience}
                  layout="wide"
                  showCaption={false}
                  priority={index === 0}
                  className="lg:max-h-[62svh]"
                />
              </Reveal>

              <Reveal delay={0.08} className="lg:min-h-0">
                <p className="eyebrow text-emerald">
                  {experience.experienceCount}{" "}
                  {pluralise(experience.experienceCount, "experience")}
                </p>
                <h2 className="mt-3 font-display text-[clamp(1.75rem,1.3rem+1.6vw,2.75rem)] leading-tight text-forest">
                  {experience.name}
                </h2>
                <p className="mt-4 max-w-lg text-[1.0625rem] leading-relaxed text-muted-foreground">
                  {experience.description}
                </p>

                {relatedDestinations.length > 0 ? (
                  <ul className="mt-6 grid gap-3 sm:grid-cols-3">
                    {relatedDestinations.map((item) => (
                      <li key={item.slug}>
                        <DestinationCard
                          destination={item}
                          layout="mini"
                          className="h-full"
                        />
                      </li>
                    ))}
                  </ul>
                ) : null}

                {relatedTours.length > 0 ? (
                  <div className="mt-6">
                    <p className="text-xs tracking-[0.14em] text-olive uppercase">
                      Tours in this style
                    </p>
                    <ul className="mt-2.5 space-y-1.5">
                      {relatedTours.map((tour) => (
                        <li key={tour.slug}>
                          <Link
                            href={`/tours/${tour.slug}`}
                            className="group inline-flex items-center gap-2 text-[0.9375rem] text-charcoal transition-colors hover:text-emerald"
                          >
                            {tour.title}
                            <ArrowRight
                              className="size-3.5 text-olive transition-transform group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <Link
                  href={`/tours?theme=${experience.slug}`}
                  className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-6 text-[0.9375rem] font-medium text-white transition-colors hover:bg-emerald"
                >
                  Browse {experience.name.toLowerCase()}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Reveal>
            </div>
          </section>
        );
      })}
    </>
  );
}
