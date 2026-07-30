import Image from "next/image";
import type { ReactNode } from "react";

import { Breadcrumbs, type Crumb } from "@/components/shared/breadcrumbs";
import { cn } from "@/lib/utils";

interface PageHeroProps {
  eyebrow?: string;
  title: string;
  description?: string;
  image: { src: string; alt: string };
  /** Bias the crop when the subject is not in the middle of the frame. */
  imagePosition?: "center" | "top" | "bottom";
  crumbs?: Crumb[];
  size?: "compact" | "tall";
  children?: ReactNode;
  align?: "left" | "center";
  priority?: boolean;
}

/**
 * The dark photographic header every route opens with — it gives the
 * transparent site header something to sit over on every page.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  image,
  imagePosition = "center",
  crumbs,
  size = "compact",
  children,
  align = "left",
  priority = true,
}: PageHeroProps) {
  return (
    <section
      className={cn(
        "on-dark relative isolate flex flex-col justify-end overflow-hidden",
        size === "tall"
          ? "min-h-[82svh] pt-32 pb-14 lg:min-h-[86svh] lg:pb-20"
          : "min-h-[52svh] pt-32 pb-12 lg:min-h-[58svh] lg:pb-16",
      )}
    >
      <div className="absolute inset-0 -z-10">
        <Image
          src={image.src}
          alt={image.alt}
          fill
          priority={priority}
          sizes="100vw"
          className={cn(
            "object-cover",
            imagePosition === "top" && "object-top",
            imagePosition === "bottom" && "object-bottom",
          )}
        />
        <div className="scrim-hero absolute inset-0" />
      </div>

      <div className="container-page">
        {crumbs ? (
          <Breadcrumbs items={crumbs} tone="light" className="mb-6" />
        ) : null}

        <div
          className={cn(
            "max-w-3xl",
            align === "center" && "mx-auto text-center",
          )}
        >
          {eyebrow ? <p className="eyebrow text-sand">{eyebrow}</p> : null}
          <h1
            className={cn(
              "mt-4 leading-[1.04] text-white",
              size === "tall"
                ? "text-[clamp(2.25rem,1.6rem+3.4vw,4.5rem)]"
                : "text-[clamp(2rem,1.5rem+2.6vw,3.75rem)]",
            )}
          >
            {title}
          </h1>
          {description ? (
            <p className="mt-5 max-w-2xl text-[1.0625rem] leading-relaxed text-white/80">
              {description}
            </p>
          ) : null}
        </div>

        {children ? <div className="mt-8">{children}</div> : null}
      </div>
    </section>
  );
}
