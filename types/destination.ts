import type { Coordinates, FAQItem, ImageAsset } from "./common";

export type DestinationCategory =
  | "beach"
  | "mountains"
  | "city"
  | "culture"
  | "adventure";

/** Controls how a card is placed inside the editorial destination grid. */
export type GridEmphasis = "hero" | "tall" | "wide" | "standard";

export interface Attraction {
  name: string;
  description: string;
}

export interface ThingToDo {
  title: string;
  description: string;
  duration: string;
}

export interface Stay {
  name: string;
  style: string;
  description: string;
  priceFrom: number;
  image: ImageAsset;
}

export interface LocalDish {
  name: string;
  description: string;
  whereToTry: string;
}

export interface WeatherPeriod {
  months: string;
  summary: string;
  temperature: string;
}

export interface Destination {
  /**
   * Database id. Optional because the type predates the Supabase integration
   * and is still used for statically-authored fixtures; every record that
   * comes from the database carries one.
   */
  id?: string;
  slug: string;
  name: string;
  country: string;
  region: string;
  continent: string;
  categories: DestinationCategory[];
  tagline: string;
  shortDescription: string;
  overview: string[];
  heroImage: ImageAsset;
  cardImage: ImageAsset;
  gallery: ImageAsset[];
  bestTimeToVisit: {
    window: string;
    detail: string;
  };
  weather: WeatherPeriod[];
  language: string;
  currency: string;
  timeZone: string;
  recommendedDuration: string;
  priceFrom: number;
  rating: number;
  reviewCount: number;
  coordinates: Coordinates;
  attractions: Attraction[];
  thingsToDo: ThingToDo[];
  stays: Stay[];
  food: LocalDish[];
  travelTips: string[];
  faqs: FAQItem[];
  relatedSlugs: string[];
  featured: boolean;
  emphasis: GridEmphasis;
}
