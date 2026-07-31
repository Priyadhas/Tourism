import "server-only";

import { cache } from "react";

import { createPublicClient } from "@/lib/supabase/server";
import { mapTour, type PackageRowWithRelations } from "@/lib/data/mappers";
import type { PublicPackageQuery } from "@/lib/validations/package";
import type { Tour } from "@/types";

/**
 * Public package reads.
 *
 * Filtering, sorting and pagination all happen in Postgres. The listing page
 * never downloads the catalogue to filter it in the browser — with real
 * inventory that stops scaling almost immediately, and it would also leak
 * unpublished rows if RLS ever slipped.
 */

/**
 * Nested selects pull the itinerary and departures in one round trip. The
 * itinerary is only needed on the detail page, so the list query uses the
 * lighter column set below.
 */
const LIST_COLUMNS = `
  *,
  destination:destinations!tour_packages_destination_id_fkey (slug, name, country),
  availability:package_availability (*)
`;

const DETAIL_COLUMNS = `
  *,
  destination:destinations!tour_packages_destination_id_fkey (slug, name, country),
  itinerary:package_itinerary (*),
  availability:package_availability (*)
`;

export interface PackageListResult {
  tours: Tour[];
  total: number;
  page: number;
  pageCount: number;
}

export async function getPackages(
  query: PublicPackageQuery,
): Promise<PackageListResult> {
  const supabase = createPublicClient();

  let builder = supabase
    .from("tour_packages")
    .select(LIST_COLUMNS, { count: "exact" });

  // ---- filters ----------------------------------------------------------
  if (query.destination) {
    // Filtering on the joined table's slug keeps the public URL readable
    // (?destination=santorini-greece) without exposing internal ids.
    const { data: destination } = await supabase
      .from("destinations")
      .select("id")
      .eq("slug", query.destination)
      .maybeSingle();

    if (!destination) {
      return { tours: [], total: 0, page: 1, pageCount: 1 };
    }

    builder = builder.eq("destination_id", destination.id);
  }

  if (query.category) {
    const { data: category } = await supabase
      .from("package_categories")
      .select("id")
      .eq("slug", query.category)
      .maybeSingle();

    if (!category) {
      return { tours: [], total: 0, page: 1, pageCount: 1 };
    }

    builder = builder.eq("category_id", category.id);
  }

  if (query.theme) {
    builder = builder.contains("themes", [query.theme]);
  }

  if (query.difficulty) {
    builder = builder.eq("difficulty", query.difficulty);
  }

  if (query.duration === "short") {
    builder = builder.lte("duration_days", 5);
  } else if (query.duration === "medium") {
    builder = builder.gte("duration_days", 6).lte("duration_days", 8);
  } else if (query.duration === "long") {
    builder = builder.gte("duration_days", 9);
  }

  if (query.minPrice !== undefined) {
    builder = builder.gte("base_price", query.minPrice);
  }

  if (query.maxPrice !== undefined) {
    builder = builder.lte("base_price", query.maxPrice);
  }

  if (query.search) {
    const term = query.search.replace(/[%_,()]/g, " ").trim();
    if (term) {
      builder = builder.or(
        `title.ilike.%${term}%,short_description.ilike.%${term}%,location.ilike.%${term}%`,
      );
    }
  }

  // ---- sorting ----------------------------------------------------------
  switch (query.sort) {
    case "price-asc":
      builder = builder.order("base_price", { ascending: true });
      break;
    case "price-desc":
      builder = builder.order("base_price", { ascending: false });
      break;
    case "rating":
      builder = builder.order("rating", { ascending: false, nullsFirst: false });
      break;
    case "duration":
      builder = builder.order("duration_days", { ascending: true });
      break;
    default:
      // "Recommended": featured first, then best rated.
      builder = builder
        .order("is_featured", { ascending: false })
        .order("rating", { ascending: false, nullsFirst: false });
  }

  // A deterministic tiebreak keeps pagination stable across pages.
  builder = builder.order("id", { ascending: true });

  // ---- pagination -------------------------------------------------------
  const from = (query.page - 1) * query.pageSize;
  builder = builder.range(from, from + query.pageSize - 1);

  const { data, error, count } = await builder;

  if (error) {
    console.error("[data.packages] list failed", error.message);
    return { tours: [], total: 0, page: query.page, pageCount: 1 };
  }

  let tours = (data as PackageRowWithRelations[] | null)?.map(mapTour) ?? [];

  // Availability is filtered after mapping because "has an open departure from
  // today" spans two joined columns and a date comparison that PostgREST
  // cannot express as a single filter on the parent row.
  if (query.availableOnly) {
    const today = new Date().toISOString().slice(0, 10);
    tours = tours.filter((tour) =>
      tour.departures.some(
        (departure) => departure.status !== "sold-out" && departure.date >= today,
      ),
    );
  }

  const total = count ?? tours.length;

  return {
    tours,
    total,
    page: query.page,
    pageCount: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

/** Every published package. Used by the browser component and the sitemap. */
export const getAllPackages = cache(async (): Promise<Tour[]> => {
  const supabase = createPublicClient();

  const { data, error } = await supabase
    .from("tour_packages")
    .select(LIST_COLUMNS)
    .order("is_featured", { ascending: false })
    .order("rating", { ascending: false, nullsFirst: false });

  if (error) {
    console.error("[data.packages] all failed", error.message);
    return [];
  }

  return (data as PackageRowWithRelations[] | null)?.map(mapTour) ?? [];
});

export const getFeaturedPackages = cache(async (limit = 3): Promise<Tour[]> => {
  const supabase = createPublicClient();

  // DETAIL_COLUMNS, not LIST_COLUMNS: the homepage featured card shows an
  // itinerary preview, and LIST_COLUMNS omits the itinerary — so that column
  // rendered its heading over an empty list.
  const { data } = await supabase
    .from("tour_packages")
    .select(DETAIL_COLUMNS)
    .eq("is_featured", true)
    .order("rating", { ascending: false, nullsFirst: false })
    .limit(limit);

  return (data as PackageRowWithRelations[] | null)?.map(mapTour) ?? [];
});

export const getPackageBySlug = cache(
  async (slug: string): Promise<Tour | null> => {
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("tour_packages")
      .select(DETAIL_COLUMNS)
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      console.error("[data.packages] detail failed", error.message);
      return null;
    }

    return data ? mapTour(data as PackageRowWithRelations) : null;
  },
);

/** The id and departure list a booking form needs, without the editorial bulk. */
export const getPackageBookingContext = cache(
  async (slug: string) => {
    const supabase = createPublicClient();

    const { data } = await supabase
      .from("tour_packages")
      .select(
        `id, slug, title, base_price, sale_price, currency, duration_days,
         minimum_people, maximum_people, cancellation_policy,
         availability:package_availability (*)`,
      )
      .eq("slug", slug)
      .maybeSingle();

    return data;
  },
);

/** Packages attached to a destination — the "related tours" strip. */
export const getPackagesByDestination = cache(
  async (destinationSlug: string, limit = 4): Promise<Tour[]> => {
    const supabase = createPublicClient();

    const { data: destination } = await supabase
      .from("destinations")
      .select("id")
      .eq("slug", destinationSlug)
      .maybeSingle();

    if (!destination) return [];

    const { data } = await supabase
      .from("tour_packages")
      .select(LIST_COLUMNS)
      .eq("destination_id", destination.id)
      .order("is_featured", { ascending: false })
      .limit(limit);

    return (data as PackageRowWithRelations[] | null)?.map(mapTour) ?? [];
  },
);

/** Related tours for a package detail page: same destination, excluding self. */
export const getRelatedPackages = cache(
  async (tour: Tour, limit = 3): Promise<Tour[]> => {
    const packages = await getPackagesByDestination(tour.destinationSlug, limit + 1);
    return packages.filter((item) => item.slug !== tour.slug).slice(0, limit);
  },
);

export const getCategories = cache(async () => {
  const supabase = createPublicClient();

  const { data } = await supabase
    .from("package_categories")
    .select("id, name, slug, description, icon, sort_order")
    .order("sort_order", { ascending: true });

  return data ?? [];
});

/** Lightweight options list for enquiry and filter selects. */
export const getPackageOptions = cache(async () => {
  const supabase = createPublicClient();

  const { data } = await supabase
    .from("tour_packages")
    .select("id, slug, title")
    .order("title", { ascending: true });

  return data ?? [];
});

export async function getPackageSlugs(): Promise<string[]> {
  const supabase = createPublicClient();
  const { data } = await supabase.from("tour_packages").select("slug");
  return (data ?? []).map((row) => row.slug);
}

/** Distinct themes present in the catalogue, for the tour browser's filter. */
export const getPackageThemes = cache(async (): Promise<string[]> => {
  const supabase = createPublicClient();

  const { data } = await supabase.from("tour_packages").select("themes");

  const themes = new Set<string>();
  for (const row of data ?? []) {
    for (const theme of row.themes) themes.add(theme);
  }

  return Array.from(themes).sort();
});
