/** Shared primitives used across destinations, tours, experiences and editorial. */

export interface ImageAsset {
  /** Fully qualified, optimisation-friendly image URL. */
  src: string;
  /** Descriptive alt text. Empty string only for purely decorative imagery. */
  alt: string;
  /** Optional short caption surfaced in galleries and lightboxes. */
  caption?: string;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface Review {
  id: string;
  name: string;
  country: string;
  rating: number;
  date: string;
  title: string;
  body: string;
  avatar: ImageAsset;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export type Season = "spring" | "summer" | "autumn" | "winter";

export type SortOption =
  | "recommended"
  | "price-asc"
  | "price-desc"
  | "rating"
  | "duration";
