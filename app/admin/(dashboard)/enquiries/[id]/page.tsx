import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, Phone } from "lucide-react";

import { EnquiryActions } from "@/components/admin/enquiries/enquiry-actions";
import { TripBriefPanel } from "@/components/admin/enquiries/trip-brief-panel";
import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import {
  Badge,
  Card,
  CardHeader,
  Detail,
  ENQUIRY_STATUS_TONES,
  humanise,
  PageHeading,
} from "@/components/admin/shared/ui";
import { requireStaff } from "@/lib/auth/session";
import {
  getEnquiry,
  getEntityTimeline,
  getFilterOptions,
  listNotes,
} from "@/lib/data/admin";
import { can } from "@/lib/permissions";
import { formatDate, formatShortDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const enquiry = await getEnquiry(id);
  return { title: enquiry ? enquiry.enquiry_number : "Enquiry" };
}

export default async function EnquiryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireStaff();
  const { id } = await params;

  const enquiry = await getEnquiry(id);

  // RLS returns nothing for a record this user may not see, which lands here
  // as a 404 — the same response as a genuinely missing record, so the page
  // does not confirm that an id exists.
  if (!enquiry) notFound();

  const [notes, timeline, options] = await Promise.all([
    listNotes("enquiry", id),
    getEntityTimeline("enquiry", id),
    getFilterOptions(),
  ]);

  const canManage = can(user.profile.role, "enquiries.manage");
  const canAssign = can(user.profile.role, "enquiries.assign");
  const canDelete = can(user.profile.role, "records.deletePermanently");

  const travellers =
    enquiry.number_of_adults +
    enquiry.number_of_children +
    enquiry.number_of_infants;

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Enquiries", href: "/admin/enquiries" },
          { label: enquiry.enquiry_number },
        ]}
      />

      <PageHeading
        title={enquiry.full_name}
        description={`Enquiry ${enquiry.enquiry_number} · received ${formatDate(
          enquiry.created_at.slice(0, 10),
        )}`}
        action={
          <div className="flex items-center gap-2">
            {enquiry.deleted_at ? <Badge tone="muted">Archived</Badge> : null}
            <Badge tone={ENQUIRY_STATUS_TONES[enquiry.status] ?? "neutral"}>
              {humanise(enquiry.status)}
            </Badge>
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-5">
          {/* ------------------------------------------------ customer */}
          <Card>
            <CardHeader title="Customer" />
            <dl className="grid gap-5 p-5 sm:grid-cols-2">
              <Detail label="Full name">{enquiry.full_name}</Detail>
              <Detail label="Email">
                <a
                  href={`mailto:${enquiry.email}`}
                  className="inline-flex items-center gap-1.5 text-emerald underline-offset-4 hover:underline"
                >
                  <Mail className="size-3.5" aria-hidden="true" />
                  {enquiry.email}
                </a>
              </Detail>
              <Detail label="Phone">
                {enquiry.phone ? (
                  <a
                    href={`tel:${enquiry.phone}`}
                    className="inline-flex items-center gap-1.5 text-emerald underline-offset-4 hover:underline"
                  >
                    <Phone className="size-3.5" aria-hidden="true" />
                    {enquiry.phone}
                  </a>
                ) : (
                  <span className="text-muted-foreground">Not given</span>
                )}
              </Detail>
              <Detail label="Country">
                {enquiry.country ?? (
                  <span className="text-muted-foreground">Not given</span>
                )}
              </Detail>
              <Detail label="Preferred contact">
                {enquiry.preferred_contact_method
                  ? humanise(enquiry.preferred_contact_method)
                  : "Email"}
              </Detail>
              <Detail label="Account">
                {enquiry.customer_id ? (
                  <Link
                    href={`/admin/customers/${enquiry.customer_id}`}
                    className="text-emerald underline underline-offset-4"
                  >
                    View customer record
                  </Link>
                ) : (
                  <span className="text-muted-foreground">Guest enquiry</span>
                )}
              </Detail>
            </dl>
          </Card>

          {/* ------------------------------------------------ trip */}
          <Card>
            <CardHeader title="Travel requirements" />
            <dl className="grid gap-5 p-5 sm:grid-cols-2">
              <Detail label="Destination">
                {enquiry.destination ? (
                  <Link
                    href={`/destinations/${enquiry.destination.slug}`}
                    className="text-emerald underline underline-offset-4"
                  >
                    {enquiry.destination.name}
                  </Link>
                ) : (
                  <span className="text-muted-foreground">Not specified</span>
                )}
              </Detail>
              <Detail label="Package">
                {enquiry.package ? (
                  <Link
                    href={`/tours/${enquiry.package.slug}`}
                    className="text-emerald underline underline-offset-4"
                  >
                    {enquiry.package.title}
                  </Link>
                ) : (
                  <span className="text-muted-foreground">Not specified</span>
                )}
              </Detail>
              <Detail label="Travel dates">
                {enquiry.travel_start_date ? (
                  <>
                    {formatShortDate(enquiry.travel_start_date)}
                    {enquiry.travel_end_date
                      ? ` – ${formatShortDate(enquiry.travel_end_date)}`
                      : ""}
                  </>
                ) : (
                  <span className="text-muted-foreground">Flexible</span>
                )}
              </Detail>
              <Detail label="Travellers">
                {travellers} ({enquiry.number_of_adults} adult
                {enquiry.number_of_adults === 1 ? "" : "s"}
                {enquiry.number_of_children > 0
                  ? `, ${enquiry.number_of_children} child${
                      enquiry.number_of_children === 1 ? "" : "ren"
                    }`
                  : ""}
                {enquiry.number_of_infants > 0
                  ? `, ${enquiry.number_of_infants} infant${
                      enquiry.number_of_infants === 1 ? "" : "s"
                    }`
                  : ""}
                )
              </Detail>
              <Detail label="Estimated budget">
                {enquiry.estimated_budget ? (
                  <>
                    {new Intl.NumberFormat("en-GB", {
                      style: "currency",
                      currency: enquiry.currency,
                      maximumFractionDigits: 0,
                    }).format(Number(enquiry.estimated_budget))}
                    <span className="block text-xs text-muted-foreground">
                      per person
                      {enquiry.budget_basis === "total"
                        ? " (given as a total for the trip)"
                        : ""}
                    </span>
                  </>
                ) : (
                  <span className="text-muted-foreground">Not given</span>
                )}
              </Detail>
              <Detail label="Source">
                {enquiry.source ? humanise(enquiry.source) : "Website"}
              </Detail>
            </dl>
          </Card>

          {/* --------------------------------------------- trip brief */}
          <TripBriefPanel brief={enquiry.trip_brief} />

          {/* ------------------------------------------------ message */}
          <Card>
            <CardHeader title="Message" />
            <div className="p-5">
              <p className="text-[0.9375rem] leading-relaxed whitespace-pre-wrap text-charcoal">
                {enquiry.message}
              </p>
            </div>
          </Card>

          {/* ------------------------------------------------ booking */}
          {enquiry.booking ? (
            <Card>
              <CardHeader title="Converted booking" />
              <div className="flex items-center justify-between gap-4 p-5">
                <div>
                  <p className="font-mono text-sm text-charcoal">
                    {enquiry.booking.booking_number}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {humanise(enquiry.booking.booking_status)}
                  </p>
                </div>
                <Link
                  href={`/admin/bookings/${enquiry.booking.id}`}
                  className="text-sm font-medium text-emerald underline underline-offset-4"
                >
                  Open booking
                </Link>
              </div>
            </Card>
          ) : null}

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
                        {humanise(entry.action.replace(/^enquiry\./, ""))}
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
          <EnquiryActions
            enquiryId={enquiry.id}
            status={enquiry.status}
            assignedTo={enquiry.assigned_to}
            isArchived={enquiry.deleted_at !== null}
            canManage={canManage}
            canAssign={canAssign}
            canDelete={canDelete}
            staff={options.staff}
          />

          <Card className="mt-5">
            <CardHeader title="Record" />
            <dl className="space-y-4 p-5">
              <Detail label="Created">
                {formatDate(enquiry.created_at.slice(0, 10))}
              </Detail>
              <Detail label="Last updated">
                {formatDate(enquiry.updated_at.slice(0, 10))}
              </Detail>
              <Detail label="Last contacted">
                {enquiry.last_contacted_at ? (
                  formatDate(enquiry.last_contacted_at.slice(0, 10))
                ) : (
                  <span className="text-muted-foreground">Not yet</span>
                )}
              </Detail>
              <Detail label="Consent">
                {enquiry.consent_given ? (
                  <span className="text-emerald">
                    Given{" "}
                    {enquiry.consent_given_at
                      ? formatShortDate(enquiry.consent_given_at.slice(0, 10))
                      : ""}
                  </span>
                ) : (
                  <span className="text-coral-600">Not recorded</span>
                )}
              </Detail>
            </dl>
          </Card>
        </aside>
      </div>
    </>
  );
}
