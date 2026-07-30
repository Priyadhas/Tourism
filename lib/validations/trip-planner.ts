import { z } from "zod";

import {
  consent,
  email,
  fullName,
  honeypot,
  optionalCountry,
  optionalIsoDate,
  optionalPhone,
  sanitisedText,
  SUPPORTED_CURRENCIES,
} from "./common";

/**
 * Trip planner brief.
 *
 * The option lists below are the single source of truth: the form renders from
 * them and the schema validates against them, so a new option cannot appear in
 * the UI without also being accepted by the server.
 *
 * Everything except the contact block is a *preference* — none of it is
 * authoritative for pricing. It is a brief for a human specialist, and it is
 * stored on the enquiry as structured jsonb so the admin can read it back
 * without parsing prose.
 */

// ---------------------------------------------------------------------------
// Step 1 — the trip
// ---------------------------------------------------------------------------

export const ENVIRONMENTS = [
  { value: "beach", label: "Beach" },
  { value: "island", label: "Island" },
  { value: "mountains", label: "Mountains" },
  { value: "countryside", label: "Countryside" },
  { value: "city", label: "City" },
  { value: "any", label: "Surprise me" },
] as const;

/**
 * Departure cities. Wanderly's enquiry volume is Gulf-weighted, so those are
 * offered first — "Other" keeps the list short without excluding anyone.
 */
export const DEPARTURE_CITIES = [
  { value: "dubai", label: "Dubai" },
  { value: "abu-dhabi", label: "Abu Dhabi" },
  { value: "sharjah", label: "Sharjah" },
  { value: "doha", label: "Doha" },
  { value: "riyadh", label: "Riyadh" },
  { value: "muscat", label: "Muscat" },
  { value: "india", label: "India" },
  { value: "united-kingdom", label: "United Kingdom" },
  { value: "other", label: "Somewhere else" },
] as const;

export const REGIONS = [
  { value: "asia", label: "Asia" },
  { value: "europe", label: "Europe" },
  { value: "middle-east", label: "Middle East" },
  { value: "africa", label: "Africa" },
  { value: "americas", label: "Americas" },
  { value: "oceania", label: "Oceania" },
] as const;

export const DATE_FLEXIBILITY = [
  { value: "exact", label: "Exact dates" },
  { value: "3-days", label: "Give or take 3 days" },
  { value: "7-days", label: "Give or take a week" },
  { value: "flexible", label: "Completely flexible" },
] as const;

export const DURATIONS = [
  { value: "weekend", label: "Long weekend (2–3 nights)" },
  { value: "short", label: "Short break (4–5 nights)" },
  { value: "week", label: "A week (6–8 nights)" },
  { value: "long", label: "Two weeks (9–14 nights)" },
  { value: "extended", label: "Longer than two weeks" },
  { value: "undecided", label: "Not decided" },
] as const;

// ---------------------------------------------------------------------------
// Step 2 — travellers
// ---------------------------------------------------------------------------

export const TRIP_TYPES = [
  { value: "solo", label: "Solo" },
  { value: "couple", label: "Couple" },
  { value: "honeymoon", label: "Honeymoon" },
  { value: "family", label: "Family" },
  { value: "friends", label: "Friends" },
  { value: "group", label: "Group" },
  { value: "corporate", label: "Corporate" },
] as const;

// ---------------------------------------------------------------------------
// Step 3 — budget and stay
// ---------------------------------------------------------------------------

export const BUDGET_BASIS = [
  { value: "per_person", label: "Per person" },
  { value: "total", label: "Total for the trip" },
] as const;

/**
 * Ranges are stored as their lower and upper bound in the chosen currency, so
 * a saved brief still reads correctly if these labels are ever re-worded.
 */
export const BUDGET_RANGES = [
  { value: "under-2000", label: "Under 2,000", min: 0, max: 2000 },
  { value: "2000-5000", label: "2,000 – 5,000", min: 2000, max: 5000 },
  { value: "5000-10000", label: "5,000 – 10,000", min: 5000, max: 10000 },
  { value: "10000-20000", label: "10,000 – 20,000", min: 10000, max: 20000 },
  { value: "20000-plus", label: "20,000 and above", min: 20000, max: null },
  { value: "custom", label: "A specific figure", min: null, max: null },
  { value: "unsure", label: "Not sure yet", min: null, max: null },
] as const;

export const ACCOMMODATION_TYPES = [
  { value: "budget", label: "Budget hotel" },
  { value: "3-star", label: "3-star hotel" },
  { value: "4-star", label: "4-star hotel" },
  { value: "5-star", label: "5-star hotel" },
  { value: "luxury-resort", label: "Luxury resort" },
  { value: "villa", label: "Villa" },
  { value: "apartment", label: "Apartment" },
  { value: "hostel", label: "Hostel" },
  { value: "any", label: "No preference" },
] as const;

