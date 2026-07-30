import "server-only";

import { cache } from "react";

import { createPublicClient } from "@/lib/supabase/server";
import { mapDestination } from "@/lib/data/mappers";
import type { Destination } from "@/types";

/**
 * Public destination reads.
 *
 * Every query here runs through the anon/authenticated client, so the
 * `destinations_select_public` policy (active, not archived) is what decides
 * visibility. There is no `is_active` filter in the TypeScript below for the
 * public helpers — RLS already applied it, and duplicating the rule in two
 * places is how the two drift apart.
 *
 * `cache()` dedupes within a single render, so a page that needs the same
 * destination in its metadata and its body fetches it once.
 */

const DESTINATION_COLUMNS = "*";

export const getDestinations = cache(async (): Promise<Destination[]> => {
  const supabase = createPublicClient();

  const { data, error } = await supabase
    .from("destinations")
    .select(DESTINATION_COLUMNS)
    .order("is_featured", { ascending: false })
    .order("name", { ascending: true });

  if (error) {
    console.error("[data.destinations] list failed", error.message);
    return [];
  }

  return (data ?? []).map(mapDestination);
});

export const getFeaturedDestinations = cache(
  async (limit = 6): Promise<Destination[]> => {
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("destinations")
      .select(DESTINATION_COLUMNS)
      .eq("is_featured", true)
      .order("name", { ascending: true })
      .limit(limit);

    if (error) {
      console.error("[data.destinations] featured failed", error.message);
      return [];
    }

    return (data ?? []).map(mapDestination);
  },
);

export const getDestinationBySlug = cache(
  async (slug: string): Promise<Destination | null> => {
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("destinations")
      .select(DESTINATION_COLUMNS)
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      console.error("[data.destinations] detail failed", error.message);
      return null;
    }

    return data ? mapDestination(data) : null;
  },
);

/** Resolve a slug to an id — used when a form posts a destination by slug. */
export const getDestinationIdBySlug = cache(
  async (slug: string): Promise<string | null> => {
    const supabase = createPublicClient();

    const { data } = await supabase
      .from("destinations")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    return data?.id ?? null;
  },
);

/**
 * Related destinations for the detail page.
 *
 * Prefers the explicit `related_slugs` list an editor curated, and only falls
 * back to "same continent" when that list is empty.
 */
export const getRelatedDestinations = cache(
  async (destination: Destination, limit = 3): Promise<Destination[]> => {
    const supabase = createPublicClient();

    if (destination.relatedSlugs.length > 0) {
      const { data } = await supabase
        .from("destinations")
        .select(DESTINATION_COLUMNS)
        .in("slug", destination.relatedSlugs)
        .limit(limit);

      if (data && data.length > 0) return data.map(mapDestination);
    }

    const { data } = await supabase
      .from("destinations")
      .select(DESTINATION_COLUMNS)
      .neq("slug", destination.slug)
      .eq("continent", destination.continent)
      .limit(limit);

    return (data ?? []).map(mapDestination);
  },
);

/** Lightweight options list for the enquiry and filter selects. */
export const getDestinationOptions = cache(
  async (): Promise<{ id: string; slug: string; name: string; country: string }[]> => {
    const supabase = createPublicClient();

    const { data } = await supabase
      .from("destinations")
      .select("id, slug, name, country")
      .order("name", { ascending: true });

    return data ?? [];
  },
);

/** Slugs for generateStaticParams and the sitemap. */
export async function getDestinationSlugs(): Promise<string[]> {
  const supabase = createPublicClient();

  const { data } = await supabase.from("destinations").select("slug");

  return (data ?? []).map((row) => row.slug);
}
