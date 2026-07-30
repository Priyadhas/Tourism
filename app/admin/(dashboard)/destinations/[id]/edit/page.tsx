import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DestinationForm } from "@/components/admin/destinations/destination-form";
import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import { Badge, PageHeading } from "@/components/admin/shared/ui";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminDestination } from "@/lib/data/admin";
import { toImageList, toStringList } from "@/lib/data/mappers";
import type { Json } from "@/types/database.types";
import {
  DESTINATION_CATEGORIES,
  type DestinationInput,
} from "@/lib/validations/destination";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const destination = await getAdminDestination(id);
  return { title: destination ? `Edit ${destination.name}` : "Edit destination" };
}

/** jsonb arrays of objects pass straight back to the form. */
function jsonRecords<T>(value: Json | null): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export default async function EditDestinationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const destination = await getAdminDestination(id);
  if (!destination) notFound();

  const allowed = new Set<string>(DESTINATION_CATEGORIES);

  const defaultValues: Partial<DestinationInput> = {
    name: destination.name,
    slug: destination.slug,
    country: destination.country,
    city: destination.city ?? "",
    region: destination.region ?? "",
    continent: destination.continent ?? "",
    tagline: destination.tagline ?? "",
    shortDescription: destination.short_description ?? "",
    description: destination.description ?? "",
    // Drop any category value that is no longer part of the union, so an old
    // row cannot put the form into an unvalidatable state.
    categories: destination.categories.filter((category) =>
      allowed.has(category),
    ) as DestinationInput["categories"],
    bestTimeToVisit: destination.best_time_to_visit ?? "",
    bestTimeDetail: destination.best_time_detail ?? "",
    currency: destination.currency ?? "",
    language: destination.language ?? "",
    timezone: destination.timezone ?? "",
    averageTemperature: destination.average_temperature ?? "",
    recommendedDuration: destination.recommended_duration ?? "",
    priceFrom: destination.price_from === null ? undefined : Number(destination.price_from),
    latitude: destination.latitude === null ? undefined : Number(destination.latitude),
    longitude: destination.longitude === null ? undefined : Number(destination.longitude),
    heroImageUrl: destination.hero_image_url ?? "",
    heroImageAlt: destination.hero_image_alt ?? "",
    cardImageUrl: destination.card_image_url ?? "",
    cardImageAlt: destination.card_image_alt ?? "",
    galleryImages: toImageList(destination.gallery_images),
    weather: jsonRecords(destination.weather),
    attractions: jsonRecords(destination.attractions),
    thingsToDo: jsonRecords(destination.things_to_do),
    stays: jsonRecords(destination.stays),
    food: jsonRecords(destination.food),
    travelTips: toStringList(destination.travel_tips),
    faqs: jsonRecords(destination.faqs),
    relatedSlugs: destination.related_slugs,
    gridEmphasis: destination.grid_emphasis as DestinationInput["gridEmphasis"],
    seoTitle: destination.seo_title ?? "",
    seoDescription: destination.seo_description ?? "",
    isActive: destination.is_active,
    isFeatured: destination.is_featured,
  };

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Destinations", href: "/admin/destinations" },
          { label: destination.name },
        ]}
      />

      <PageHeading
        title={destination.name}
        description={`/destinations/${destination.slug}`}
        action={
          <div className="flex items-center gap-2">
            {destination.deleted_at ? (
              <Badge tone="muted">Archived</Badge>
            ) : destination.is_active ? (
              <>
                <Badge tone="success">Published</Badge>
                <Link
                  href={`/destinations/${destination.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-medium text-emerald underline underline-offset-4"
                >
                  View live
                </Link>
              </>
            ) : (
              <Badge tone="warning">Draft</Badge>
            )}
          </div>
        }
      />

      <DestinationForm destinationId={destination.id} defaultValues={defaultValues} />
    </>
  );
}