export const ACCOMMODATION_FEATURES = [
  { value: "private-pool", label: "Private pool" },
  { value: "beachfront", label: "Beachfront" },
  { value: "city-centre", label: "City centre" },
  { value: "sea-view", label: "Sea view" },
  { value: "family-rooms", label: "Family rooms" },
  { value: "spa", label: "Spa" },
] as const;

export const FLIGHT_CLASSES = [
  { value: "economy", label: "Economy" },
  { value: "premium-economy", label: "Premium economy" },
  { value: "business", label: "Business" },
  { value: "none", label: "Not booking flights" },
] as const;

export const INCLUSIONS = [
  { value: "flights", label: "Flights" },
  { value: "hotel", label: "Hotel" },
  { value: "airport-transfer", label: "Airport transfers" },
  { value: "breakfast", label: "Daily breakfast" },
  { value: "all-meals", label: "All meals" },
  { value: "local-transport", label: "Local transport" },
  { value: "guide", label: "Tour guide" },
  { value: "attraction-tickets", label: "Attraction tickets" },
  { value: "visa", label: "Visa assistance" },
  { value: "insurance", label: "Travel insurance" },
] as const;

// ---------------------------------------------------------------------------
// Step 4 — interests
// ---------------------------------------------------------------------------

export const ACTIVITIES = [
  { value: "beaches", label: "Beaches" },
  { value: "food", label: "Food" },
  { value: "history", label: "History" },
  { value: "nature", label: "Nature" },
  { value: "adventure", label: "Adventure" },
  { value: "wellness", label: "Wellness" },
  { value: "nightlife", label: "Nightlife" },
  { value: "shopping", label: "Shopping" },
  { value: "photography", label: "Photography" },
  { value: "wildlife", label: "Wildlife" },
  { value: "diving", label: "Diving & snorkelling" },
  { value: "hiking", label: "Hiking" },
] as const;

export const PACES = [
  { value: "relaxed", label: "Relaxed", hint: "Long mornings, little scheduled" },
  { value: "balanced", label: "Balanced", hint: "One or two things a day" },
  { value: "packed", label: "Activity-packed", hint: "Make the most of every day" },
] as const;

export const CLIMATES = [
  { value: "warm", label: "Warm and sunny" },
  { value: "tropical", label: "Tropical" },
  { value: "cool", label: "Cool weather" },
  { value: "snow", label: "Snow" },
  { value: "any", label: "No preference" },
] as const;

export const TOUR_STYLES = [
  { value: "private", label: "Private" },
  { value: "group", label: "Small group" },
  { value: "any", label: "Either is fine" },
] as const;

// ---------------------------------------------------------------------------
// Step 5 — requirements
// ---------------------------------------------------------------------------

export const DIETARY_REQUIREMENTS = [
  { value: "halal", label: "Halal" },
  { value: "vegetarian", label: "Vegetarian" },
  { value: "vegan", label: "Vegan" },
  { value: "gluten-free", label: "Gluten free" },
  { value: "nut-allergy", label: "Nut allergy" },
  { value: "other", label: "Something else" },
] as const;

export const ACCESSIBILITY_NEEDS = [
  { value: "step-free", label: "Step-free access" },
  { value: "wheelchair", label: "Wheelchair user" },
  { value: "elderly", label: "Travelling with elderly companions" },
  { value: "medical", label: "Medical considerations" },
  { value: "child-friendly", label: "Child-friendly facilities" },
  { value: "prayer-facilities", label: "Prayer facilities" },
] as const;

// ---------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------

const values = <T extends readonly { value: string }[]>(options: T) =>
  options.map((option) => option.value) as [string, ...string[]];

