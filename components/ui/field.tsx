import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { AlertCircle } from "lucide-react";

import { cn } from "@/lib/utils";

const controlBase =
  "w-full rounded-md border border-border-subtle bg-white px-4 py-3 text-[0.9375rem] text-charcoal shadow-[inset_0_1px_2px_rgba(29,36,33,0.04)] transition-colors duration-200 placeholder:text-olive focus:border-emerald focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald disabled:cursor-not-allowed disabled:bg-ivory-dark";

const invalid = "border-coral-600 focus:border-coral-600";

interface FieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  className,
  children,
}: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={htmlFor}
        className="text-[0.8125rem] font-medium text-charcoal"
      >
        {label}
        {required ? (
          <span className="ml-1 text-coral-600" aria-hidden="true">
            *
          </span>
        ) : null}
        {required ? <span className="sr-only"> (required)</span> : null}
      </label>
      {hint ? (
        <p id={`${htmlFor}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p
          id={`${htmlFor}-error`}
          role="alert"
          className="flex items-center gap-1.5 text-xs font-medium text-coral-600"
        >
          <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Input({
  className,
  "aria-invalid": ariaInvalid,
  ...props
}: ComponentPropsWithoutRef<"input">) {
  return (
    <input
      className={cn(controlBase, ariaInvalid ? invalid : "", className)}
      aria-invalid={ariaInvalid}
      {...props}
    />
  );
}

export function Textarea({
  className,
  "aria-invalid": ariaInvalid,
  ...props
}: ComponentPropsWithoutRef<"textarea">) {
  return (
    <textarea
      className={cn(controlBase, "min-h-32 resize-y", ariaInvalid ? invalid : "", className)}
      aria-invalid={ariaInvalid}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  "aria-invalid": ariaInvalid,
  ...props
}: ComponentPropsWithoutRef<"select">) {
  return (
    <div className="relative">
      <select
        className={cn(
          controlBase,
          "appearance-none pr-10",
          ariaInvalid ? invalid : "",
          className,
        )}
        aria-invalid={ariaInvalid}
        {...props}
      >
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-olive"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <path d="m5 7.5 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
