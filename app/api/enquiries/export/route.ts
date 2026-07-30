import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { recordAudit } from "@/lib/audit";
import { authoriseAdmin } from "@/lib/auth/session";
import { listEnquiries } from "@/lib/data/admin";
import { csvResponse, exportFilename, toCsv, type CsvColumn } from "@/lib/utils/csv";
import { readSearchParams } from "@/lib/utils/query";
import { enquiryListSchema } from "@/lib/validations/enquiry";
import {
  ACCOMMODATION_TYPES,
  BUDGET_BASIS,
  DEPARTURE_CITIES,
  FLIGHT_CLASSES,
  labelFor,
  labelsFor,
  ACTIVITIES,
  INCLUSIONS,
  TRIP_TYPES,
} from "@/lib/validations/trip-planner";
import type { EnquiryListRow } from "@/lib/data/admin";

/**
 * Read a value out of the stored jsonb brief.
 *
 * The brief is validated on write, but an export must still cope with a row
 * from an older form version — a missing key becomes an empty cell, not a
 * failed download.
 */
function brief(row: EnquiryListRow): Record<string, unknown> {
  const value = row.trip_brief;
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function briefList(row: EnquiryListRow, key: string): string[] {
  const value = brief(row)[key];
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function briefText(row: EnquiryListRow, key: string): string {
  const value = brief(row)[key];
  return typeof value === "string" || typeof value === "number"
    ? String(value)
    : "";
}

/**
 * Enquiry CSV export.
 *
 * Admin only, and the export honours the same filters as the on-screen list —
 * an export is a view of the data the person can already see, never a way to
 * bypass a filter. Internal notes are deliberately excluded: they are written
 * for colleagues, not for a spreadsheet that ends up in an email.
 */
const COLUMNS: CsvColumn<EnquiryListRow>[] = [
  { header: "Reference", value: (row) => row.enquiry_number },
  { header: "Received", value: (row) => row.created_at.slice(0, 10) },
  { header: "Status", value: (row) => row.status },
  { header: "Name", value: (row) => row.full_name },
  { header: "Email", value: (row) => row.email },
  { header: "Phone", value: (row) => row.phone ?? "" },
  { header: "Country", value: (row) => row.country ?? "" },
  { header: "Destination", value: (row) => row.destination?.name ?? "" },
  { header: "Package", value: (row) => row.package?.title ?? "" },
  { header: "Travel from", value: (row) => row.travel_start_date ?? "" },
  { header: "Travel to", value: (row) => row.travel_end_date ?? "" },
  { header: "Adults", value: (row) => row.number_of_adults },
  { header: "Children", value: (row) => row.number_of_children },
  { header: "Budget", value: (row) => row.estimated_budget ?? "" },
  { header: "Currency", value: (row) => row.currency },
  { header: "Preferred contact", value: (row) => row.preferred_contact_method ?? "" },
  { header: "Source", value: (row) => row.source ?? "" },
  { header: "Assigned to", value: (row) => row.assignee?.email ?? "" },

  // ---- trip-planner brief -------------------------------------------------
  // Empty for contact-form enquiries, which is the honest representation:
  // those simply do not carry this information.
  { header: "Infants", value: (row) => row.number_of_infants },
  {
    header: "Travelling from",
    value: (row) =>
      row.departure_city ? labelFor(DEPARTURE_CITIES, row.departure_city) : "",
  },
  {
    header: "Trip type",
    value: (row) => (row.trip_type ? labelFor(TRIP_TYPES, row.trip_type) : ""),
  },
  {
    header: "Budget basis",
    value: (row) =>
      row.budget_basis ? labelFor(BUDGET_BASIS, row.budget_basis) : "",
  },
  { header: "Date flexibility", value: (row) => briefText(row, "dateFlexibility") },
  { header: "Trip length", value: (row) => briefText(row, "duration") },
  {
    header: "Children's ages",
    value: (row) => briefList(row, "childAges").join(" / "),
  },
  { header: "Rooms", value: (row) => briefText(row, "rooms") },
  {
    header: "Accommodation",
    value: (row) => {
      const type = briefText(row, "accommodationType");
      return type ? labelFor(ACCOMMODATION_TYPES, type) : "";
    },
  },
  {
    header: "Flight class",
    value: (row) => {
      const cabin = briefText(row, "flightClass");
      return cabin ? labelFor(FLIGHT_CLASSES, cabin) : "";
    },
  },
  {
    header: "Wants included",
    value: (row) => labelsFor(INCLUSIONS, briefList(row, "inclusions")).join(", "),
  },
  {
    header: "Interests",
    value: (row) => labelsFor(ACTIVITIES, briefList(row, "activities")).join(", "),
  },
  { header: "Pace", value: (row) => briefText(row, "pace") },
  { header: "Climate", value: (row) => briefText(row, "climate") },
  {
    header: "Dietary",
    value: (row) => briefList(row, "dietary").join(", "),
  },
  {
    header: "Accessibility",
    value: (row) => briefList(row, "accessibility").join(", "),
  },
  { header: "Brief notes", value: (row) => briefText(row, "notes") },

  { header: "Message", value: (row) => row.message },
];

export async function GET(request: NextRequest) {
  const auth = await authoriseAdmin();

  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 403 });
  }

  const raw = readSearchParams(
    Object.fromEntries(request.nextUrl.searchParams.entries()),
  );

  const parsed = enquiryListSchema.safeParse(raw);
  const query = parsed.success ? parsed.data : enquiryListSchema.parse({});

  // Paged rather than unbounded. An export is a report; a request that tries to
  // stream an entire table is a memory problem, not a feature. The cap is
  // logged below so a truncated export is never mistaken for a complete one.
  const MAX_ROWS = 5000;
  const PAGE_SIZE = 100;

  const rows: EnquiryListRow[] = [];
  let page = 1;
  let total = 0;

  while (rows.length < MAX_ROWS) {
    const result = await listEnquiries({ ...query, page, pageSize: PAGE_SIZE });
    total = result.total;
    rows.push(...result.rows);

    if (page >= result.pageCount || result.rows.length === 0) break;
    page += 1;
  }

  const truncated = total > rows.length;

  await recordAudit({
    action: "data.exported",
    entity: "enquiry",
    after: {
      format: "csv",
      rows: rows.length,
      total_matching: total,
      truncated,
      status_filter: query.status ?? "all",
    },
  });

  const csv = toCsv(rows, COLUMNS);

  const response = csvResponse(exportFilename("enquiries"), csv);

  if (truncated) {
    // Surfaced in a header rather than silently: the file is incomplete.
    response.headers.set(
      "X-Export-Truncated",
      `${rows.length} of ${total} rows — narrow the filters to export the rest`,
    );
  }

  return response;
}