/** The brief itself — everything gathered before a recommendation is shown. */
export const tripBriefSchema = z
  .object({
    // Step 1
    environment: z.enum(values(ENVIRONMENTS)).default("any"),
    departureCity: z.enum(values(DEPARTURE_CITIES)).default("dubai"),
    departureCityOther: z.string().max(80).optional(),
    regions: z.array(z.enum(values(REGIONS))).max(6).default([]),
    departureDate: optionalIsoDate,
    returnDate: optionalIsoDate,
    dateFlexibility: z.enum(values(DATE_FLEXIBILITY)).default("flexible"),
    duration: z.enum(values(DURATIONS)).default("undecided"),

    // Step 2
    tripType: z.enum(values(TRIP_TYPES)).default("couple"),
    adults: z.coerce.number().int().min(1, "At least one adult.").max(40),
    children: z.coerce.number().int().min(0).max(20).default(0),
    infants: z.coerce.number().int().min(0).max(10).default(0),
    // One entry per child, so hotel and flight pricing can be quoted properly.
    childAges: z.array(z.coerce.number().int().min(0).max(17)).max(20).default([]),
    rooms: z.coerce.number().int().min(1).max(20).default(1),

    // Step 3
    budgetBasis: z.enum(values(BUDGET_BASIS)).default("per_person"),
    budgetRange: z.enum(values(BUDGET_RANGES)).default("unsure"),
    budgetAmount: z.coerce.number().min(0).max(10_000_000).optional(),
    currency: z.enum(SUPPORTED_CURRENCIES).default("AED"),
    accommodationType: z.enum(values(ACCOMMODATION_TYPES)).default("any"),
    accommodationFeatures: z
      .array(z.enum(values(ACCOMMODATION_FEATURES)))
      .max(6)
      .default([]),
    flightClass: z.enum(values(FLIGHT_CLASSES)).default("economy"),
    directFlightOnly: z.coerce.boolean().default(false),
    inclusions: z.array(z.enum(values(INCLUSIONS))).max(10).default([]),

    // Step 4
    activities: z.array(z.enum(values(ACTIVITIES))).max(12).default([]),
    pace: z.enum(values(PACES)).default("balanced"),
    climate: z.enum(values(CLIMATES)).default("any"),
    tourStyle: z.enum(values(TOUR_STYLES)).default("any"),
    visaFreePreferred: z.coerce.boolean().default(false),

    // Step 5
    dietary: z.array(z.enum(values(DIETARY_REQUIREMENTS))).max(6).default([]),
    accessibility: z.array(z.enum(values(ACCESSIBILITY_NEEDS))).max(6).default([]),
    notes: sanitisedText
      .pipe(z.string().max(1500, "Please keep notes under 1,500 characters."))
      .optional(),
  })
  .refine(
    (brief) =>
      !brief.returnDate ||
      !brief.departureDate ||
      brief.returnDate >= brief.departureDate,
    { message: "The return date cannot be before the departure.", path: ["returnDate"] },
  )
  .refine(
    (brief) =>
      !brief.departureDate ||
      brief.departureDate >= new Date().toISOString().slice(0, 10),
    { message: "Choose a departure date in the future.", path: ["departureDate"] },
  )
  .refine(
    // One age per child, so the brief is actually usable for quoting.
    (brief) => brief.childAges.length === brief.children,
    { message: "Give an age for each child.", path: ["childAges"] },
  )
  .refine(
    (brief) => brief.budgetRange !== "custom" || brief.budgetAmount !== undefined,
    { message: "Enter your figure.", path: ["budgetAmount"] },
  )
  .refine(
    (brief) => brief.rooms <= brief.adults + brief.children,
    { message: "That is more rooms than travellers.", path: ["rooms"] },
  );

export type TripBrief = z.infer<typeof tripBriefSchema>;

/**
 * The full submission: the brief plus contact details.
 *
 * Contact details are deliberately collected *after* the recommendation is
 * shown — asking for an email before giving anything back is the single
 * biggest cause of abandonment on a form this long.
 */
export const tripPlanSubmissionSchema = z.object({
  brief: tripBriefSchema,
  fullName,
  email,
  phone: optionalPhone,
  country: optionalCountry,
  preferredContactMethod: z.enum(["email", "phone", "whatsapp"]).default("email"),
  message: sanitisedText.pipe(z.string().max(1500)).optional(),
  /** Set from the recommendation the visitor was shown, for context. */
  suggestedDestinationId: z.string().uuid().optional(),
  suggestedPackageId: z.string().uuid().optional(),
  consent,
  website: honeypot,
});

export type TripPlanSubmission = z.infer<typeof tripPlanSubmissionSchema>;

/** Human-readable label for a stored value — used by the admin detail view. */
export function labelFor(
  options: readonly { value: string; label: string }[],
  value: string | null | undefined,
): string {
  if (!value) return "—";
  return options.find((option) => option.value === value)?.label ?? value;
}

export function labelsFor(
  options: readonly { value: string; label: string }[],
  selected: string[] | null | undefined,
): string[] {
  if (!selected || selected.length === 0) return [];
  return selected.map((value) => labelFor(options, value));
}

/** Turn a duration bucket into a nights range for matching against packages. */
export function durationToNights(
  duration: string,
): { min: number; max: number } | null {
  switch (duration) {
    case "weekend":
      return { min: 2, max: 3 };
    case "short":
      return { min: 4, max: 5 };
    case "week":
      return { min: 6, max: 8 };
    case "long":
      return { min: 9, max: 14 };
    case "extended":
      return { min: 15, max: 60 };
    default:
      return null;
  }
}

/** Resolve a budget selection to a comparable per-person figure, if possible. */
export function budgetPerPerson(brief: {
  budgetRange: string;
  budgetAmount?: number;
  budgetBasis: string;
  adults: number;
  children: number;
}): number | null {
  const range = BUDGET_RANGES.find((entry) => entry.value === brief.budgetRange);

  const total =
    brief.budgetRange === "custom"
      ? (brief.budgetAmount ?? null)
      : (range?.max ?? range?.min ?? null);

  if (total === null) return null;
  if (brief.budgetBasis === "per_person") return total;

  const payingTravellers = Math.max(brief.adults + brief.children, 1);
  return Math.round(total / payingTravellers);
}
