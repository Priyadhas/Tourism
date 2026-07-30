"use server";

import { revalidatePath } from "next/cache";

import { diff, recordAudit } from "@/lib/audit";
import { authoriseAdmin, authoriseSuperAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { toSafeError } from "@/lib/utils/errors";
import { fail, ok, parseInput, type ActionResult } from "@/lib/utils/result";
import { uuid } from "@/lib/validations/common";
import {
  availabilitySchema,
  categorySchema,
  packageSchema,
} from "@/lib/validations/package";
import { permanentDeleteSchema } from "@/lib/validations/profile";
import type { TablesInsert } from "@/types/database.types";

/** Map the validated form onto column names, in one place. */
function toRow(values: ReturnType<typeof packageSchema.parse>) {
  return {
    title: values.title,
    slug: values.slug,
    short_description: values.shortDescription ?? null,
    description: values.description ?? null,
    destination_id: values.destinationId,
    category_id: values.categoryId ?? null,
    location: values.location ?? null,
    base_price: values.basePrice,
    sale_price: values.salePrice ?? null,
    currency: values.currency,
    duration_days: values.durationDays,
    duration_nights: values.durationNights,
    minimum_people: values.minimumPeople,
    maximum_people:
      typeof values.maximumPeople === "number" ? values.maximumPeople : null,
    difficulty: values.difficulty ?? null,
    highlights: values.highlights,
    included_items: values.includedItems,
    excluded_items: values.excludedItems,
    themes: values.themes,
    cover_image_url: values.coverImageUrl || null,
    cover_image_alt: values.coverImageAlt ?? null,
    gallery_images: values.galleryImages,
    available_from: values.availableFrom ?? null,
    available_until: values.availableUntil ?? null,
    cancellation_policy: values.cancellationPolicy ?? null,
    terms_and_conditions: values.termsAndConditions ?? null,
    seo_title: values.seoTitle ?? null,
    seo_description: values.seoDescription ?? null,
    is_active: values.isActive,
    is_featured: values.isFeatured,
  } satisfies Partial<TablesInsert<"tour_packages">>;
}

/** Replace a package's itinerary wholesale — the form always posts all days. */
async function replaceItinerary(
  packageId: string,
  days: ReturnType<typeof packageSchema.parse>["itinerary"],
) {
  const supabase = await createClient();

  await supabase.from("package_itinerary").delete().eq("package_id", packageId);

  if (days.length === 0) return null;

  const { error } = await supabase.from("package_itinerary").insert(
    days.map((day) => ({
      package_id: packageId,
      day_number: day.dayNumber,
      title: day.title,
      description: day.description ?? null,
      accommodation: day.accommodation ?? null,
      meals: day.meals,
      activities: day.activities,
    })),
  );

  return error;
}

export async function createPackage(
  input: unknown,
): Promise<ActionResult<{ id: string; slug: string }>> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(packageSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("tour_packages")
    .insert({ ...toRow(parsed.data), created_by: auth.user.id })
    .select("id, slug, title")
    .single();

  if (error) return fail(toSafeError("packages.create", error));

  const itineraryError = await replaceItinerary(data.id, parsed.data.itinerary);

  if (itineraryError) {
    // The package exists but its itinerary did not save. Say so plainly rather
    // than reporting a clean success the admin would not think to check.
    await recordAudit({
      action: "package.created",
      entity: "package",
      entityId: data.id,
      after: { title: data.title, itinerary_failed: true },
    });

    return fail(
      "The package was created, but its itinerary could not be saved. " +
        "Open the package and re-add the days.",
    );
  }

  await recordAudit({
    action: "package.created",
    entity: "package",
    entityId: data.id,
    after: { title: data.title, slug: data.slug, is_active: parsed.data.isActive },
  });

  revalidatePath("/admin/packages");
  revalidatePath("/tours");

  return ok({ id: data.id, slug: data.slug }, `"${data.title}" created.`);
}

export async function updatePackage(
  id: string,
  input: unknown,
): Promise<ActionResult<{ id: string; slug: string }>> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsedId = parseInput(uuid, id);
  if (!parsedId.ok) return parsedId.result;

  const parsed = parseInput(packageSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: before } = await supabase
    .from("tour_packages")
    .select("*")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (!before) return fail("We could not find that package.");

  const row = toRow(parsed.data);

  const { data, error } = await supabase
    .from("tour_packages")
    .update(row)
    .eq("id", parsedId.data)
    .select("id, slug, title")
    .single();

  if (error) return fail(toSafeError("packages.update", error));

  const itineraryError = await replaceItinerary(data.id, parsed.data.itinerary);

  if (itineraryError) {
    return fail(
      "The package saved, but its itinerary could not be updated. Please retry the itinerary section.",
    );
  }

  const changes = diff(before, row);

  await recordAudit({
    action: "package.updated",
    entity: "package",
    entityId: data.id,
    before: changes.before,
    after: changes.after,
  });

  revalidatePath("/admin/packages");
  revalidatePath(`/admin/packages/${data.id}/edit`);
  revalidatePath("/tours");
  revalidatePath(`/tours/${before.slug}`);
  if (data.slug !== before.slug) revalidatePath(`/tours/${data.slug}`);

  return ok({ id: data.id, slug: data.slug }, `"${data.title}" saved.`);
}

