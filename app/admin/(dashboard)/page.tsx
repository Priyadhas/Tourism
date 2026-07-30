import type { Metadata } from "next";
import Link from "next/link";

import { DistributionBar, MonthlyBarChart, RankedList } from "@/components/admin/dashboard/charts";
import { DashboardDateFilter } from "@/components/admin/dashboard/date-filter";
import {
  Badge,
  BOOKING_STATUS_TONES,
  Card,
  CardHeader,
  ENQUIRY_STATUS_TONES,
  humanise,
  PageHeading,
  StatCard,
} from "@/components/admin/shared/ui";
import { requireStaff } from "@/lib/auth/session";
import {
  conversionRate,
  plannerConversionRate,
  getDashboardBreakdowns,
  getDashboardSeries,
  getDashboardSummary,
  getRecentActivity,
} from "@/lib/data/dashboard";
import { can } from "@/lib/permissions";
import type { DatePreset } from "@/lib/utils/query";
import { formatShortDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

// Analytics must reflect the moment they are viewed, never a cached snapshot.
export const dynamic = "force-dynamic";

const PRESETS = new Set<DatePreset>([
  "today",
  "7d",
  "30d",
  "month",
  "year",
  "all",
  "custom",
]);

function money(value: number, currency = "USD") {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; from?: string; to?: string }>;
}) {
  const user = await requireStaff();
  const params = await searchParams;

  const preset: DatePreset = PRESETS.has(params.period as DatePreset)
    ? (params.period as DatePreset)
    : "30d";

  // Fired together rather than sequentially: four independent aggregate queries
  // waterfalling would make the dashboard feel slow for no reason.
  const [summary, series, breakdowns, recent] = await Promise.all([
    getDashboardSummary(preset, params.from, params.to),
    getDashboardSeries(12),
    getDashboardBreakdowns(preset, params.from, params.to),
    getRecentActivity(),
  ]);

  const showMoney = can(user.profile.role, "analytics.view");
  const firstName = (user.profile.full_name ?? "").split(" ")[0];

  return (
    <>
      <PageHeading
        title={firstName ? `Good to see you, ${firstName}` : "Dashboard"}
        description="Everything happening across enquiries, bookings and the catalogue."
      />

      <div className="mb-7">
        <DashboardDateFilter />
      </div>

      {/* ---------------------------------------------------- pipeline */}
      <section aria-labelledby="pipeline-heading" className="mb-8">
        <h2
          id="pipeline-heading"
          className="mb-4 text-[0.8125rem] font-semibold tracking-wide text-muted-foreground uppercase"
        >
          Pipeline
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total enquiries"
            value={summary.total_enquiries}
            href="/admin/enquiries"
          />
          <StatCard
            label="New enquiries"
            value={summary.new_enquiries}
            tone={summary.new_enquiries > 0 ? "warning" : "default"}
            hint={summary.new_enquiries > 0 ? "Awaiting a first reply" : "All picked up"}
            href="/admin/enquiries?status=new"
          />
          <StatCard
            label="Total bookings"
            value={summary.total_bookings}
            href="/admin/bookings"
          />
          <StatCard
            label="Conversion rate"
            value={`${conversionRate(summary)}%`}
            hint="Enquiries that became bookings"
          />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Planner briefs"
            value={summary.planner_briefs}
            hint="Full briefs from the trip planner"
            href="/admin/enquiries?source=trip-planner"
          />
          <StatCard
            label="Planner conversion"
            value={`${plannerConversionRate(summary)}%`}
            tone={
              plannerConversionRate(summary) >= conversionRate(summary)
                ? "positive"
                : "default"
            }
            hint="Briefs that became bookings"
          />
        </div>
      </section>

      {/* ---------------------------------------------------- bookings */}
      <section aria-labelledby="bookings-heading" className="mb-8">
        <h2
          id="bookings-heading"
          className="mb-4 text-[0.8125rem] font-semibold tracking-wide text-muted-foreground uppercase"
        >
          Bookings
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Pending"
            value={summary.pending_bookings}
            tone={summary.pending_bookings > 0 ? "warning" : "default"}
            hint="Pending or under review"
            href="/admin/bookings?status=pending"
          />
          <StatCard
            label="Confirmed"
            value={summary.confirmed_bookings}
            tone="positive"
            href="/admin/bookings?status=confirmed"
          />
          <StatCard
            label="Cancelled"
            value={summary.cancelled_bookings}
            tone={summary.cancelled_bookings > 0 ? "critical" : "default"}
            href="/admin/bookings?status=cancelled"
          />
          <StatCard
            label="Upcoming departures"
            value={summary.upcoming_departures}
            hint="Travelling in the next 30 days"
          />
        </div>
      </section>

      {/* ---------------------------------------------------- money */}
      {showMoney ? (
        <section aria-labelledby="money-heading" className="mb-8">
          <h2
            id="money-heading"
            className="mb-4 text-[0.8125rem] font-semibold tracking-wide text-muted-foreground uppercase"
          >
            Value
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Gross booking value"
              value={money(summary.gross_booking_value)}
              hint="Excludes cancelled and rejected"
            />
            <StatCard
              label="Amount received"
              value={money(summary.amount_received)}
              tone="positive"
            />
            <StatCard
              label="Outstanding"
              value={money(summary.outstanding_amount)}
              tone={summary.outstanding_amount > 0 ? "warning" : "default"}
              hint="Still to be collected"
            />
            <StatCard
              label="Customers"
              value={summary.total_customers}
              href="/admin/customers"
            />
          </div>
        </section>
      ) : null}

      {/* ---------------------------------------------------- catalogue */}
      <section aria-labelledby="catalogue-heading" className="mb-8">
        <h2
          id="catalogue-heading"
          className="mb-4 text-[0.8125rem] font-semibold tracking-wide text-muted-foreground uppercase"
        >
          Catalogue
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Active packages"
            value={summary.active_packages}
            href="/admin/packages"
          />
          <StatCard
            label="Active destinations"
            value={summary.active_destinations}
            href="/admin/destinations"
          />
          <StatCard label="Completed trips" value={summary.completed_bookings} />
          <StatCard
            label="Converted enquiries"
            value={summary.converted_enquiries}
            tone="positive"
          />
        </div>
      </section>

      {/* ---------------------------------------------------- charts */}
      <div className="mb-8 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Bookings by month"
            description="The last twelve months."
          />
          <div className="p-5">
            <MonthlyBarChart
              data={series}
              metric="bookings"
              title="Bookings by month"
            />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Enquiries by month"
            description="The last twelve months."
          />
          <div className="p-5">
            <MonthlyBarChart
              data={series}
              metric="enquiries"
              title="Enquiries by month"
              colour="coral"
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Booking status" description="For the selected period." />
          <div className="p-5">
            <DistributionBar
              data={breakdowns.booking_status}
              title="Booking status distribution"
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Enquiry status" description="For the selected period." />
          <div className="p-5">
            <DistributionBar
              data={breakdowns.enquiry_status}
              title="Enquiry status distribution"
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Most booked packages" />
          <div className="p-5">
            <RankedList
              items={breakdowns.top_packages.map((entry) => ({
                label: entry.title,
                value: Number(entry.bookings),
                suffix: "bookings",
              }))}
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Most enquired destinations" />
          <div className="p-5">
            <RankedList
              items={breakdowns.top_destinations.map((entry) => ({
                label: entry.name,
                value: Number(entry.enquiries),
                suffix: "enquiries",
              }))}
            />
          </div>
        </Card>
      </div>

      {/* ---------------------------------------------------- recent */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Recent bookings"
            action={
              <Link
                href="/admin/bookings"
                className="text-sm font-medium text-emerald underline underline-offset-4"
              >
                View all
              </Link>
            }
          />
          <ul className="divide-y divide-border-subtle">
            {recent.bookings.length === 0 ? (
              <li className="px-5 py-8 text-center text-sm text-muted-foreground">
                No bookings yet.
              </li>
            ) : (
              recent.bookings.map((booking) => (
                <li key={booking.id}>
                  <Link
                    href={`/admin/bookings/${booking.id}`}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-ivory"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-charcoal">
                        {booking.lead_traveller_name}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {booking.booking_number} ·{" "}
                        {booking.package?.title ?? "Package removed"}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-3">
                      {showMoney ? (
                        <span className="text-sm font-medium text-forest tabular-nums">
                          {money(Number(booking.total_amount), booking.currency)}
                        </span>
                      ) : null}
                      <Badge
                        tone={BOOKING_STATUS_TONES[booking.booking_status] ?? "neutral"}
                      >
                        {humanise(booking.booking_status)}
                      </Badge>
                    </span>
                  </Link>
                </li>
              ))
            )}
          </ul>
        </Card>

        <Card>
          <CardHeader
            title="Recent enquiries"
            action={
              <Link
                href="/admin/enquiries"
                className="text-sm font-medium text-emerald underline underline-offset-4"
              >
                View all
              </Link>
            }
          />
          <ul className="divide-y divide-border-subtle">
            {recent.enquiries.length === 0 ? (
              <li className="px-5 py-8 text-center text-sm text-muted-foreground">
                No enquiries yet.
              </li>
            ) : (
              recent.enquiries.map((enquiry) => (
                <li key={enquiry.id}>
                  <Link
                    href={`/admin/enquiries/${enquiry.id}`}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-ivory"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-charcoal">
                        {enquiry.full_name}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {enquiry.enquiry_number}
                        {enquiry.destination?.name
                          ? ` · ${enquiry.destination.name}`
                          : ""}{" "}
                        · {formatShortDate(enquiry.created_at.slice(0, 10))}
                      </span>
                    </span>
                    <Badge tone={ENQUIRY_STATUS_TONES[enquiry.status] ?? "neutral"}>
                      {humanise(enquiry.status)}
                    </Badge>
                  </Link>
                </li>
              ))
            )}
          </ul>
        </Card>
      </div>
    </>
  );
}
