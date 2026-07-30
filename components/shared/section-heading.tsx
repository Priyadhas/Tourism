import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  link?: { label: string; href: string };
  align?: "left" | "center";
  tone?: "dark" | "light";
  /** `compact` trims the type scale for full-screen sections. */
  size?: "default" | "compact";
  as?: "h2" | "h3";
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  link,
  align = "left",
  tone = "dark",
  size = "default",
  as: Heading = "h2",
  className,
}: SectionHeadingProps) {
  const light = tone === "light";
  const compact = size === "compact";

  return (
    <div
      className={cn(
        "flex flex-col gap-5 md:flex-row md:items-end md:justify-between",
        align === "center" && "md:flex-col md:items-center md:text-center",
        className,
      )}
    >
      <div
        className={cn(
          "max-w-2xl",
          align === "center" && "mx-auto text-center",
        )}
      >
        {eyebrow ? (
          <p
            className={cn(
              "eyebrow mb-3",
              light ? "text-sand" : "text-emerald",
            )}
          >
            {eyebrow}
          </p>
        ) : null}
        <Heading
          className={cn(
            "leading-[1.08]",
            compact
              ? "text-[clamp(1.75rem,1.3rem+1.6vw,2.625rem)]"
              : "text-[clamp(1.875rem,1.35rem+2.2vw,3.25rem)]",
            light ? "text-white" : "text-forest",
          )}
        >
          {title}
        </Heading>
        {description ? (
          <p
            className={cn(
              "leading-relaxed",
              compact ? "mt-3 text-[0.9375rem]" : "mt-4 text-[1.0625rem]",
              light ? "text-ivory/80" : "text-muted-foreground",
            )}
          >
            {description}
          </p>
        ) : null}
      </div>

      {link ? (
        <Link
          href={link.href}
          className={cn(
            "group inline-flex shrink-0 items-center gap-2 text-[0.9375rem] font-medium transition-colors",
            light
              ? "text-sand hover:text-white"
              : "text-forest hover:text-emerald",
          )}
        >
          {link.label}
          <span
            className={cn(
              "grid size-9 place-items-center rounded-full border transition-all duration-300 ease-[var(--ease-out-soft)] group-hover:translate-x-0.5",
              light
                ? "border-sand/45 group-hover:bg-white/12"
                : "border-forest/25 group-hover:border-emerald group-hover:bg-emerald group-hover:text-white",
            )}
          >
            <ArrowRight className="size-4" aria-hidden="true" />
          </span>
        </Link>
      ) : null}
    </div>
  );
}
