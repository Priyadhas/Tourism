import { cn } from "@/lib/utils";
import type { MonthPoint } from "@/lib/data/dashboard";
import { humanise } from "@/components/admin/shared/ui";

/**
 * Charts drawn as plain SVG and CSS.
 *
 * Deliberately no charting library: two bar charts and a distribution strip do
 * not justify a client-side dependency, and keeping them as Server Components
 * means the dashboard ships no chart JavaScript at all.
 *
 * Each chart also renders an accessible table equivalent for screen readers.
 */

export function MonthlyBarChart({
  data,
  metric,
  title,
  colour = "emerald",
}: {
  data: MonthPoint[];
  metric: "bookings" | "enquiries";
  title: string;
  colour?: "emerald" | "coral";
}) {
  const max = Math.max(...data.map((point) => point[metric]), 1);

  const barColour =
    colour === "emerald" ? "bg-emerald" : "bg-coral";

  return (
    <figure>
      <figcaption className="sr-only">{title}</figcaption>

      <div className="flex h-44 items-end gap-1.5" role="presentation">
        {data.map((point) => {
          const value = point[metric];
          // Floor at 2% so a zero month is still a visible tick rather than
          // an ambiguous gap.
          const height = value === 0 ? 2 : Math.max((value / max) * 100, 4);

          return (
            <div
              key={point.month}
              className="group flex min-w-0 flex-1 flex-col items-center justify-end gap-2"
            >
              <span className="text-[0.6875rem] font-medium text-charcoal opacity-0 transition-opacity group-hover:opacity-100">
                {value}
              </span>
              <div
                className={cn(
                  "w-full rounded-t-sm transition-opacity",
                  value === 0 ? "bg-border-subtle" : barColour,
                  value > 0 && "group-hover:opacity-80",
                )}
                style={{ height: `${height}%` }}
                title={`${point.label}: ${value}`}
              />
              <span className="w-full truncate text-center text-[0.625rem] text-muted-foreground">
                {point.label.slice(0, 3)}
              </span>
            </div>
          );
        })}
      </div>

      {/* Screen-reader equivalent of the same data. */}
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">{humanise(metric)}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((point) => (
            <tr key={point.month}>
              <th scope="row">{point.label}</th>
              <td>{point[metric]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

const DISTRIBUTION_COLOURS: Record<string, string> = {
  pending: "bg-[#e0b96a]",
  under_review: "bg-emerald-400",
  confirmed: "bg-emerald",
  completed: "bg-forest",
  cancelled: "bg-coral",
  rejected: "bg-coral-600",
  refunded: "bg-olive",
  new: "bg-[#e0b96a]",
  contacted: "bg-emerald-400",
  qualified: "bg-emerald",
  proposal_sent: "bg-forest-600",
  converted: "bg-forest",
  closed: "bg-olive",
  spam: "bg-coral-600",
};

export function DistributionBar({
  data,
  title,
}: {
  data: { status: string; count: number }[];
  title: string;
}) {
  const total = data.reduce((sum, entry) => sum + Number(entry.count), 0);

  if (total === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Nothing in this period yet.
      </p>
    );
  }

  return (
    <figure>
      <figcaption className="sr-only">{title}</figcaption>

      <div
        className="flex h-3 w-full overflow-hidden rounded-full bg-ivory-dark"
        role="presentation"
      >
        {data.map((entry) => {
          const share = (Number(entry.count) / total) * 100;

          return (
            <div
              key={entry.status}
              className={cn(
                DISTRIBUTION_COLOURS[entry.status] ?? "bg-olive-light",
              )}
              style={{ width: `${share}%` }}
              title={`${humanise(entry.status)}: ${entry.count}`}
            />
          );
        })}
      </div>

      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {data.map((entry) => (
          <li
            key={entry.status}
            className="flex items-center justify-between gap-3 text-sm"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className={cn(
                  "size-2.5 shrink-0 rounded-full",
                  DISTRIBUTION_COLOURS[entry.status] ?? "bg-olive-light",
                )}
              />
              <span className="truncate text-muted-foreground">
                {humanise(entry.status)}
              </span>
            </span>
            <span className="shrink-0 font-medium text-charcoal">
              {entry.count}
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                {Math.round((Number(entry.count) / total) * 100)}%
              </span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** Horizontal ranked list — most booked packages, most enquired destinations. */
export function RankedList({
  items,
}: {
  items: { label: string; value: number; href?: string; suffix?: string }[];
}) {
  if (items.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Nothing in this period yet.
      </p>
    );
  }

  const max = Math.max(...items.map((item) => item.value), 1);

  return (
    <ol className="space-y-3">
      {items.map((item, index) => (
        <li key={`${item.label}-${index}`}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-sm text-charcoal">
              <span className="mr-2 text-xs text-olive tabular-nums">
                {index + 1}
              </span>
              {item.label}
            </span>
            <span className="shrink-0 text-sm font-medium text-forest">
              {item.value}
              {item.suffix ? (
                <span className="ml-1 text-xs font-normal text-muted-foreground">
                  {item.suffix}
                </span>
              ) : null}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-ivory-dark">
            <div
              className="h-full rounded-full bg-emerald"
              style={{ width: `${Math.max((item.value / max) * 100, 3)}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}
