import "server-only";

import { createClient } from "@/lib/supabase/server";
import { paginate, rangeFor, searchFilter, type Paginated } from "@/lib/utils/query";
import type { BookingListQuery } from "@/lib/validations/booking";
import type { EnquiryListQuery } from "@/lib/validations/enquiry";
import type { ListQuery } from "@/lib/validations/common";
import type { Tables } from "@/types/database.types";

/**
 * Admin list queries.
 *
 * Every list is server-paginated with an exact count. Nothing here fetches a
 * whole table — with real volumes that stops working, and it would also mean
 * shipping archived or unrelated rows to the browser.
 *
 * These run on the caller's own client, so RLS decides what comes back. A staff
 * member and a super admin issue the same query and legitimately get different
 * rows.
 */

// ---------------------------------------------------------------------------
// Enquiries
// ---------------------------------------------------------------------------

export interface EnquiryListRow extends Tables<"enquiries"> {
  package: Pick<Tables<"tour_packages">, "id" | "title" | "slug"> | null;
  destination: Pick<Tables<"destinations">, "id" | "name" | "slug"> | null;
  assignee: Pick<Tables<"profiles">, "id" | "full_name" | "email"> | null;
}

const ENQUIRY_SELECT = `
  *,
  package:tour_packages!enquiries_package_id_fkey (id, title, slug),
  destination:destinations!enquiries_destination_id_fkey (id, name, slug),
  assignee:profiles!enquiries_assigned_to_fkey (id, full_name, email)
`;

export async function listEnquiries(
  query: EnquiryListQuery,
): Promise<Paginated<EnquiryListRow>> {
  const supabase = await createClient();
  const { from, to, page, pageSize } = rangeFor(query.page, query.pageSize);

  let builder = supabase
    .from("enquiries")
    .select(ENQUIRY_SELECT, { count: "exact" });

  if (query.archived === "active") builder = builder.is("deleted_at", null);
  if (query.archived === "archived") builder = builder.not("deleted_at", "is", null);

  if (query.status) builder = builder.eq("status", query.status);
  if (query.destination) builder = builder.eq("destination_id", query.destination);
  if (query.package) builder = builder.eq("package_id", query.package);
  if (query.assignedTo) builder = builder.eq("assigned_to", query.assignedTo);

  // Planner filters. All three hit indexes added by migration 008, so they
  // stay cheap as the enquiry table grows.
  if (query.source) builder = builder.eq("source", query.source);
  if (query.departureCity) builder = builder.eq("departure_city", query.departureCity);
  if (query.tripType) builder = builder.eq("trip_type", query.tripType);

  if (query.from) builder = builder.gte("created_at", `${query.from}T00:00:00Z`);
  if (query.to) builder = builder.lte("created_at", `${query.to}T23:59:59Z`);

  if (query.search) {
    const filter = searchFilter(
      ["enquiry_number", "full_name", "email", "phone"],
      query.search,
    );
    if (filter) builder = builder.or(filter);
  }

  builder = builder
    .order(query.sort, { ascending: query.order === "asc" })
    // Stable tiebreak so a row cannot appear on two pages.
    .order("id", { ascending: true })
    .range(from, to);

  const { data, error, count } = await builder;

  if (error) {
    console.error("[admin.listEnquiries]", error.message);
    return paginate<EnquiryListRow>([], 0, page, pageSize);
  }

  return paginate(
    (data ?? []) as unknown as EnquiryListRow[],
    count ?? 0,
    page,
    pageSize,
  );
}

export async function getEnquiry(id: string) {
  const supabase = await createClient();

  const { data } = await supabase
    .from("enquiries")
    .select(
      `${ENQUIRY_SELECT},
       booking:bookings!enquiries_converted_booking_fk (id, booking_number, booking_status)`,
    )
    .eq("id", id)
    .maybeSingle();

  return data;
}

// ---------------------------------------------------------------------------
// Bookings
// ---------------------------------------------------------------------------

export interface BookingListRow extends Tables<"bookings"> {
  package: Pick<Tables<"tour_packages">, "id" | "title" | "slug"> | null;
  customer: Pick<Tables<"profiles">, "id" | "full_name" | "email"> | null;
}

/**
 * Note the explicit column list rather than `*` on the travellers join:
 * passport and medical fields must never reach a list view. The booking detail
 * page reads them through `booking_traveller_details()` instead.
 */
const BOOKING_SELECT = `
  *,
  package:tour_packages!bookings_package_id_fkey (id, title, slug),
  customer:profiles!bookings_customer_id_fkey (id, full_name, email)
`;

