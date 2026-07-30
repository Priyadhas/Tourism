"use server";

import { revalidatePath } from "next/cache";

import { diff, recordAudit } from "@/lib/audit";
import { authoriseAdmin, authoriseSuperAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { toSafeError } from "@/lib/utils/errors";
import { fail, ok, parseInput, type ActionResult } from "@/lib/utils/result";
import { uuid } from "@/lib/validations/common";
import { destinationSchema } from "@/lib/validations/destination";
import { permanentDeleteSchema } from "@/lib/validations/profile";

function toRow(values: ReturnType<typeof destinationSchema.parse>) {
  return {
    name: values.name,
    slug: values.slug,
    country: values.country,
    city: values.city ?? null,
    region: values.region ?? null,
    continent: values.continent ?? null,
    tagline: values.tagline ?? null,
    short_description: values.shortDescription ?? null,
    description: values.description ?? null,
    categories: values.categories,
    best_time_to_visit: values.bestTimeToVisit ?? null,
    best_time_detail: values.bestTimeDetail ?? null,
    currency: values.currency ?? null,
    language: values.language ?? null,
    timezone: values.timezone ?? null,
    average_temperature: values.averageTemperature ?? null,
    recommended_duration: values.recommendedDuration ?? null,
    price_from: values.priceFrom ?? null,
    latitude: typeof values.latitude === "number" ? values.latitude : null,
    longitude: typeof values.longitude === "number" ? values.longitude : null,
    hero_image_url: values.heroImageUrl || null,
    hero_image_alt: values.heroImageAlt ?? null,
    card_image_url: values.cardImageUrl || null,
    card_image_alt: values.cardImageAlt ?? null,
    gallery_images: values.galleryImages,
    weather: values.weather,
    attractions: values.attractions,
    things_to_do: values.thingsToDo,
    stays: values.stays,
    food: values.food,
    travel_tips: values.travelTips,
    faqs: values.faqs,
    related_slugs: values.relatedSlugs,
    grid_emphasis: values.gridEmphasis,
    seo_title: values.seoTitle ?? null,
    seo_description: values.seoDescription ?? null,
    is_active: values.isActive,
    is_featured: values.isFeatured,
  };
}

export async function createDestination(
  input: unknown,
): Promise<ActionResult<{ id: string; slug: string }>> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(destinationSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("destinations")
    .insert({ ...toRow(parsed.data), created_by: auth.user.id })
    .select("id, slug, name")
    .single();

  if (error) return fail(toSafeError("destinations.create", error));

  await recordAudit({
    action: "destination.created",
    entity: "destination",
    entityId: data.id,
    after: { name: data.name, slug: data.slug },
  });

  revalidatePath("/admin/destinations");
  revalidatePath("/destinations");

  return ok({ id: data.id, slug: data.slug }, `"${data.name}" created.`);
}

export async function updateDestination(
  id: string,
  input: unknown,
): Promise<ActionResult<{ id: string; slug: string }>> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsedId = parseInput(uuid, id);
  if (!parsedId.ok) return parsedId.result;

  const parsed = parseInput(destinationSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: before } = await supabase
    .from("destinations")
    .select("*")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (!before) return fail("We could not find that destination.");

  const row = toRow(parsed.data);

  const { data, error } = await supabase
    .from("destinations")
    .update(row)
    .eq("id", parsedId.data)
    .select("id, slug, name")
    .single();

  if (error) return fail(toSafeError("destinations.update", error));

  const changes = diff(before, row);

  await recordAudit({
    action: "destination.updated",
    entity: "destination",
    entityId: data.id,
    before: changes.before,
    after: changes.after,
  });

  revalidatePath("/admin/destinations");
  revalidatePath("/destinations");
  revalidatePath(`/destinations/${before.slug}`);
  if (data.slug !== before.slug) revalidatePath(`/destinations/${data.slug}`);

  return ok({ id: data.id, slug: data.slug }, `"${data.name}" saved.`);
}

