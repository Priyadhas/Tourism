import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, Phone, ShieldAlert } from "lucide-react";

import { BookingActions } from "@/components/admin/bookings/booking-actions";
import { BookingDocuments } from "@/components/admin/bookings/booking-documents";
import { TravellerDetails } from "@/components/admin/bookings/traveller-details";
import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import {
  Badge,
  BOOKING_STATUS_TONES,
  Card,
  CardHeader,
  Detail,
  humanise,
  PAYMENT_STATUS_TONES,
  PageHeading,
} from "@/components/admin/shared/ui";
import { requireStaff } from "@/lib/auth/session";
import {
  getBooking,
  getBookingTravellersSafe,
  getEntityTimeline,
  listNotes,
} from "@/lib/data/admin";
import { can } from "@/lib/permissions";
import { formatDate, formatShortDate } from "@/lib/utils";
import type { BookingStatus } from "@/types/database.types";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const booking = await getBooking(id);
  return { title: booking ? booking.booking_number : "Booking" };
}

function money(value: number | string, currency: string) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
  }).format(Number(value));
}

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireStaff();
  const { id } = await params;

  const booking = await getBooking(id);
  if (!booking) notFound();

  const [travellers, notes, timeline] = await Promise.all([
    // The safe projection — no passport or medical columns.
    getBookingTravellersSafe(id),
    listNotes("booking", id),
    getEntityTimeline("booking", id),
  ]);

  const canManage = can(user.profile.role, "bookings.manage");
  const canTakePayments = can(user.profile.role, "bookings.payments");
  const canDelete = can(user.profile.role, "records.deletePermanently");
  const showMoney = canTakePayments;

  const outstanding = Number(booking.total_amount) - Number(booking.amount_paid);
  const payments = booking.payments ?? [];

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Bookings", href: "/admin/bookings" },
          { label: booking.booking_number },
        ]}
      />

      <PageHeading
        title={booking.lead_traveller_name}
        description={`Booking ${booking.booking_number} · created ${formatDate(
          booking.created_at.slice(0, 10),
        )}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {booking.deleted_at ? <Badge tone="muted">Archived</Badge> : null}
            <Badge tone={BOOKING_STATUS_TONES[booking.booking_status] ?? "neutral"}>
              {humanise(booking.booking_status)}
            </Badge>
            {showMoney ? (
              <Badge tone={PAYMENT_STATUS_TONES[booking.payment_status] ?? "neutral"}>
                {humanise(booking.payment_status)}
              </Badge>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="space-y-5">
          {/* ------------------------------------------------ package */}
          <Card>
            <CardHeader title="Trip" />
            <dl className="grid gap-5 p-5 sm:grid-cols-2">
              <Detail label="Package">
                {booking.package ? (
                  <>
                    <Link
                      href={`/admin/packages/${booking.package.id}/edit`}
                      className="text-emerald underline underline-offset-4"
                    >
                      {booking.package.title}
                    </Link>
                    {booking.package.deleted_at ? (
                      <Badge tone="muted" className="ml-2">
                        Archived
                      </Badge>
                    ) : null}
                  </>
                ) : (
                  <span className="text-muted-foreground">
                    Package no longer available
                  </span>
                )}
              </Detail>

              <Detail label="Departure">
                {booking.availability ? (
                  <>
                    {formatShortDate(booking.availability.start_date)} –{" "}
                    {formatShortDate(booking.availability.end_date)}
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {booking.availability.booked_slots} of{" "}
                      {booking.availability.available_slots} places taken
                    </span>
                  </>
                ) : (
                  <span className="text-muted-foreground">
                    No fixed departure
                  </span>
                )}
              </Detail>

              <Detail label="Travel dates">
                {formatShortDate(booking.travel_start_date)}
                {booking.travel_end_date
                  ? ` – ${formatShortDate(booking.travel_end_date)}`
                  : ""}
              </Detail>

              <Detail label="Travellers">
                {booking.number_of_adults} adult
                {booking.number_of_adults === 1 ? "" : "s"}
                {booking.number_of_children > 0
                  ? `, ${booking.number_of_children} child${
                      booking.number_of_children === 1 ? "" : "ren"
                    }`
                  : ""}
                {booking.number_of_infants > 0
                  ? `, ${booking.number_of_infants} infant${
                      booking.number_of_infants === 1 ? "" : "s"
                    }`
                  : ""}
              </Detail>

              {booking.enquiry ? (
                <Detail label="From enquiry">
                  <Link
                    href={`/admin/enquiries/${booking.enquiry.id}`}
                    className="font-mono text-emerald underline underline-offset-4"
                  >
                    {booking.enquiry.enquiry_number}
                  </Link>
                </Detail>
              ) : null}

              <Detail label="Confirmed">
                {booking.confirmed_at ? (
                  formatDate(booking.confirmed_at.slice(0, 10))
                ) : (
                  <span className="text-muted-foreground">Not yet</span>
                )}
              </Detail>
            </dl>
          </Card>

          {/* ------------------------------------------------ lead traveller */}
          <Card>
            <CardHeader title="Lead traveller" />
            <dl className="grid gap-5 p-5 sm:grid-cols-2">
              <Detail label="Name">{booking.lead_traveller_name}</Detail>
              <Detail label="Email">
                <a
                  href={`mailto:${booking.lead_traveller_email}`}
                  className="inline-flex items-center gap-1.5 text-emerald underline-offset-4 hover:underline"
                >
                  <Mail className="size-3.5" aria-hidden="true" />
                  {booking.lead_traveller_email}
                </a>
              </Detail>
              <Detail label="Phone">
                {booking.lead_traveller_phone ? (
                  <a
                    href={`tel:${booking.lead_traveller_phone}`}
                    className="inline-flex items-center gap-1.5 text-emerald underline-offset-4 hover:underline"
                  >
                    <Phone className="size-3.5" aria-hidden="true" />
                    {booking.lead_traveller_phone}
                  </a>
                ) : (
                  <span className="text-muted-foreground">Not given</span>
                )}
              </Detail>
              <Detail label="Country">
                {booking.lead_traveller_country ?? (
                  <span className="text-muted-foreground">Not given</span>
                )}
              </Detail>
              <Detail label="Account">
                {booking.customer ? (
                  <Link
                    href={`/admin/customers/${booking.customer.id}`}
                    className="text-emerald underline underline-offset-4"
                  >
                    View customer record
                  </Link>
                ) : (
                  <span className="text-muted-foreground">Guest booking</span>
                )}
              </Detail>
            </dl>
          </Card>

          {/* ------------------------------------------------ travellers */}
          <Card>
            <CardHeader
              title="Travellers"
              description={`${travellers.length} traveller${
                travellers.length === 1 ? "" : "s"
              } on the manifest.`}
            />
            {travellers.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                No individual traveller records were captured at booking.
              </p>
            ) : (
              <>
                <ul className="divide-y divide-border-subtle">
                  {travellers.map((traveller) => (
                    <li
                      key={traveller.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-charcoal">
                          {traveller.full_name}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {humanise(traveller.traveller_type)}
                          {traveller.nationality ? ` · ${traveller.nationality}` : ""}
                        </p>
                      </div>
                      {traveller.dietary_requirements ? (
                        <Badge tone="info">
                          {traveller.dietary_requirements}
                        </Badge>
                      ) : null}
                    </li>
                  ))}
                </ul>

                {/*
                  Passport and medical details are never included in the query
                  above. They load on demand through a separate authorised call.
                */}
                <div className="border-t border-border-subtle p-5">
                  <TravellerDetails bookingId={booking.id} />
                </div>
              </>
            )}
          </Card>

          {/* ------------------------------------------------ price */}
          {showMoney ? (
            <Card>
              <CardHeader
                title="Price breakdown"
                description="Calculated server-side at booking; never sent by the browser."
              />
              <dl className="space-y-3 p-5">
                <div className="flex justify-between gap-4 text-sm">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd className="text-charcoal tabular-nums">
                    {money(booking.subtotal, booking.currency)}
                  </dd>
                </div>
                {Number(booking.discount_amount) > 0 ? (
                  <div className="flex justify-between gap-4 text-sm">
                    <dt className="text-muted-foreground">Discount</dt>
                    <dd className="text-emerald tabular-nums">
                      −{money(booking.discount_amount, booking.currency)}
                    </dd>
                  </div>
                ) : null}
                {Number(booking.tax_amount) > 0 ? (
                  <div className="flex justify-between gap-4 text-sm">
                    <dt className="text-muted-foreground">Tax</dt>
                    <dd className="text-charcoal tabular-nums">
                      {money(booking.tax_amount, booking.currency)}
                    </dd>
                  </div>
                ) : null}
                <div className="flex justify-between gap-4 border-t border-border-subtle pt-3 text-base font-medium">
                  <dt className="text-charcoal">Total</dt>
                  <dd className="text-forest tabular-nums">
                    {money(booking.total_amount, booking.currency)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 text-sm">
                  <dt className="text-muted-foreground">Paid</dt>
                  <dd className="text-emerald tabular-nums">
                    {money(booking.amount_paid, booking.currency)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 text-sm">
                  <dt className="text-muted-foreground">Outstanding</dt>
                  <dd
                    className={
                      outstanding > 0
                        ? "font-medium text-coral-600 tabular-nums"
                        : "text-muted-foreground tabular-nums"
                    }
                  >
                    {money(outstanding, booking.currency)}
                  </dd>
                </div>
              </dl>
            </Card>
          ) : null}

          {/* ------------------------------------------------ payments */}
          {showMoney ? (
            <Card>
              <CardHeader
                title="Payment history"
                description={`${payments.length} transaction${
                  payments.length === 1 ? "" : "s"
                }`}
              />
              {payments.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                  Nothing received yet.
                </p>
              ) : (
                <ul className="divide-y divide-border-subtle">
                  {payments.map((payment) => (
                    <li
                      key={payment.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-charcoal">
                          {money(payment.amount, payment.currency)}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {payment.payment_method
                            ? humanise(payment.payment_method)
                            : "Unknown method"}
                          {payment.paid_at
                            ? ` · ${formatShortDate(payment.paid_at.slice(0, 10))}`
                            : ""}
                        </p>
                      </div>
                      <Badge
                        tone={payment.status === "succeeded" ? "success" : "warning"}
                      >
                        {humanise(payment.status)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ) : null}

          {/* ------------------------------------------------ requests */}
          {booking.special_requests ? (
            <Card>
              <CardHeader title="Special requests" />
              <div className="p-5">
                <p className="text-[0.9375rem] leading-relaxed whitespace-pre-wrap text-charcoal">
                  {booking.special_requests}
                </p>
              </div>
            </Card>
          ) : null}

          {booking.cancellation_reason ? (
            <Card>
              <CardHeader title="Cancellation" />
              <div className="flex gap-3 p-5">
                <ShieldAlert
                  className="mt-0.5 size-4 shrink-0 text-coral-600"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm text-charcoal">
                    {booking.cancellation_reason}
                  </p>
                  {booking.cancelled_at ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDate(booking.cancelled_at.slice(0, 10))}
                    </p>
                  ) : null}
                </div>
              </div>
            </Card>
          ) : null}

          {/* ------------------------------------------------ documents */}
          <Card>
            <CardHeader
              title="Documents"
              description="Private files. Links are signed and expire after five minutes."
            />
            <div className="p-5">
              <BookingDocuments bookingId={booking.id} canDelete={canManage} />
            </div>
          </Card>

          {/* ------------------------------------------------ notes */}
          <Card>
            <CardHeader
              title="Internal notes"
              description={`${notes.length} note${notes.length === 1 ? "" : "s"}`}
            />
            {notes.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                No notes yet.
              </p>
            ) : (
              <ul className="divide-y divide-border-subtle">
                {notes.map((note) => (
                  <li key={note.id} className="px-5 py-4">
                    <p className="text-sm leading-relaxed whitespace-pre-wrap text-charcoal">
                      {note.note}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {note.author?.full_name ?? note.author?.email ?? "Unknown"} ·{" "}
                      {formatDate(note.created_at.slice(0, 10))}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* ------------------------------------------------ timeline */}
          <Card>
            <CardHeader
              title="Activity"
              description="Drawn from the audit trail, which cannot be edited."
            />
            {timeline.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                Nothing recorded yet.
              </p>
            ) : (
              <ol className="divide-y divide-border-subtle">
                {timeline.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-start justify-between gap-4 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-charcoal">
                        {humanise(entry.action.replace(/^booking\./, ""))}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {entry.actor_email ?? "System"}
                      </p>
                    </div>
                    <time
                      dateTime={entry.created_at}
                      className="shrink-0 text-xs whitespace-nowrap text-muted-foreground"
                    >
                      {formatShortDate(entry.created_at.slice(0, 10))}
                    </time>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        {/* -------------------------------------------------- actions */}
        <aside>
          <BookingActions
            bookingId={booking.id}
            bookingNumber={booking.booking_number}
            status={booking.booking_status as BookingStatus}
            isArchived={booking.deleted_at !== null}
            outstanding={outstanding}
            currency={booking.currency}
            canManage={canManage}
            canTakePayments={canTakePayments}
            canDelete={canDelete}
          />
        </aside>
      </div>
    </>
  );
}
