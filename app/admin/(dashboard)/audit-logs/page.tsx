import type { Metadata } from "next";
import { FileClock, Lock } from "lucide-react";

import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import {
  ClearFilters,
  DateRangeFilter,
  Pagination,
  TableFilter,
  TableSearch,
} from "@/components/admin/shared/data-table";
import {
  AdminEmptyState,
  Badge,
  Card,
  humanise,
  PageHeading,
} from "@/components/admin/shared/ui";
import { requireAdmin } from "@/lib/auth/session";
import { listAuditLogs } from "@/lib/data/admin";
import { ROLE_LABELS } from "@/lib/permissions";
import { readSearchParams } from "@/lib/utils/query";
import { listQuery } from "@/lib/validations/common";

export const metadata: Metadata = { title: "Audit log" };
export const dynamic = "force-dynamic";

const ENTITY_OPTIONS = [
  { value: "booking", label: "Bookings" },
  { value: "enquiry", label: "Enquiries" },
  { value: "package", label: "Packages" },
  { value: "destination", label: "Destinations" },
  { value: "profile", label: "People" },
  { value: "settings", label: "Settings" },
  { value: "session", label: "Sign-ins" },
];

/** Actions that deserve visual weight in a long list. */
const SEVERE = new Set([
  "package.deleted",
  "destination.deleted",
  "booking.deleted",
  "enquiry.deleted",
  "customer.deleted",
  "customer.anonymised",
  "role.updated",
  "staff.removed",
  "admin.login_failed",
]);

export default async function AuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const raw = readSearchParams(await searchParams);

  const parsed = listQuery.safeParse(raw);
  const query = parsed.success ? parsed.data : listQuery.parse({});

  const result = await listAuditLogs({ ...query, entity: raw.entity });

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Audit log" }]}
      />

      <PageHeading
        title="Audit log"
        description="Who did what, and when."
      />

      <div className="mb-5 flex gap-3 rounded-md border border-border-subtle bg-white px-4 py-3">
        <Lock className="mt-0.5 size-4 shrink-0 text-emerald" aria-hidden="true" />
        <p className="text-sm leading-relaxed text-muted-foreground">
          This log is append-only. No role — including super admin — has update
          or delete permission on it, and entries are written by a database
          function rather than the application, so the trail cannot be edited
          from this dashboard. Passport numbers, medical notes and dates of
          birth are redacted before anything is recorded.
        </p>
      </div>

      <Card className="mb-5 p-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
          <TableSearch placeholder="Search action or person…" />
          <TableFilter
            name="entity"
            label="Record type"
            options={ENTITY_OPTIONS}
            allLabel="Everything"
          />
        </div>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <DateRangeFilter />
          <ClearFilters keys={["search", "entity", "from", "to"]} />
        </div>
      </Card>

      {result.total === 0 ? (
        <AdminEmptyState
          icon={<FileClock className="size-5" aria-hidden="true" />}
          title="Nothing recorded for those filters"
          description="Administrative actions are logged automatically as they happen."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[50rem] border-collapse text-left">
              <caption className="sr-only">Audit log entries</caption>
              <thead>
                <tr className="border-b border-border-subtle bg-ivory text-[0.75rem] tracking-wide text-muted-foreground uppercase">
                  <th scope="col" className="px-5 py-3 font-medium">When</th>
                  <th scope="col" className="px-5 py-3 font-medium">Who</th>
                  <th scope="col" className="px-5 py-3 font-medium">Action</th>
                  <th scope="col" className="px-5 py-3 font-medium">Record</th>
                  <th scope="col" className="px-5 py-3 font-medium">Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {result.rows.map((row) => (
                  <tr key={row.id} className="hover:bg-ivory/50">
                    <td className="px-5 py-3.5 text-xs whitespace-nowrap text-muted-foreground">
                      <time dateTime={row.created_at}>
                        {new Date(row.created_at).toLocaleString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: "UTC",
                        })}
                      </time>
                    </td>

                    <td className="max-w-52 px-5 py-3.5">
                      <span className="block truncate text-sm text-charcoal">
                        {row.actor_email ?? "System"}
                      </span>
                      {row.actor_role ? (
                        <span className="block text-xs text-muted-foreground">
                          {ROLE_LABELS[row.actor_role]}
                        </span>
                      ) : null}
                    </td>

                    <td className="px-5 py-3.5">
                      <Badge tone={SEVERE.has(row.action) ? "danger" : "muted"}>
                        {humanise(row.action.replace(/\./g, " · "))}
                      </Badge>
                    </td>

                    <td className="px-5 py-3.5 text-sm text-muted-foreground">
                      {humanise(row.entity_type)}
                      {row.entity_id ? (
                        <span className="block font-mono text-xs">
                          {row.entity_id.slice(0, 8)}…
                        </span>
                      ) : null}
                    </td>

                    <td className="max-w-72 px-5 py-3.5">
                      <ChangeSummary
                        before={row.old_values}
                        after={row.new_values}
                      />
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
            label="entries"
          />
        </Card>
      )}
    </>
  );
}

/** Render the recorded diff compactly, and never dump raw JSON at the reader. */
function ChangeSummary({
  before,
  after,
}: {
  before: unknown;
  after: unknown;
}) {
  const beforeRecord = isRecord(before) ? before : {};
  const afterRecord = isRecord(after) ? after : {};

  const keys = Array.from(
    new Set([...Object.keys(beforeRecord), ...Object.keys(afterRecord)]),
  ).slice(0, 4);

  if (keys.length === 0) {
    return <span className="text-xs text-olive">—</span>;
  }

  return (
    <ul className="space-y-0.5 text-xs">
      {keys.map((key) => (
        <li key={key} className="truncate">
          <span className="text-muted-foreground">{key.replace(/_/g, " ")}: </span>
          {key in beforeRecord ? (
            <>
              <s className="text-olive">{display(beforeRecord[key])}</s>
              <span aria-hidden="true"> → </span>
            </>
          ) : null}
          <span className="text-charcoal">{display(afterRecord[key])}</span>
        </li>
      ))}
    </ul>
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function display(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (typeof value === "object") return "…";
  return String(value).slice(0, 40);
}
