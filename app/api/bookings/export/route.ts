import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { recordAudit } from "@/lib/audit";
import { authoriseAdmin } from "@/lib/auth/session";
import { listBookings, type BookingListRow } from "@/lib/data/admin";
import { csvResponse, exportFilename, toCsv, type CsvColumn } from "@/lib/utils/csv";
import { readSearchParams } from "@/lib/utils/query";
import { bookingListSchema } from "@/lib/validations/booking";

/**
 * Booking CSV export.
 *
 * Note what is absent: passport numbers, dates of birth and medical notes.
 * Those live on booking_travellers and are never joined into a list or an
 * export — they are reachable only through the audited detail query.
 */
const COLUMNS: CsvColumn<BookingListRow>[] = [
  { header: "Booking number", value: (row) => row.booking_number },
  { header: "Created", value: (row) => row.created_at.slice(0, 10) },
  { header: "Booking status", value: (row) => row.booking_status },
  { header: "Payment status", value: (row) => row.payment_status },
  { header: "Lead traveller", value: (row) => row.lead_traveller_name },
  { header: "Email", value: (row) => row.lead_traveller_email },
  { header: "Phone", value: (row) => row.lead_traveller_phone ?? "" },
  { header: "Country", value: (row) => row.lead_traveller_country ?? "" },
  { header: "Package", value: (row) => row.package?.title ?? "" },
  { header: "Travel from", value: (row) => row.travel_start_date },
  { header: "Travel to", value: (row) => row.travel_end_date ?? "" },
  { header: "Adults", value: (row) => row.number_of_adults },
  { header: "Children", value: (row) => row.number_of_children },
  { header: "Infants", value: (row) => row.number_of_infants },
  { header: "Subtotal", value: (row) => row.subtotal },
  { header: "Discount", value: (row) => row.discount_amount },
  { header: "Tax", value: (row) => row.tax_amount },
  { header: "Total", value: (row) => row.total_amount },
  { header: "Paid", value: (row) => row.amount_paid },
  { header: "Outstanding", value: (row) => Number(row.total_amount) - Number(row.amount_paid) },
  { header: "Currency", value: (row) => row.currency },
  { header: "Cancellation reason", value: (row) => row.cancellation_reason ?? "" },
];

export async function GET(request: NextRequest) {
  const auth = await authoriseAdmin();

  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 403 });
  }

  const raw = readSearchParams(
    Object.fromEntries(request.nextUrl.searchParams.entries()),
  );

  const parsed = bookingListSchema.safeParse(raw);
  const query = parsed.success ? parsed.data : bookingListSchema.parse({});

  const MAX_ROWS = 5000;
  const PAGE_SIZE = 100;

  const rows: BookingListRow[] = [];
  let page = 1;
  let total = 0;

  while (rows.length < MAX_ROWS) {
    const result = await listBookings({ ...query, page, pageSize: PAGE_SIZE });
    total = result.total;
    rows.push(...result.rows);

    if (page >= result.pageCount || result.rows.length === 0) break;
    page += 1;
  }

  const truncated = total > rows.length;

  await recordAudit({
    action: "data.exported",
    entity: "booking",
    after: {
      format: "csv",
      rows: rows.length,
      total_matching: total,
      truncated,
      status_filter: query.status ?? "all",
    },
  });

  const response = csvResponse(
    exportFilename("bookings"),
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
