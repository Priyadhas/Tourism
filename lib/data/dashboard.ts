import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { DatePreset } from "@/lib/utils/query";
import { presetRange } from "@/lib/utils/query";

/**
 * Dashboard analytics.
 *
 * Every number comes from a SECURITY DEFINER aggregate function that checks
 * `is_staff()` before it computes anything. Nothing is summed in the browser,
 * and no raw booking rows are shipped to the client just to be counted.
 */

export interface DashboardSummary {
  total_enquiries: number;
  new_enquiries: number;
  converted_enquiries: number;
  /** Enquiries that came through the multi-step planner (migration 008). */
  planner_briefs: number;
  planner_converted: number;
  total_bookings: number;
  pending_bookings: number;
  confirmed_bookings: number;
  cancelled_bookings: number;
  completed_bookings: number;
  total_customers: number;
  active_packages: number;
  active_destinations: number;
  upcoming_departures: number;
  gross_booking_value: number;
  amount_received: number;
  outstanding_amount: number;
}

export interface MonthPoint {
  month: string;
  label: string;
  bookings: number;
  booking_value: number;
  enquiries: number;
}

export interface Breakdowns {
  booking_status: { status: string; count: number }[];
  enquiry_status: { status: string; count: number }[];
  top_packages: {
    id: string;
    title: string;
    slug: string;
    bookings: number;
    value: number;
  }[];
  top_destinations: {
    id: string;
    name: string;
    slug: string;
    enquiries: number;
  }[];
}

const EMPTY_SUMMARY: DashboardSummary = {
  total_enquiries: 0,
  new_enquiries: 0,
  converted_enquiries: 0,
  planner_briefs: 0,
  planner_converted: 0,
  total_bookings: 0,
  pending_bookings: 0,
  confirmed_bookings: 0,
  cancelled_bookings: 0,
  completed_bookings: 0,
  total_customers: 0,
  active_packages: 0,
  active_destinations: 0,
  upcoming_departures: 0,
  gross_booking_value: 0,
  amount_received: 0,
  outstanding_amount: 0,
};

export async function getDashboardSummary(
  preset: DatePreset,
  customFrom?: string,
  customTo?: string,
): Promise<DashboardSummary> {
  const supabase = await createClient();
  const { fromIso, toIso } = presetRange(preset, customFrom, customTo);

  const { data, error } = await supabase.rpc("dashboard_summary", {
    p_from: fromIso ?? null,
    p_to: toIso ?? null,
  });

  if (error) {
    console.error("[dashboard.summary]", error.message);
    return EMPTY_SUMMARY;
  }

  // Numeric columns arrive as strings over PostgREST; coerce once, here.
  const raw = (data ?? {}) as Record<string, unknown>;
  const summary = { ...EMPTY_SUMMARY };

  for (const key of Object.keys(EMPTY_SUMMARY) as (keyof DashboardSummary)[]) {
    summary[key] = Number(raw[key] ?? 0);
  }

  return summary;
}

export async function getDashboardSeries(months = 12): Promise<MonthPoint[]> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("dashboard_series", {
    p_months: months,
  });

  if (error) {
    console.error("[dashboard.series]", error.message);
    return [];
  }

  const payload = (data ?? {}) as { by_month?: unknown };

  if (!Array.isArray(payload.by_month)) return [];

  return payload.by_month.map((point) => {
    const entry = point as Record<string, unknown>;
    return {
      month: String(entry.month ?? ""),
      label: String(entry.label ?? ""),
      bookings: Number(entry.bookings ?? 0),
      booking_value: Number(entry.booking_value ?? 0),
      enquiries: Number(entry.enquiries ?? 0),
    };
  });
}

export async function getDashboardBreakdowns(
  preset: DatePreset,
  customFrom?: string,
  customTo?: string,
): Promise<Breakdowns> {
  const supabase = await createClient();
  const { fromIso, toIso } = presetRange(preset, customFrom, customTo);

  const { data, error } = await supabase.rpc("dashboard_breakdowns", {
    p_from: fromIso ?? null,
    p_to: toIso ?? null,
    p_limit: 5,
  });

  if (error) {
    console.error("[dashboard.breakdowns]", error.message);
    return {
      booking_status: [],
      enquiry_status: [],
      top_packages: [],
      top_destinations: [],
    };
  }

  const payload = (data ?? {}) as Record<string, unknown>;

  const asArray = <T>(value: unknown): T[] =>
    Array.isArray(value) ? (value as T[]) : [];

  return {
    booking_status: asArray(payload.booking_status),
    enquiry_status: asArray(payload.enquiry_status),
    top_packages: asArray(payload.top_packages),
    top_destinations: asArray(payload.top_destinations),
  };
}

/** Recent activity strips on the overview page. */
export async function getRecentActivity() {
  const supabase = await createClient();

  const [bookings, enquiries] = await Promise.all([
    supabase
      .from("bookings")
      .select(
        `id, booking_number, lead_traveller_name, total_amount, currency,
         booking_status, created_at,
         package:tour_packages!bookings_package_id_fkey (title)`,
      )
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("enquiries")
      .select(
        `id, enquiry_number, full_name, email, status, created_at,
         destination:destinations!enquiries_destination_id_fkey (name)`,
      )
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  return {
    bookings: bookings.data ?? [],
    enquiries: enquiries.data ?? [],
  };
}

/** Enquiry → booking conversion rate for the period. */
export function conversionRate(summary: DashboardSummary): number {
  if (summary.total_enquiries === 0) return 0;
  return (
    Math.round((summary.converted_enquiries / summary.total_enquiries) * 1000) / 10
  );
}

/**
 * Conversion rate for planner briefs specifically.
 *
 * Worth separating: a brief carries dates, budget basis and inclusions, so it
 * should convert better than a paragraph on the contact form. If it does not,
 * that is a signal about the planner rather than about demand.
 */
export function plannerConversionRate(summary: DashboardSummary): number {
  if (summary.planner_briefs === 0) return 0;
  return (
    Math.round((summary.planner_converted / summary.planner_briefs) * 1000) / 10
  );
}
