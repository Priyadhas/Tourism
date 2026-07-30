import Link from "next/link";
import { Compass } from "lucide-react";
import type { ReactNode } from "react";

import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: { label: string; href: string };
  onReset?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  onReset,
  icon,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-xl border border-dashed border-border-subtle bg-white/60 px-6 py-16 text-center",
        className,
      )}
    >
      <span className="mb-5 grid size-14 place-items-center rounded-full bg-ivory-dark text-emerald">
        {icon ?? <Compass className="size-6" aria-hidden="true" />}
      </span>
      <h3 className="font-display text-xl text-forest">{title}</h3>
      <p className="mt-2 max-w-md text-[0.9375rem] text-muted-foreground">
        {description}
      </p>
      {action ? (
        <Link href={action.href} className={buttonClasses("primary", "md", "mt-7")}>
          {action.label}
        </Link>
      ) : null}
      {onReset ? <div className="mt-7">{onReset}</div> : null}
    </div>
  );
}

export function LoadingSkeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-md", className)} aria-hidden="true" />;
}

export function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-soft">
      <LoadingSkeleton className="aspect-4/3 w-full rounded-none" />
      <div className="space-y-3 p-6">
        <LoadingSkeleton className="h-3 w-24" />
        <LoadingSkeleton className="h-6 w-3/4" />
        <LoadingSkeleton className="h-3 w-full" />
        <LoadingSkeleton className="h-3 w-5/6" />
        <div className="flex items-center justify-between pt-3">
          <LoadingSkeleton className="h-5 w-24" />
          <LoadingSkeleton className="h-8 w-8 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
      role="status"
      aria-label="Loading results"
    >
      {Array.from({ length: count }, (_, index) => (
        <CardSkeleton key={index} />
      ))}
    </div>
  );
}
