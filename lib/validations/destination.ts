import { z } from "zod";

import {
  imageAsset,
  listQuery,
  normalisedText,
  optionalMoney,
  sanitisedText,
  slug,
  stringList,
} from "./common";

/** Matches the DestinationCategory union the existing frontend filters on. */
export const DESTINATION_CATEGORIES = [
  "beach",
  "mountains",
  "city",
  "culture",
  "adventure",
] as const;

const weatherPeriod = z.object({
  months: z.string().max(80),
  summary: z.string().max(400),
  temperature: z.string().max(60),
});

const attraction = z.object({
  name: z.string().max(160),
  description: z.string().max(800),
});

const thingToDo = z.object({
  title: z.string().max(160),
  description: z.string().max(800),
  duration: z.string().max(80),
});

const stay = z.object({
  name: z.string().max(160),
  style: z.string().max(80),
  description: z.string().max(800),
  priceFrom: z.coerce.number().min(0).max(1_000_000),
  image: imageAsset,
});

const localDish = z.object({
  name: z.string().max(160),
  description: z.string().max(800),
  whereToTry: z.string().max(200),
});

const faq = z.object({
  question: z.string().max(300),
  answer: z.string().max(2000),
});

export const destinationSchema = z.object({
  // Basic information
  name: normalisedText.pipe(
    z
      .string()
      .min(2, "Destination names need at least 2 characters.")
      .max(160, "Names are limited to 160 characters."),
  ),
  slug,
  country: normalisedText.pipe(
    z.string().min(2, "Enter a country.").max(80),
  ),
  city: z.string().max(120).optional(),
  region: z.string().max(120).optional(),
  continent: z.string().max(60).optional(),
  tagline: z.string().max(200).optional(),

  shortDescription: sanitisedText
    .pipe(z.string().max(400, "Keep the summary under 400 characters."))
    .optional(),
  description: sanitisedText
    .pipe(z.string().max(8000, "Descriptions are limited to 8,000 characters."))
    .optional(),

  categories: z.array(z.enum(DESTINATION_CATEGORIES)).max(5).default([]),

  // Practical detail
  bestTimeToVisit: z.string().max(200).optional(),
  bestTimeDetail: z.string().max(600).optional(),
  currency: z.string().max(40).optional(),
  language: z.string().max(120).optional(),
  timezone: z.string().max(60).optional(),
  averageTemperature: z.string().max(60).optional(),
  recommendedDuration: z.string().max(60).optional(),
  priceFrom: optionalMoney,

  latitude: z.coerce
    .number()
    .min(-90, "Latitude runs from -90 to 90.")
    .max(90, "Latitude runs from -90 to 90.")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  longitude: z.coerce
    .number()
    .min(-180, "Longitude runs from -180 to 180.")
    .max(180, "Longitude runs from -180 to 180.")
    .optional()
    .or(z.literal("").transform(() => undefined)),

  // Imagery
  heroImageUrl: z.url("That image address is not valid.").optional().or(z.literal("")),
  heroImageAlt: z.string().max(300).optional(),
  cardImageUrl: z.url("That image address is not valid.").optional().or(z.literal("")),
  cardImageAlt: z.string().max(300).optional(),
  galleryImages: z.array(imageAsset).max(40).default([]),

  // Editorial content the public detail page renders
  weather: z.array(weatherPeriod).max(12).default([]),
  attractions: z.array(attraction).max(30).default([]),
  thingsToDo: z.array(thingToDo).max(30).default([]),
  stays: z.array(stay).max(20).default([]),
  food: z.array(localDish).max(20).default([]),
  travelTips: stringList,
  faqs: z.array(faq).max(30).default([]),
  relatedSlugs: z.array(z.string().max(160)).max(12).default([]),

  gridEmphasis: z.enum(["hero", "tall", "wide", "standard"]).default("standard"),

  // SEO and publishing
  seoTitle: z.string().max(160).optional(),
  seoDescription: z.string().max(300).optional(),
  isActive: z.coerce.boolean().default(false),
  isFeatured: z.coerce.boolean().default(false),
});

export type DestinationInput = z.infer<typeof destinationSchema>;

export const destinationListSchema = listQuery.extend({
  country: z.string().max(80).optional(),
  category: z.enum(DESTINATION_CATEGORIES).optional(),
  status: z.enum(["published", "draft", "all"]).default("all"),
  sort: z.enum(["created_at", "name", "country"]).default("created_at"),
});
