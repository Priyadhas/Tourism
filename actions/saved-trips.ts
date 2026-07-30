"use server";

import { revalidatePath } from "next/cache";

import { getSessionUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { toSafeError } from "@/lib/utils/errors";
import { fail, ok, parseInput, type ActionResult } from "@/lib/utils/result";
import { uuid } from "@/lib/validations/common";

/**
 * Saved trips.
 *
 * Signed-out visitors keep their shortlist in localStorage (the existing
 * `useSavedTrips` hook, unchanged). Signing in syncs it to the database so it
 * follows them between devices — see `syncSavedTrips` below.
 *
 * Every write goes through a database function that reads `auth.uid()` itself,
 * so a customer id is never taken from the request.
 */

export async function toggleSavedPackage(
  packageId: string,
): Promise<ActionResult<{ saved: boolean }>> {
  const user = await getSessionUser();
  if (!user) return fail("Sign in to save trips across your devices.");

  const parsed = parseInput(uuid, packageId);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data, error } = await supabase.rpc("toggle_saved_package", {
    p_package_id: parsed.data,
  });

  if (error) return fail(toSafeError("savedTrips.togglePackage", error));

  revalidatePath("/saved-trips");

  return ok({ saved: Boolean(data) }, data ? "Saved." : "Removed from saved.");
}

export async function toggleSavedDestination(
  destinationId: string,
): Promise<ActionResult<{ saved: boolean }>> {
  const user = await getSessionUser();
  if (!user) return fail("Sign in to save trips across your devices.");

  const parsed = parseInput(uuid, destinationId);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();

  const { data, error } = await supabase.rpc("toggle_saved_destination", {
    p_destination_id: parsed.data,
  });

  if (error) return fail(toSafeError("savedTrips.toggleDestination", error));

  revalidatePath("/saved-trips");

  return ok({ saved: Boolean(data) }, data ? "Saved." : "Removed from saved.");
}

/** The signed-in customer's shortlist, as slugs the existing UI already uses. */
export async function getSavedSlugs(): Promise<{
  packages: string[];
  destinations: string[];
}> {
  const user = await getSessionUser();
  if (!user) return { packages: [], destinations: [] };

  const supabase = await createClient();

  const [{ data: trips }, { data: places }] = await Promise.all([
    supabase
      .from("saved_trips")
      .select("package:tour_packages!saved_trips_package_id_fkey (slug)"),
    supabase
      .from("saved_destinations")
      .select("destination:destinations!saved_destinations_destination_id_fkey (slug)"),
  ]);

  return {
    packages: (trips ?? [])
      .map((row) => row.package?.slug)
      .filter((slug): slug is string => Boolean(slug)),
    destinations: (places ?? [])
      .map((row) => row.destination?.slug)
      .filter((slug): slug is string => Boolean(slug)),
  };
}

/**
 * Merge a device's localStorage shortlist into the account on sign-in.
 *
 * Additive only — nothing is removed. A visitor who saved three trips before
 * signing in keeps them, and anything already on the account stays.
 */
export async function syncSavedTrips(items: {
  packageSlugs: string[];
  destinationSlugs: string[];
}): Promise<ActionResult<{ merged: number }>> {
  const user = await getSessionUser();
  if (!user) return fail("Sign in first.");

  const packageSlugs = items.packageSlugs.slice(0, 200);
  const destinationSlugs = items.destinationSlugs.slice(0, 200);

  if (packageSlugs.length === 0 && destinationSlugs.length === 0) {
    return ok({ merged: 0 });
  }

  const supabase = await createClient();
  let merged = 0;

  if (packageSlugs.length > 0) {
    const { data: packages } = await supabase
      .from("tour_packages")
      .select("id")
      .in("slug", packageSlugs);

    if (packages && packages.length > 0) {
      const { error } = await supabase.from("saved_trips").upsert(
        packages.map((pkg) => ({ customer_id: user.id, package_id: pkg.id })),
        { onConflict: "customer_id,package_id", ignoreDuplicates: true },
      );

      if (!error) merged += packages.length;
    }
  }

  if (destinationSlugs.length > 0) {
    const { data: destinations } = await supabase
      .from("destinations")
      .select("id")
      .in("slug", destinationSlugs);

    if (destinations && destinations.length > 0) {
      const { error } = await supabase.from("saved_destinations").upsert(
        destinations.map((destination) => ({
          customer_id: user.id,
          destination_id: destination.id,
        })),
        { onConflict: "customer_id,destination_id", ignoreDuplicates: true },
      );

      if (!error) merged += destinations.length;
    }
  }

  revalidatePath("/saved-trips");

  return ok({ merged });
}
