import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/utils";

interface PriceDisplayProps {
  value: number;
  compareAt?: number;
  prefix?: string;
  suffix?: string;
  size?: "sm" | "md" | "lg";
  tone?: "dark" | "light";
  className?: string;
}

export function PriceDisplay({
  value,
  compareAt,
  prefix = "from",
  suffix = "per person",
  size = "md",
  tone = "dark",
  className,
}: PriceDisplayProps) {
  const light = tone === "light";

  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-1.5", className)}>
      {prefix ? (
        <span
          className={cn(
            "text-xs",
            light ? "text-white/70" : "text-muted-foreground",
          )}
        >
          {prefix}
        </span>
      ) : null}
      <span
        className={cn(
          "font-display leading-none tracking-tight",
          size === "sm" && "text-lg",
          size === "md" && "text-2xl",
          size === "lg" && "text-[2rem]",
          light ? "text-white" : "text-forest",
        )}
      >
        {formatPrice(value)}
      </span>
      {compareAt && compareAt > value ? (
        <span
          className={cn(
            "text-sm line-through",
            light ? "text-white/55" : "text-olive",
          )}
        >
          {formatPrice(compareAt)}
        </span>
      ) : null}
      {suffix ? (
        <span
          className={cn(
            "text-xs",
            light ? "text-white/70" : "text-muted-foreground",
          )}
        >
          {suffix}
        </span>
      ) : null}
    </p>
  );
}
