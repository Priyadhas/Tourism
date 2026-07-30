"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";

import { Input, Select } from "@/components/ui/field";
import { cn } from "@/lib/utils";

/**
 * Shared table chrome: search, filters, sorting and pagination.
 *
 * All of it is expressed as query-string state rather than component state, so
 * a filtered view is linkable, survives a refresh, and — importantly — is read
 * by the Server Component that runs the query. The browser never holds the full
 * result set.
 */

/** Rewrite one query parameter, resetting to page 1 whenever a filter changes. */
export function useTableQuery() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const setParam = useCallback(
    (updates: Record<string, string | undefined>) => {
      const params = new URLSearchParams(searchParams.toString());

      for (const [key, value] of Object.entries(updates)) {
        if (value === undefined || value === "") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }

      // Changing a filter while on page 4 would usually show an empty page.
      if (!("page" in updates)) params.delete("page");

      startTransition(() => {
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      });
    },
    [router, pathname, searchParams],
  );

  return { searchParams, setParam, pending };
}

/** Debounced search box. */
export function TableSearch({
  placeholder = "Search…",
  className,
}: {
  placeholder?: string;
  className?: string;
}) {
  const { searchParams, setParam } = useTableQuery();
  const initial = searchParams.get("search") ?? "";
  const [value, setValue] = useState(initial);

  // Keep in step when the user navigates back to a differently-filtered URL.
  // Tracked during render rather than in an effect, so the input never paints
  // the previous term for a frame after a back-navigation.
  const [lastInitial, setLastInitial] = useState(initial);

  if (initial !== lastInitial) {
    setLastInitial(initial);
    setValue(initial);
  }

  useEffect(() => {
    if (value === initial) return;

    // 350ms: long enough not to fire per keystroke, short enough to feel live.
    const timer = window.setTimeout(() => {
      setParam({ search: value || undefined });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [value, initial, setParam]);

  return (
    <div className={cn("relative", className)}>
      <Search
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-olive"
        aria-hidden="true"
      />
      <Input
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(event) => setValue(event.target.value)}
        className="pl-10"
      />
      {value ? (
        <button
          type="button"
          onClick={() => setValue("")}
          aria-label="Clear search"
          className="absolute top-1/2 right-3 grid size-6 -translate-y-1/2 place-items-center rounded-full text-olive hover:bg-ivory hover:text-charcoal"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

export function TableFilter({
  name,
  label,
  options,
  allLabel = "All",
}: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  allLabel?: string;
}) {
  const { searchParams, setParam } = useTableQuery();
  const value = searchParams.get(name) ?? "";

  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="text-[0.75rem] font-medium text-muted-foreground">
        {label}
      </span>
      <Select
        value={value}
        onChange={(event) => setParam({ [name]: event.target.value || undefined })}
        aria-label={label}
      >
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </label>
  );
}

export function DateRangeFilter() {
  const { searchParams, setParam } = useTableQuery();

  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.75rem] font-medium text-muted-foreground">
          From
        </span>
        <Input
          type="date"
          value={searchParams.get("from") ?? ""}
          onChange={(event) => setParam({ from: event.target.value || undefined })}
          aria-label="From date"
          className="min-w-40"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.75rem] font-medium text-muted-foreground">To</span>
        <Input
          type="date"
          value={searchParams.get("to") ?? ""}
          onChange={(event) => setParam({ to: event.target.value || undefined })}
          aria-label="To date"
          className="min-w-40"
        />
      </label>
    </div>
  );
}

export function ClearFilters({ keys }: { keys: string[] }) {
  const { searchParams, setParam } = useTableQuery();

  const active = keys.some((key) => searchParams.get(key));

  if (!active) return null;

  return (
    <button
      type="button"
      onClick={() =>
        setParam(Object.fromEntries(keys.map((key) => [key, undefined])))
      }
      className="text-sm font-medium text-emerald underline underline-offset-4"
    >
      Clear filters
    </button>
  );
}

export function SortControl({
  options,
}: {
  options: { value: string; label: string }[];
}) {
  const { searchParams, setParam } = useTableQuery();
  const sort = searchParams.get("sort") ?? options[0]?.value ?? "created_at";
  const order = searchParams.get("order") ?? "desc";

  return (
    <div className="flex items-end gap-2">
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.75rem] font-medium text-muted-foreground">
          Sort by
        </span>
        <Select
          value={sort}
          onChange={(event) => setParam({ sort: event.target.value })}
          aria-label="Sort by"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </label>
      <button
        type="button"
        onClick={() => setParam({ order: order === "asc" ? "desc" : "asc" })}
        className="min-h-11 rounded-md border border-border-subtle bg-white px-4 text-sm font-medium text-charcoal transition-colors hover:border-emerald hover:text-emerald"
        aria-label={
          order === "asc" ? "Sorted ascending, switch to descending" : "Sorted descending, switch to ascending"
        }
      >
        {order === "asc" ? "Oldest first" : "Newest first"}
      </button>
    </div>
  );
}

/** Server-side pagination control. */
export function Pagination({
  page,
  pageCount,
  total,
  from,
  to,
  label = "records",
}: {
  page: number;
  pageCount: number;
  total: number;
  from: number;
  to: number;
  label?: string;
}) {
  const { setParam, pending } = useTableQuery();

  if (total === 0) return null;

  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle px-5 py-4"
      aria-label="Pagination"
    >
      <p aria-live="polite" className="text-sm text-muted-foreground">
        Showing <span className="font-medium text-charcoal">{from}</span>–
        <span className="font-medium text-charcoal">{to}</span> of{" "}
        <span className="font-medium text-charcoal">{total}</span> {label}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1 || pending}
          onClick={() => setParam({ page: String(page - 1) })}
          className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border-subtle px-4 text-sm font-medium text-charcoal transition-colors hover:border-emerald hover:text-emerald disabled:pointer-events-none disabled:opacity-45"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          Previous
        </button>

        <span className="px-2 text-sm text-muted-foreground">
          Page {page} of {pageCount}
        </span>

        <button
          type="button"
          disabled={page >= pageCount || pending}
          onClick={() => setParam({ page: String(page + 1) })}
          className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border-subtle px-4 text-sm font-medium text-charcoal transition-colors hover:border-emerald hover:text-emerald disabled:pointer-events-none disabled:opacity-45"
        >
          Next
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

/** Tabs for active / archived / all. */
export function ArchivedTabs() {
  const { searchParams, setParam } = useTableQuery();
  const current = searchParams.get("archived") ?? "active";

  const tabs = [
    { value: "active", label: "Active" },
    { value: "archived", label: "Archived" },
    { value: "all", label: "All" },
  ];

  return (
    <div role="tablist" aria-label="Record state" className="flex gap-1.5">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={current === tab.value}
          onClick={() => setParam({ archived: tab.value })}
          className={cn(
            "min-h-9 rounded-full border px-4 text-sm font-medium transition-colors",
            current === tab.value
              ? "border-forest bg-forest text-white"
              : "border-border-subtle bg-white text-charcoal hover:border-forest/45 hover:text-forest",
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function ExportButton({ href }: { href: string }) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border-subtle bg-white px-4 text-sm font-medium text-charcoal transition-colors hover:border-emerald hover:text-emerald"
    >
      Export CSV
    </Link>
  );
}
