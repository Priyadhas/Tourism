import { z } from "zod";

import {
  consent,
  email,
  fullName,
  honeypot,
  isoDate,
  listQuery,
  money,
  optionalCountry,
  optionalIsoDate,
  optionalPhone,
  optionalUuid,
  sanitisedText,
  travellerCount,
  uuid,
} from "./common";

/**
 * Additional traveller details.
 *
 * Passport and medical fields are optional at booking time — they are usually
 * collected later — and are treated as sensitive everywhere downstream.
 */
export const travellerSchema = z.object({
  fullName,
  travellerType: z.enum(["adult", "child", "infant"]).default("adult"),
  dateOfBirth: optionalIsoDate,
  gender: z.string().max(40).optional(),
  nationality: z.string().max(80).optional(),
  passportNumber: z
    .string()
    .trim()
    .max(40, "That passport number is too long.")
    .optional()
    .transform((value) => (value ? value : undefined)),
  passportExpiryDate: optionalIsoDate,
  dietaryRequirements: z.string().max(500).optional(),
  medicalNotes: z.string().max(500).optional(),
});

export type TravellerInput = z.infer<typeof travellerSchema>;

/**
 * Public booking submission.
 *
 * Note what is absent: subtotal, tax, discount and total. The browser cannot
 * send a price, because `create_booking()` calculates it from the package and
 * departure. Anything the client sent would be ignored, so it is not accepted
 * in the first place.
 */
export const bookingSchema = z
  .object({
    packageId: uuid,
    availabilityId: optionalUuid,

    leadTravellerName: fullName,
    leadTravellerEmail: email,
    leadTravellerPhone: optionalPhone,
    leadTravellerCountry: optionalCountry,

    /** Only used when no departure was selected. */
    travelStartDate: optionalIsoDate,

    adults: travellerCount.pipe(
      z.number().min(1, "At least one adult must travel."),
    ),
    children: travellerCount.default(0),
    infants: travellerCount.default(0),

    travellers: z.array(travellerSchema).max(60).default([]),

    specialRequests: sanitisedText
      .pipe(z.string().max(1000, "Please keep this under 1,000 characters."))
      .optional(),

    acceptTerms: z.literal(true, {
      error: "Please accept the booking conditions to continue.",
    }),
    consent,

    /**
     * Client-generated, stable for the lifetime of one form session. A retried
     * submission carries the same key and returns the original booking rather
     * than creating a second one.
     */
    idempotencyKey: z.string().min(8).max(80).optional(),

    website: honeypot,
  })
  .refine((values) => values.adults + values.children + values.infants >= 1, {
    message: "A booking needs at least one traveller.",
    path: ["adults"],
  })
  .refine((values) => values.adults + values.children + values.infants <= 30, {
    message: "For groups over 30 please contact us directly.",
    path: ["adults"],
  })
  .refine(
    (values) => Boolean(values.availabilityId) || Boolean(values.travelStartDate),
    {
      message: "Choose a departure date.",
      path: ["availabilityId"],
    },
  );

export type BookingInput = z.infer<typeof bookingSchema>;

/** Server-side price quote request, used by the booking form's summary step. */
export const quoteSchema = z.object({
  packageId: uuid,
  availabilityId: optionalUuid,
  adults: travellerCount,
  children: travellerCount.default(0),
  infants: travellerCount.default(0),
});

export type QuoteInput = z.infer<typeof quoteSchema>;

/**
 * Admin: change a booking's status.
 *
 * Which transitions are legal is decided by the database trigger
 * `guard_booking_transitions`, not here — this only checks the shape.
 */
export const bookingStatusSchema = z
  .object({
    id: uuid,
    status: z.enum([
      "pending",
      "under_review",
      "confirmed",
      "completed",
      "cancelled",
      "rejected",
      "refunded",
    ]),
    reason: z.string().max(500).optional(),
  })
  .refine(
    (values) =>
      !["cancelled", "rejected"].includes(values.status) ||
      Boolean(values.reason?.trim()),
    {
      message: "Give a reason so the record explains itself later.",
      path: ["reason"],
    },
  );

/** Admin: record a payment received outside any online provider. */
export const recordPaymentSchema = z.object({
  bookingId: uuid,
  amount: money.pipe(z.number().gt(0, "Enter an amount greater than zero.")),
  method: z.enum([
    "bank_transfer",
    "card",
    "cash",
    "cheque",
    "other",
  ]),
  reference: z.string().max(120).optional(),
  paidAt: isoDate,
  note: z.string().max(500).optional(),
});

export const cancelBookingSchema = z.object({
  id: uuid,
  reason: z
    .string()
    .trim()
    .min(3, "Give a short reason.")
    .max(500, "Please keep the reason under 500 characters."),
});

/** Customer-initiated cancellation of their own booking. */
export const customerCancelSchema = z.object({
  id: uuid,
  reason: z.string().trim().max(500).optional(),
});

export const bookingListSchema = listQuery.extend({
  status: z
    .enum([
      "pending",
      "under_review",
      "confirmed",
      "completed",
      "cancelled",
      "rejected",
      "refunded",
    ])
    .optional(),
  paymentStatus: z
    .enum([
      "unpaid",
      "partially_paid",
      "paid",
      "refund_pending",
      "partially_refunded",
      "refunded",
      "failed",
    ])
    .optional(),
  package: optionalUuid,
  customer: optionalUuid,
  sort: z
    .enum([
      "created_at",
      "travel_start_date",
      "total_amount",
      "booking_status",
      "lead_traveller_name",
    ])
    .default("created_at"),
});

export type BookingListQuery = z.infer<typeof bookingListSchema>;
export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type BookingStatusInput = z.infer<typeof bookingStatusSchema>;