export async function listBookings(
  query: BookingListQuery,
): Promise<Paginated<BookingListRow>> {
  const supabase = await createClient();
  const { from, to, page, pageSize } = rangeFor(query.page, query.pageSize);

  let builder = supabase
    .from("bookings")
    .select(BOOKING_SELECT, { count: "exact" });

  if (query.archived === "active") builder = builder.is("deleted_at", null);
  if (query.archived === "archived") builder = builder.not("deleted_at", "is", null);

  if (query.status) builder = builder.eq("booking_status", query.status);
  if (query.paymentStatus) builder = builder.eq("payment_status", query.paymentStatus);
  if (query.package) builder = builder.eq("package_id", query.package);
  if (query.customer) builder = builder.eq("customer_id", query.customer);

  if (query.from) builder = builder.gte("created_at", `${query.from}T00:00:00Z`);
  if (query.to) builder = builder.lte("created_at", `${query.to}T23:59:59Z`);

  if (query.search) {
    const filter = searchFilter(
      [
        "booking_number",
        "lead_traveller_name",
        "lead_traveller_email",
        "lead_traveller_phone",
      ],
      query.search,
    );
    if (filter) builder = builder.or(filter);
  }

  builder = builder
    .order(query.sort, { ascending: query.order === "asc" })
    .order("id", { ascending: true })
    .range(from, to);

  const { data, error, count } = await builder;

  if (error) {
    console.error("[admin.listBookings]", error.message);
    return paginate<BookingListRow>([], 0, page, pageSize);
  }

  return paginate(
    (data ?? []) as unknown as BookingListRow[],
    count ?? 0,
    page,
    pageSize,
  );
}

export async function getBooking(id: string) {
  const supabase = await createClient();

  const { data } = await supabase
    .from("bookings")
    .select(
      `*,
       package:tour_packages!bookings_package_id_fkey (id, title, slug, duration_days, cancellation_policy, deleted_at),
       customer:profiles!bookings_customer_id_fkey (id, full_name, email, phone, country),
       availability:package_availability!bookings_availability_id_fkey (id, start_date, end_date, available_slots, booked_slots),
       enquiry:enquiries!bookings_enquiry_id_fkey (id, enquiry_number),
       payments:payments!payments_booking_id_fkey (*)`,
    )
    .eq("id", id)
    .maybeSingle();

  return data;
}

/**
 * Travellers *without* the sensitive columns — safe for the summary card.
 * Use `getBookingTravellerDetails` for the protected full record.
 */
export async function getBookingTravellersSafe(bookingId: string) {
  const supabase = await createClient();

  const { data } = await supabase
    .from("booking_travellers")
    .select("id, full_name, traveller_type, nationality, dietary_requirements")
    .eq("booking_id", bookingId)
    .is("deleted_at", null)
    .order("traveller_type", { ascending: true });

  return data ?? [];
}

/**
 * Full traveller records including passport and medical notes.
 *
 * Routed through the SECURITY DEFINER function, which re-checks `is_staff()`
 * itself. That keeps "who may see a passport number" a single decision made in
 * one place, rather than a `select` an author might widen by accident.
 */
export async function getBookingTravellerDetails(bookingId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("booking_traveller_details", {
    p_booking_id: bookingId,
  });

  if (error) {
    console.error("[admin.travellerDetails]", error.message);
    return [];
  }

  return data ?? [];
}

// ---------------------------------------------------------------------------
// Packages / destinations / categories
// ---------------------------------------------------------------------------

export async function listAdminPackages(query: ListQuery & {
  destination?: string;
  category?: string;
  status?: "published" | "draft" | "all";
}) {
  const supabase = await createClient();
  const { from, to, page, pageSize } = rangeFor(query.page, query.pageSize);

  let builder = supabase
    .from("tour_packages")
    .select(
      `*,
       destination:destinations!tour_packages_destination_id_fkey (id, name, slug),
       category:package_categories!tour_packages_category_id_fkey (id, name, slug)`,
      { count: "exact" },
    );

  if (query.archived === "active") builder = builder.is("deleted_at", null);
  if (query.archived === "archived") builder = builder.not("deleted_at", "is", null);

  if (query.status === "published") builder = builder.eq("is_active", true);
  if (query.status === "draft") builder = builder.eq("is_active", false);
  if (query.destination) builder = builder.eq("destination_id", query.destination);
  if (query.category) builder = builder.eq("category_id", query.category);

  if (query.search) {
    const filter = searchFilter(["title", "slug", "location"], query.search);
    if (filter) builder = builder.or(filter);
  }

  builder = builder
    .order(query.sort ?? "created_at", { ascending: query.order === "asc" })
    .order("id", { ascending: true })
    .range(from, to);

  const { data, error, count } = await builder;

  if (error) {
    console.error("[admin.listPackages]", error.message);
    return paginate([], 0, page, pageSize);
  }

  return paginate(data ?? [], count ?? 0, page, pageSize);
}

