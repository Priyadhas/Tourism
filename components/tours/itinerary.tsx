"use client";

import { useState } from "react";
import { BedDouble, ChevronDown, Utensils } from "lucide-react";

import { cn } from "@/lib/utils";
import type { ItineraryDay } from "@/types";

export function Itinerary({ days }: { days: ItineraryDay[] }) {
  const [open, setOpen] = useState<number[]>([days[0]?.day ?? 1]);

  const toggle = (day: number) =>
    setOpen((current) =>
      current.includes(day)
        ? current.filter((item) => item !== day)
        : [...current, day],
    );

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setOpen(days.map((day) => day.day))}
          className="text-sm font-medium text-emerald underline underline-offset-4"
        >
          Expand all days
        </button>
        <button
          type="button"
          onClick={() => setOpen([])}
          className="text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-forest"
        >
          Collapse all
        </button>
      </div>

      <ol className="relative border-l border-border-subtle pl-6 sm:pl-8">
        {days.map((day) => {
          const isOpen = open.includes(day.day);
          const panelId = `itinerary-day-${day.day}`;

          return (
            <li key={day.day} className="relative pb-6 last:pb-0">
              <span
                aria-hidden="true"
                className={cn(
                  "absolute -left-[calc(1.5rem+0.5rem)] top-1.5 grid size-4 place-items-center rounded-full border-2 border-ivory sm:-left-[calc(2rem+0.5rem)]",
                  isOpen ? "bg-coral" : "bg-emerald",
                )}
              />
              <h3>
                <button
                  type="button"
                  onClick={() => toggle(day.day)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="flex w-full items-start justify-between gap-4 text-left"
                >
                  <span>
                    <span className="block text-[0.6875rem] font-semibold tracking-[0.16em] text-emerald uppercase">
                      Day {day.day}
                    </span>
                    <span className="mt-1 block font-display text-lg leading-snug text-forest">
                      {day.title}
                    </span>
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      "mt-1 size-5 shrink-0 text-olive transition-transform duration-300",
                      isOpen && "rotate-180",
                    )}
                  />
                </button>
              </h3>

              <div id={panelId} hidden={!isOpen} className="mt-3">
                <p className="max-w-2xl text-[0.9375rem] leading-relaxed text-muted-foreground">
                  {day.description}
                </p>
                <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[0.8125rem] text-muted-foreground">
                  <li className="inline-flex items-center gap-1.5">
                    <Utensils className="size-3.5 text-olive" aria-hidden="true" />
                    {day.meals.length > 0 ? day.meals.join(", ") : "Meals not included"}
                  </li>
                  <li className="inline-flex items-center gap-1.5">
                    <BedDouble className="size-3.5 text-olive" aria-hidden="true" />
                    {day.stay === "—" ? "Departure day" : day.stay}
                  </li>
                </ul>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
