import type { Metadata } from "next";

import { CategoryManager } from "@/components/admin/packages/category-manager";
import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import { PageHeading } from "@/components/admin/shared/ui";
import { requireAdmin } from "@/lib/auth/session";
import { listAdminCategories } from "@/lib/data/admin";

export const metadata: Metadata = { title: "Categories" };
export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  await requireAdmin();

  const categories = await listAdminCategories();

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Categories" }]}
      />

      <PageHeading
        title="Package categories"
        description="Groupings used by the tour listing's category filter."
      />

      <CategoryManager
        categories={categories.map((category) => ({
          id: category.id,
          name: category.name,
          slug: category.slug,
          description: category.description ?? "",
          icon: category.icon ?? "",
          sortOrder: category.sort_order,
          isActive: category.is_active,
          isArchived: category.deleted_at !== null,
        }))}
      />
    </>
  );
}
