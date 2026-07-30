import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldOff } from "lucide-react";

import { CustomerActions } from "@/components/admin/customers/customer-actions";
import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import {
  Badge,
  BOOKING_STATUS_TONES,
  Card,
  CardHeader,
  Detail,
  ENQUIRY_STATUS_TONES,
  humanise,
  PageHeading,
} from "@/components/admin/shared/ui";
import { requireAdmin } from "@/lib/auth/session";
import { getCustomer, getEntityTimeline } from "@/lib/data/admin";
import { can } from "@/lib/permissions";
import { formatDate, formatPrice, formatShortDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const customer = await getCustomer(id);
  return {
    title: customer ? (customer.profile.full_name ?? "Customer") : "Customer",
  };
}

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAdmin();
  const { id } = await params;

  const customer = await getCustomer(id);
  if (!customer) notFound();

  const timeline = await getEntityTimeline("profile", id);

  const { profile, bookings, enquiries, savedTrips, notes } = customer;
  const canErase = can(user.profile.role, "customers.erase");

  const lifetimeValue = bookings
    .filter((booking) => !["cancelled", "rejected"].includes(booking.booking_status))
    .reduce((sum, booking) => sum + Number(booking.total_amount), 0);

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Customers", href: "/admin/customers" },
          { label: profile.full_name ?? "Customer" },
        ]}
      />

      <PageHeading
        title={profile.full_name ?? "Unnamed customer"}
        description={profile.email ?? undefined}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {profile.anonymised_at ? <Badge tone="muted">Anonymised</Badge> : null}
            {profile.deleted_at ? <Badge tone="muted">Archived</Badge> : null}
            <Badge tone={profile.is_active ? "success" : "warning"}>
              {profile.is_active ? "Active" : "Disabled"}
            </Badge>
          </div>
        }
      />

      {profile.anonymised_at ? (
        <div
          role="status"
          className="mb-5 flex gap-3 rounded-md border border-border-subtle bg-ivory px-4 py-3"
        >
          <ShieldOff className="mt-0.5 size-4 shrink-0 text-olive" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">
            This record was anonymised on{" "}
            {formatDate(profile.anonymised_at.slice(0, 10))} at the customer&rsquo;s
            request. Personal details have been removed; financial totals were
            retained for statutory reporting.
          </p>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Profile" />
            <dl className="grid gap-5 p-5 sm:grid-cols-2">
              <Detail label="Full name">
                {profile.full_name ?? (
                  <span className="text-muted-foreground">Not given</span>
                )}
              </Detail>
              <Detail label="Email">{profile.email ?? "—"}</Detail>
              <Detail label="Phone">
                {profile.phone ?? (
                  <span className="text-muted-foreground">Not given</span>
                )}
              </Detail>
              <Detail label="Country">
                {profile.country ?? (
                  <span className="text-muted-foreground">Not given</span>
                )}
              </Detail>
              <Detail label="Joined">
                {formatDate(profile.created_at.slice(0, 10))}
              </Detail>
              <Detail label="Lifetime value">{formatPrice(lifetimeValue)}</Detail>
              {profile.deactivated_reason ? (
                <Detail label="Disabled because" className="sm:col-span-2">
                  {profile.deactivated_reason}
                </Detail>
              ) : null}
            </dl>
            <p className="border-t border-border-subtle px-5 py-3 text-xs text-muted-foreground">
              Passwords are handled entirely by Supabase Auth and are never
              readable from this dashboard.
            </p>
          </Card>

          <Card>
            <CardHeader
              title="Bookings"
              description={`${bookings.length} booking${bookings.length === 1 ? "" : "s"}`}
            />
            {bookings.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                No bookings yet.
              </p>
            ) : (
              <ul className="divide-y divide-border-subtle">
                {bookings.map((booking) => (
                  <li key={booking.id}>
                    <Link
                      href={`/admin/bookings/${booking.id}`}
                      className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-ivory"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm text-charcoal">
                          {booking.package?.title ?? "Package archived"}
                        </span>
                        <span className="block truncate font-mono text-xs text-muted-foreground">
                          {booking.booking_number} ·{" "}
                          {formatShortDate(booking.travel_start_date)}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-3">
                        <span className="text-sm font-medium text-forest tabular-nums">
                          {formatPrice(Number(booking.total_amount))}
                        </span>
                        <Badge
                          tone={BOOKING_STATUS_TONES[booking.booking_status] ?? "neutral"}
                        >
                          {humanise(booking.booking_status)}
                        </Badge>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Enquiries"
              description={`${enquiries.length} enquir${enquiries.length === 1 ? "y" : "ies"}`}
            />
            {enquiries.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                No enquiries linked to this account.
              </p>
            ) : (
              <ul className="divide-y divide-border-subtle">
                {enquiries.map((enquiry) => (
                  <li key={enquiry.id}>
                    <Link
                      href={`/admin/enquiries/${enquiry.id}`}
                      className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-ivory"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-mono text-xs text-muted-foreground">
                          {enquiry.enquiry_number} ·{" "}
                          {formatShortDate(enquiry.created_at.slice(0, 10))}
                        </span>
                        <span className="mt-0.5 block truncate text-sm text-charcoal">
                          {enquiry.message.slice(0, 90)}
                          {enquiry.message.length > 90 ? "…" : ""}
                        </span>
                      </span>
                      <Badge tone={ENQUIRY_STATUS_TONES[enquiry.status] ?? "neutral"}>
                        {humanise(enquiry.status)}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Saved trips"
              description={`${savedTrips.length} shortlisted`}
            />
            {savedTrips.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                Nothing saved.
              </p>
            ) : (
              <ul className="divide-y divide-border-subtle">
                {savedTrips.map((saved, index) => (
                  <li
                    key={saved.package?.id ?? index}
                    className="px-5 py-3 text-sm text-charcoal"
                  >
                    {saved.package?.title ?? "Package removed"}
                  </li>
                ))}
              </ul>
            )}
          </Card>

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

          <Card>
            <CardHeader title="Activity" description="From the audit trail." />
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
                        {humanise(entry.action.replace(/^(customer|role)\./, ""))}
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

        <aside>
          <CustomerActions
            customerId={profile.id}
            email={profile.email ?? ""}
            fullName={profile.full_name ?? ""}
            phone={profile.phone ?? ""}
            country={profile.country ?? ""}
            isActive={profile.is_active}
            isArchived={profile.deleted_at !== null}
            isAnonymised={profile.anonymised_at !== null}
            bookingCount={bookings.length}
            canErase={canErase}
          />
        </aside>
      </div>
    </>
  );
}
