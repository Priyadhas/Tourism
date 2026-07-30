import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AvailabilityManager } from "@/components/admin/packages/availability-manager";
import { PackageForm } from "@/components/admin/packages/package-form";
import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import { Badge, Card, CardHeader, PageHeading } from "@/components/admin/shared/ui";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminPackage, getFilterOptions } from "@/lib/data/admin";
import { toImageList, toStringList } from "@/lib/data/mappers";
import type { PackageInput } from "@/lib/validations/package";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const pkg = await getAdminPackage(id);
  return { title: pkg ? `Edit ${pkg.title}` : "Edit package" };
}

export default async function EditPackagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const [pkg, options] = await Promise.all([
    getAdminPackage(id),
    getFilterOptions(),
  ]);

  if (!pkg) notFound();

  // Map the row back onto the form's shape. Kept explicit rather than clever:
  // a silent mismatch here shows up as a field that quietly resets on save.
  const defaultValues: Partial<PackageInput> = {
    title: pkg.title,
    slug: pkg.slug,
    shortDescription: pkg.short_description ?? "",
    description: pkg.description ?? "",
    destinationId: pkg.destination_id ?? "",
    categoryId: pkg.category_id ?? undefined,
    location: pkg.location ?? "",
    basePrice: Number(pkg.base_price),
    salePrice: pkg.sale_price === null ? undefined : Number(pkg.sale_price),
    currency: pkg.currency as PackageInput["currency"],
    durationDays: pkg.duration_days,
    durationNights: pkg.duration_nights,
    minimumPeople: pkg.minimum_people,
    maximumPeople: pkg.maximum_people ?? undefined,
    difficulty: (pkg.difficulty as PackageInput["difficulty"]) ?? undefined,
    highlights: toStringList(pkg.highlights),
    includedItems: toStringList(pkg.included_items),
    excludedItems: toStringList(pkg.excluded_items),
    themes: pkg.themes,
    itinerary: (pkg.itinerary ?? [])
      .slice()
      .sort((a, b) => a.day_number - b.day_number)
      .map((day) => ({
        dayNumber: day.day_number,
        title: day.title,
        description: day.description ?? "",
        accommodation: day.accommodation ?? "",
        meals: day.meals,
        activities: day.activities,
      })),
    coverImageUrl: pkg.cover_image_url ?? "",
    coverImageAlt: pkg.cover_image_alt ?? "",
    galleryImages: toImageList(pkg.gallery_images),
    availableFrom: pkg.available_from ?? undefined,
    availableUntil: pkg.available_until ?? undefined,
    cancellationPolicy: pkg.cancellation_policy ?? "",
    termsAndConditions: pkg.terms_and_conditions ?? "",
    seoTitle: pkg.seo_title ?? "",
    seoDescription: pkg.seo_description ?? "",
    isActive: pkg.is_active,
    isFeatured: pkg.is_featured,
  };

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Packages", href: "/admin/packages" },
          { label: pkg.title },
        ]}
      />

      <PageHeading
        title={pkg.title}
        description={`/tours/${pkg.slug}`}
        action={
          <div className="flex items-center gap-2">
            {pkg.deleted_at ? (
              <Badge tone="muted">Archived</Badge>
            ) : pkg.is_active ? (
              <>
                <Badge tone="success">Published</Badge>
                <Link
                  href={`/tours/${pkg.slug}`}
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

      <PackageForm
        packageId={pkg.id}
        defaultValues={defaultValues}
        destinations={options.destinations}
        categories={options.categories}
      />

      <Card className="mt-5">
        <CardHeader
          title="Departure dates"
          description="Capacity is managed here. Booked places can never exceed capacity — the database enforces it."
        />
        <div className="p-5">
          <AvailabilityManager
            packageId={pkg.id}
            departures={(pkg.availability ?? []).map((row) => ({
              id: row.id,
              startDate: row.start_date,
              endDate: row.end_date,
              availableSlots: row.available_slots,
              bookedSlots: row.booked_slots,
              priceOverride: row.price_override === null ? null : Number(row.price_override),
              status: row.status,
            }))}
            currency={pkg.currency}
          />
        </div>
      </Card>
    </>
  );
}
