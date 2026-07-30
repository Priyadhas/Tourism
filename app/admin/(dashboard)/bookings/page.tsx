import type { Metadata } from "next";
import Link from "next/link";
import { Ticket } from "lucide-react";

import { BookingTable } from "@/components/admin/bookings/booking-table";
import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import {
  ArchivedTabs,
  ClearFilters,
  DateRangeFilter,
  ExportButton,
  Pagination,
  SortControl,
  TableFilter,
  TableSearch,
} from "@/components/admin/shared/data-table";
import { AdminEmptyState, Card, PageHeading } from "@/components/admin/shared/ui";
import { requireStaff } from "@/lib/auth/session";
import { getFilterOptions, listBookings } from "@/lib/data/admin";
import { can } from "@/lib/permissions";
import { readSearchParams, toSearchParams } from "@/lib/utils/query";
import { bookingListSchema } from "@/lib/validations/booking";

export const metadata: Metadata = { title: "Bookings" };
export const dynamic = "force-dynamic";

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "under_review", label: "Under review" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "rejected", label: "Rejected" },
  { value: "refunded", label: "Refunded" },
];

const PAYMENT_OPTIONS = [
  { value: "unpaid", label: "Unpaid" },
  { value: "partially_paid", label: "Partially paid" },
  { value: "paid", label: "Paid" },
  { value: "refund_pending", label: "Refund pending" },
  { value: "partially_refunded", label: "Partially refunded" },
  { value: "refunded", label: "Refunded" },
  { value: "failed", label: "Failed" },
];

const SORT_OPTIONS = [
  { value: "created_at", label: "Date created" },
  { value: "travel_start_date", label: "Travel date" },
  { value: "total_amount", label: "Total value" },
  { value: "booking_status", label: "Status" },
  { value: "lead_traveller_name", label: "Customer name" },
];

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireStaff();
  const raw = readSearchParams(await searchParams);

  const parsed = bookingListSchema.safeParse(raw);
  const query = parsed.success ? parsed.data : bookingListSchema.parse({});

  const [result, options] = await Promise.all([
    listBookings(query),
    getFilterOptions(),
  ]);

  // Staff see operational data; money is an admin concern.
  const showMoney = can(user.profile.role, "bookings.payments");
  const canExport = can(user.profile.role, "bookings.manage");

  const exportHref = `/api/bookings/export${toSearchParams({
    search: query.search,
    status: query.status,
    paymentStatus: query.paymentStatus,
    package: query.package,
    from: query.from,
    to: query.to,
    archived: query.archived,
  })}`;

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Bookings" }]}
      />

      <PageHeading
        title="Bookings"
        description="Every booking taken through the site, with its status and settlement."
        action={canExport ? <ExportButton href={exportHref} /> : undefined}
      />

      <Card className="mb-5 p-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
          <TableSearch placeholder="Search booking number, name, email or phone…" />
          <ArchivedTabs />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <TableFilter
            name="status"
            label="Booking status"
            options={STATUS_OPTIONS}
            allLabel="Any status"
          />
          {showMoney ? (
            <TableFilter
              name="paymentStatus"
              label="Payment status"
              options={PAYMENT_OPTIONS}
              allLabel="Any payment status"
            />
          ) : null}
          <TableFilter
            name="package"
            label="Package"
            options={options.packages.map((item) => ({
              value: item.id,
              label: item.title,
            }))}
            allLabel="Any package"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <DateRangeFilter />
          <div className="flex flex-wrap items-end gap-4">
            <SortControl options={SORT_OPTIONS} />
            <ClearFilters
              keys={["search", "status", "paymentStatus", "package", "from", "to"]}
            />
          </div>
        </div>
      </Card>

      {result.total === 0 ? (
        <AdminEmptyState
          icon={<Ticket className="size-5" aria-hidden="true" />}
          title="No bookings match those filters"
          description={
            query.search || query.status
              ? "Try widening the filters, or clear them to see everything."
              : "Bookings made through the website will appear here."
          }
          action={
            <Link
              href="/admin/bookings"
              className="text-sm font-medium text-emerald underline underline-offset-4"
            >
              Clear all filters
            </Link>
          }
        />
      ) : (
        <Card>
          <BookingTable rows={result.rows} showMoney={showMoney} />
          <Pagination
            page={result.page}
            pageCount={result.pageCount}
            total={result.total}
            from={result.from}
            to={result.to}
            label="bookings"
          />
        </Card>
      )}
    </>
  );
}
