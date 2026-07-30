import type { Metadata } from "next";
import Link from "next/link";
import { Archive } from "lucide-react";

import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import {
  AdminEmptyState,
  Badge,
  Card,
  CardHeader,
  humanise,
  PageHeading,
} from "@/components/admin/shared/ui";
import { requireAdmin } from "@/lib/auth/session";
import { listArchived } from "@/lib/data/admin";
import { formatShortDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Archive" };
export const dynamic = "force-dynamic";

export default async function ArchivePage() {
  await requireAdmin();

  const archived = await listArchived();

  const total =
    archived.packages.length +
    archived.destinations.length +
    archived.enquiries.length +
    archived.bookings.length +
    archived.customers.length;

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Archive" }]}
      />

      <PageHeading
        title="Archive"
        description="Records hidden from the working lists. Nothing here has been deleted."
      />

      {total === 0 ? (
        <AdminEmptyState
          icon={<Archive className="size-5" aria-hidden="true" />}
          title="Nothing archived"
          description="Archived packages, destinations, enquiries, bookings and customers appear here, ready to restore."
        />
      ) : (
        <div className="space-y-5">
          <ArchiveGroup
            title="Packages"
            description="Restored as drafts, not straight back onto the live site."
            rows={archived.packages.map((row) => ({
              id: row.id,
              primary: row.title,
              secondary: `/${row.slug}`,
              href: `/admin/packages/${row.id}/edit`,
              archivedAt: row.deleted_at,
            }))}
          />

          <ArchiveGroup
            title="Destinations"
            rows={archived.destinations.map((row) => ({
              id: row.id,
              primary: row.name,
              secondary: `/${row.slug}`,
              href: `/admin/destinations/${row.id}/edit`,
              archivedAt: row.deleted_at,
            }))}
          />

          <ArchiveGroup
            title="Enquiries"
            rows={archived.enquiries.map((row) => ({
              id: row.id,
              primary: row.full_name,
              secondary: `${row.enquiry_number} · ${humanise(row.status)}`,
              href: `/admin/enquiries/${row.id}`,
              archivedAt: row.deleted_at,
            }))}
          />

          <ArchiveGroup
            title="Bookings"
            description="Bookings with payments are retained permanently — they can be archived or anonymised, never deleted."
            rows={archived.bookings.map((row) => ({
              id: row.id,
              primary: row.lead_traveller_name,
              secondary: `${row.booking_number} · ${humanise(row.booking_status)}`,
              href: `/admin/bookings/${row.id}`,
              archivedAt: row.deleted_at,
            }))}
          />

          <ArchiveGroup
            title="Customers"
            rows={archived.customers.map((row) => ({
              id: row.id,
              primary: row.full_name ?? "Unnamed",
              secondary: row.email ?? "",
              href: `/admin/customers/${row.id}`,
              archivedAt: row.deleted_at,
              badge: row.anonymised_at ? "Anonymised" : undefined,
            }))}
          />
        </div>
      )}
    </>
  );
}

interface ArchiveRow {
  id: string;
  primary: string;
  secondary: string;
  href: string;
  archivedAt: string | null;
  badge?: string;
}

function ArchiveGroup({
  title,
  description,
  rows,
}: {
  title: string;
  description?: string;
  rows: ArchiveRow[];
}) {
  if (rows.length === 0) return null;

  return (
    <Card>
      <CardHeader
        title={`${title} (${rows.length})`}
        description={description}
      />
      <ul className="divide-y divide-border-subtle">
        {rows.map((row) => (
          <li key={row.id}>
            <Link
              href={row.href}
              className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-ivory"
            >
              <span className="min-w-0">
                <span className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium text-charcoal">
                    {row.primary}
                  </span>
                  {row.badge ? <Badge tone="muted">{row.badge}</Badge> : null}
                </span>
                <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                  {row.secondary}
                </span>
              </span>
              <span className="shrink-0 text-xs whitespace-nowrap text-muted-foreground">
                Archived{" "}
                {row.archivedAt ? formatShortDate(row.archivedAt.slice(0, 10)) : ""}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="border-t border-border-subtle px-5 py-3 text-xs text-muted-foreground">
        Open a record to restore it, or to delete it permanently if you are a
        super admin and nothing depends on it.
      </p>
    </Card>
  );
}
