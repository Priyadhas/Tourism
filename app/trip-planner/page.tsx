import type { Metadata } from "next";
import { Clock, MessageSquareQuote, Route } from "lucide-react";

import { JsonLd } from "@/components/shared/json-ld";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";
import { TripPlanner } from "@/components/planner/trip-planner";
import { getDestinations } from "@/lib/data/destinations";
import { getAllPackages } from "@/lib/data/packages";
import { breadcrumbSchema, buildMetadata } from "@/lib/seo";
import { photo } from "@/lib/utils";

export const metadata: Metadata = buildMetadata({
  title: "Plan my trip",
  description:
    "Tell us how you like to travel — style, budget, length, month and the activities you want — and we will suggest a destination, a tour that fits and the shape of the trip.",
  path: "/trip-planner",
  image: photo("1516546453174-5e1098a4b4af", 1200),
  imageAlt: "Hands planning a route on a folded city map beside a notebook",
});

const crumbs = [
  { name: "Home", href: "/" },
  { name: "Plan my trip", href: "/trip-planner" },
];

const steps = [
  {
    title: "Answer six questions",
    description:
      "Style, budget, length, group, month and the activities you actually want. Nothing is required — the more you tell us, the sharper the suggestion.",
    icon: Route,
  },
  {
    title: "See a first suggestion",
    description:
      "A destination, a tour that fits it and a rough trip length, generated instantly so you can react to something concrete.",
    icon: Clock,
  },
  {
    title: "Hand it to a specialist",
    description:
      "Send the outline over and a specialist for that region replies within one working day with a full itinerary and a price.",
    icon: MessageSquareQuote,
  },
];

export const revalidate = 300;

export default async function TripPlannerPage() {
  const [destinations, tours] = await Promise.all([
    getDestinations(),
    getAllPackages(),
  ]);

  return (
    <>
      <JsonLd data={breadcrumbSchema(crumbs)} />

      <PageHero
        eyebrow="Interactive trip planner"
        title="Your journey, designed around you"
        description="Start with how you want the days to feel. We will do the rest — and a human will check it before anything is booked."
        image={{
          src: photo("1516546453174-5e1098a4b4af", 2200),
          alt: "Hands writing in a notebook beside a folded city map and coloured pencils",
        }}
        crumbs={crumbs}
      />

      <section className="section-screen">
        <div className="container-page flex min-h-0 w-full flex-1 flex-col">
          <TripPlanner
            fitToScreen
            destinations={destinations}
            tours={tours}
          />
        </div>
      </section>

      <section className="section-screen bg-ivory-dark/45">
        <div className="container-page">
          <p className="eyebrow text-emerald">How it works</p>
          <h2 className="mt-4 font-display text-[clamp(1.75rem,1.3rem+1.6vw,2.75rem)] leading-tight text-forest">
            Three steps, one working day
          </h2>

          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map((step, index) => (
              <Reveal as="li" key={step.title} delay={index * 0.08}>
                <span className="grid size-12 place-items-center rounded-full border border-emerald/20 bg-white text-emerald">
                  <step.icon className="size-5" aria-hidden="true" />
                </span>
                <p className="mt-5 font-display text-xl text-forest">
                  <span className="mr-2 text-sand">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {step.title}
                </p>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
