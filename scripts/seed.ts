/**
 * Development seed — loads the full Wanderly catalogue into Supabase.
 *
 *   npm run seed
 *
 * Reads `data/destinations.ts` and `data/tours.ts` (the content the frontend
 * originally shipped with) and upserts it on slug, so the site looks identical
 * after the Supabase switch and the script is safe to re-run.
 *
 * Needs SUPABASE_SERVICE_ROLE_KEY: seeding writes catalogue rows that RLS
 * restricts to admins, and there is no signed-in admin in a terminal.
 *
 * Migration 007 seeds the same two destinations and the categories from SQL.
 * This script is the superset — run the migrations first, then this.
 */

import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

import { destinations } from "../data/destinations";
import { tours } from "../data/tours";
import type { Database } from "../types/database.types";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    "\nMissing configuration.\n\n" +
      "  NEXT_PUBLIC_SUPABASE_URL   " + (url ? "ok" : "MISSING") + "\n" +
      "  SUPABASE_SERVICE_ROLE_KEY  " + (serviceKey ? "ok" : "MISSING") + "\n\n" +
      "Add both to .env.local. The service-role key is under\n" +
      "Project Settings -> API Keys -> secret key.\n",
  );
  process.exit(1);
}

const supabase = createClient<Database>(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** Map a theme slug onto one of the seeded package categories. */
const THEME_TO_CATEGORY: Record<string, string> = {
  "island-escapes": "beach",
  "mountain-adventures": "adventure",
  "cultural-journeys": "cultural",
  "wildlife-expeditions": "wildlife",
  "luxury-retreats": "luxury",
  "romantic-getaways": "honeymoon",
};

async function seedCategories() {
  const categories = [
    { name: "Adventure", slug: "adventure", icon: "mountain", sort_order: 10 },
    { name: "Family", slug: "family", icon: "users", sort_order: 20 },
    { name: "Honeymoon", slug: "honeymoon", icon: "heart", sort_order: 30 },
    { name: "Luxury", slug: "luxury", icon: "sparkles", sort_order: 40 },
    { name: "Cultural", slug: "cultural", icon: "landmark", sort_order: 50 },
    { name: "Beach", slug: "beach", icon: "waves", sort_order: 60 },
    { name: "Wildlife", slug: "wildlife", icon: "bird", sort_order: 70 },
    { name: "Wellness", slug: "wellness", icon: "leaf", sort_order: 80 },
  ];

  const { error } = await supabase
    .from("package_categories")
    .upsert(categories, { onConflict: "slug" });

  if (error) throw new Error(`categories: ${error.message}`);

  console.log(`  categories      ${categories.length}`);
}

async function seedDestinations() {
  const rows = destinations.map((destination) => ({
    name: destination.name,
    slug: destination.slug,
    country: destination.country,
    city: destination.region,
    region: destination.region,
    continent: destination.continent,
    tagline: destination.tagline,
    short_description: destination.shortDescription,
    // The frontend's `overview: string[]` round-trips through a single text
    // column, with a blank line as the paragraph break.
    description: destination.overview.join("\n\n"),
    categories: destination.categories,
    hero_image_url: destination.heroImage.src,
    hero_image_alt: destination.heroImage.alt,
    card_image_url: destination.cardImage.src,
    card_image_alt: destination.cardImage.alt,
    gallery_images: destination.gallery,
    best_time_to_visit: destination.bestTimeToVisit.window,
    best_time_detail: destination.bestTimeToVisit.detail,
    weather: destination.weather,
    language: destination.language,
    currency: destination.currency,
    timezone: destination.timeZone,
    recommended_duration: destination.recommendedDuration,
    price_from: destination.priceFrom,
    rating: destination.rating,
    review_count: destination.reviewCount,
    latitude: destination.coordinates.lat,
    longitude: destination.coordinates.lng,
    attractions: destination.attractions,
    things_to_do: destination.thingsToDo,
    stays: destination.stays,
    food: destination.food,
    travel_tips: destination.travelTips,
    faqs: destination.faqs,
    related_slugs: destination.relatedSlugs,
    grid_emphasis: destination.emphasis,
    is_featured: destination.featured,
    is_active: true,
    seo_title: `${destination.name}, ${destination.country} travel guide`,
    seo_description: destination.shortDescription,
  }));

  const { error } = await supabase
    .from("destinations")
    .upsert(rows as never, { onConflict: "slug" });

  if (error) throw new Error(`destinations: ${error.message}`);

  console.log(`  destinations    ${rows.length}`);
}

async function seedPackages() {
  // Resolve slugs to ids once rather than per package.
  const [{ data: destinationRows }, { data: categoryRows }] = await Promise.all([
    supabase.from("destinations").select("id, slug"),
    supabase.from("package_categories").select("id, slug"),
  ]);

  const destinationIds = new Map(
    (destinationRows ?? []).map((row) => [row.slug, row.id]),
  );
  const categoryIds = new Map(
    (categoryRows ?? []).map((row) => [row.slug, row.id]),
  );

  const rows = tours.map((tour) => {
    const categorySlug = THEME_TO_CATEGORY[tour.themes[0] ?? ""] ?? "adventure";

    return {
      slug: tour.slug,
      title: tour.title,
      destination_id: destinationIds.get(tour.destinationSlug) ?? null,
      category_id: categoryIds.get(categorySlug) ?? null,
      location: tour.location,
      short_description: tour.summary,
      description: tour.overview.join("\n\n"),
      duration_days: tour.durationDays,
      duration_nights: tour.durationNights,
      // `compareAtPrice` is the "was" price, so it becomes the base and the
      // current price becomes the sale price. Without one, base is the price.
      base_price: tour.compareAtPrice ?? tour.price,
      sale_price: tour.compareAtPrice ? tour.price : null,
      currency: "USD",
      minimum_people: tour.groupSize.min,
      maximum_people: tour.groupSize.max,
      difficulty: tour.difficulty,
      cover_image_url: tour.heroImage.src,
      cover_image_alt: tour.heroImage.alt,
      gallery_images: tour.gallery,
      highlights: tour.highlights,
      included_items: tour.included,
      excluded_items: tour.excluded,
      benefits: tour.benefits,
      themes: tour.themes,
      accommodation: tour.accommodation,
      guide: tour.guide,
      reviews: tour.reviews,
      faqs: tour.faqs,
      rating: tour.rating,
      review_count: tour.reviewCount,
      is_featured: tour.featured,
      is_active: true,
      seo_title: tour.title,
      seo_description: tour.summary,
    };
  });

  const { error } = await supabase
    .from("tour_packages")
    .upsert(rows as never, { onConflict: "slug" });

  if (error) throw new Error(`packages: ${error.message}`);

  console.log(`  packages        ${rows.length}`);

  return rows.length;
}

async function seedItineraries() {
  const { data: packageRows } = await supabase
    .from("tour_packages")
    .select("id, slug");

  const packageIds = new Map((packageRows ?? []).map((row) => [row.slug, row.id]));

  let count = 0;

  for (const tour of tours) {
    const packageId = packageIds.get(tour.slug);
    if (!packageId) continue;

    // Replace rather than merge: the source of truth is data/tours.ts, and a
    // partial merge would leave stale days behind after an edit.
    await supabase.from("package_itinerary").delete().eq("package_id", packageId);

    if (tour.itinerary.length === 0) continue;

    const { error } = await supabase.from("package_itinerary").insert(
      tour.itinerary.map((day) => ({
        package_id: packageId,
        day_number: day.day,
        title: day.title,
        description: day.description,
        accommodation: day.stay,
        meals: day.meals,
        activities: [],
      })),
    );

    if (error) throw new Error(`itinerary (${tour.slug}): ${error.message}`);

    count += tour.itinerary.length;
  }

  console.log(`  itinerary days  ${count}`);
}

async function seedAvailability() {
  const { data: packageRows } = await supabase
    .from("tour_packages")
    .select("id, slug, duration_days");

  const packages = new Map(
    (packageRows ?? []).map((row) => [row.slug, row]),
  );

  let count = 0;

  for (const tour of tours) {
    const pkg = packages.get(tour.slug);
    if (!pkg) continue;

    const rows = tour.departures
      // Only future departures — a seed that creates past dates immediately
      // clutters the availability page with nothing to sell.
      .filter((departure) => departure.date >= new Date().toISOString().slice(0, 10))
      .map((departure) => {
        const start = new Date(`${departure.date}T00:00:00Z`);
        const end = new Date(start);
        end.setUTCDate(end.getUTCDate() + pkg.duration_days - 1);

        return {
          package_id: pkg.id,
          start_date: departure.date,
          end_date: end.toISOString().slice(0, 10),
          available_slots: departure.spotsLeft ?? tour.groupSize.max,
          price_override:
            departure.price === tour.price ? null : departure.price,
          // booked_slots is left at its default. Capacity is only ever moved by
          // create_booking / cancel_booking, never seeded.
          status:
            departure.status === "sold-out"
              ? ("sold_out" as const)
              : departure.status === "limited"
                ? ("limited" as const)
                : ("available" as const),
        };
      });

    if (rows.length === 0) continue;

    const { error } = await supabase
      .from("package_availability")
      .upsert(rows, { onConflict: "package_id,start_date" });

    if (error) throw new Error(`availability (${tour.slug}): ${error.message}`);

    count += rows.length;
  }

  console.log(`  departures      ${count}`);
}

async function reportAdmins() {
  const { data } = await supabase
    .from("profiles")
    .select("email, role")
    .in("role", ["super_admin", "admin", "staff"]);

  if (!data || data.length === 0) {
    console.log(
      "\n  No admin accounts yet.\n" +
        "  Create a user in Authentication -> Users, then run in the SQL editor:\n" +
        "    update public.profiles set role = 'super_admin' where email = 'you@example.com';",
    );
    return;
  }

  console.log(`\n  ${data.length} staff-side account(s):`);
  for (const person of data) {
    console.log(`    ${person.role.padEnd(12)} ${person.email}`);
  }
}

async function main() {
  console.log("\nSeeding Wanderly catalogue…\n");

  await seedCategories();
  await seedDestinations();
  await seedPackages();
  await seedItineraries();
  await seedAvailability();
  await reportAdmins();

  console.log("\nDone.\n");
}

main().catch((error: unknown) => {
  console.error(
    "\nSeed failed:",
    error instanceof Error ? error.message : error,
    "\n",
  );
  process.exit(1);
});
