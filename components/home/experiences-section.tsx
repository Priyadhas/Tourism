import { ExperienceCard } from "@/components/experiences/experience-card";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { experiences } from "@/data/experiences";

export function ExperiencesSection() {
  return (
    <section className="section-screen">
      <div className="container-page flex min-h-0 w-full flex-1 flex-col">
        <SectionHeading
          eyebrow="Travel experiences"
          title="Choose your kind of adventure"
          description="Start with how you want the days to feel, and let the destination follow from that."
          link={{ label: "Browse experiences", href: "/experiences" }}
          size="compact"
          className="mb-7"
        />

        <ul className="section-fill grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-2">
          {experiences.map((experience, index) => (
            <Reveal
              as="li"
              key={experience.slug}
              delay={(index % 3) * 0.05}
              className="min-w-0 lg:h-full"
            >
              <ExperienceCard
                experience={experience}
                layout="fill"
                priority={index < 3}
              />
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
