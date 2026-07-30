import { z } from "zod";

import {
  currency,
  imageAsset,
  isoDate,
  listQuery,
  money,
  normalisedText,
  optionalIsoDate,
  optionalMoney,
  optionalUuid,
  sanitisedText,
  slug,
  stringList,
  uuid,
} from "./common";

/** One day of an itinerary. Rendered by the dynamic day fields in the form. */
export const itineraryDaySchema = z.object({
  dayNumber: z.coerce
    .number()
    .int()
    .min(1, "Days start at 1.")
    .max(365, "That is a very long trip."),
  title: normalisedText.pipe(
    z
      .string()
      .min(2, "Give the day a title.")
      .max(200, "Titles are limited to 200 characters."),
  ),
  description: sanitisedText
    .pipe(z.string().max(2000, "Please keep day descriptions under 2,000 characters."))
    .optional(),
  accommodation: z.string().max(200).optional(),
  meals: stringList,
  activities: stringList,
});

/** A departure window with its own capacity and optional price override. */
export const availabilitySchema = z
  .object({
    id: optionalUuid,
    packageId: uuid,
    startDate: isoDate,
    endDate: isoDate,
    availableSlots: z.coerce
      .number()
      .int()
      .min(0, "Capacity cannot be negative.")
      .max(500, "That is more places than we can sell."),
    priceOverride: optionalMoney,
    status: z
      .enum(["available", "limited", "sold_out", "closed"])
      .default("available"),
  })
  .refine((values) => values.endDate >= values.startDate, {
    message: "The end date cannot be before the start date.",
    path: ["endDate"],
  });

export type AvailabilityInput = z.infer<typeof availabilitySchema>;

/**
 * The package form.
 *
 * Mirrors the fourteen sections in the admin editor, in the same order, so a
 * validation error always maps to a visible section.
 */
export const packageSchema = z
  .object({
    // 1. basic information
    title: normalisedText.pipe(
      z
        .string()
        .min(3, "Titles need at least 3 characters.")
        .max(160, "Titles are limited to 160 characters."),
    ),
    slug,
    shortDescription: sanitisedText
      .pipe(z.string().max(300, "Keep the summary under 300 characters."))
      .optional(),
    description: sanitisedText
      .pipe(z.string().max(8000, "Descriptions are limited to 8,000 characters."))
      .optional(),

    // 2. destination and category
    destinationId: uuid,
    categoryId: optionalUuid,
    location: z.string().max(160).optional(),

    // 3. pricing
    basePrice: money,
    salePrice: optionalMoney,
    currency: currency.default("USD"),

    // 4. duration and capacity
    durationDays: z.coerce
      .number()
      .int()
      .min(1, "A trip runs for at least one day.")
      .max(365, "That is longer than we can schedule."),
    durationNights: z.coerce.number().int().min(0).max(365).default(0),
    minimumPeople: z.coerce.number().int().min(1).max(200).default(1),
    maximumPeople: z.coerce
      .number()
      .int()
      .min(1)
      .max(500)
      .optional()
      .or(z.literal("").transform(() => undefined)),
    difficulty: z.enum(["Easy", "Moderate", "Challenging"]).optional(),

    // 5-8. editorial lists
    highlights: stringList,
    includedItems: stringList,
    excludedItems: stringList,
    themes: stringList,

    // 9. itinerary
    itinerary: z.array(itineraryDaySchema).max(365).default([]),

    // 10. images
    coverImageUrl: z.url("That image address is not valid.").optional().or(z.literal("")),
    coverImageAlt: z.string().max(300).optional(),
    galleryImages: z.array(imageAsset).max(40).default([]),

    // 11. availability window
    availableFrom: optionalIsoDate,
    availableUntil: optionalIsoDate,

    // 12. policies
    cancellationPolicy: sanitisedText
      .pipe(z.string().max(4000))
      .optional(),
    termsAndConditions: sanitisedText.pipe(z.string().max(4000)).optional(),

    // 13. SEO
    seoTitle: z.string().max(160).optional(),
    seoDescription: z.string().max(300).optional(),

    // 14. publishing
    isActive: z.coerce.boolean().default(false),
    isFeatured: z.coerce.boolean().default(false),
  })
  .refine(
    (values) =>
      values.salePrice === undefined || values.salePrice <= values.basePrice,
    {
      message: "The sale price must not be above the standard price.",
      path: ["salePrice"],
    },
  )
  .refine(
    (values) =>
      values.maximumPeople === undefined ||
      typeof values.maximumPeople !== "number" ||
      values.maximumPeople >= values.minimumPeople,
    {
      message: "The maximum group size must be at least the minimum.",
      path: ["maximumPeople"],
    },
  )
  .refine(
    (values) =>
      !values.availableUntil ||
      !values.availableFrom ||
      values.availableUntil >= values.availableFrom,
    {
      message: "The end of the selling window cannot precede its start.",
      path: ["availableUntil"],
    },
  )
  .refine(
    (values) => values.durationNights <= values.durationDays,
    {
      message: "Nights cannot exceed the number of days.",
      path: ["durationNights"],
    },
  )
  .refine(
    // Publishing without a cover image leaves a hole on the listing page.
    (values) => !values.isActive || Boolean(values.coverImageUrl),
    {
      message: "Add a cover image before publishing.",
      path: ["coverImageUrl"],
    },
  )
  .refine(
    (values) => {
      const days = values.itinerary.map((day) => day.dayNumber);
      return new Set(days).size === days.length;
    },
    {
      message: "Each itinerary day number must be unique.",
      path: ["itinerary"],
    },
  );

export type PackageInput = z.infer<typeof packageSchema>;

export const packageListSchema = listQuery.extend({
  destination: optionalUuid,
  category: optionalUuid,
  status: z.enum(["published", "draft", "all"]).default("all"),
  sort: z
    .enum(["created_at", "title", "base_price", "duration_days"])
    .default("created_at"),
});

/** Public tour listing filters — the shape of /tours query parameters. */
export const publicPackageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(500).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
  search: z.string().max(120).optional(),
  destination: z.string().max(160).optional(),
  category: z.string().max(160).optional(),
  theme: z.string().max(160).optional(),
  difficulty: z.enum(["Easy", "Moderate", "Challenging"]).optional(),
  duration: z.enum(["short", "medium", "long"]).optional(),
  minPrice: z.coerce.number().min(0).max(1_000_000).optional(),
  maxPrice: z.coerce.number().min(0).max(1_000_000).optional(),
  /** Only packages with an open departure from today onward. */
  availableOnly: z.coerce.boolean().default(false),
  sort: z
    .enum(["recommended", "price-asc", "price-desc", "rating", "duration"])
    .default("recommended"),
});

export type PublicPackageQuery = z.infer<typeof publicPackageQuerySchema>;

export const categorySchema = z.object({
  name: normalisedText.pipe(z.string().min(2).max(120)),
  slug,
  description: z.string().max(500).optional(),
  icon: z.string().max(60).optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.coerce.boolean().default(true),
});

export type CategoryInput = z.infer<typeof categorySchema>;
