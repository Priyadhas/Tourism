"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Archive, Loader2 } from "lucide-react";

import { bulkArchiveEnquiries } from "@/actions/enquiries";
import { useToast } from "@/components/admin/shared/toast";
import {
  Badge,
  ENQUIRY_STATUS_TONES,
  humanise,
} from "@/components/admin/shared/ui";
import { formatShortDate } from "@/lib/utils";
import {
  DEPARTURE_CITIES,
  labelFor,
  TRIP_TYPES,
} from "@/lib/validations/trip-planner";
import type { EnquiryListRow } from "@/lib/data/admin";

/**
 * A planner brief carries a full trip specification; a contact-form message is
 * a paragraph. Flagging the difference in the list lets a specialist pick the
 * ones worth opening first.
 */
function isPlannerBrief(row: EnquiryListRow) {
  return row.source === "trip-planner" || row.trip_brief !== null;
}

/** "From Dubai · Honeymoon" — the two facts that most shape a quote. */
function plannerSummary(row: EnquiryListRow) {
  if (!isPlannerBrief(row)) return null;

  const from = row.departure_city
    ? `From ${labelFor(DEPARTURE_CITIES, row.departure_city)}`
    : null;
  const type = row.trip_type ? labelFor(TRIP_TYPES, row.trip_type) : null;

  return [from, type].filter(Boolean).join(" · ") || null;
}

/**
 * Enquiry table.
 *
 * Two presentations of the same rows: a real table from `md` up, and stacked
 * cards below it. A horizontally-scrolling table on a phone is unusable for the
 * people who actually triage enquiries on one.
 */