/** Publish / unpublish without opening the full editor. */
export async function setPackagePublished(
  id: string,
  isActive: boolean,
): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: pkg } = await supabase
    .from("tour_packages")
    .select("title, slug, cover_image_url, is_active")
    .eq("id", parsed.data)
    .maybeSingle();

  if (!pkg) return fail("We could not find that package.");

  if (isActive && !pkg.cover_image_url) {
    return fail("Add a cover image before publishing this package.");
  }

  const { error } = await supabase
    .from("tour_packages")
    .update({ is_active: isActive })
    .eq("id", parsed.data);

  if (error) return fail(toSafeError("packages.publish", error));

  await recordAudit({
    action: isActive ? "package.published" : "package.unpublished",
    entity: "package",
    entityId: parsed.data,
    before: { is_active: pkg.is_active },
    after: { is_active: isActive },
  });

  revalidatePath("/admin/packages");
  revalidatePath("/tours");
  revalidatePath(`/tours/${pkg.slug}`);

  return ok(
    undefined,
    isActive ? `"${pkg.title}" is now live.` : `"${pkg.title}" unpublished.`,
  );
}

export async function archivePackage(id: string): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: pkg } = await supabase
    .from("tour_packages")
    .select("title, slug")
    .eq("id", parsed.data)
    .maybeSingle();

  if (!pkg) return fail("We could not find that package.");

  // Archiving also unpublishes: an archived package must not stay on the site.
  const { error } = await supabase
    .from("tour_packages")
    .update({ deleted_at: new Date().toISOString(), is_active: false })
    .eq("id", parsed.data);

  if (error) return fail(toSafeError("packages.archive", error));

  await recordAudit({
    action: "package.archived",
    entity: "package",
    entityId: parsed.data,
    before: { title: pkg.title },
  });

  revalidatePath("/admin/packages");
  revalidatePath("/admin/archive");
  revalidatePath("/tours");

  return ok(
    undefined,
    `"${pkg.title}" archived. Existing bookings keep their package details.`,
  );
}

export async function restorePackage(id: string): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  // Restored as a draft, not straight back onto the live site.
  const { error } = await supabase
    .from("tour_packages")
    .update({ deleted_at: null })
    .eq("id", parsed.data);

  if (error) return fail(toSafeError("packages.restore", error));

  await recordAudit({
    action: "package.restored",
    entity: "package",
    entityId: parsed.data,
  });

  revalidatePath("/admin/packages");
  revalidatePath("/admin/archive");

  return ok(undefined, "Package restored as a draft. Publish it when ready.");
}

/**
 * Permanent deletion.
 *
 * `package_delete_blocker` refuses while any booking references the package,
 * because a historical booking must keep showing what was booked.
 */
export async function deletePackagePermanently(
  input: unknown,
): Promise<ActionResult> {
  const auth = await authoriseSuperAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(permanentDeleteSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: pkg } = await supabase
    .from("tour_packages")
    .select("title, slug, deleted_at")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!pkg) return fail("We could not find that package.");

  if (pkg.deleted_at === null) {
    return fail("Archive the package before deleting it permanently.");
  }

  const { data: blocker } = await supabase.rpc("package_delete_blocker", {
    p_package_id: parsed.data.id,
  });

  if (blocker) return fail(blocker);

  const { error } = await supabase
    .from("tour_packages")
    .delete()
    .eq("id", parsed.data.id);

  if (error) return fail(toSafeError("packages.delete", error));

  await recordAudit({
    action: "package.deleted",
    entity: "package",
    entityId: parsed.data.id,
    before: { title: pkg.title, slug: pkg.slug },
  });

  revalidatePath("/admin/packages");
  revalidatePath("/admin/archive");
  revalidatePath("/tours");

  return ok(undefined, `"${pkg.title}" deleted permanently.`);
}

