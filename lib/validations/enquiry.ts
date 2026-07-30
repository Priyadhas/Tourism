import { z } from "zod";

import {
  consent,
  currency,
  enquiryMessage,
  email,
  fullName,
  honeypot,
  isoDate,
  listQuery,
  optionalCountry,
  optionalIsoDate,
  optionalMoney,
  optionalPhone,
  optionalUuid,
  travellerCount,
} from "./common";

/**
 * Public enquiry submission.
 *
 * Parsed on the client for instant feedback and again on the server, where it
 * is the only parse that counts. The honeypot and consent fields are part of
 * the schema rather than bolted on, so they cannot be forgotten at a call site.
 */
export const enquirySchema = z
  .object({
    fullName,
    email,
    phone: optionalPhone,
    country: optionalCountry,

    destinationId: optionalUuid,
    packageId: optionalUuid,

    travelStartDate: optionalIsoDate,
    travelEndDate: optionalIsoDate,

    adults: travellerCount.pipe(
      z.number().min(1, "At least one adult must travel."),
    ),
    children: travellerCount.default(0),

    estimatedBudget: optionalMoney,
    currency: currency.default("USD"),

    preferredContactMethod: z
      .enum(["email", "phone", "whatsapp"])
      .default("email"),

    message: enquiryMessage,

    /** Where the enquiry came from — set by the form, not the visitor. */
    source: z.string().max(60).default("website"),

    consent,

    /** Invisible to real users. Anything here means a bot. */
    website: honeypot,
  })
  .refine(
    (values) =>
      !values.travelEndDate ||
      !values.travelStartDate ||
      values.travelEndDate >= values.travelStartDate,
    {
      message: "The return date cannot be before the departure date.",
      path: ["travelEndDate"],
    },
  )
  .refine(
    (values) =>
      values.preferredContactMethod === "email" || Boolean(values.phone),
    {
      message: "Add a number if you would like us to call or message.",
      path: ["phone"],
    },
  )
  .refine(
    (values) =>
      !values.travelStartDate ||
      values.travelStartDate >= new Date().toISOString().slice(0, 10),
    {
      message: "Please choose a departure date in the future.",
      path: ["travelStartDate"],
    },
  );

export type EnquiryInput = z.infer<typeof enquirySchema>;

/** Admin: change an enquiry's pipeline status. */
export const enquiryStatusSchema = z.object({
  id: z.uuid(),
  status: z.enum([
    "new",
    "contacted",
    "qualified",
    "proposal_sent",
    "converted",
    "closed",
    "spam",
  ]),
});

/** Admin: assign to a colleague. Empty string clears the assignment. */
export const enquiryAssignSchema = z.object({
  id: z.uuid(),
  assignedTo: optionalUuid,
});

export const enquiryNoteSchema = z.object({
  entityId: z.uuid(),
  note: z
    .string()
    .trim()
    .min(1, "Write a note first.")
    .max(4000, "Notes are limited to 4,000 characters."),
  isPrivate: z.coerce.boolean().default(true),
});

/** Admin: convert an enquiry into a booking. */
export const enquiryConvertSchema = z.object({
  enquiryId: z.uuid(),
  packageId: z.uuid("Choose a package to book."),
  availabilityId: optionalUuid,
  travelStartDate: isoDate.optional(),
  adults: travellerCount.pipe(z.number().min(1)),
  children: travellerCount.default(0),
  infants: travellerCount.default(0),
});

/** Enquiry list filters — the shape of the admin table's query string. */
export const enquiryListSchema = listQuery.extend({
  /**
   * Where the enquiry came from. Planner briefs carry far more detail than a
   * contact-form message, so specialists work the two queues differently.
   */
  source: z.enum(["trip-planner", "website", "contact-page", "enquiry-dialog"]).optional(),
  /** Promoted columns from migration 008 — indexed, so these filters stay fast. */
  departureCity: z.string().max(80).optional(),
  tripType: z
    .enum([
      "solo",
      "couple",
      "honeymoon",
      "family",
      "friends",
      "group",
      "corporate",
    ])
    .optional(),
  status: z
    .enum([
      "new",
      "contacted",
      "qualified",
      "proposal_sent",
      "converted",
      "closed",
      "spam",
    ])
    .optional(),
  destination: optionalUuid,
  package: optionalUuid,
  assignedTo: optionalUuid,
  sort: z
    .enum(["created_at", "updated_at", "full_name", "status"])
    .default("created_at"),
});

export type EnquiryListQuery = z.infer<typeof enquiryListSchema>;
export type EnquiryStatusInput = z.infer<typeof enquiryStatusSchema>;
export type EnquiryConvertInput = z.infer<typeof enquiryConvertSchema>;
