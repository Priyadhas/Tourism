import { FilterableDestinations } from "@/components/destinations/destination-filters";
import { SectionHeading } from "@/components/shared/section-heading";
import type { Destination } from "@/types";

export function PopularDestinations({
  destinations,
}: {
  destinations: Destination[];
}) {
  return (
    <section className="section-screen bg-ivory-dark/45">
      <div className="container-page flex min-h-0 w-full flex-1 flex-col">
        <SectionHeading
          eyebrow="Popular destinations"
          title="Where will you go next?"
          description="Six places our travellers return to, chosen for what they are like to be in rather than how they photograph."
          link={{ label: "All destinations", href: "/destinations" }}
          className="mb-7"
        />
        <FilterableDestinations
          destinations={destinations.slice(0, 6)}
          variant="screen"
          className="section-fill"
        />
      </div>
    </section>
  );
}
