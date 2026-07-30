"use client";

import Image from "next/image";
import { useState } from "react";

import { Lightbox } from "@/components/shared/lightbox";
import { SectionHeading } from "@/components/shared/section-heading";
import { buttonClasses } from "@/components/ui/button";
import { galleryItems } from "@/data/site-content";
import { cn } from "@/lib/utils";

const SPAN: Record<string, string> = {
  tall: "sm:row-span-2",
  wide: "sm:col-span-2",
  standard: "",
};

export function TravelGallery() {
  const [active, setActive] = useState<number | null>(null);
  const images = galleryItems.map((item) => ({
    ...item.image,
    caption: `${item.label} — ${item.location}`,
  }));

  return (
    <section className="section-screen">
      <div className="container-page flex min-h-0 w-full flex-1 flex-col">
        <SectionHeading
          eyebrow="Travel gallery"
          title="Moments from our journeys"
          description="Photographs taken by our guides and travellers, on the trips you can book from this page."
          size="compact"
          className="mb-7"
        />

        <ul className="grid auto-rows-[160px] grid-cols-2 gap-3 sm:auto-rows-[180px] sm:grid-cols-4 sm:gap-4 lg:auto-rows-[minmax(0,1fr)] lg:grid-rows-3 section-fill">
          {galleryItems.map((item, index) => (
            <li
              key={item.id}
              className={cn("min-w-0", SPAN[item.emphasis])}
            >
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-label={`Open image: ${item.label}, ${item.location}`}
                className="group relative block h-full w-full overflow-hidden rounded-lg"
              >
                <Image
                  src={item.image.src}
                  alt={item.image.alt}
                  fill
                  sizes="(max-width: 640px) 50vw, 25vw"
                  className="object-cover transition-transform duration-[900ms] ease-[var(--ease-out-soft)] group-hover:scale-[1.07]"
                />
                <span
                  aria-hidden="true"
                  className="scrim-bottom absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 translate-y-2 p-4 text-left opacity-0 transition-all duration-500 ease-[var(--ease-out-soft)] group-hover:translate-y-0 group-hover:opacity-100"
                >
                  <span className="block text-[0.9375rem] font-medium text-white">
                    {item.label}
                  </span>
                  <span className="block text-xs text-white/75">
                    {item.location}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={() => setActive(0)}
            className={buttonClasses("outline", "lg")}
          >
            View Travel Gallery
          </button>
        </div>
      </div>

      <Lightbox
        images={images}
        index={active}
        onClose={() => setActive(null)}
        onNavigate={setActive}
      />
    </section>
  );
}
