"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CalendarDays, MapPin, Minus, Plus, Search, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Destination } from "@/types";
import { experiences } from "@/data/experiences";
import { cn, clamp, pluralise } from "@/lib/utils";

const fieldShell =
  "flex min-w-0 flex-1 flex-col gap-1 px-4 py-3 text-left sm:px-5";
const labelClass =
  "flex items-center gap-1.5 text-[0.6875rem] font-semibold tracking-[0.16em] text-emerald uppercase";
const controlClass =
  "w-full truncate border-0 bg-transparent p-0 text-[0.9375rem] text-charcoal focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald";

/** Today in YYYY-MM-DD, used to stop past dates being selected. */
function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function TripSearch({
  className,
  destinations,
}: {
  className?: string;
  /** Loaded by the Server Component that renders the hero. */
  destinations: Destination[];
}) {
  const router = useRouter();
  const [destination, setDestination] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [tripType, setTripType] = useState("");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [travellersOpen, setTravellersOpen] = useState(false);
  const travellersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!travellersOpen) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!travellersRef.current?.contains(event.target as Node)) {
        setTravellersOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setTravellersOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [travellersOpen]);

  const travellers = adults + children;
  const travellersLabel = `${travellers} ${pluralise(travellers, "traveller")}${
    children > 0 ? ` · ${children} ${pluralise(children, "child", "children")}` : ""
  }`;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (destination) params.set("destination", destination);
    if (tripType) params.set("theme", tripType);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    params.set("travellers", String(travellers));
    router.push(`/tours?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "glass-panel w-full rounded-xl p-2 shadow-panel md:rounded-2xl",
        className,
      )}
      aria-label="Search trips"
    >
      <div className="flex flex-col divide-y divide-border-subtle md:flex-row md:items-stretch md:divide-x md:divide-y-0">
        <div className={fieldShell}>
          <label htmlFor="search-destination" className={labelClass}>
            <MapPin className="size-3.5" aria-hidden="true" />
            Destination
          </label>
          <select
            id="search-destination"
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
            className={cn(controlClass, "appearance-none")}
          >
            <option value="">Anywhere</option>
            {destinations.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}, {item.country}
              </option>
            ))}
          </select>
        </div>

        <div className={fieldShell}>
          <label htmlFor="search-from" className={labelClass}>
            <CalendarDays className="size-3.5" aria-hidden="true" />
            Travel dates
          </label>
          <div className="flex items-center gap-2">
            <input
              id="search-from"
              type="date"
              value={from}
              min={todayISO()}
              onChange={(event) => {
                setFrom(event.target.value);
                if (to && event.target.value > to) setTo("");
              }}
              className={cn(controlClass, "min-w-0")}
              aria-label="Departing from"
            />
            <span aria-hidden="true" className="text-olive">
              –
            </span>
            <input
              type="date"
              value={to}
              min={from || todayISO()}
              onChange={(event) => setTo(event.target.value)}
              className={cn(controlClass, "min-w-0")}
              aria-label="Returning by"
            />
          </div>
        </div>

        <div className={cn(fieldShell, "relative")} ref={travellersRef}>
          <span className={labelClass}>
            <Users className="size-3.5" aria-hidden="true" />
            Travellers
          </span>
          <button
            type="button"
            onClick={() => setTravellersOpen((open) => !open)}
            aria-expanded={travellersOpen}
            aria-haspopup="dialog"
            className={cn(controlClass, "text-left")}
          >
            {travellersLabel}
          </button>

          {travellersOpen ? (
            <div
              role="dialog"
              aria-label="Choose travellers"
              className="absolute top-full left-2 z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-lg border border-border-subtle bg-white p-4 shadow-lifted"
            >
              {[
                {
                  key: "adults",
                  label: "Adults",
                  hint: "16 and over",
                  value: adults,
                  set: setAdults,
                  min: 1,
                },
                {
                  key: "children",
                  label: "Children",
                  hint: "Under 16",
                  value: children,
                  set: setChildren,
                  min: 0,
                },
              ].map((row) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-4 py-2"
                >
                  <span>
                    <span className="block text-sm font-medium text-charcoal">
                      {row.label}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {row.hint}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => row.set(clamp(row.value - 1, row.min, 12))}
                      disabled={row.value <= row.min}
                      aria-label={`Remove one ${row.label.toLowerCase().replace(/s$/, "")}`}
                      className="grid size-9 place-items-center rounded-full border border-border-subtle text-forest transition-colors hover:border-emerald hover:text-emerald disabled:opacity-40"
                    >
                      <Minus className="size-3.5" aria-hidden="true" />
                    </button>
                    <span
                      aria-live="polite"
                      className="w-5 text-center text-sm font-medium tabular-nums"
                    >
                      {row.value}
                    </span>
                    <button
                      type="button"
                      onClick={() => row.set(clamp(row.value + 1, row.min, 12))}
                      disabled={row.value >= 12}
                      aria-label={`Add one ${row.label.toLowerCase().replace(/s$/, "")}`}
                      className="grid size-9 place-items-center rounded-full border border-border-subtle text-forest transition-colors hover:border-emerald hover:text-emerald disabled:opacity-40"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                    </button>
                  </span>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setTravellersOpen(false)}
                className="mt-3 w-full rounded-full bg-forest py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald"
              >
                Done
              </button>
            </div>
          ) : null}
        </div>

        <div className={fieldShell}>
          <label htmlFor="search-type" className={labelClass}>
            <Search className="size-3.5" aria-hidden="true" />
            Trip type
          </label>
          <select
            id="search-type"
            value={tripType}
            onChange={(event) => setTripType(event.target.value)}
            className={cn(controlClass, "appearance-none")}
          >
            <option value="">Any style</option>
            {experiences.map((experience) => (
              <option key={experience.slug} value={experience.slug}>
                {experience.name}
              </option>
            ))}
          </select>
        </div>

        <div className="p-2 md:flex md:items-center">
          <Button
            type="submit"
            variant="coral"
            size="lg"
            className="w-full md:w-auto"
          >
            <Search className="size-4" aria-hidden="true" />
            Search
          </Button>
        </div>
      </div>
    </form>
  );
}
