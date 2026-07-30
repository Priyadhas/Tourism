import type { Metadata } from "next";

import { PackageForm } from "@/components/admin/packages/package-form";
import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import { PageHeading } from "@/components/admin/shared/ui";
import { requireAdmin } from "@/lib/auth/session";
import { getFilterOptions } from "@/lib/data/admin";

export const metadata: Metadata = { title: "New package" };
export const dynamic = "force-dynamic";

export default async function NewPackagePage() {
  await requireAdmin();

  const options = await getFilterOptions();

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Packages", href: "/admin/packages" },
          { label: "New" },
        ]}
      />

      <PageHeading
        title="New package"
        description="Save the basics first — images and departures can be added once it exists."
      />

      <PackageForm
        defaultValues={{}}
        destinations={options.destinations}
        categories={options.categories}
      />
    </>
  );
}