export async function getPackageDeleteBlocker(
  id: string,
): Promise<ActionResult<{ blocker: string | null }>> {
  const auth = await authoriseSuperAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data, error } = await supabase.rpc("package_delete_blocker", {
    p_package_id: parsed.data,
  });

  if (error) return fail(toSafeError("packages.blocker", error));

  return ok({ blocker: data ?? null });
}

// ---------------------------------------------------------------------------
// Availability
// ---------------------------------------------------------------------------

export async function saveAvailability(input: unknown): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(availabilitySchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();
  const values = parsed.data;

  const row = {
    package_id: values.packageId,
    start_date: values.startDate,
    end_date: values.endDate,
    available_slots: values.availableSlots,
    price_override: values.priceOverride ?? null,
    status: values.status,
  };

  if (values.id) {
    // Reducing capacity below what is already booked would break the
    // no-overbooking constraint; catch it here with a useful message.
    const { data: existing } = await supabase
      .from("package_availability")
      .select("booked_slots")
      .eq("id", values.id)
      .maybeSingle();

    if (existing && values.availableSlots < existing.booked_slots) {
      return fail(
        `${existing.booked_slots} places are already booked on this departure. ` +
          `Capacity cannot go below that.`,
      );
    }

    const { error } = await supabase
      .from("package_availability")
      .update(row)
      .eq("id", values.id);

    if (error) return fail(toSafeError("availability.update", error));

    await recordAudit({
      action: "availability.updated",
      entity: "availability",
      entityId: values.id,
      after: row,
    });
  } else {
    const { data, error } = await supabase
      .from("package_availability")
      .insert(row)
      .select("id")
      .single();

    if (error) return fail(toSafeError("availability.create", error));

    await recordAudit({
      action: "availability.created",
      entity: "availability",
      entityId: data.id,
      after: row,
    });
  }

  revalidatePath("/admin/availability");
  revalidatePath(`/admin/packages/${values.packageId}/edit`);
  revalidatePath("/tours");

  return ok(undefined, "Departure saved.");
}

export async function deleteAvailability(id: string): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: departure } = await supabase
    .from("package_availability")
    .select("booked_slots, package_id, start_date")
    .eq("id", parsed.data)
    .maybeSingle();

  if (!departure) return fail("We could not find that departure.");

  // Deleting a departure with bookings would orphan them and lose the link
  // between a booking and the date it was sold on.
  if (departure.booked_slots > 0) {
    return fail(
      `${departure.booked_slots} places are booked on this departure. ` +
        `Close it instead of deleting it.`,
    );
  }

  const { error } = await supabase
    .from("package_availability")
    .delete()
    .eq("id", parsed.data);

  if (error) return fail(toSafeError("availability.delete", error));

  await recordAudit({
    action: "availability.deleted",
    entity: "availability",
    entityId: parsed.data,
    before: { start_date: departure.start_date },
  });

  revalidatePath("/admin/availability");
  revalidatePath("/tours");

  return ok(undefined, "Departure removed.");
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export async function saveCategory(
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(categorySchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const row = {
    name: parsed.data.name,
    slug: parsed.data.slug,
    description: parsed.data.description ?? null,
    icon: parsed.data.icon ?? null,
    sort_order: parsed.data.sortOrder,
    is_active: parsed.data.isActive,
  };

  if (id) {
    const { error } = await supabase
      .from("package_categories")
      .update(row)
      .eq("id", id);

    if (error) return fail(toSafeError("categories.update", error));

    await recordAudit({
      action: "category.updated",
      entity: "category",
      entityId: id,
      after: row,
    });
  } else {
    const { data, error } = await supabase
      .from("package_categories")
      .insert(row)
      .select("id")
      .single();

    if (error) return fail(toSafeError("categories.create", error));

    await recordAudit({
      action: "category.created",
      entity: "category",
      entityId: data.id,
      after: row,
    });
  }

  revalidatePath("/admin/categories");
  revalidatePath("/tours");

  return ok(undefined, `Category "${parsed.data.name}" saved.`);
}

export async function archiveCategory(id: string): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { count } = await supabase
    .from("tour_packages")
    .select("id", { count: "exact", head: true })
    .eq("category_id", parsed.data)
    .is("deleted_at", null);

  if (count && count > 0) {
    return fail(
      `${count} package${count === 1 ? "" : "s"} still use this category. ` +
        `Move them first.`,
    );
  }

  const { error } = await supabase
    .from("package_categories")
    .update({ deleted_at: new Date().toISOString(), is_active: false })
    .eq("id", parsed.data);

  if (error) return fail(toSafeError("categories.archive", error));

  await recordAudit({
    action: "category.archived",
    entity: "category",
    entityId: parsed.data,
  });

  revalidatePath("/admin/categories");

  return ok(undefined, "Category archived.");
}
