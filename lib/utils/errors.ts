import "server-only";

import type { PostgrestError } from "@supabase/supabase-js";

/**
 * Database errors are logged in full on the server and translated to something
 * safe before they reach a user.
 *
 * Raw Postgres errors leak table names, column names, constraint names and
 * sometimes row values — all useful to an attacker mapping the schema.
 */

/** Postgres error codes we can turn into a sentence a person can act on. */
const CODE_MESSAGES: Record<string, string> = {
  "23505": "That record already exists.",
  "23503": "This is still linked to another record, so it cannot be changed.",
  "23514": "Those details are not valid for this operation.",
  "23502": "A required field was missing.",
  "42501": "You do not have permission to do that.",
  "P0002": "We could not find that record.",
  "53400": "Too many requests. Please wait a moment and try again.",
  "22P02": "One of the values sent was not in the expected format.",
  "40001": "Someone else changed this at the same time. Please try again.",
};

/**
 * Constraint-specific messages. These beat the generic code message because
 * they name the actual rule the user broke, without exposing the SQL.
 */
const CONSTRAINT_MESSAGES: Record<string, string> = {
  destinations_slug_key: "A destination with that web address already exists.",
  tour_packages_slug_key: "A package with that web address already exists.",
  package_categories_slug_key: "A category with that web address already exists.",
  enquiries_enquiry_number_key: "That enquiry reference is already in use.",
  bookings_booking_number_key: "That booking reference is already in use.",
  bookings_idempotency_key_key: "This booking has already been submitted.",
  package_itinerary_unique_day: "That itinerary day already exists for this package.",
  package_availability_unique_window:
    "A departure already starts on that date for this package.",
  saved_trips_unique_pair: "That trip is already saved.",
  package_availability_no_overbooking:
    "There are not enough places left on that departure.",
  bookings_amount_paid_within_total:
    "The amount paid cannot be more than the booking total.",
  bookings_discount_within_subtotal:
    "The discount cannot be larger than the subtotal.",
  tour_packages_sale_price_below_base:
    "The sale price must be lower than the standard price.",
  tour_packages_maximum_people_valid:
    "The maximum group size must be at least the minimum.",
  bookings_at_least_one_traveller: "A booking needs at least one traveller.",
};

function isPostgrestError(error: unknown): error is PostgrestError {
  return (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    "code" in error
  );
}

/**
 * Log the real error, return a safe one.
 *
 * `context` is a short label such as "bookings.confirm" so the server log is
 * greppable without needing a stack trace.
 */
export function toSafeError(context: string, error: unknown): string {
  // Server-side logging. Never include request bodies here — they carry
  // traveller names, emails and passport numbers.
  console.error(`[${context}]`, error);

  if (isPostgrestError(error)) {
    for (const [fragment, message] of Object.entries(CONSTRAINT_MESSAGES)) {
      if (
        error.message.includes(fragment) ||
        (error.details ?? "").includes(fragment)
      ) {
        return message;
      }
    }

    if (error.code && CODE_MESSAGES[error.code]) {
      return CODE_MESSAGES[error.code];
    }

    // Messages raised deliberately by our own PL/pgSQL functions are written
    // for users, so they are safe to surface. Everything else is not.
    if (isAuthoredMessage(error.message)) {
      return error.message;
    }

    return "Something went wrong saving that. Please try again.";
  }

  if (error instanceof Error && isAuthoredMessage(error.message)) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

/**
 * Recognises the user-facing messages raised by our own database functions.
 *
 * Anything that reads like Postgres internals (relation "x", column "y",
 * syntax error, etc.) is rejected so it cannot be echoed to a visitor.
 */
function isAuthoredMessage(message: string): boolean {
  if (!message || message.length > 200) return false;

  const internals = [
    "relation ",
    "column ",
    "operator ",
    "function ",
    "syntax error",
    "permission denied for",
    "duplicate key value",
    "violates ",
    "pg_",
    "search_path",
    "SQLSTATE",
  ];

  return !internals.some((fragment) =>
    message.toLowerCase().includes(fragment.toLowerCase()),
  );
}

/** Narrow an unknown thrown value to a message, for logging only. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Unknown error";
}