export async function getAdminPackage(id: string) {
  const supabase = await createClient();

  const { data } = await supabase
    .from("tour_packages")
    .select(
      `*,
       itinerary:package_itinerary (*),
       availability:package_availability (*)`,
    )
    .eq("id", id)
    .maybeSingle();

  return data;
}

export async function listAdminDestinations(query: ListQuery & {
  country?: string;
  status?: "published" | "draft" | "all";
}) {
  const supabase = await createClient();
  const { from, to, page, pageSize } = rangeFor(query.page, query.pageSize);

  let builder = supabase
    .from("destinations")
    .select("*", { count: "exact" });

  if (query.archived === "active") builder = builder.is("deleted_at", null);
  if (query.archived === "archived") builder = builder.not("deleted_at", "is", null);

  if (query.status === "published") builder = builder.eq("is_active", true);
  if (query.status === "draft") builder = builder.eq("is_active", false);
  if (query.country) builder = builder.eq("country", query.country);

  if (query.search) {
    const filter = searchFilter(["name", "slug", "country"], query.search);
    if (filter) builder = builder.or(filter);
  }

  builder = builder
    .order(query.sort ?? "created_at", { ascending: query.order === "asc" })
    .order("id", { ascending: true })
    .range(from, to);

  const { data, error, count } = await builder;

  if (error) {
    console.error("[admin.listDestinations]", error.message);
    return paginate([], 0, page, pageSize);
  }

  return paginate(data ?? [], count ?? 0, page, pageSize);
}

export async function getAdminDestination(id: string) {
  const supabase = await createClient();

  const { data } = await supabase
    .from("destinations")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  return data;
}

export async function listAdminCategories() {
  const supabase = await createClient();

  const { data } = await supabase
    .from("package_categories")
    .select("*")
    .order("sort_order", { ascending: true });

  return data ?? [];
}

// ---------------------------------------------------------------------------
// Customers
// ---------------------------------------------------------------------------

/**
 * Customer list with booking counts and lifetime value.
 *
 * Uses the `customer_summaries` function so the per-customer aggregates are
 * computed in one query rather than N+1 round trips from the page.
 */
export async function listCustomers(query: ListQuery) {
  const supabase = await createClient();
  const { page, pageSize } = rangeFor(query.page, query.pageSize);

  const { data, error } = await supabase.rpc("customer_summaries", {
    p_search: query.search ?? null,
    p_include_archived: query.archived !== "active",
    p_limit: pageSize,
    p_offset: (page - 1) * pageSize,
  });

  if (error) {
    console.error("[admin.listCustomers]", error.message);
    return paginate([], 0, page, pageSize);
  }

  const rows = data ?? [];
  const total = rows[0]?.total_count ?? 0;

  return paginate(rows, Number(total), page, pageSize);
}

