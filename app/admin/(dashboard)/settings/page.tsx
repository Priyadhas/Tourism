import type { Metadata } from "next";

import { SettingsForm } from "@/components/admin/settings/settings-form";
import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import { PageHeading } from "@/components/admin/shared/ui";
import { requireSuperAdmin } from "@/lib/auth/session";
import { getAllSettings } from "@/actions/settings";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

/**
 * Settings are super-admin only.
 *
 * `booking_settings` feeds `quote_booking_price()` directly — changing
 * `child_price_percent` or `tax_percent` changes what every future customer is
 * charged — so it sits behind the highest bar rather than general admin.
 */
export default async function SettingsPage() {
  await requireSuperAdmin();

  const settings = await getAllSettings();

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Settings" }]}
      />

      <PageHeading
        title="Website settings"
        description="Company details, contact information and the rules the booking engine prices against."
      />

      <SettingsForm settings={settings} />
    </>
  );
}
