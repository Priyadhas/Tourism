import { TripPlanner } from "@/components/planner/trip-planner";
import { SectionHeading } from "@/components/shared/section-heading";
import type { Destination, Tour } from "@/types";

export function TripPlannerSection({
  destinations,
  tours,
}: {
  destinations: Destination[];
  tours: Tour[];
}) {
  return (
    <section className="section-screen bg-ivory-dark/45">
      <div className="container-page flex min-h-0 w-full flex-1 flex-col">
        {/*
          Centred: the planner card below is a centred column, so a
          left-aligned heading left the two visually unrelated.
        */}
        <SectionHeading
          eyebrow="Interactive trip planner"
          title="Your journey, designed around you"
          description="Five short steps, then a suggestion. Change any answer and the recommendation changes with it."
          align="center"
          size="compact"
          className="mb-7"
        />
        <TripPlanner fitToScreen destinations={destinations} tours={tours} />
      </div>
    </section>
  );
}
