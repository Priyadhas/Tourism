import type { Metadata } from "next";
import Link from "next/link";
import { Package, Plus } from "lucide-react";

import { PackageRowActions } from "@/components/admin/packages/package-row-actions";
import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import {
  ArchivedTabs,
  ClearFilters,
  Pagination,
  SortControl,
  TableFilter,
  TableSearch,
} from "@/components/admin/shared/data-table";
import {
  AdminEmptyState,
  Badge,
  Card,
  PageHeading,
} from "@/components/admin/shared/ui";
import { buttonClasses } from "@/components/ui/button";
import { requireStaff } from "@/lib/auth/session";
import { getFilterOptions, listAdminPackages } from "@/lib/data/admin";
import { can } from "@/lib/permissions";
import { readSearchParams } from "@/lib/utils/query";
import { formatPrice, formatShortDate } from "@/lib/utils";
import { packageListSchema } from "@/lib/validations/package";

export const metadata: Metadata = { title: "Packages" };
export const dynamic = "force-dynamic";

const SORT_OPTIONS = [
  { value: "created_at", label: "Date created" },
  { value: "title", label: "Title" },
  { value: "base_price", label: "Price" },
  { value: "duration_days", label: "Duration" },
];

export default async function PackagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireStaff();
  const raw = readSearchParams(await searchParams);

  const parsed = packageListSchema.safeParse(raw);
  const query = parsed.success ? parsed.data : packageListSchema.parse({});

  const [result, options] = await Promise.all([
    listAdminPackages(query),
    getFilterOptions(),
  ]);

  const canManage = can(user.profile.role, "packages.manage");
  const canDelete = can(user.profile.role, "records.deletePermanently");

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Packages" }]}
      />

      <PageHeading
        title="Packages"
        description="Every tour in the catalogue, published or draft."
        action={
          canManage ? (
            <Link href="/admin/packages/new" className={buttonClasses("primary", "sm")}>
              <Plus className="size-4" aria-hidden="true" />
              New package
            </Link>
          ) : undefined
        }
      />

      <Card className="mb-5 p-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
          <TableSearch placeholder="Search title, slug or location…" />
          <ArchivedTabs />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <TableFilter
            name="status"
            label="Publishing"
            options={[
              { value: "published", label: "Published" },
              { value: "draft", label: "Draft" },
            ]}
            allLabel="All"
          />
          <TableFilter
            name="destination"
            label="Destination"
            options={options.destinations.map((item) => ({
              value: item.id,
              label: item.name,
            }))}
            allLabel="Any destination"
          />
          <TableFilter
            name="category"
            label="Category"
            options={options.categories.map((item) => ({
              value: item.id,
              label: item.name,
            }))}
            allLabel="Any category"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <SortControl options={SORT_OPTIONS} />
          <ClearFilters keys={["search", "status", "destination", "category"]} />
        </div>
      </Card>

      {result.total === 0 ? (
        <AdminEmptyState
          icon={<Package className="size-5" aria-hidden="true" />}
          title="No packages match those filters"
          description="Create your first package, or clear the filters to see everything."
          action={
            canManage ? (
              <Link href="/admin/packages/new" className={buttonClasses("primary", "sm")}>
                <Plus className="size-4" aria-hidden="true" />
                New package
              </Link>
            ) : undefined
          }
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] border-collapse text-left">
              <caption className="sr-only">Tour packages</caption>
              <thead>
                <tr className="border-b border-border-subtle bg-ivory text-[0.75rem] tracking-wide text-muted-foreground uppercase">
                  <th scope="col" className="px-5 py-3 font-medium">
                    Package
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Destination
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Duration
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">
                    Price
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Updated
                  </th>
                  {canManage ? (
                    <th scope="col" className="px-5 py-3 text-right font-medium">
                      <span className="sr-only">Actions</span>
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {result.rows.map((row) => (
                  <tr
                    key={row.id}
                    className={row.deleted_at ? "bg-ivory/60" : "hover:bg-ivory/50"}
                  >
                    <td className="max-w-72 px-5 py-3.5">
                      <Link
                        href={`/admin/packages/${row.id}/edit`}
                        className="block truncate text-sm font-medium text-emerald underline-offset-4 hover:underline"
                      >
                        {row.title}
                      </Link>
                      <span className="block truncate font-mono text-xs text-muted-foreground">
                        /{row.slug}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 text-sm text-muted-foreground">
                      {row.destination?.name ?? "—"}
                    </td>

                    <td className="px-5 py-3.5 text-sm whitespace-nowrap text-muted-foreground">
                      {row.duration_days} day{row.duration_days === 1 ? "" : "s"}
                    </td>

                    <td className="px-5 py-3.5 text-right text-sm whitespace-nowrap text-charcoal tabular-nums">
                      {row.sale_price ? (
                        <>
                          <span className="font-medium">
                            {formatPrice(Number(row.sale_price))}
                          </span>
                          <s className="ml-1.5 text-xs text-muted-foreground">
                            {formatPrice(Number(row.base_price))}
                          </s>
                        </>
                      ) : (
                        <span className="font-medium">
                          {formatPrice(Number(row.base_price))}
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        {row.deleted_at ? (
                          <Badge tone="muted">Archived</Badge>
                        ) : row.is_active ? (
                          <Badge tone="success">Published</Badge>
                        ) : (
                          <Badge tone="warning">Draft</Badge>
                        )}
                        {row.is_featured ? <Badge tone="info">Featured</Badge> : null}
                      </div>
                    </td>

                    <td className="px-5 py-3.5 text-sm whitespace-nowrap text-muted-foreground">
                      {formatShortDate(row.updated_at.slice(0, 10))}
                    </td>

                    {canManage ? (
                      <td className="px-5 py-3.5 text-right">
                        <PackageRowActions
                          packageId={row.id}
                          title={row.title}
                          isActive={row.is_active}
                          isArchived={row.deleted_at !== null}
                          canDelete={canDelete}
                        />
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={result.page}
            pageCount={result.pageCount}
            total={result.total}
            from={result.from}
            to={result.to}
            label="packages"
          />
        </Card>
      )}
    </>
  );
}
