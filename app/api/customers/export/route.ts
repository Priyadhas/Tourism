import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { recordAudit } from "@/lib/audit";
import { authoriseAdmin } from "@/lib/auth/session";
import { listCustomers } from "@/lib/data/admin";
import { csvResponse, exportFilename, toCsv, type CsvColumn } from "@/lib/utils/csv";
import { readSearchParams } from "@/lib/utils/query";
import { customerListSchema } from "@/lib/validations/profile";

type CustomerRow = Awaited<ReturnType<typeof listCustomers>>["rows"][number];

const COLUMNS: CsvColumn<CustomerRow>[] = [
  { header: "Name", value: (row) => row.full_name ?? "" },
  { header: "Email", value: (row) => row.email ?? "" },
  { header: "Phone", value: (row) => row.phone ?? "" },
  { header: "Country", value: (row) => row.country ?? "" },
  { header: "Bookings", value: (row) => Number(row.booking_count) },
  { header: "Total value", value: (row) => Number(row.total_value) },
  {
    header: "Last booking",
    value: (row) => (row.last_booking_at ? row.last_booking_at.slice(0, 10) : ""),
  },
  { header: "Status", value: (row) => (row.is_active ? "active" : "disabled") },
  { header: "Archived", value: (row) => (row.deleted_at ? "yes" : "no") },
  { header: "Joined", value: (row) => row.created_at.slice(0, 10) },
];

export async function GET(request: NextRequest) {
  const auth = await authoriseAdmin();

  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 403 });
  }

  const raw = readSearchParams(
    Object.fromEntries(request.nextUrl.searchParams.entries()),
  );

  const parsed = customerListSchema.safeParse(raw);
  const query = parsed.success ? parsed.data : customerListSchema.parse({});

  const MAX_ROWS = 5000;
  const PAGE_SIZE = 100;

  const rows: CustomerRow[] = [];
  let page = 1;
  let total = 0;

  while (rows.length < MAX_ROWS) {
    const result = await listCustomers({ ...query, page, pageSize: PAGE_SIZE });
    total = result.total;
    rows.push(...result.rows);

    if (page >= result.pageCount || result.rows.length === 0) break;
    page += 1;
  }

  const truncated = total > rows.length;

  // A customer export is a bulk read of personal data leaving the system, so
  // it is recorded with the same weight as any other privileged action.
  await recordAudit({
    action: "data.exported",
    entity: "profile",
    after: {
      format: "csv",
      rows: rows.length,
      total_matching: total,
      truncated,
    },
  });

  const response = csvResponse(
    exportFilename("customers"),
    toCsv(rows, COLUMNS),
  );

  if (truncated) {
    response.headers.set(
      "X-Export-Truncated",
      `${rows.length} of ${total} rows — narrow the filters to export the rest`,
    );
  }

  return response;
}
