import type { ImageAsset, Season } from "./common";

export interface Experience {
  slug: string;
  name: string;
  description: string;
  image: ImageAsset;
  experienceCount: number;
  /** Lucide icon name resolved through `lib/icons.ts`. */
  icon: string;
  destinationSlugs: string[];
}

export interface Testimonial {
  id: string;
  name: string;
  country: string;
  trip: string;
  rating: number;
  quote: string;
  date: string;
  avatar: ImageAsset;
}

export interface BlogSection {
  heading?: string;
  paragraphs: string[];
  /** Optional pull-quote rendered after the paragraphs. */
  quote?: string;
  image?: ImageAsset;
}

export interface Author {
  name: string;
  role: string;
  avatar: ImageAsset;
}

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readingTimeMinutes: number;
  /** ISO date (YYYY-MM-DD). */
  publishedAt: string;
  updatedAt?: string;
  author: Author;
  image: ImageAsset;
  sections: BlogSection[];
  tags: string[];
  featured: boolean;
  relatedSlugs: string[];
  destinationSlug?: string;
}

export interface SeasonalRecommendation {
  id: string;
  destinationSlug: string;
  destinationName: string;
  country: string;
  season: Season;
  months: string;
  weather: string;
  temperature: string;
  whyNow: string;
  suggestedDuration: string;
  image: ImageAsset;
}

export interface Benefit {
  title: string;
  description: string;
  icon: string;
}

export interface GalleryItem {
  id: string;
  image: ImageAsset;
  label: string;
  location: string;
  /** Layout weight inside the masonry grid. */
  emphasis: "tall" | "wide" | "standard";
}

export interface GuideCategory {
  slug: string;
  title: string;
  description: string;
  icon: string;
  articleSlugs: string[];
}