export function EnquiryTable({
  rows,
  canManage,
  canAssign,
  staff,
}: {
  rows: EnquiryListRow[];
  canManage: boolean;
  canAssign: boolean;
  staff: { id: string; full_name: string | null; email: string | null }[];
}) {
  const router = useRouter();
  const { success, error } = useToast();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();

  const selectable = rows.filter((row) => row.deleted_at === null);
  const allSelected =
    selectable.length > 0 && selectable.every((row) => selected.has(row.id));

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(selectable.map((row) => row.id)));
  }

  function handleBulkArchive() {
    startTransition(async () => {
      const result = await bulkArchiveEnquiries(Array.from(selected));

      if (result.success) {
        success(result.message ?? "Archived.");
        setSelected(new Set());
        router.refresh();
      } else {
        error(result.error);
      }
    });
  }

  const staffName = (id: string | null) => {
    if (!id) return null;
    const person = staff.find((member) => member.id === id);
    return person?.full_name ?? person?.email ?? "Unknown";
  };

  return (
    <>
      {canManage && selected.size > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-ivory px-5 py-3">
          <p aria-live="polite" className="text-sm font-medium text-charcoal">
            {selected.size} selected
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              className="text-sm font-medium text-muted-foreground underline underline-offset-4"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={handleBulkArchive}
              disabled={pending}
              className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border-subtle bg-white px-4 text-sm font-medium text-charcoal transition-colors hover:border-coral-600 hover:text-coral-600 disabled:opacity-50"
            >
              {pending ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Archive className="size-3.5" aria-hidden="true" />
              )}
              Archive selected
            </button>
          </div>
        </div>
      ) : null}

      {/* ------------------------------------------------ desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[54rem] border-collapse text-left">
          <caption className="sr-only">Enquiries</caption>
          <thead>
            <tr className="border-b border-border-subtle bg-ivory text-[0.75rem] tracking-wide text-muted-foreground uppercase">
              {canManage ? (
                <th scope="col" className="w-10 px-5 py-3">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    aria-label="Select all enquiries on this page"
                    className="size-4 accent-emerald"
                  />
                </th>
              ) : null}
              <th scope="col" className="px-5 py-3 font-medium">
                Reference
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Customer
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Interest
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Travelling
              </th>
              {canAssign ? (
                <th scope="col" className="px-5 py-3 font-medium">
                  Assigned
                </th>
              ) : null}
              <th scope="col" className="px-5 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Received
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {rows.map((row) => (
              <tr
                key={row.id}
                className={row.deleted_at ? "bg-ivory/60" : "hover:bg-ivory/50"}
              >
                {canManage ? (
                  <td className="px-5 py-3.5">
                    <input
                      type="checkbox"
                      checked={selected.has(row.id)}
                      onChange={() => toggle(row.id)}
                      disabled={row.deleted_at !== null}
                      aria-label={`Select ${row.enquiry_number}`}
                      className="size-4 accent-emerald disabled:opacity-40"
                    />
                  </td>
                ) : null}

                <td className="px-5 py-3.5">
                  <Link
                    href={`/admin/enquiries/${row.id}`}
                    className="font-mono text-xs font-medium text-emerald underline-offset-4 hover:underline"
                  >
                    {row.enquiry_number}
                  </Link>
                  {row.deleted_at ? (
                    <Badge tone="muted" className="ml-2">
                      Archived
                    </Badge>
                  ) : null}
                  {isPlannerBrief(row) ? (
                    <Badge tone="info" className="ml-2">
                      Planner
                    </Badge>
                  ) : null}
                </td>

                <td className="max-w-56 px-5 py-3.5">
                  <span className="block truncate text-sm font-medium text-charcoal">
                    {row.full_name}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {row.email}
                  </span>
                </td>

                <td className="max-w-56 px-5 py-3.5 text-sm text-muted-foreground">
                  <span className="block truncate">
                    {row.package?.title ?? row.destination?.name ?? "Not specified"}
                  </span>
                  {plannerSummary(row) ? (
                    <span className="block truncate text-xs text-olive">
                      {plannerSummary(row)}
                    </span>
                  ) : null}
                </td>

                <td className="px-5 py-3.5 text-sm whitespace-nowrap text-muted-foreground">
                  {row.travel_start_date
                    ? formatShortDate(row.travel_start_date)
                    : "Flexible"}
                  <span className="block text-xs">
                    {row.number_of_adults + row.number_of_children} traveller
                    {row.number_of_adults + row.number_of_children === 1 ? "" : "s"}
                  </span>
                </td>

                {canAssign ? (
                  <td className="max-w-40 px-5 py-3.5 text-sm text-muted-foreground">
                    <span className="block truncate">
                      {staffName(row.assigned_to) ?? (
                        <span className="text-olive">Unassigned</span>
                      )}
                    </span>
                  </td>
                ) : null}

                <td className="px-5 py-3.5">
                  <Badge tone={ENQUIRY_STATUS_TONES[row.status] ?? "neutral"}>
                    {humanise(row.status)}
                  </Badge>
                </td>

                <td className="px-5 py-3.5 text-sm whitespace-nowrap text-muted-foreground">
                  {formatShortDate(row.created_at.slice(0, 10))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ------------------------------------------------ mobile cards */}
      <ul className="divide-y divide-border-subtle md:hidden">
        {rows.map((row) => (
          <li key={row.id}>
            <Link
              href={`/admin/enquiries/${row.id}`}
              className="block px-5 py-4 transition-colors hover:bg-ivory"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-charcoal">
                    {row.full_name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {row.email}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Badge tone={ENQUIRY_STATUS_TONES[row.status] ?? "neutral"}>
                    {humanise(row.status)}
                  </Badge>
                  {isPlannerBrief(row) ? <Badge tone="info">Planner</Badge> : null}
                </div>
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                <div>
                  <dt className="text-muted-foreground">Reference</dt>
                  <dd className="font-mono text-charcoal">{row.enquiry_number}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Received</dt>
                  <dd className="text-charcoal">
                    {formatShortDate(row.created_at.slice(0, 10))}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Interest</dt>
                  <dd className="truncate text-charcoal">
                    {row.package?.title ?? row.destination?.name ?? "Not specified"}
                  </dd>
                </div>
                {plannerSummary(row) ? (
                  <div className="col-span-2">
                    <dt className="text-muted-foreground">Brief</dt>
                    <dd className="truncate text-charcoal">{plannerSummary(row)}</dd>
                  </div>
                ) : null}
              </dl>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
