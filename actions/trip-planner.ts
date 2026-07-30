"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { toSafeError } from "@/lib/utils/errors";
import { fail, ok, parseInput, type ActionResult } from "@/lib/utils/result";
import {
  budgetPerPerson,
  tripPlanSubmissionSchema,
} from "@/lib/validations/trip-planner";

/**
 * Trip-planner submission.
 *
 * Goes through `submit_trip_plan`, which is rate limited and SECURITY DEFINER
 * for the same reason `submit_enquiry` is: there is no anonymous INSERT policy
 * on `enquiries`, so a visitor can only create a row in the shape the function
 * allows, and cannot read it back afterwards.
 *
 * The brief is stored as validated jsonb. Nothing in it is trusted for pricing
 * — it is a description of what someone wants, for a specialist to quote.
 */
export async function submitTripPlan(
  input: unknown,
): Promise<ActionResult<{ enquiryNumber: string }>> {
  const parsed = parseInput(tripPlanSubmissionSchema, input);
  if (!parsed.ok) return parsed.result;

  const { brief, ...contact } = parsed.data;

  if (contact.website) return fail("Submission rejected.");

  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for") ?? "";
  const ip =
    forwarded.split(",")[0]?.trim() || requestHeaders.get("x-real-ip") || null;

  const supabase = await createClient();

  // A readable summary lands in `message`, which is what the enquiry list and
  // the CSV export show. The full brief is in trip_brief for the detail view.
  const summary = buildSummary(brief, contact.message);

  const { data, error } = await supabase.rpc("submit_trip_plan", {
    p_full_name: contact.fullName,
    p_email: contact.email,
    p_message: summary,
    p_brief: brief as never,
    p_phone: contact.phone ?? null,
    p_country: contact.country ?? null,
    p_package_id: contact.suggestedPackageId ?? null,
    p_destination_id: contact.suggestedDestinationId ?? null,
    p_travel_start: brief.departureDate ?? null,
    p_travel_end: brief.returnDate ?? null,
    p_adults: brief.adults,
    p_children: brief.children,
    p_infants: brief.infants,
    p_budget: budgetPerPerson(brief),
    p_budget_basis: brief.budgetBasis,
    p_currency: brief.currency,
    p_departure_city:
      brief.departureCity === "other"
        ? (brief.departureCityOther ?? "other")
        : brief.departureCity,
    p_trip_type: brief.tripType,
    p_contact_method: contact.preferredContactMethod,
    p_consent: contact.consent,
    p_rate_key: `${ip ?? "unknown"}:${contact.email}`,
    p_ip: ip,
    p_user_agent: requestHeaders.get("user-agent"),
  });

  if (error) return fail(toSafeError("tripPlanner.submit", error));

  const enquiryNumber = data?.[0]?.enquiry_number;

  if (!enquiryNumber) {
    return fail("We could not record that plan. Please try again.");
  }

  revalidatePath("/admin/enquiries");
  revalidatePath("/admin");

  return ok(
    { enquiryNumber },
    "Thank you — a specialist will come back to you with a plan and a price.",
  );
}

/**
 * A short prose summary of the brief.
 *
 * The enquiry list shows `message`, and a wall of raw JSON there would be
 * unreadable. This gives whoever picks it up the shape of the request in one
 * glance; the detail page renders the structured brief in full.
 */
function buildSummary(
  brief: ReturnType<typeof tripPlanSubmissionSchema.parse>["brief"],
  note: string | undefined,
): string {
  const parts: string[] = ["Trip planner brief."];

  const travellers: string[] = [`${brief.adults} adult${brief.adults === 1 ? "" : "s"}`];
  if (brief.children > 0) {
    travellers.push(
      `${brief.children} child${brief.children === 1 ? "" : "ren"}` +
        (brief.childAges.length ? ` (aged ${brief.childAges.join(", ")})` : ""),
    );
  }
  if (brief.infants > 0) {
    travellers.push(`${brief.infants} infant${brief.infants === 1 ? "" : "s"}`);
  }

  parts.push(`${brief.tripType} trip for ${travellers.join(", ")}.`);

  if (brief.departureDate) {
    parts.push(
      `Departing ${brief.departureDate}` +
        (brief.returnDate ? ` returning ${brief.returnDate}` : "") +
        ` (${brief.dateFlexibility.replace(/-/g, " ")}).`,
    );
  } else {
    parts.push(`Dates ${brief.dateFlexibility.replace(/-/g, " ")}.`);
  }

  const perPerson = budgetPerPerson(brief);
  if (perPerson !== null) {
    parts.push(
      `Budget around ${brief.currency} ${perPerson.toLocaleString()} per person.`,
    );
  }

  if (brief.inclusions.length > 0) {
    parts.push(`Wants included: ${brief.inclusions.join(", ")}.`);
  }

  if (brief.dietary.length > 0 || brief.accessibility.length > 0) {
    parts.push(
      `Requirements: ${[...brief.dietary, ...brief.accessibility].join(", ")}.`,
    );
  }

  if (brief.notes) parts.push(`Notes: ${brief.notes}`);
  if (note) parts.push(note);

  // The DB requires 10–2000 characters on `message`.
  return parts.join(" ").slice(0, 2000);
}
