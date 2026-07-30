import {
  CalendarCheck,
  Compass,
  LifeBuoy,
  Users,
  type LucideIcon,
} from "lucide-react";

import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { benefits } from "@/data/site-content";

const icons: Record<string, LucideIcon> = {
  compass: Compass,
  users: Users,
  "calendar-check": CalendarCheck,
  "life-buoy": LifeBuoy,
};

interface WhyTravelWithUsProps {
  /**
   * Full-viewport panel on the homepage. Off elsewhere, where the section
   * sits in normal flow and a screen-height block would only add a gap.
   */
  fitToScreen?: boolean;
}

export function WhyTravelWithUs({ fitToScreen = false }: WhyTravelWithUsProps) {
  return (
    <section className={fitToScreen ? "section-screen" : "section-y"}>
      <div className="container-page">
        <SectionHeading
          eyebrow="The Wanderly difference"
          title="Why travel with us"
          description="Four things we can point at, rather than four things we can claim."
          size="compact"
          className="mb-10"
        />

        <ul className="grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((benefit, index) => {
            const Icon = icons[benefit.icon] ?? Compass;

            return (
              <Reveal as="li" key={benefit.title} delay={index * 0.07}>
                <span className="grid size-12 place-items-center rounded-full border border-emerald/20 bg-emerald/8 text-emerald">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-xl text-forest">
                  {benefit.title}
                </h3>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
                  {benefit.description}
                </p>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
