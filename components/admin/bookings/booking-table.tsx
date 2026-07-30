import Link from "next/link";

import {
  Badge,
  BOOKING_STATUS_TONES,
  humanise,
  PAYMENT_STATUS_TONES,
} from "@/components/admin/shared/ui";
import { formatShortDate } from "@/lib/utils";
import type { BookingListRow } from "@/lib/data/admin";

function money(value: number | string, currency: string) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value));
}

/**
 * Booking list.
 *
 * A Server Component — the rows are read-only and every action lives on the
 * detail page, so there is nothing here that needs to ship JavaScript.
 */
export function BookingTable({
  rows,
  showMoney,
}: {
  rows: BookingListRow[];
  showMoney: boolean;
}) {
  return (
    <>
      {/* ------------------------------------------------ desktop table */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[64rem] border-collapse text-left">
          <caption className="sr-only">Bookings</caption>
          <thead>
            <tr className="border-b border-border-subtle bg-ivory text-[0.75rem] tracking-wide text-muted-foreground uppercase">
              <th scope="col" className="px-5 py-3 font-medium">
                Booking
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Customer
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Package
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Travel date
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Travellers
              </th>
              {showMoney ? (
                <>
                  <th scope="col" className="px-5 py-3 text-right font-medium">
                    Total
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">
                    Paid
                  </th>
                </>
              ) : null}
              <th scope="col" className="px-5 py-3 font-medium">
                Status
              </th>
              {showMoney ? (
                <th scope="col" className="px-5 py-3 font-medium">
                  Payment
                </th>
              ) : null}
              <th scope="col" className="px-5 py-3 font-medium">
                Created
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {rows.map((row) => {
              const travellers =
                row.number_of_adults + row.number_of_children + row.number_of_infants;

              return (
                <tr
                  key={row.id}
                  className={row.deleted_at ? "bg-ivory/60" : "hover:bg-ivory/50"}
                >
                  <td className="px-5 py-3.5">
                    <Link
                      href={`/admin/bookings/${row.id}`}
                      className="font-mono text-xs font-medium text-emerald underline-offset-4 hover:underline"
                    >
                      {row.booking_number}
                    </Link>
                    {row.deleted_at ? (
                      <Badge tone="muted" className="ml-2">
                        Archived
                      </Badge>
                    ) : null}
                  </td>

                  <td className="max-w-52 px-5 py-3.5">
                    <span className="block truncate text-sm font-medium text-charcoal">
                      {row.lead_traveller_name}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {row.lead_traveller_email}
                    </span>
                  </td>

                  <td className="max-w-52 px-5 py-3.5 text-sm text-muted-foreground">
                    <span className="block truncate">
                      {row.package?.title ?? (
                        <span className="text-olive italic">Package archived</span>
                      )}
                    </span>
                  </td>

                  <td className="px-5 py-3.5 text-sm whitespace-nowrap text-muted-foreground">
                    {formatShortDate(row.travel_start_date)}
                  </td>

                  <td className="px-5 py-3.5 text-sm text-muted-foreground tabular-nums">
                    {travellers}
                  </td>

                  {showMoney ? (
                    <>
                      <td className="px-5 py-3.5 text-right text-sm font-medium whitespace-nowrap text-charcoal tabular-nums">
                        {money(row.total_amount, row.currency)}
                      </td>
                      <td className="px-5 py-3.5 text-right text-sm whitespace-nowrap text-muted-foreground tabular-nums">
                        {money(row.amount_paid, row.currency)}
                      </td>
                    </>
                  ) : null}

                  <td className="px-5 py-3.5">
                    <Badge
                      tone={BOOKING_STATUS_TONES[row.booking_status] ?? "neutral"}
                    >
                      {humanise(row.booking_status)}
                    </Badge>
                  </td>

                  {showMoney ? (
                    <td className="px-5 py-3.5">
                      <Badge
                        tone={PAYMENT_STATUS_TONES[row.payment_status] ?? "neutral"}
                      >
                        {humanise(row.payment_status)}
                      </Badge>
                    </td>
                  ) : null}

                  <td className="px-5 py-3.5 text-sm whitespace-nowrap text-muted-foreground">
                    {formatShortDate(row.created_at.slice(0, 10))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ------------------------------------------------ mobile cards */}
      <ul className="divide-y divide-border-subtle lg:hidden">
        {rows.map((row) => {
          const travellers =
            row.number_of_adults + row.number_of_children + row.number_of_infants;

          return (
            <li key={row.id}>
              <Link
                href={`/admin/bookings/${row.id}`}
                className="block px-5 py-4 transition-colors hover:bg-ivory"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-charcoal">
                      {row.lead_traveller_name}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
                      {row.booking_number}
                    </p>
                  </div>
                  <Badge tone={BOOKING_STATUS_TONES[row.booking_status] ?? "neutral"}>
                    {humanise(row.booking_status)}
                  </Badge>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div className="col-span-2">
                    <dt className="text-muted-foreground">Package</dt>
                    <dd className="truncate text-charcoal">
                      {row.package?.title ?? "Package archived"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Travelling</dt>
                    <dd className="text-charcoal">
                      {formatShortDate(row.travel_start_date)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Travellers</dt>
                    <dd className="text-charcoal">{travellers}</dd>
                  </div>
                  {showMoney ? (
                    <>
                      <div>
                        <dt className="text-muted-foreground">Total</dt>
                        <dd className="font-medium text-charcoal">
                          {money(row.total_amount, row.currency)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Payment</dt>
                        <dd>
                          <Badge
                            tone={PAYMENT_STATUS_TONES[row.payment_status] ?? "neutral"}
                          >
                            {humanise(row.payment_status)}
                          </Badge>
                        </dd>
                      </div>
                    </>
                  ) : null}
                </dl>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