export async function setDestinationPublished(
  id: string,
  isActive: boolean,
): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: destination } = await supabase
    .from("destinations")
    .select("name, slug, hero_image_url")
    .eq("id", parsed.data)
    .maybeSingle();

  if (!destination) return fail("We could not find that destination.");

  if (isActive && !destination.hero_image_url) {
    return fail("Add a hero image before publishing this destination.");
  }

  const { error } = await supabase
    .from("destinations")
    .update({ is_active: isActive })
    .eq("id", parsed.data);

  if (error) return fail(toSafeError("destinations.publish", error));

  await recordAudit({
    action: "destination.updated",
    entity: "destination",
    entityId: parsed.data,
    after: { is_active: isActive },
  });

  revalidatePath("/admin/destinations");
  revalidatePath("/destinations");

  return ok(
    undefined,
    isActive ? `"${destination.name}" is now live.` : `"${destination.name}" unpublished.`,
  );
}

export async function archiveDestination(id: string): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: destination } = await supabase
    .from("destinations")
    .select("name")
    .eq("id", parsed.data)
    .maybeSingle();

  if (!destination) return fail("We could not find that destination.");

  // A destination with live packages would leave those packages pointing at
  // hidden content, so this is refused rather than silently cascading.
  const { count } = await supabase
    .from("tour_packages")
    .select("id", { count: "exact", head: true })
    .eq("destination_id", parsed.data)
    .is("deleted_at", null)
    .eq("is_active", true);

  if (count && count > 0) {
    return fail(
      `${count} published package${count === 1 ? "" : "s"} belong to this destination. ` +
        `Unpublish or move them first.`,
    );
  }

  const { error } = await supabase
    .from("destinations")
    .update({ deleted_at: new Date().toISOString(), is_active: false })
    .eq("id", parsed.data);

  if (error) return fail(toSafeError("destinations.archive", error));

  await recordAudit({
    action: "destination.archived",
    entity: "destination",
    entityId: parsed.data,
    before: { name: destination.name },
  });

  revalidatePath("/admin/destinations");
  revalidatePath("/admin/archive");
  revalidatePath("/destinations");

  return ok(undefined, `"${destination.name}" archived.`);
}

export async function restoreDestination(id: string): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { error } = await supabase
    .from("destinations")
    .update({ deleted_at: null })
    .eq("id", parsed.data);

  if (error) return fail(toSafeError("destinations.restore", error));

  await recordAudit({
    action: "destination.restored",
    entity: "destination",
    entityId: parsed.data,
  });

  revalidatePath("/admin/destinations");
  revalidatePath("/admin/archive");

  return ok(undefined, "Destination restored as a draft.");
}

export async function deleteDestinationPermanently(
  input: unknown,
): Promise<ActionResult> {
  const auth = await authoriseSuperAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(permanentDeleteSchema, input);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data: destination } = await supabase
    .from("destinations")
    .select("name, slug, deleted_at")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!destination) return fail("We could not find that destination.");

  if (destination.deleted_at === null) {
    return fail("Archive the destination before deleting it permanently.");
  }

  const { data: blocker } = await supabase.rpc("destination_delete_blocker", {
    p_destination_id: parsed.data.id,
  });

  if (blocker) return fail(blocker);

  const { error } = await supabase
    .from("destinations")
    .delete()
    .eq("id", parsed.data.id);

  if (error) return fail(toSafeError("destinations.delete", error));

  await recordAudit({
    action: "destination.deleted",
    entity: "destination",
    entityId: parsed.data.id,
    before: { name: destination.name, slug: destination.slug },
  });

  revalidatePath("/admin/destinations");
  revalidatePath("/admin/archive");
  revalidatePath("/destinations");

  return ok(undefined, `"${destination.name}" deleted permanently.`);
}

export async function getDestinationDeleteBlocker(
  id: string,
): Promise<ActionResult<{ blocker: string | null }>> {
  const auth = await authoriseSuperAdmin();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, id);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data, error } = await supabase.rpc("destination_delete_blocker", {
    p_destination_id: parsed.data,
  });

  if (error) return fail(toSafeError("destinations.blocker", error));

  return ok({ blocker: data ?? null });
}
