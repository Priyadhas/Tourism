import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";

import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import {
  ArchivedTabs,
  ExportButton,
  Pagination,
  TableSearch,
} from "@/components/admin/shared/data-table";
import {
  AdminEmptyState,
  Badge,
  Card,
  PageHeading,
} from "@/components/admin/shared/ui";
import { requireAdmin } from "@/lib/auth/session";
import { listCustomers } from "@/lib/data/admin";
import { formatPrice, formatShortDate } from "@/lib/utils";
import { readSearchParams, toSearchParams } from "@/lib/utils/query";
import { customerListSchema } from "@/lib/validations/profile";

export const metadata: Metadata = { title: "Customers" };
export const dynamic = "force-dynamic";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const raw = readSearchParams(await searchParams);

  const parsed = customerListSchema.safeParse(raw);
  const query = parsed.success ? parsed.data : customerListSchema.parse({});

  const result = await listCustomers(query);

  const exportHref = `/api/customers/export${toSearchParams({
    search: query.search,
    archived: query.archived,
  })}`;

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Customers" }]}
      />

      <PageHeading
        title="Customers"
        description="Everyone with an account, and what they have booked."
        action={<ExportButton href={exportHref} />}
      />

      <Card className="mb-5 p-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
          <TableSearch placeholder="Search name, email or phone…" />
          <ArchivedTabs />
        </div>
      </Card>

      {result.total === 0 ? (
        <AdminEmptyState
          icon={<Users className="size-5" aria-hidden="true" />}
          title="No customers match that search"
          description="Customers appear here once they create an account on the website."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[54rem] border-collapse text-left">
              <caption className="sr-only">Customers</caption>
              <thead>
                <tr className="border-b border-border-subtle bg-ivory text-[0.75rem] tracking-wide text-muted-foreground uppercase">
                  <th scope="col" className="px-5 py-3 font-medium">Customer</th>
                  <th scope="col" className="px-5 py-3 font-medium">Location</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">Bookings</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">Value</th>
                  <th scope="col" className="px-5 py-3 font-medium">Last booking</th>
                  <th scope="col" className="px-5 py-3 font-medium">Status</th>
                  <th scope="col" className="px-5 py-3 font-medium">Joined</th>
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
                        href={`/admin/customers/${row.id}`}
                        className="block truncate text-sm font-medium text-emerald underline-offset-4 hover:underline"
                      >
                        {row.full_name ?? "Unnamed"}
                      </Link>
                      <span className="block truncate text-xs text-muted-foreground">
                        {row.email}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 text-sm text-muted-foreground">
                      {row.country ?? "—"}
                      {row.phone ? (
                        <span className="block text-xs">{row.phone}</span>
                      ) : null}
                    </td>

                    <td className="px-5 py-3.5 text-right text-sm text-charcoal tabular-nums">
                      {Number(row.booking_count)}
                    </td>

                    <td className="px-5 py-3.5 text-right text-sm font-medium text-charcoal tabular-nums">
                      {formatPrice(Number(row.total_value))}
                    </td>

                    <td className="px-5 py-3.5 text-sm whitespace-nowrap text-muted-foreground">
                      {row.last_booking_at
                        ? formatShortDate(row.last_booking_at.slice(0, 10))
                        : "—"}
                    </td>

                    <td className="px-5 py-3.5">
                      {row.deleted_at ? (
                        <Badge tone="muted">Archived</Badge>
                      ) : row.is_active ? (
                        <Badge tone="success">Active</Badge>
                      ) : (
                        <Badge tone="warning">Disabled</Badge>
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-sm whitespace-nowrap text-muted-foreground">
                      {formatShortDate(row.created_at.slice(0, 10))}
                    </td>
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
            label="customers"
          />
        </Card>
      )}
    </>
  );
}
