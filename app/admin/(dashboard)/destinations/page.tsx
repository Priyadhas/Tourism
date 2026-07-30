import type { Metadata } from "next";
import Link from "next/link";
import { MapPinned, Plus } from "lucide-react";

import { DestinationRowActions } from "@/components/admin/destinations/destination-row-actions";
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
import { listAdminDestinations } from "@/lib/data/admin";
import { can } from "@/lib/permissions";
import { readSearchParams } from "@/lib/utils/query";
import { formatShortDate } from "@/lib/utils";
import { destinationListSchema } from "@/lib/validations/destination";

export const metadata: Metadata = { title: "Destinations" };
export const dynamic = "force-dynamic";

const SORT_OPTIONS = [
  { value: "created_at", label: "Date created" },
  { value: "name", label: "Name" },
  { value: "country", label: "Country" },
];

export default async function DestinationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireStaff();
  const raw = readSearchParams(await searchParams);

  const parsed = destinationListSchema.safeParse(raw);
  const query = parsed.success ? parsed.data : destinationListSchema.parse({});

  const result = await listAdminDestinations(query);

  const canManage = can(user.profile.role, "destinations.manage");
  const canDelete = can(user.profile.role, "records.deletePermanently");

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Destinations" }]}
      />

      <PageHeading
        title="Destinations"
        description="The places packages are sold against."
        action={
          canManage ? (
            <Link href="/admin/destinations/new" className={buttonClasses("primary", "sm")}>
              <Plus className="size-4" aria-hidden="true" />
              New destination
            </Link>
          ) : undefined
        }
      />

      <Card className="mb-5 p-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
          <TableSearch placeholder="Search name, slug or country…" />
          <ArchivedTabs />
        </div>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <TableFilter
            name="status"
            label="Publishing"
            options={[
              { value: "published", label: "Published" },
              { value: "draft", label: "Draft" },
            ]}
            allLabel="All"
          />
          <div className="flex flex-wrap items-end gap-4">
            <SortControl options={SORT_OPTIONS} />
            <ClearFilters keys={["search", "status"]} />
          </div>
        </div>
      </Card>

      {result.total === 0 ? (
        <AdminEmptyState
          icon={<MapPinned className="size-5" aria-hidden="true" />}
          title="No destinations match those filters"
          description="Create your first destination, or clear the filters."
          action={
            canManage ? (
              <Link href="/admin/destinations/new" className={buttonClasses("primary", "sm")}>
                <Plus className="size-4" aria-hidden="true" />
                New destination
              </Link>
            ) : undefined
          }
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] border-collapse text-left">
              <caption className="sr-only">Destinations</caption>
              <thead>
                <tr className="border-b border-border-subtle bg-ivory text-[0.75rem] tracking-wide text-muted-foreground uppercase">
                  <th scope="col" className="px-5 py-3 font-medium">Destination</th>
                  <th scope="col" className="px-5 py-3 font-medium">Country</th>
                  <th scope="col" className="px-5 py-3 font-medium">Categories</th>
                  <th scope="col" className="px-5 py-3 font-medium">Status</th>
                  <th scope="col" className="px-5 py-3 font-medium">Updated</th>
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
                    <td className="max-w-64 px-5 py-3.5">
                      <Link
                        href={`/admin/destinations/${row.id}/edit`}
                        className="block truncate text-sm font-medium text-emerald underline-offset-4 hover:underline"
                      >
                        {row.name}
                      </Link>
                      <span className="block truncate font-mono text-xs text-muted-foreground">
                        /{row.slug}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-muted-foreground">
                      {row.country}
                    </td>
                    <td className="max-w-48 px-5 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {row.categories.length === 0 ? (
                          <span className="text-xs text-olive">None</span>
                        ) : (
                          row.categories.map((category) => (
                            <Badge key={category} tone="muted">
                              {category}
                            </Badge>
                          ))
                        )}
                      </div>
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
                        <DestinationRowActions
                          destinationId={row.id}
                          name={row.name}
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
            label="destinations"
          />
        </Card>
      )}
    </>
  );
}
