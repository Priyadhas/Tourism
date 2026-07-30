"use server";

import { revalidatePath } from "next/cache";

import { recordAudit } from "@/lib/audit";
import { authoriseAdmin, authoriseSuperAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { toSafeError } from "@/lib/utils/errors";
import { fail, ok, type ActionResult } from "@/lib/utils/result";
import { fromZodError } from "@/lib/utils/result";
import { SETTINGS_SCHEMAS, type SettingsKey } from "@/lib/validations/profile";

/**
 * Website settings.
 *
 * Each key has its own Zod shape, so `booking_settings` cannot be posted with
 * arbitrary fields — which matters because `quote_booking_price()` reads
 * `child_price_percent` and `tax_percent` straight out of this jsonb. A loose
 * schema here would be a pricing bug waiting to happen.
 */

/** Keys whose values are read by pricing and are therefore super-admin only. */
const PROTECTED_KEYS = new Set<SettingsKey>([
  "booking_settings",
  "notification_settings",
]);

export async function updateSetting(
  key: string,
  input: unknown,
): Promise<ActionResult> {
  if (!(key in SETTINGS_SCHEMAS)) {
    return fail("That setting cannot be edited here.");
  }

  const settingKey = key as SettingsKey;

  // Pricing and notification routing change what customers are charged and
  // where their data is sent, so they sit behind the higher bar.
  const auth = PROTECTED_KEYS.has(settingKey)
    ? await authoriseSuperAdmin()
    : await authoriseAdmin();

  if (!auth.ok) return fail(auth.error);

  const schema = SETTINGS_SCHEMAS[settingKey];
  const parsed = schema.safeParse(input);

  if (!parsed.success) return fromZodError(parsed.error);

  const supabase = await createClient();

  const { data: before } = await supabase
    .from("website_settings")
    .select("setting_value, is_public")
    .eq("setting_key", settingKey)
    .maybeSingle();

  const { error } = await supabase.from("website_settings").upsert(
    {
      setting_key: settingKey,
      setting_value: parsed.data as never,
      // Whether a key is public is a property of the key, not user input —
      // otherwise the settings form could publish the notification config.
      is_public: !PROTECTED_KEYS.has(settingKey),
      updated_by: auth.user.id,
    },
    { onConflict: "setting_key" },
  );

  if (error) return fail(toSafeError("settings.update", error));

  await recordAudit({
    action: "settings.updated",
    entity: "settings",
    before: { key: settingKey, value: before?.setting_value ?? null },
    after: { key: settingKey, value: parsed.data },
  });

  revalidatePath("/admin/settings");
  // Public settings feed the footer and structured data on every page.
  if (!PROTECTED_KEYS.has(settingKey)) revalidatePath("/", "layout");

  return ok(undefined, "Settings saved.");
}

/** Read every setting the admin UI can edit. */
export async function getAllSettings() {
  const auth = await authoriseAdmin();
  if (!auth.ok) return {};

  const supabase = await createClient();

  const { data } = await supabase
    .from("website_settings")
    .select("setting_key, setting_value, is_public, updated_at");

  const settings: Record<string, unknown> = {};
  for (const row of data ?? []) {
    settings[row.setting_key] = row.setting_value;
  }

  return settings;
}
