"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";

import { Rating } from "@/components/shared/rating";
import { SectionHeading } from "@/components/shared/section-heading";
import { testimonials } from "@/data/testimonials";
import { cn, formatDate } from "@/lib/utils";

export function Testimonials() {
  const [index, setIndex] = useState(0);
  const active = testimonials[index];

  const go = (direction: -1 | 1) =>
    setIndex(
      (current) =>
        (current + direction + testimonials.length) % testimonials.length,
    );

  return (
    <section className="on-dark bg-forest text-white">
      <div className="container-page section-screen">
        <SectionHeading
          eyebrow="Traveller reviews"
          title="What our travellers say"
          description="Collected after return, published unedited."
          tone="light"
          size="compact"
          className="mb-10"
        />

        <div className="grid gap-10 lg:grid-cols-[auto_1fr] lg:gap-16">
          <div className="relative mx-auto size-40 shrink-0 overflow-hidden rounded-full ring-1 ring-white/20 sm:size-48 lg:mx-0">
            <Image
              key={active.id}
              src={active.avatar.src}
              alt={active.avatar.alt}
              fill
              sizes="192px"
              className="object-cover motion-safe:animate-[fade-in_400ms_ease-out]"
            />
          </div>

          <figure className="flex flex-col">
            <Quote
              className="size-9 text-sand/60"
              aria-hidden="true"
            />
            <blockquote
              key={active.id}
              className="mt-5 max-w-3xl font-display text-[clamp(1.375rem,1.1rem+1.1vw,2rem)] leading-[1.35] text-white motion-safe:animate-[fade-in_400ms_ease-out]"
            >
              “{active.quote}”
            </blockquote>

            <figcaption className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <span>
                <span className="block text-[1.0625rem] font-medium text-white">
                  {active.name}
                </span>
                <span className="block text-sm text-white/65">
                  {active.country} · {active.trip}
                </span>
              </span>
              <Rating value={active.rating} tone="light" />
              <time
                dateTime={active.date}
                className="text-sm text-white/50"
              >
                {formatDate(active.date, { month: "long", year: "numeric" })}
              </time>
            </figcaption>

            <div className="mt-10 flex items-center gap-4">
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Previous review"
                className="grid size-11 place-items-center rounded-full border border-white/25 transition-colors hover:bg-white/12"
              >
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Next review"
                className="grid size-11 place-items-center rounded-full border border-white/25 transition-colors hover:bg-white/12"
              >
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>

              <div
                className="ml-2 flex items-center gap-2"
                role="tablist"
                aria-label="Choose a review"
              >
                {testimonials.map((testimonial, dotIndex) => (
                  <button
                    key={testimonial.id}
                    type="button"
                    role="tab"
                    aria-selected={dotIndex === index}
                    aria-label={`Review from ${testimonial.name}`}
                    onClick={() => setIndex(dotIndex)}
                    className={cn(
                      "h-1.5 rounded-full transition-all duration-400 ease-[var(--ease-out-soft)]",
                      dotIndex === index
                        ? "w-8 bg-sand"
                        : "w-3 bg-white/30 hover:bg-white/55",
                    )}
                  />
                ))}
              </div>

              <p aria-live="polite" className="sr-only">
                Showing review {index + 1} of {testimonials.length}
              </p>
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}
