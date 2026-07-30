/**
 * Helpers for server-side pagination, sorting and filtering.
 *
 * Everything here exists so admin tables never fetch a whole table and filter
 * it in the browser — each list issues one bounded query with an exact count.
 */

export interface Paginated<T> {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  from: number;
  to: number;
}

/** Convert a 1-based page into the inclusive range Supabase's `.range()` wants. */
export function rangeFor(page: number, pageSize: number) {
  const safePage = Math.max(1, Math.floor(page));
  const safeSize = Math.min(Math.max(1, Math.floor(pageSize)), 100);
  const from = (safePage - 1) * safeSize;
  return { from, to: from + safeSize - 1, page: safePage, pageSize: safeSize };
}

export function paginate<T>(
  rows: T[],
  total: number,
  page: number,
  pageSize: number,
): Paginated<T> {
  const pageCount = Math.max(1, Math.ceil(total / Math.max(pageSize, 1)));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return { rows, total, page, pageSize, pageCount, from, to };
}

/**
 * Escape a user search term for PostgREST's `or()` filter syntax.
 *
 * PostgREST parses commas and parentheses as structure, so an unescaped term
 * like `a,b)` would change the meaning of the filter rather than be matched
 * literally. `%` and `_` are LIKE wildcards and get the same treatment.
 */
export function escapeSearchTerm(term: string): string {
  return term
    .trim()
    .slice(0, 120)
    .replace(/[\\%_]/g, (match) => `\\${match}`)
    .replace(/[(),."']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Build an `ilike` OR-filter across several columns. */
export function searchFilter(columns: string[], term: string): string | null {
  const safe = escapeSearchTerm(term);
  if (!safe) return null;
  return columns.map((column) => `${column}.ilike.%${safe}%`).join(",");
}

/**
 * Turn a `from`/`to` date pair into an inclusive timestamptz window.
 *
 * `to` is pushed to the end of that day so "1–31 January" includes the 31st,
 * which is what a person selecting those dates means.
 */
export function dateRange(from?: string, to?: string) {
  return {
    fromIso: from ? new Date(`${from}T00:00:00.000Z`).toISOString() : undefined,
    toIso: to ? new Date(`${to}T23:59:59.999Z`).toISOString() : undefined,
  };
}

/** Named presets behind the dashboard's date filter. */
export type DatePreset =
  | "today"
  | "7d"
  | "30d"
  | "month"
  | "year"
  | "all"
  | "custom";

export function presetRange(
  preset: DatePreset,
  customFrom?: string,
  customTo?: string,
): { fromIso?: string; toIso?: string; label: string } {
  const now = new Date();
  const endOfToday = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      23,
      59,
      59,
      999,
    ),
  );

  const daysAgo = (days: number) => {
    const date = new Date(endOfToday);
    date.setUTCDate(date.getUTCDate() - days);
    date.setUTCHours(0, 0, 0, 0);
    return date;
  };

  switch (preset) {
    case "today":
      return {
        fromIso: daysAgo(0).toISOString(),
        toIso: endOfToday.toISOString(),
        label: "Today",
      };
    case "7d":
      return {
        fromIso: daysAgo(6).toISOString(),
        toIso: endOfToday.toISOString(),
        label: "Last 7 days",
      };
    case "30d":
      return {
        fromIso: daysAgo(29).toISOString(),
        toIso: endOfToday.toISOString(),
        label: "Last 30 days",
      };
    case "month":
      return {
        fromIso: new Date(
          Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
        ).toISOString(),
        toIso: endOfToday.toISOString(),
        label: "This month",
      };
    case "year":
      return {
        fromIso: new Date(Date.UTC(now.getUTCFullYear(), 0, 1)).toISOString(),
        toIso: endOfToday.toISOString(),
        label: "This year",
      };
    case "custom": {
      const { fromIso, toIso } = dateRange(customFrom, customTo);
      return { fromIso, toIso, label: "Custom range" };
    }
    default:
      return { label: "All time" };
  }
}

/**
 * Apply the archived/active filter shared by every soft-deletable list.
 *
 * Returning a descriptor rather than mutating a builder keeps this testable and
 * independent of the Supabase client's fluent API.
 */
export type ArchivedFilter = "active" | "archived" | "all";

export function archivedClause(filter: ArchivedFilter) {
  switch (filter) {
    case "archived":
      return { column: "deleted_at", operator: "not.is" as const, value: null };
    case "all":
      return null;
    default:
      return { column: "deleted_at", operator: "is" as const, value: null };
  }
}

/** Serialise a filter object back into a query string for links and forms. */
export function toSearchParams(
  input: Record<string, string | number | boolean | undefined | null>,
): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(input)) {
    if (value === undefined || value === null || value === "") continue;
    if (typeof value === "boolean" && !value) continue;
    params.set(key, String(value));
  }

  const query = params.toString();
  return query ? `?${query}` : "";
}

/** Read raw searchParams into a plain object Zod can parse. */
export function readSearchParams(
  searchParams: Record<string, string | string[] | undefined>,
): Record<string, string> {
  const output: Record<string, string> = {};

  for (const [key, value] of Object.entries(searchParams)) {
    if (value === undefined) continue;
    // Repeated params collapse to the first entry; no filter here is multi-value.
    output[key] = Array.isArray(value) ? (value[0] ?? "") : value;
  }

  return output;
}
