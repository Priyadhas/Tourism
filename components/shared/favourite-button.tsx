"use client";

import { useState } from "react";
import { Heart } from "lucide-react";

import { useSavedTrips } from "@/hooks/use-saved-trips";
import { cn } from "@/lib/utils";
import type { SavedItem } from "@/types";

interface FavouriteButtonProps {
  id: string;
  type: SavedItem["type"];
  label: string;
  variant?: "overlay" | "solid" | "inline";
  className?: string;
}

export function FavouriteButton({
  id,
  type,
  label,
  variant = "overlay",
  className,
}: FavouriteButtonProps) {
  const { isSaved, toggle, hydrated } = useSavedTrips();
  const [announcement, setAnnouncement] = useState("");
  const saved = hydrated && isSaved(id);

  const handleClick = () => {
    const nowSaved = toggle(id, type);
    setAnnouncement(
      nowSaved ? `${label} saved to your trips` : `${label} removed from your trips`,
    );
  };

  if (variant === "inline") {
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          aria-pressed={saved}
          className={cn(
            "inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-[0.9375rem] font-medium transition-colors duration-300",
            saved
              ? "border-coral bg-coral-100 text-coral-600"
              : "border-forest/25 text-forest hover:border-forest/60 hover:bg-forest/5",
            className,
          )}
        >
          <Heart
            className={cn("size-4", saved && "fill-coral text-coral")}
            aria-hidden="true"
          />
          {saved ? "Saved" : "Save destination"}
        </button>
        <span aria-live="polite" className="sr-only">
          {announcement}
        </span>
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${label} from saved trips` : `Save ${label} to your trips`}
        className={cn(
          "grid size-10 place-items-center rounded-full transition-[background-color,transform] duration-300 ease-[var(--ease-out-soft)] hover:scale-105 active:scale-95",
          variant === "overlay"
            ? "border border-white/40 bg-charcoal/35 text-white backdrop-blur-md hover:bg-charcoal/55"
            : "border border-border-subtle bg-white text-forest hover:bg-ivory",
          className,
        )}
      >
        <Heart
          className={cn("size-[1.05rem]", saved && "fill-coral text-coral")}
          aria-hidden="true"
        />
      </button>
      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </>
  );
}
