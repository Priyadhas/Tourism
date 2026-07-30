import { NextResponse, type NextRequest } from "next/server";

import { createPublicClient } from "@/lib/supabase/server";

/**
 * Public catalogue search, for the header's search overlay.
 *
 * The overlay is a Client Component inside the root layout, so it cannot read
 * from the server data layer directly — this is its way in. It is safe to be
 * public: it queries with the anon client, so RLS limits results to active,
 * non-archived destinations and packages, exactly as the listing pages do.
 */
export const dynamic = "force-dynamic";

export interface SearchResult {
  type: "destination" | "tour";
  slug: string;
  title: string;
  subtitle: string;
  image: string | null;
}

export async function GET(request: NextRequest) {
  const term = (request.nextUrl.searchParams.get("q") ?? "")
    // Strip PostgREST filter syntax so a query cannot change the filter shape.
    .replace(/[%_,()"']/g, " ")
    .trim()
    .slice(0, 80);

  if (term.length < 2) {
    return NextResponse.json(
      { results: [] satisfies SearchResult[] },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const supabase = createPublicClient();

  const [destinations, packages] = await Promise.all([
    supabase
      .from("destinations")
      .select("slug, name, country, card_image_url, hero_image_url")
      .or(`name.ilike.%${term}%,country.ilike.%${term}%`)
      .limit(5),
    supabase
      .from("tour_packages")
      .select("slug, title, location, cover_image_url")
      .or(`title.ilike.%${term}%,location.ilike.%${term}%`)
      .limit(5),
  ]);

  const results: SearchResult[] = [
    ...(destinations.data ?? []).map((row) => ({
      type: "destination" as const,
      slug: row.slug,
      title: row.name,
      subtitle: row.country,
      image: row.card_image_url ?? row.hero_image_url,
    })),
    ...(packages.data ?? []).map((row) => ({
      type: "tour" as const,
      slug: row.slug,
      title: row.title,
      subtitle: row.location ?? "Tour",
      image: row.cover_image_url,
    })),
  ];

  return NextResponse.json(
    { results },
    {
      headers: {
        // Short shared cache: search terms repeat, and the catalogue is not
        // personal data — but keep it brief so a newly published trip appears.
        "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=120",
      },
    },
  );
}
