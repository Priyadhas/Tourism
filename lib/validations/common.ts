import { z } from "zod";

/**
 * Shared validation primitives (Zod v4).
 *
 * Every limit here is mirrored by a CHECK constraint in migration 002. Zod is
 * the friendly first pass; the database is what actually holds the line. Client
 * and server both parse with these schemas, and the server parse is the one
 * that counts — a request can always skip the browser.
 */

/**
 * Control characters have no business in a text field.
 *
 * Written with the RegExp constructor so the escape sequences stay readable in
 * source rather than becoming invisible bytes. Tab, newline and carriage
 * return are deliberately left out of the set — multi-line fields need them.
 */
const CONTROL_CHARS = new RegExp(
  "[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F]",
  "g",
);

/** Strips control characters, collapses horizontal whitespace, trims. */
export const sanitisedText = z
  .string()
  .transform((value) =>
    value
      .replace(CONTROL_CHARS, "")
      .replace(/[^\S\n]+/g, " ")
      .trim(),
  );

/** As above but also flattens newlines — for single-line fields. */
export const normalisedText = z
  .string()
  .transform((value) =>
    value.replace(CONTROL_CHARS, "").replace(/\s+/g, " ").trim(),
  );

export const fullName = normalisedText.pipe(
  z
    .string()
    .min(2, "Please enter a name of at least 2 characters.")
    .max(100, "Names are limited to 100 characters."),
);

export const email = normalisedText
  .pipe(
    z
      .string()
      .max(254, "That email address is too long.")
      .pipe(z.email("That email address doesn't look right.")),
  )
  .transform((value) => value.toLowerCase());

/**
 * Phone numbers are normalised to digits with an optional leading +, so the
 * same number typed three ways is stored one way and stays searchable.
 */
export const phone = z
  .string()
  .transform((value) => value.replace(/[\s()\-.]/g, "").trim())
  .pipe(
    z
      .string()
      .regex(/^\+?\d{6,20}$/, "Use digits, spaces and + only.")
      .max(32, "That phone number is too long."),
  );

export const optionalPhone = z
  .union([phone, z.literal("")])
  .optional()
  .transform((value) => (value ? value : undefined));

export const optionalCountry = z
  .string()
  .max(80, "That country name is too long.")
  .optional()
  .transform((value) => {
    const trimmed = value?.replace(CONTROL_CHARS, "").trim();
    return trimmed ? trimmed : undefined;
  });

export const enquiryMessage = sanitisedText.pipe(
  z
    .string()
    .min(10, "A sentence or two helps us give a useful reply.")
    .max(2000, "Please keep messages under 2,000 characters."),
);

/** ISO date (YYYY-MM-DD) as used by <input type="date"> and Postgres `date`. */
export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date.")
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), {
    message: "That is not a real date.",
  });

export const optionalIsoDate = z
  .union([isoDate, z.literal("")])
  .optional()
  .transform((value) => (value ? value : undefined));

export const uuid = z.uuid("That reference is not valid.");

export const optionalUuid = z
  .union([uuid, z.literal("")])
  .optional()
  .transform((value) => (value ? value : undefined));

/** ISO 4217, limited to the currencies the pricing code actually formats. */
export const SUPPORTED_CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "AUD",
  "CAD",
  "CHF",
  "JPY",
  "SGD",
  "AED",
  "NZD",
] as const;

export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export const currency = z.enum(SUPPORTED_CURRENCIES, {
  error: "That currency is not supported.",
});

/** Accepts "1200", "1200.50" or a number; rejects anything negative. */
export const money = z.coerce
  .number({ error: "Enter a valid amount." })
  .min(0, "Amounts cannot be negative.")
  .max(9_999_999_999, "That amount is too large.")
  .refine((value) => Number.isFinite(value), "Enter a valid amount.");

export const optionalMoney = z
  .union([z.literal(""), z.null(), z.undefined(), money])
  .transform((value) =>
    value === "" || value === null || value === undefined
      ? undefined
      : (value as number),
  );

export const travellerCount = z.coerce
  .number({ error: "Enter a number of travellers." })
  .int("Enter a whole number.")
  .min(0, "Traveller counts cannot be negative.")
  .max(60, "For groups over 60 please contact us directly.");

export const slug = normalisedText.pipe(
  z
    .string()
    .min(2, "Web addresses need at least 2 characters.")
    .max(160, "That web address is too long.")
    .regex(
      /^[a-z0-9]+(-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers and hyphens only.",
    ),
);

/** Consent must be explicitly true — an unchecked box is not consent. */
export const consent = z.literal(true, {
  error: "Please accept this to continue.",
});

/**
 * Honeypot. A real person never sees this field, so anything in it means a bot
 * filled the form programmatically. The message is deliberately generic — no
 * point telling the bot which trap it hit.
 */
export const honeypot = z
  .string()
  .max(0, "Submission rejected.")
  .optional()
  .or(z.literal(""));

/** Free-text list fields — highlights, inclusions, itinerary activities. */
export const stringList = z
  .array(normalisedText.pipe(z.string().min(1).max(300)))
  .max(60, "That is more items than we can store.")
  .default([]);

/** An image reference as stored in the gallery_images jsonb columns. */
export const imageAsset = z.object({
  src: z.url("That image address is not valid.").max(1000),
  alt: z.string().max(300).default(""),
  caption: z.string().max(300).optional(),
});

export type ImageAssetInput = z.infer<typeof imageAsset>;

/** Shared list-query parameters for every paginated admin table. */
export const listQuery = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(120).optional(),
  sort: z.string().max(40).optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
  from: optionalIsoDate,
  to: optionalIsoDate,
  archived: z.enum(["active", "archived", "all"]).default("active"),
});

export type ListQuery = z.infer<typeof listQuery>;
