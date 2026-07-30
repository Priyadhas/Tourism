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
        <SectionHeading
          eyebrow="Interactive trip planner"
          title="Your journey, designed around you"
          description="Six questions, one suggestion. Change any answer and the recommendation changes with it."
          size="compact"
          className="mb-7"
        />
        <TripPlanner fitToScreen destinations={destinations} tours={tours} />
      </div>
    </section>
  );
}
