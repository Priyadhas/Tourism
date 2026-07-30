import { Card, CardHeader, Detail } from "@/components/admin/shared/ui";
import { formatShortDate } from "@/lib/utils";
import {
  ACCESSIBILITY_NEEDS,
  ACCOMMODATION_FEATURES,
  ACCOMMODATION_TYPES,
  ACTIVITIES,
  BUDGET_BASIS,
  budgetPerPerson,
  CLIMATES,
  DATE_FLEXIBILITY,
  DEPARTURE_CITIES,
  DIETARY_REQUIREMENTS,
  DURATIONS,
  ENVIRONMENTS,
  FLIGHT_CLASSES,
  INCLUSIONS,
  labelFor,
  labelsFor,
  PACES,
  REGIONS,
  TOUR_STYLES,
  TRIP_TYPES,
} from "@/lib/validations/trip-planner";
import type { Json } from "@/types/database.types";

/**
 * Renders a stored trip-planner brief.
 *
 * The brief is jsonb, so it is read defensively — a row written by an older
 * version of the form, or edited by hand in the SQL editor, should render what
 * it can rather than blank the page. Everything is resolved through the same
 * option lists the form used, so a specialist sees "Luxury resort" rather than
 * `luxury-resort`.
 */
export function TripBriefPanel({ brief }: { brief: Json | null }) {
  if (!brief || typeof brief !== "object" || Array.isArray(brief)) return null;

  const b = brief as Record<string, unknown>;

  const str = (key: string): string | undefined => {
    const value = b[key];
    return typeof value === "string" && value ? value : undefined;
  };

  const num = (key: string): number | undefined => {
    const value = b[key];
    return typeof value === "number" ? value : undefined;
  };

  const bool = (key: string): boolean => b[key] === true;

  const list = (key: string): string[] => {
    const value = b[key];
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string")
      : [];
  };

  const childAges = Array.isArray(b.childAges)
    ? b.childAges.filter((age): age is number => typeof age === "number")
    : [];

  const perPerson = budgetPerPerson({
    budgetRange: str("budgetRange") ?? "unsure",
    budgetAmount: num("budgetAmount"),
    budgetBasis: str("budgetBasis") ?? "per_person",
    adults: num("adults") ?? 1,
    children: num("children") ?? 0,
  });

  const departure =
    str("departureCity") === "other"
      ? (str("departureCityOther") ?? "Other")
      : labelFor(DEPARTURE_CITIES, str("departureCity"));

  return (
    <Card>
      <CardHeader
        title="Trip planner brief"
        description="Submitted through the multi-step planner, not the contact form."
      />

      <div className="divide-y divide-border-subtle">
        {/* ---------------------------------------------------- the trip */}
        <dl className="grid gap-5 p-5 sm:grid-cols-3">
          <Detail label="Travelling from">{departure}</Detail>
          <Detail label="Trip type">
            {labelFor(TRIP_TYPES, str("tripType"))}
          </Detail>
          <Detail label="Looking for">
            {labelFor(ENVIRONMENTS, str("environment"))}
          </Detail>

          <Detail label="Date flexibility">
            {labelFor(DATE_FLEXIBILITY, str("dateFlexibility"))}
          </Detail>
          <Detail label="Length">{labelFor(DURATIONS, str("duration"))}</Detail>
          <Detail label="Regions of interest">
            {labelsFor(REGIONS, list("regions")).join(", ") || "Open to anywhere"}
          </Detail>
        </dl>

        {/* ------------------------------------------------- travellers */}
        <dl className="grid gap-5 p-5 sm:grid-cols-3">
          <Detail label="Travellers">
            {num("adults") ?? 0} adult{(num("adults") ?? 0) === 1 ? "" : "s"}
            {(num("children") ?? 0) > 0
              ? `, ${num("children")} child${num("children") === 1 ? "" : "ren"}`
              : ""}
            {(num("infants") ?? 0) > 0
              ? `, ${num("infants")} infant${num("infants") === 1 ? "" : "s"}`
              : ""}
          </Detail>

          <Detail label="Children's ages">
            {childAges.length > 0 ? (
              childAges.join(", ")
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </Detail>

          <Detail label="Rooms">{num("rooms") ?? 1}</Detail>
        </dl>

        {/* --------------------------------------------- budget & stay */}
        <dl className="grid gap-5 p-5 sm:grid-cols-3">
          <Detail label="Budget">
            {perPerson !== null ? (
              <>
                {str("currency") ?? "AED"} {perPerson.toLocaleString()}
                <span className="block text-xs text-muted-foreground">
                  per person ·{" "}
                  {labelFor(BUDGET_BASIS, str("budgetBasis")).toLowerCase()} as
                  given
                </span>
              </>
            ) : (
              <span className="text-muted-foreground">Not given</span>
            )}
          </Detail>

          <Detail label="Accommodation">
            {labelFor(ACCOMMODATION_TYPES, str("accommodationType"))}
            {list("accommodationFeatures").length > 0 ? (
              <span className="block text-xs text-muted-foreground">
                {labelsFor(
                  ACCOMMODATION_FEATURES,
                  list("accommodationFeatures"),
                ).join(", ")}
              </span>
            ) : null}
          </Detail>

          <Detail label="Flights">
            {labelFor(FLIGHT_CLASSES, str("flightClass"))}
            {bool("directFlightOnly") ? (
              <span className="block text-xs text-muted-foreground">
                Direct only
              </span>
            ) : null}
          </Detail>

          <Detail label="Wants included" className="sm:col-span-3">
            {list("inclusions").length > 0 ? (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {labelsFor(INCLUSIONS, list("inclusions")).map((label) => (
                  <span
                    key={label}
                    className="rounded-full bg-emerald/10 px-2.5 py-0.5 text-xs font-medium text-emerald"
                  >
                    {label}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-muted-foreground">Not specified</span>
            )}
          </Detail>
        </dl>

        {/* ---------------------------------------------------- style */}
        <dl className="grid gap-5 p-5 sm:grid-cols-3">
          <Detail label="Pace">{labelFor(PACES, str("pace"))}</Detail>
          <Detail label="Climate">{labelFor(CLIMATES, str("climate"))}</Detail>
          <Detail label="Tour style">
            {labelFor(TOUR_STYLES, str("tourStyle"))}
            {bool("visaFreePreferred") ? (
              <span className="block text-xs text-muted-foreground">
                Prefers visa-free
              </span>
            ) : null}
          </Detail>

          <Detail label="Interests" className="sm:col-span-3">
            {list("activities").length > 0 ? (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {labelsFor(ACTIVITIES, list("activities")).map((label) => (
                  <span
                    key={label}
                    className="rounded-full bg-ivory-dark px-2.5 py-0.5 text-xs text-charcoal"
                  >
                    {label}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-muted-foreground">Not specified</span>
            )}
          </Detail>
        </dl>

        {/* --------------------------------------------- requirements */}
        {list("dietary").length > 0 ||
        list("accessibility").length > 0 ||
        str("notes") ? (
          <dl className="grid gap-5 p-5">
            {list("dietary").length > 0 ? (
              <Detail label="Food requirements">
                {labelsFor(DIETARY_REQUIREMENTS, list("dietary")).join(", ")}
              </Detail>
            ) : null}

            {list("accessibility").length > 0 ? (
              <Detail label="Accessibility and care">
                {labelsFor(ACCESSIBILITY_NEEDS, list("accessibility")).join(", ")}
              </Detail>
            ) : null}

            {str("notes") ? (
              <Detail label="Their notes">
                <span className="whitespace-pre-wrap">{str("notes")}</span>
              </Detail>
            ) : null}
          </dl>
        ) : null}
      </div>
    </Card>
  );
}

/** Compact summary for the enquiry list — departure city and party size. */
export function tripBriefSummary(brief: Json | null): string | null {
  if (!brief || typeof brief !== "object" || Array.isArray(brief)) return null;

  const b = brief as Record<string, unknown>;
  const from =
    b.departureCity === "other"
      ? String(b.departureCityOther ?? "Other")
      : labelFor(DEPARTURE_CITIES, String(b.departureCity ?? ""));

  return `From ${from} · ${labelFor(TRIP_TYPES, String(b.tripType ?? ""))}`;
}

/** Formats a stored ISO date for the brief panel. */
export function briefDate(value: unknown): string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? formatShortDate(value)
    : "Flexible";
}
