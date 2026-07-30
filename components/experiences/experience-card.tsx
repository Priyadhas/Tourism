import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { cn, pluralise } from "@/lib/utils";
import type { Experience } from "@/types";

interface ExperienceCardProps {
  experience: Experience;
  /**
   * `wide` and `portrait` carry their own aspect ratio; `fill` takes the
   * height of its grid cell for use inside full-screen sections.
   */
  layout?: "wide" | "portrait" | "fill";
  /** Hide the overlay caption where an adjacent heading already carries it. */
  showCaption?: boolean;
  priority?: boolean;
  className?: string;
}

export function ExperienceCard({
  experience,
  layout = "wide",
  showCaption = true,
  priority = false,
  className,
}: ExperienceCardProps) {
  const fill = layout === "fill";

  return (
    <article
      id={experience.slug}
      className={cn(
        "group relative isolate h-full scroll-mt-28 overflow-hidden rounded-xl bg-charcoal text-white shadow-soft transition-shadow duration-500 hover:shadow-lifted",
        className,
      )}
    >
      {/* Intrinsic height, so the image can cover a stretched card. */}
      <div
        aria-hidden="true"
        className={cn(
          "w-full",
          fill
            ? "aspect-3/2 lg:aspect-auto lg:h-full"
            : layout === "wide"
              ? "aspect-3/2 sm:aspect-16/10"
              : "aspect-4/5",
        )}
      />

      <Image
        src={experience.image.src}
        alt={experience.image.alt}
        fill
        priority={priority}
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className="-z-10 object-cover transition-transform duration-[900ms] ease-[var(--ease-out-soft)] group-hover:scale-[1.07]"
      />
      <div
        className={cn(
          "absolute inset-0 -z-10",
          fill ? "scrim-card" : "scrim-bottom",
        )}
        aria-hidden="true"
      />

      <div
        className={cn(
          "absolute inset-x-0 bottom-0 flex items-end justify-between gap-4",
          fill ? "p-5" : "p-6",
          !showCaption && "justify-end",
        )}
      >
        {showCaption ? (
          <div className="min-w-0">
            <p className="text-[0.6875rem] font-semibold tracking-[0.16em] text-sand uppercase">
              {experience.experienceCount}{" "}
              {pluralise(experience.experienceCount, "experience")}
            </p>
            <h3
              className={cn(
                "mt-1.5 leading-tight text-white",
                fill ? "text-xl" : "text-2xl",
              )}
            >
              <Link
                href={`/tours?theme=${experience.slug}`}
                className="before:absolute before:inset-0 before:content-['']"
              >
                {experience.name}
              </Link>
            </h3>
            <p
              className={cn(
                "mt-1.5 max-w-sm text-sm leading-relaxed text-white/75",
                fill ? "line-clamp-2 hidden sm:block" : "line-clamp-2",
              )}
            >
              {experience.description}
            </p>
          </div>
        ) : (
          <Link
            href={`/tours?theme=${experience.slug}`}
            className="absolute inset-0"
          >
            <span className="sr-only">Browse {experience.name}</span>
          </Link>
        )}
        <span
          aria-hidden="true"
          className={cn(
            "grid shrink-0 place-items-center rounded-full border border-white/35 transition-all duration-300 ease-[var(--ease-out-soft)] group-hover:translate-x-0.5 group-hover:border-coral group-hover:bg-coral group-hover:text-charcoal",
            fill ? "size-10" : "size-11",
          )}
        >
          <ArrowRight className="size-4" />
        </span>
      </div>
    </article>
  );
}
