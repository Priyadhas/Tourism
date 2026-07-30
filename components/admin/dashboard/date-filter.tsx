"use client";

import { useTableQuery } from "@/components/admin/shared/data-table";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/utils";

const PRESETS = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "month", label: "This month" },
  { value: "year", label: "This year" },
  { value: "all", label: "All time" },
  { value: "custom", label: "Custom" },
] as const;

/**
 * Dashboard period selector.
 *
 * Writes to the query string so the Server Component re-runs its aggregates —
 * the numbers are always recomputed in Postgres rather than re-sliced in the
 * browser.
 */
export function DashboardDateFilter() {
  const { searchParams, setParam } = useTableQuery();
  const active = searchParams.get("period") ?? "30d";

  return (
    <div className="space-y-3">
      <div
        role="tablist"
        aria-label="Reporting period"
        className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1"
      >
        {PRESETS.map((preset) => (
          <button
            key={preset.value}
            type="button"
            role="tab"
            aria-selected={active === preset.value}
            onClick={() => setParam({ period: preset.value })}
            className={cn(
              "min-h-9 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors",
              active === preset.value
                ? "border-forest bg-forest text-white"
                : "border-border-subtle bg-white text-charcoal hover:border-forest/45 hover:text-forest",
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {active === "custom" ? (
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[0.75rem] font-medium text-muted-foreground">
              From
            </span>
            <Input
              type="date"
              value={searchParams.get("from") ?? ""}
              onChange={(event) =>
                setParam({ from: event.target.value || undefined })
              }
              aria-label="Period start"
              className="min-w-40"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[0.75rem] font-medium text-muted-foreground">
              To
            </span>
            <Input
              type="date"
              value={searchParams.get("to") ?? ""}
              onChange={(event) =>
                setParam({ to: event.target.value || undefined })
              }
              aria-label="Period end"
              className="min-w-40"
            />
          </label>
        </div>
      ) : null}
    </div>
  );
}
