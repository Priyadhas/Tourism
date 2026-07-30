import { ExternalLink, MapPin } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Coordinates } from "@/types";

interface MapPlaceholderProps {
  name: string;
  coordinates: Coordinates;
  className?: string;
}

/**
 * A lightweight stand-in for an embedded map: no third-party script, no
 * layout shift, and a working link out to a real map for now.
 */
export function MapPlaceholder({
  name,
  coordinates,
  className,
}: MapPlaceholderProps) {
  const { lat, lng } = coordinates;
  const href = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=9/${lat}/${lng}`;

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-xl border border-border-subtle bg-ivory-dark",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(135,145,123,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(135,145,123,0.18) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute -top-16 -right-10 size-64 rounded-full bg-emerald/8 blur-2xl"
      />

      <div className="relative flex min-h-64 flex-col items-start justify-end gap-4 p-7">
        <span className="grid size-11 place-items-center rounded-full bg-forest text-sand">
          <MapPin className="size-5" aria-hidden="true" />
        </span>
        <div>
          <p className="font-display text-xl text-forest">{name}</p>
          <p className="mt-1 font-mono text-sm text-muted-foreground tabular-nums">
            {lat.toFixed(4)}°, {lng.toFixed(4)}°
          </p>
        </div>
        <a
          href={href}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-forest/25 bg-white px-5 text-sm font-medium text-forest transition-colors hover:border-forest/60 hover:bg-forest/5"
        >
          Open in maps
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
