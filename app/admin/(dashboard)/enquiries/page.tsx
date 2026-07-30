import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquare } from "lucide-react";

import { EnquiryTable } from "@/components/admin/enquiries/enquiry-table";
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
import {
  AdminEmptyState,
  Card,
  PageHeading,
} from "@/components/admin/shared/ui";
import { requireStaff } from "@/lib/auth/session";
import { getFilterOptions, listEnquiries } from "@/lib/data/admin";
import { can } from "@/lib/permissions";
import { readSearchParams, toSearchParams } from "@/lib/utils/query";
import { enquiryListSchema } from "@/lib/validations/enquiry";
import {
  DEPARTURE_CITIES,
  TRIP_TYPES,
} from "@/lib/validations/trip-planner";

export const metadata: Metadata = { title: "Enquiries" };
export const dynamic = "force-dynamic";

const STATUS_OPTIONS = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "qualified", label: "Qualified" },
  { value: "proposal_sent", label: "Proposal sent" },
  { value: "converted", label: "Converted" },
  { value: "closed", label: "Closed" },
  { value: "spam", label: "Spam" },
];

const SOURCE_OPTIONS = [
  { value: "trip-planner", label: "Trip planner" },
  { value: "contact-page", label: "Contact form" },
  { value: "enquiry-dialog", label: "Quick enquiry" },
  { value: "website", label: "Website (other)" },
];

const SORT_OPTIONS = [
  { value: "created_at", label: "Date received" },
  { value: "updated_at", label: "Last updated" },
  { value: "full_name", label: "Name" },
  { value: "status", label: "Status" },
];

export default async function EnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireStaff();
  const raw = readSearchParams(await searchParams);

  // Unparseable filters fall back to defaults rather than erroring the page —
  // a hand-edited URL should not break the dashboard.
  const parsed = enquiryListSchema.safeParse(raw);
  const query = parsed.success ? parsed.data : enquiryListSchema.parse({});

  const [result, options] = await Promise.all([
    listEnquiries(query),
    getFilterOptions(),
  ]);

  const canManage = can(user.profile.role, "enquiries.manage");
  const canAssign = can(user.profile.role, "enquiries.assign");

  const exportHref = `/api/enquiries/export${toSearchParams({
    search: query.search,
    status: query.status,
    destination: query.destination,
    package: query.package,
    assignedTo: query.assignedTo,
    source: query.source,
    tripType: query.tripType,
    departureCity: query.departureCity,
    from: query.from,
    to: query.to,
    archived: query.archived,
  })}`;

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Enquiries" }]}
      />

      <PageHeading
        title="Enquiries"
        description="Everything that has come in through the website, newest first."
        action={canManage ? <ExportButton href={exportHref} /> : undefined}
      />

      <Card className="mb-5 p-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
          <TableSearch placeholder="Search reference, name, email or phone…" />
          <ArchivedTabs />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <TableFilter
            name="status"
            label="Status"
            options={STATUS_OPTIONS}
            allLabel="Any status"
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
            name="package"
            label="Package"
            options={options.packages.map((item) => ({
              value: item.id,
              label: item.title,
            }))}
            allLabel="Any package"
          />
          {canAssign ? (
            <TableFilter
              name="assignedTo"
              label="Assigned to"
              options={options.staff.map((item) => ({
                value: item.id,
                label: item.full_name ?? item.email ?? "Unnamed",
              }))}
              allLabel="Anyone"
            />
          ) : null}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <TableFilter
            name="source"
            label="Came from"
            options={SOURCE_OPTIONS}
            allLabel="Any source"
          />
          <TableFilter
            name="tripType"
            label="Trip type"
            options={TRIP_TYPES.map((entry) => ({
              value: entry.value,
              label: entry.label,
            }))}
            allLabel="Any trip type"
          />
          <TableFilter
            name="departureCity"
            label="Travelling from"
            options={DEPARTURE_CITIES.filter(
              (city) => city.value !== "other",
            ).map((city) => ({ value: city.value, label: city.label }))}
            allLabel="Anywhere"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <DateRangeFilter />
          <div className="flex flex-wrap items-end gap-4">
            <SortControl options={SORT_OPTIONS} />
            <ClearFilters
              keys={[
                "search",
                "status",
                "destination",
                "package",
                "assignedTo",
                "source",
                "tripType",
                "departureCity",
                "from",
                "to",
              ]}
            />
          </div>
        </div>
      </Card>

      {result.total === 0 ? (
        <AdminEmptyState
          icon={<MessageSquare className="size-5" aria-hidden="true" />}
          title="No enquiries match those filters"
          description={
            query.search || query.status
              ? "Try widening the filters, or clear them to see everything."
              : "Enquiries submitted through the website will appear here."
          }
          action={
            <Link
              href="/admin/enquiries"
              className="text-sm font-medium text-emerald underline underline-offset-4"
            >
              Clear all filters
            </Link>
          }
        />
      ) : (
        <Card>
          <EnquiryTable
            rows={result.rows}
            canManage={canManage}
            canAssign={canAssign}
            staff={options.staff}
          />
          <Pagination
            page={result.page}
            pageCount={result.pageCount}
            total={result.total}
            from={result.from}
            to={result.to}
            label="enquiries"
          />
        </Card>
      )}
    </>
  );
}
