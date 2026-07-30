import type { Metadata } from "next";
import Link from "next/link";
import { CreditCard } from "lucide-react";

import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import {
  DateRangeFilter,
  Pagination,
} from "@/components/admin/shared/data-table";
import {
  AdminEmptyState,
  Badge,
  Card,
  humanise,
  PageHeading,
  StatCard,
} from "@/components/admin/shared/ui";
import { requireAdmin } from "@/lib/auth/session";
import { listPayments } from "@/lib/data/admin";
import { getDashboardSummary } from "@/lib/data/dashboard";
import { formatShortDate } from "@/lib/utils";
import { listQuery } from "@/lib/validations/common";
import { readSearchParams } from "@/lib/utils/query";

export const metadata: Metadata = { title: "Payments" };
export const dynamic = "force-dynamic";

function money(value: number | string, currency = "USD") {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value));
}

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const raw = readSearchParams(await searchParams);

  const parsed = listQuery.safeParse(raw);
  const query = parsed.success ? parsed.data : listQuery.parse({});

  const [result, summary] = await Promise.all([
    listPayments(query),
    getDashboardSummary("all"),
  ]);

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Payments" }]}
      />

      <PageHeading
        title="Payments"
        description="Every transaction recorded against a booking."
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Gross booking value"
          value={money(summary.gross_booking_value)}
          hint="Excludes cancelled and rejected"
        />
        <StatCard
          label="Received"
          value={money(summary.amount_received)}
          tone="positive"
        />
        <StatCard
          label="Outstanding"
          value={money(summary.outstanding_amount)}
          tone={summary.outstanding_amount > 0 ? "warning" : "default"}
        />
      </div>

      <Card className="mb-5 p-5">
        <DateRangeFilter />
      </Card>

      {result.total === 0 ? (
        <AdminEmptyState
          icon={<CreditCard className="size-5" aria-hidden="true" />}
          title="No payments recorded"
          description="Payments appear here as they are recorded against bookings. Record a manual payment from a booking's detail page."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] border-collapse text-left">
              <caption className="sr-only">Payments</caption>
              <thead>
                <tr className="border-b border-border-subtle bg-ivory text-[0.75rem] tracking-wide text-muted-foreground uppercase">
                  <th scope="col" className="px-5 py-3 font-medium">Booking</th>
                  <th scope="col" className="px-5 py-3 font-medium">Customer</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">Amount</th>
                  <th scope="col" className="px-5 py-3 font-medium">Method</th>
                  <th scope="col" className="px-5 py-3 font-medium">Status</th>
                  <th scope="col" className="px-5 py-3 font-medium">Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {result.rows.map((row) => (
                  <tr key={row.id} className="hover:bg-ivory/50">
                    <td className="px-5 py-3.5">
                      {row.booking ? (
                        <Link
                          href={`/admin/bookings/${row.booking.id}`}
                          className="font-mono text-xs font-medium text-emerald underline-offset-4 hover:underline"
                        >
                          {row.booking.booking_number}
                        </Link>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="max-w-52 px-5 py-3.5 text-sm text-muted-foreground">
                      <span className="block truncate">
                        {row.booking?.lead_traveller_name ?? "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right text-sm font-medium whitespace-nowrap text-charcoal tabular-nums">
                      {money(row.amount, row.currency)}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-muted-foreground">
                      {row.payment_method ? humanise(row.payment_method) : "—"}
                      {row.provider && row.provider !== "manual" ? (
                        <span className="block text-xs">{row.provider}</span>
                      ) : null}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        tone={
                          row.status === "succeeded"
                            ? "success"
                            : row.status === "failed"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {humanise(row.status)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-sm whitespace-nowrap text-muted-foreground">
                      {row.paid_at
                        ? formatShortDate(row.paid_at.slice(0, 10))
                        : formatShortDate(row.created_at.slice(0, 10))}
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
            label="payments"
          />
        </Card>
      )}

      <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
        Online payment capture is not wired up. The schema and the webhook
        integration point are in place — see <code>lib/notifications</code> and
        the payments table — so a provider can be added without a migration. A
        payment is never marked successful from a browser redirect alone.
      </p>
    </>
  );
}
