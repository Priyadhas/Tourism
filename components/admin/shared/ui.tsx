import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, Inbox } from "lucide-react";

import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Admin UI primitives.
 *
 * Built from the same Tailwind tokens as the public site (forest / emerald /
 * ivory / coral) so the dashboard reads as part of Wanderly rather than a
 * bolted-on tool.
 */

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border-subtle bg-white shadow-soft",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle px-5 py-4",
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="font-display text-lg leading-tight text-forest">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-2xl leading-tight text-forest sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-[0.9375rem] text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/** Metric tile used across the dashboard summary grid. */
export function StatCard({
  label,
  value,
  hint,
  tone = "default",
  href,
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "default" | "positive" | "warning" | "critical";
  href?: string;
}) {
  const tones = {
    default: "text-forest",
    positive: "text-emerald",
    warning: "text-[#a86a1f]",
    critical: "text-coral-600",
  } as const;

  const body = (
    <>
      <p className="text-[0.75rem] font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </p>
      <p className={cn("mt-2 font-display text-2xl leading-none", tones[tone])}>
        {value}
      </p>
      {hint ? (
        <p className="mt-2 text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="rounded-xl border border-border-subtle bg-white p-5 shadow-soft transition-shadow duration-300 hover:shadow-lifted"
      >
        {body}
      </Link>
    );
  }

  return (
    <div className="rounded-xl border border-border-subtle bg-white p-5 shadow-soft">
      {body}
    </div>
  );
}

const BADGE_TONES = {
  neutral: "bg-ivory-dark text-charcoal",
  info: "bg-emerald/10 text-emerald",
  success: "bg-emerald/15 text-emerald",
  warning: "bg-[#f6e6c9] text-[#8a5a12]",
  danger: "bg-coral-100 text-coral-600",
  muted: "bg-ivory-dark text-olive",
} as const;

export type BadgeTone = keyof typeof BADGE_TONES;

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        BADGE_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Status → tone maps, so a status colour is the same everywhere it appears. */
export const BOOKING_STATUS_TONES: Record<string, BadgeTone> = {
  pending: "warning",
  under_review: "info",
  confirmed: "success",
  completed: "success",
  cancelled: "danger",
  rejected: "danger",
  refunded: "muted",
};

export const PAYMENT_STATUS_TONES: Record<string, BadgeTone> = {
  unpaid: "warning",
  partially_paid: "info",
  paid: "success",
  refund_pending: "warning",
  partially_refunded: "muted",
  refunded: "muted",
  failed: "danger",
};

export const ENQUIRY_STATUS_TONES: Record<string, BadgeTone> = {
  new: "warning",
  contacted: "info",
  qualified: "info",
  proposal_sent: "info",
  converted: "success",
  closed: "muted",
  spam: "danger",
};

/** Turn `under_review` into `Under review`. */
export function humanise(value: string): string {
  const spaced = value.replace(/_/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function AdminEmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-border-subtle bg-white/60 px-6 py-14 text-center">
      <span className="mb-4 grid size-12 place-items-center rounded-full bg-ivory-dark text-emerald">
        {icon ?? <Inbox className="size-5" aria-hidden="true" />}
      </span>
      <h3 className="font-display text-lg text-forest">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description,
  retryHref,
}: {
  title?: string;
  description: string;
  retryHref?: string;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center rounded-xl border border-coral-600/25 bg-coral-100/40 px-6 py-12 text-center"
    >
      <span className="mb-4 grid size-12 place-items-center rounded-full bg-white text-coral-600">
        <AlertTriangle className="size-5" aria-hidden="true" />
      </span>
      <h3 className="font-display text-lg text-forest">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">{description}</p>
      {retryHref ? (
        <Link href={retryHref} className={buttonClasses("outline", "sm", "mt-6")}>
          Try again
        </Link>
      ) : null}
    </div>
  );
}

/** Loading skeletons matched to each layout so pages do not jump on load. */
export function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div
      className="overflow-hidden rounded-xl border border-border-subtle bg-white"
      role="status"
      aria-label="Loading"
    >
      <div className="skeleton h-11 w-full rounded-none" aria-hidden="true" />
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="flex items-center gap-4 border-t border-border-subtle px-5 py-4"
        >
          <div className="skeleton h-3 w-28 rounded" aria-hidden="true" />
          <div className="skeleton h-3 flex-1 rounded" aria-hidden="true" />
          <div className="skeleton h-3 w-20 rounded" aria-hidden="true" />
          <div className="skeleton h-6 w-16 rounded-full" aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}

export function StatGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      role="status"
      aria-label="Loading"
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="rounded-xl border border-border-subtle bg-white p-5"
        >
          <div className="skeleton h-3 w-20 rounded" aria-hidden="true" />
          <div className="skeleton mt-3 h-7 w-16 rounded" aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}

export function FormSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading">
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="rounded-xl border border-border-subtle bg-white p-6"
        >
          <div className="skeleton h-4 w-40 rounded" aria-hidden="true" />
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="skeleton h-11 rounded-md" aria-hidden="true" />
            <div className="skeleton h-11 rounded-md" aria-hidden="true" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Definition row used throughout the detail pages. */
export function Detail({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-[0.75rem] font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-1 text-[0.9375rem] break-words text-charcoal">
        {children}
      </dd>
    </div>
  );
}
