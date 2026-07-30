import type { Json, Tables } from "@/types/database.types";
import type {
  Attraction,
  Departure,
  Destination,
  DestinationCategory,
  FAQItem,
  GridEmphasis,
  ImageAsset,
  ItineraryDay,
  LocalDish,
  Review,
  Stay,
  ThingToDo,
  Tour,
  TourAccommodation,
  TourDifficulty,
  TourGuide,
  WeatherPeriod,
} from "@/types";

/**
 * Row → view-model mappers.
 *
 * The frontend's `Destination` and `Tour` types are the contract every existing
 * component was written against. Rather than rewrite forty components to a new
 * shape, the database is mapped onto those types here. That keeps the switch
 * from static data to Supabase invisible above this file.
 *
 * Every jsonb column is parsed defensively: a hand-edited row in the SQL editor
 * should degrade to an empty list, not crash a page.
 */

const PLACEHOLDER_IMAGE: ImageAsset = {
  src: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1600&q=80",
  alt: "",
};

/** Parse a jsonb array of objects, discarding anything malformed. */
function jsonArray<T>(
  value: Json | null | undefined,
  guard: (item: unknown) => item is T,
): T[] {
  if (!Array.isArray(value)) return [];

  const output: T[] = [];
  for (const item of value as unknown[]) {
    if (guard(item)) output.push(item);
  }
  return output;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function num(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

/** jsonb string[] — used for highlights, inclusions, travel tips. */
export function toStringList(value: Json | null | undefined): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function isImageAsset(value: unknown): value is ImageAsset {
  return isRecord(value) && typeof value.src === "string";
}

export function toImageList(value: Json | null | undefined): ImageAsset[] {
  return jsonArray(value, isImageAsset).map((image) => ({
    src: image.src,
    alt: str(image.alt),
    caption: typeof image.caption === "string" ? image.caption : undefined,
  }));
}

function toImage(url: string | null, alt: string | null): ImageAsset {
  if (!url) return PLACEHOLDER_IMAGE;
  return { src: url, alt: alt ?? "" };
}

/**
 * Split a description into paragraphs.
 *
 * The `overview: string[]` the frontend expects is stored as one text column,
 * so a blank line is the paragraph break. Keeping it a single column means the
 * admin editor is one textarea rather than a repeater.
 */
export function toParagraphs(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

// ---------------------------------------------------------------------------
// Destination
// ---------------------------------------------------------------------------

const DESTINATION_CATEGORIES = new Set<DestinationCategory>([
  "beach",
  "mountains",
  "city",
  "culture",
  "adventure",
]);

const GRID_EMPHASES = new Set<GridEmphasis>(["hero", "tall", "wide", "standard"]);

function toWeather(value: Json | null): WeatherPeriod[] {
  return jsonArray(value, isRecord).map((entry) => ({
    months: str(entry.months),
    summary: str(entry.summary),
    temperature: str(entry.temperature),
  }));
}

function toAttractions(value: Json | null): Attraction[] {
  return jsonArray(value, isRecord).map((entry) => ({
    name: str(entry.name),
    description: str(entry.description),
  }));
}

function toThingsToDo(value: Json | null): ThingToDo[] {
  return jsonArray(value, isRecord).map((entry) => ({
    title: str(entry.title),
    description: str(entry.description),
    duration: str(entry.duration),
  }));
}

function toStays(value: Json | null): Stay[] {
  return jsonArray(value, isRecord).map((entry) => ({
    name: str(entry.name),
    style: str(entry.style),
    description: str(entry.description),
    priceFrom: num(entry.priceFrom ?? entry.price_from),
    image: isImageAsset(entry.image)
      ? { src: entry.image.src, alt: str(entry.image.alt) }
      : PLACEHOLDER_IMAGE,
  }));
}

function toFood(value: Json | null): LocalDish[] {
  return jsonArray(value, isRecord).map((entry) => ({
    name: str(entry.name),
    description: str(entry.description),
    whereToTry: str(entry.whereToTry ?? entry.where_to_try),
  }));
}

export function toFaqs(value: Json | null): FAQItem[] {
  return jsonArray(value, isRecord).map((entry) => ({
    question: str(entry.question),
    answer: str(entry.answer),
  }));
}

export function mapDestination(row: Tables<"destinations">): Destination {
  const categories = row.categories.filter((category): category is DestinationCategory =>
    DESTINATION_CATEGORIES.has(category as DestinationCategory),
  );

  const heroImage = toImage(row.hero_image_url, row.hero_image_alt);

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    country: row.country,
    region: row.region ?? row.city ?? "",
    continent: row.continent ?? "",
    categories,
    tagline: row.tagline ?? row.short_description ?? "",
    shortDescription: row.short_description ?? "",
    overview: toParagraphs(row.description),
    heroImage,
    // Falls back to the hero so a destination is never card-less.
    cardImage: row.card_image_url
      ? toImage(row.card_image_url, row.card_image_alt)
      : heroImage,
    gallery: toImageList(row.gallery_images),
    bestTimeToVisit: {
      window: row.best_time_to_visit ?? "",
      detail: row.best_time_detail ?? "",
    },
    weather: toWeather(row.weather),
    language: row.language ?? "",
    currency: row.currency ?? "",
    timeZone: row.timezone ?? "",
    recommendedDuration: row.recommended_duration ?? "",
    priceFrom: row.price_from ?? 0,
    rating: row.rating ?? 0,
    reviewCount: row.review_count,
    coordinates: {
      lat: row.latitude ?? 0,
      lng: row.longitude ?? 0,
    },
    attractions: toAttractions(row.attractions),
    thingsToDo: toThingsToDo(row.things_to_do),
    stays: toStays(row.stays),
    food: toFood(row.food),
    travelTips: toStringList(row.travel_tips),
    faqs: toFaqs(row.faqs),
    relatedSlugs: row.related_slugs,
    featured: row.is_featured,
    emphasis: GRID_EMPHASES.has(row.grid_emphasis as GridEmphasis)
      ? (row.grid_emphasis as GridEmphasis)
      : "standard",
  };
}

// ---------------------------------------------------------------------------
// Tour package
// ---------------------------------------------------------------------------

const DIFFICULTIES = new Set<TourDifficulty>(["Easy", "Moderate", "Challenging"]);

function toAccommodation(value: Json | null): TourAccommodation[] {
  return jsonArray(value, isRecord).map((entry) => ({
    name: str(entry.name),
    nights: num(entry.nights),
    location: str(entry.location),
    description: str(entry.description),
    image: isImageAsset(entry.image)
      ? { src: entry.image.src, alt: str(entry.image.alt) }
      : PLACEHOLDER_IMAGE,
  }));
}

function toGuide(value: Json | null): TourGuide {
  if (!isRecord(value)) {
    return {
      name: "",
      role: "",
      bio: "",
      languages: [],
      yearsGuiding: 0,
      image: PLACEHOLDER_IMAGE,
    };
  }

  return {
    name: str(value.name),
    role: str(value.role),
    bio: str(value.bio),
    languages: Array.isArray(value.languages)
      ? value.languages.filter((item): item is string => typeof item === "string")
      : [],
    yearsGuiding: num(value.yearsGuiding ?? value.years_guiding),
    image: isImageAsset(value.image)
      ? { src: value.image.src, alt: str(value.image.alt) }
      : PLACEHOLDER_IMAGE,
  };
}

function toReviews(value: Json | null): Review[] {
  return jsonArray(value, isRecord).map((entry, index) => ({
    id: str(entry.id, `review-${index}`),
    name: str(entry.name),
    country: str(entry.country),
    rating: num(entry.rating, 5),
    date: str(entry.date),
    title: str(entry.title),
    body: str(entry.body),
    avatar: isImageAsset(entry.avatar)
      ? { src: entry.avatar.src, alt: str(entry.avatar.alt) }
      : PLACEHOLDER_IMAGE,
  }));
}

export function mapItineraryDay(row: Tables<"package_itinerary">): ItineraryDay {
  return {
    day: row.day_number,
    title: row.title,
    description: row.description ?? "",
    meals: row.meals,
    stay: row.accommodation ?? "",
  };
}

/**
 * Departure view-model.
 *
 * `spotsLeft` is derived from the slot counts rather than stored, so it cannot
 * drift from what the booking function will actually allow.
 */
export function mapDeparture(row: Tables<"package_availability">, basePrice: number): Departure {
  const remaining = Math.max(row.available_slots - row.booked_slots, 0);

  return {
    id: row.id,
    date: row.start_date,
    price: row.price_override ?? basePrice,
    status:
      row.status === "sold_out" || row.status === "closed"
        ? "sold-out"
        : row.status === "limited"
          ? "limited"
          : "available",
    spotsLeft: remaining,
  };
}

export interface PackageRowWithRelations extends Tables<"tour_packages"> {
  destination?: Pick<Tables<"destinations">, "slug" | "name" | "country"> | null;
  itinerary?: Tables<"package_itinerary">[];
  availability?: Tables<"package_availability">[];
}

export function mapTour(row: PackageRowWithRelations): Tour {
  // The displayed price is the sale price when one is set; the standard price
  // then becomes the struck-through comparison. That is the only honest way to
  // map two DB columns onto the frontend's price/compareAtPrice pair.
  const price = row.sale_price ?? row.base_price;
  const compareAtPrice = row.sale_price ? row.base_price : undefined;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    destinationSlug: row.destination?.slug ?? "",
    location: row.location ?? row.destination?.name ?? "",
    country: row.destination?.country ?? "",
    summary: row.short_description ?? "",
    overview: toParagraphs(row.description),
    heroImage: toImage(row.cover_image_url, row.cover_image_alt),
    gallery: toImageList(row.gallery_images),
    durationDays: row.duration_days,
    durationNights: row.duration_nights,
    price,
    compareAtPrice,
    rating: row.rating ?? 0,
    reviewCount: row.review_count,
    groupSize: {
      min: row.minimum_people,
      max: row.maximum_people ?? row.minimum_people,
    },
    difficulty: DIFFICULTIES.has(row.difficulty as TourDifficulty)
      ? (row.difficulty as TourDifficulty)
      : "Easy",
    themes: row.themes,
    highlights: toStringList(row.highlights),
    included: toStringList(row.included_items),
    excluded: toStringList(row.excluded_items),
    benefits: toStringList(row.benefits),
    itinerary: (row.itinerary ?? [])
      .slice()
      .sort((a, b) => a.day_number - b.day_number)
      .map(mapItineraryDay),
    departures: (row.availability ?? [])
      .slice()
      .sort((a, b) => a.start_date.localeCompare(b.start_date))
      .map((entry) => mapDeparture(entry, price)),
    accommodation: toAccommodation(row.accommodation),
    guide: toGuide(row.guide),
    reviews: toReviews(row.reviews),
    faqs: toFaqs(row.faqs),
    featured: row.is_featured,
  };
}
