/**
 * CSV export.
 *
 * Two things this does that a naive `join(",")` does not:
 *
 *  1. Quotes and escapes properly, so a traveller note containing a comma or a
 *     newline does not shift every later column.
 *  2. Neutralises formula injection. A cell beginning =, +, - or @ is executed
 *     by Excel and Sheets when the file is opened, which turns an exported
 *     enquiry message into a way to run something on an admin's machine.
 */

export interface CsvColumn<T> {
  header: string;
  value: (row: T) => string | number | boolean | null | undefined;
}

const FORMULA_PREFIXES = ["=", "+", "-", "@", "\t", "\r"];

function escapeCell(input: string | number | boolean | null | undefined): string {
  if (input === null || input === undefined) return "";

  let value = String(input);

  if (FORMULA_PREFIXES.some((prefix) => value.startsWith(prefix))) {
    // A leading apostrophe makes the spreadsheet treat the cell as text.
    value = `'${value}`;
  }

  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }

  return value;
}

export function toCsv<T>(rows: T[], columns: CsvColumn<T>[]): string {
  const header = columns.map((column) => escapeCell(column.header)).join(",");
  const body = rows
    .map((row) => columns.map((column) => escapeCell(column.value(row))).join(","))
    .join("\r\n");

  // The BOM makes Excel open UTF-8 correctly on Windows, which matters as soon
  // as a traveller name contains an accent.
  return `﻿${header}\r\n${body}`;
}

/** Build the Response for a CSV download. */
export function csvResponse(filename: string, csv: string): Response {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "-");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeName}"`,
      // Exports contain customer data; never let a proxy hold on to one.
      "Cache-Control": "no-store, private",
    },
  });
}

/** Date stamp for export filenames, e.g. `bookings-2026-07-30.csv`. */
export function exportFilename(prefix: string): string {
  return `${prefix}-${new Date().toISOString().slice(0, 10)}.csv`;
}
