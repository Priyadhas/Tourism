import type { FAQItem, ImageAsset, Review } from "./common";

export type TourDifficulty = "Easy" | "Moderate" | "Challenging";

export type DepartureStatus = "available" | "limited" | "sold-out";

export interface ItineraryDay {
  day: number;
  title: string;
  description: string;
  meals: string[];
  stay: string;
}

export interface Departure {
  id: string;
  /** ISO date (YYYY-MM-DD). */
  date: string;
  price: number;
  status: DepartureStatus;
  spotsLeft?: number;
}

export interface TourAccommodation {
  name: string;
  nights: number;
  location: string;
  description: string;
  image: ImageAsset;
}

export interface TourGuide {
  name: string;
  role: string;
  bio: string;
  languages: string[];
  yearsGuiding: number;
  image: ImageAsset;
}

export interface Tour {
  /** Database id — see the note on Destination.id. */
  id?: string;
  slug: string;
  title: string;
  destinationSlug: string;
  location: string;
  country: string;
  summary: string;
  overview: string[];
  heroImage: ImageAsset;
  gallery: ImageAsset[];
  durationDays: number;
  durationNights: number;
  price: number;
  /** Optional was-price used for honest, sparing comparison pricing. */
  compareAtPrice?: number;
  rating: number;
  reviewCount: number;
  groupSize: { min: number; max: number };
  difficulty: TourDifficulty;
  themes: string[];
  highlights: string[];
  included: string[];
  excluded: string[];
  benefits: string[];
  itinerary: ItineraryDay[];
  departures: Departure[];
  accommodation: TourAccommodation[];
  guide: TourGuide;
  reviews: Review[];
  faqs: FAQItem[];
  featured: boolean;
}
