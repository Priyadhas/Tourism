import Link from "next/link";

import { cn } from "@/lib/utils";

interface LogoProps {
  tone?: "dark" | "light";
  className?: string;
  showTagline?: boolean;
}

export function Logo({ tone = "dark", className, showTagline }: LogoProps) {
  const light = tone === "light";

  return (
    <Link
      href="/"
      className={cn("group inline-flex items-center gap-2.5", className)}
      aria-label="Wanderly — home"
    >
      <span
        className={cn(
          "grid size-9 place-items-center rounded-full transition-colors duration-300",
          light ? "bg-white/15 backdrop-blur-md" : "bg-forest",
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="size-4.5" fill="none">
          <path
            d="M12 21s7-6.03 7-11a7 7 0 1 0-14 0c0 4.97 7 11 7 11Z"
            stroke={light ? "#F7F4ED" : "#D8C3A5"}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="10" r="2.4" fill={light ? "#E9785D" : "#E9785D"} />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[1.375rem] tracking-tight",
            light ? "text-white" : "text-forest",
          )}
        >
          Wanderly
        </span>
        {showTagline ? (
          <span
            className={cn(
              "mt-1 text-[0.625rem] tracking-[0.2em] uppercase",
              light ? "text-white/65" : "text-olive",
            )}
          >
            Go further. Feel more.
          </span>
        ) : null}
      </span>
    </Link>
  );
}