export async function getCustomer(id: string) {
  const supabase = await createClient();

  const [profile, bookings, enquiries, saved, notes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("bookings")
      .select(
        "*, package:tour_packages!bookings_package_id_fkey (id, title, slug)",
      )
      .eq("customer_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("enquiries")
      .select("id, enquiry_number, status, message, created_at")
      .eq("customer_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("saved_trips")
      .select("package:tour_packages!saved_trips_package_id_fkey (id, title, slug)")
      .eq("customer_id", id),
    supabase
      .from("admin_notes")
      .select(
        "*, author:profiles!admin_notes_created_by_fkey (id, full_name, email)",
      )
      .eq("entity_type", "customer")
      .eq("entity_id", id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
  ]);

  if (!profile.data) return null;

  return {
    profile: profile.data,
    bookings: bookings.data ?? [],
    enquiries: enquiries.data ?? [],
    savedTrips: saved.data ?? [],
    notes: notes.data ?? [],
  };
}

// ---------------------------------------------------------------------------
// Notes, payments, audit
// ---------------------------------------------------------------------------

export async function listNotes(entityType: string, entityId: string) {
  const supabase = await createClient();

  const { data } = await supabase
    .from("admin_notes")
    .select("*, author:profiles!admin_notes_created_by_fkey (id, full_name, email)")
    .eq("entity_type", entityType)
    .eq("entity_id", entityId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  return data ?? [];
}

export async function listPayments(query: ListQuery) {
  const supabase = await createClient();
  const { from, to, page, pageSize } = rangeFor(query.page, query.pageSize);

  let builder = supabase
    .from("payments")
    .select(
      `*,
       booking:bookings!payments_booking_id_fkey (id, booking_number, lead_traveller_name)`,
      { count: "exact" },
    )
    .is("deleted_at", null);

  if (query.from) builder = builder.gte("created_at", `${query.from}T00:00:00Z`);
  if (query.to) builder = builder.lte("created_at", `${query.to}T23:59:59Z`);

  builder = builder
    .order("created_at", { ascending: query.order === "asc" })
    .range(from, to);

  const { data, error, count } = await builder;

  if (error) {
    console.error("[admin.listPayments]", error.message);
    return paginate([], 0, page, pageSize);
  }

  return paginate(data ?? [], count ?? 0, page, pageSize);
}

export async function listAuditLogs(
  query: ListQuery & { action?: string; entity?: string },
) {
  const supabase = await createClient();
  const { from, to, page, pageSize } = rangeFor(query.page, query.pageSize);

  let builder = supabase
    .from("audit_logs")
    .select("*", { count: "exact" });

  if (query.action) builder = builder.eq("action", query.action);
  if (query.entity) builder = builder.eq("entity_type", query.entity);
  if (query.from) builder = builder.gte("created_at", `${query.from}T00:00:00Z`);
  if (query.to) builder = builder.lte("created_at", `${query.to}T23:59:59Z`);

  if (query.search) {
    const filter = searchFilter(["action", "actor_email", "entity_type"], query.search);
    if (filter) builder = builder.or(filter);
  }

  builder = builder
    .order("created_at", { ascending: false })
    .range(from, to);

  const { data, error, count } = await builder;

  if (error) {
    console.error("[admin.listAuditLogs]", error.message);
    return paginate([], 0, page, pageSize);
  }

  return paginate(data ?? [], count ?? 0, page, pageSize);
}

/** Activity timeline for one record, drawn from the audit trail. */
export async function getEntityTimeline(entityType: string, entityId: string) {
  const supabase = await createClient();

  const { data } = await supabase
    .from("audit_logs")
    .select("id, action, actor_email, actor_role, old_values, new_values, created_at")
    .eq("entity_type", entityType)
    .eq("entity_id", entityId)
    .order("created_at", { ascending: false })
    .limit(50);

  return data ?? [];
}

// ---------------------------------------------------------------------------
// Availability
// ---------------------------------------------------------------------------

export async function listAvailability(packageId?: string) {
  const supabase = await createClient();

  let builder = supabase
    .from("package_availability")
    .select(
      "*, package:tour_packages!package_availability_package_id_fkey (id, title, slug, base_price, currency)",
    )
    .order("start_date", { ascending: true });

  if (packageId) builder = builder.eq("package_id", packageId);

  const { data } = await builder;
  return data ?? [];
}

// ---------------------------------------------------------------------------
// Archive — everything soft-deleted, in one place
// ---------------------------------------------------------------------------

export async function listArchived() {
  const supabase = await createClient();

  const [packages, destinations, enquiries, bookings, customers] =
    await Promise.all([
      supabase
        .from("tour_packages")
        .select("id, title, slug, deleted_at")
        .not("deleted_at", "is", null)
        .order("deleted_at", { ascending: false })
        .limit(50),
      supabase
        .from("destinations")
        .select("id, name, slug, deleted_at")
        .not("deleted_at", "is", null)
        .order("deleted_at", { ascending: false })
        .limit(50),
      supabase
        .from("enquiries")
        .select("id, enquiry_number, full_name, status, deleted_at")
        .not("deleted_at", "is", null)
        .order("deleted_at", { ascending: false })
        .limit(50),
      supabase
        .from("bookings")
        .select("id, booking_number, lead_traveller_name, booking_status, deleted_at")
        .not("deleted_at", "is", null)
        .order("deleted_at", { ascending: false })
        .limit(50),
      supabase
        .from("profiles")
        .select("id, full_name, email, deleted_at, anonymised_at")
        .eq("role", "customer")
        .not("deleted_at", "is", null)
        .order("deleted_at", { ascending: false })
        .limit(50),
    ]);

  return {
    packages: packages.data ?? [],
    destinations: destinations.data ?? [],
    enquiries: enquiries.data ?? [],
    bookings: bookings.data ?? [],
    customers: customers.data ?? [],
  };
}

// ---------------------------------------------------------------------------
// Options for filter dropdowns
// ---------------------------------------------------------------------------

export async function getFilterOptions() {
  const supabase = await createClient();

  const [packages, destinations, staff, categories] = await Promise.all([
    supabase
      .from("tour_packages")
      .select("id, title")
      .is("deleted_at", null)
      .order("title"),
    supabase
      .from("destinations")
      .select("id, name")
      .is("deleted_at", null)
      .order("name"),
    supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("role", ["super_admin", "admin", "staff"])
      .eq("is_active", true)
      .order("full_name"),
    supabase
      .from("package_categories")
      .select("id, name")
      .is("deleted_at", null)
      .order("sort_order"),
  ]);

  return {
    packages: packages.data ?? [],
    destinations: destinations.data ?? [],
    staff: staff.data ?? [],
    categories: categories.data ?? [],
  };
}
