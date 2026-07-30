import type { Metadata } from "next";

import { DestinationForm } from "@/components/admin/destinations/destination-form";
import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import { PageHeading } from "@/components/admin/shared/ui";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "New destination" };
export const dynamic = "force-dynamic";

export default async function NewDestinationPage() {
  await requireAdmin();

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Destinations", href: "/admin/destinations" },
          { label: "New" },
        ]}
      />

      <PageHeading
        title="New destination"
        description="Save the basics first — images can be added once the record exists."
      />

      <DestinationForm defaultValues={{}} />
    </>
  );
}
