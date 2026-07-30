import type { Metadata } from "next";
import Link from "next/link";
import { CalendarRange } from "lucide-react";

import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import { TableFilter } from "@/components/admin/shared/data-table";
import {
  AdminEmptyState,
  Badge,
  Card,
  CardHeader,
  humanise,
  PageHeading,
} from "@/components/admin/shared/ui";
import { requireAdmin } from "@/lib/auth/session";
import { getFilterOptions, listAvailability } from "@/lib/data/admin";
import { formatShortDate } from "@/lib/utils";
import { readSearchParams } from "@/lib/utils/query";

export const metadata: Metadata = { title: "Availability" };
export const dynamic = "force-dynamic";

const STATUS_TONES: Record<string, "success" | "warning" | "danger" | "muted"> = {
  available: "success",
  limited: "warning",
  sold_out: "danger",
  closed: "muted",
};

export default async function AvailabilityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const params = readSearchParams(await searchParams);

  const [departures, options] = await Promise.all([
    listAvailability(params.package || undefined),
    getFilterOptions(),
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = departures.filter((row) => row.start_date >= today);
  const past = departures.filter((row) => row.start_date < today);

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Availability" }]}
      />

      <PageHeading
        title="Departures"
        description="Every scheduled departure across the catalogue. Edit capacity from the package itself."
      />

      <Card className="mb-5 p-5">
        <div className="max-w-sm">
          <TableFilter
            name="package"
            label="Package"
            options={options.packages.map((item) => ({
              value: item.id,
              label: item.title,
            }))}
            allLabel="All packages"
          />
        </div>
      </Card>

      {departures.length === 0 ? (
        <AdminEmptyState
          icon={<CalendarRange className="size-5" aria-hidden="true" />}
          title="No departures scheduled"
          description="Add departure dates from a package's edit page to offer fixed dates on the booking form."
        />
      ) : (
        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Upcoming"
              description={`${upcoming.length} departure${
                upcoming.length === 1 ? "" : "s"
              } from today.`}
            />
            {upcoming.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                Nothing scheduled ahead. Existing packages will show as
                unavailable on the booking form.
              </p>
            ) : (
              <DepartureTable rows={upcoming} />
            )}
          </Card>

          {past.length > 0 ? (
            <Card>
              <CardHeader
                title="Past"
                description={`${past.length} departure${past.length === 1 ? "" : "s"} already gone.`}
              />
              <DepartureTable rows={past} muted />
            </Card>
          ) : null}
        </div>
      )}
    </>
  );
}

function DepartureTable({
  rows,
  muted = false,
}: {
  rows: Awaited<ReturnType<typeof listAvailability>>;
  muted?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[46rem] border-collapse text-left">
        <caption className="sr-only">Departures</caption>
        <thead>
          <tr className="border-b border-border-subtle bg-ivory text-[0.75rem] tracking-wide text-muted-foreground uppercase">
            <th scope="col" className="px-5 py-3 font-medium">Package</th>
            <th scope="col" className="px-5 py-3 font-medium">Dates</th>
            <th scope="col" className="px-5 py-3 font-medium">Capacity</th>
            <th scope="col" className="px-5 py-3 font-medium">Status</th>
            <th scope="col" className="px-5 py-3 text-right font-medium">
              <span className="sr-only">Manage</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-subtle">
          {rows.map((row) => {
            const remaining = row.available_slots - row.booked_slots;
            const fill =
              row.available_slots === 0
                ? 0
                : Math.round((row.booked_slots / row.available_slots) * 100);

            return (
              <tr key={row.id} className={muted ? "opacity-70" : undefined}>
                <td className="max-w-64 px-5 py-3.5">
                  <span className="block truncate text-sm text-charcoal">
                    {row.package?.title ?? "Unknown package"}
                  </span>
                </td>

                <td className="px-5 py-3.5 text-sm whitespace-nowrap text-muted-foreground">
                  {formatShortDate(row.start_date)} – {formatShortDate(row.end_date)}
                </td>

                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <div
                      className="h-1.5 w-24 overflow-hidden rounded-full bg-ivory-dark"
                      role="presentation"
                    >
                      <div
                        className={
                          fill >= 100
                            ? "h-full bg-coral"
                            : fill >= 75
                              ? "h-full bg-[#e0b96a]"
                              : "h-full bg-emerald"
                        }
                        style={{ width: `${Math.min(fill, 100)}%` }}
                      />
                    </div>
                    <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                      {row.booked_slots}/{row.available_slots} · {remaining} left
                    </span>
                  </div>
                </td>

                <td className="px-5 py-3.5">
                  <Badge tone={STATUS_TONES[row.status] ?? "neutral"}>
                    {humanise(row.status)}
                  </Badge>
                </td>

                <td className="px-5 py-3.5 text-right">
                  {row.package ? (
                    <Link
                      href={`/admin/packages/${row.package.id}/edit`}
                      className="text-sm font-medium text-emerald underline underline-offset-4"
                    >
                      Manage
                    </Link>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
