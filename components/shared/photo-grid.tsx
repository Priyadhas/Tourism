"use client";

import Image from "next/image";
import { useState } from "react";
import { Expand } from "lucide-react";

import { Lightbox } from "@/components/shared/lightbox";
import { cn } from "@/lib/utils";
import type { ImageAsset } from "@/types";

interface PhotoGridProps {
  images: ImageAsset[];
  className?: string;
}

/** Mixed-size photo grid with a lightbox — used on destination and tour pages. */
export function PhotoGrid({ images, className }: PhotoGridProps) {
  const [active, setActive] = useState<number | null>(null);

  return (
    <>
      <ul
        className={cn(
          "grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4",
          className,
        )}
      >
        {images.map((image, index) => (
          <li
            key={image.src}
            className={cn(
              "min-w-0",
              index === 0 && "col-span-2 row-span-2 lg:col-span-2",
            )}
          >
            <button
              type="button"
              onClick={() => setActive(index)}
              className="group relative block h-full w-full overflow-hidden rounded-lg"
              aria-label={`Open image: ${image.alt}`}
            >
              <span
                className={cn(
                  "block w-full",
                  index === 0 ? "aspect-square lg:aspect-4/3" : "aspect-4/3",
                )}
              >
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-cover transition-transform duration-[900ms] ease-[var(--ease-out-soft)] group-hover:scale-[1.06]"
                />
              </span>
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-charcoal/0 transition-colors duration-500 group-hover:bg-charcoal/25"
              />
              <span
                aria-hidden="true"
                className="absolute right-3 bottom-3 grid size-9 place-items-center rounded-full bg-white/90 text-forest opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              >
                <Expand className="size-4" />
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Lightbox
        images={images}
        index={active}
        onClose={() => setActive(null)}
        onNavigate={setActive}
      />
    </>
  );
}
