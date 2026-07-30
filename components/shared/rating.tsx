import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

interface RatingProps {
  value: number;
  reviewCount?: number;
  size?: "sm" | "md";
  tone?: "dark" | "light";
  showStars?: boolean;
  className?: string;
}

export function Rating({
  value,
  reviewCount,
  size = "sm",
  tone = "dark",
  showStars = true,
  className,
}: RatingProps) {
  const rounded = Math.round(value);
  const label = reviewCount
    ? `Rated ${value} out of 5 from ${reviewCount} reviews`
    : `Rated ${value} out of 5`;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5",
        size === "sm" ? "text-[0.8125rem]" : "text-sm",
        tone === "light" ? "text-white" : "text-charcoal",
        className,
      )}
    >
      <span className="sr-only">{label}</span>
      {showStars ? (
        <span className="flex items-center gap-0.5" aria-hidden="true">
          {Array.from({ length: 5 }, (_, index) => (
            <Star
              key={index}
              className={cn(
                size === "sm" ? "size-3.5" : "size-4",
                index < rounded
                  ? "fill-coral text-coral"
                  : tone === "light"
                    ? "text-white/40"
                    : "text-olive/45",
              )}
            />
          ))}
        </span>
      ) : (
        <Star
          className={cn(
            "fill-coral text-coral",
            size === "sm" ? "size-3.5" : "size-4",
          )}
          aria-hidden="true"
        />
      )}
      <span aria-hidden="true" className="font-medium">
        {value.toFixed(1)}
      </span>
      {reviewCount ? (
        <span
          aria-hidden="true"
          className={cn(
            tone === "light" ? "text-white/70" : "text-muted-foreground",
          )}
        >
          ({reviewCount.toLocaleString("en-GB")})
        </span>
      ) : null}
    </span>
  );
}
