"use client";

import type { ReactNode } from "react";

import { Field } from "@/components/ui/field";
import { cn } from "@/lib/utils";

/**
 * Selection controls shared by the planner steps.
 *
 * Chips rather than long `<select>` menus: on a form this size, seeing the
 * options at a glance is what keeps it from feeling like paperwork. Each is a
 * real button or checkbox underneath, so keyboard and screen-reader behaviour
 * is the native behaviour.
 */

interface Option {
  value: string;
  label: string;
  hint?: string;
}

/** Single-choice chip group. Renders as a radio group. */
export function ChipRadio({
  label,
  hint,
  name,
  options,
  value,
  onChange,
  error,
  columns,
}: {
  label: string;
  hint?: string;
  name: string;
  options: readonly Option[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  columns?: boolean;
}) {
  return (
    <fieldset>
      <legend className="text-[0.8125rem] font-medium text-charcoal">
        {label}
      </legend>
      {hint ? (
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      ) : null}

      <div
        className={cn(
          "mt-3 gap-2",
          columns ? "grid sm:grid-cols-2 lg:grid-cols-3" : "flex flex-wrap",
        )}
      >
        {options.map((option) => {
          const active = value === option.value;

          return (
            <label
              key={option.value}
              className={cn(
                "cursor-pointer rounded-md border px-4 py-2.5 text-[0.9375rem] transition-colors duration-200",
                columns ? "" : "rounded-full",
                active
                  ? "border-emerald bg-emerald/8 text-emerald"
                  : "border-border-subtle bg-white text-charcoal hover:border-emerald/50",
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={active}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <span className="block font-medium">{option.label}</span>
              {option.hint ? (
                <span
                  className={cn(
                    "mt-0.5 block text-xs",
                    active ? "text-emerald/80" : "text-muted-foreground",
                  )}
                >
                  {option.hint}
                </span>
              ) : null}
            </label>
          );
        })}
      </div>

      {error ? (
        <p role="alert" className="mt-2 text-xs font-medium text-coral-600">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

/** Multi-choice chip group. Renders as a set of checkboxes. */
export function ChipCheckbox({
  label,
  hint,
  options,
  values,
  onChange,
  error,
}: {
  label: string;
  hint?: string;
  options: readonly Option[];
  values: string[];
  onChange: (values: string[]) => void;
  error?: string;
}) {
  function toggle(value: string) {
    onChange(
      values.includes(value)
        ? values.filter((entry) => entry !== value)
        : [...values, value],
    );
  }

  return (
    <fieldset>
      <legend className="text-[0.8125rem] font-medium text-charcoal">
        {label}
      </legend>
      {hint ? (
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => {
          const active = values.includes(option.value);

          return (
            <label
              key={option.value}
              className={cn(
                "cursor-pointer rounded-full border px-4 py-2 text-[0.9375rem] transition-colors duration-200",
                active
                  ? "border-forest bg-forest text-white"
                  : "border-border-subtle bg-white text-charcoal hover:border-forest/45 hover:text-forest",
              )}
            >
              <input
                type="checkbox"
                checked={active}
                onChange={() => toggle(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          );
        })}
      </div>

      {error ? (
        <p role="alert" className="mt-2 text-xs font-medium text-coral-600">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

/** Plus/minus counter — clearer than a number input for small quantities. */
export function Counter({
  label,
  hint,
  value,
  min = 0,
  max = 40,
  onChange,
  id,
}: {
  label: string;
  hint?: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  id: string;
}) {
  const button =
    "grid size-10 shrink-0 place-items-center rounded-full border border-border-subtle bg-white text-lg leading-none text-forest transition-colors hover:border-emerald hover:text-emerald disabled:pointer-events-none disabled:opacity-40";

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[0.8125rem] font-medium text-charcoal">
        {label}
      </label>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}

      <div className="flex items-center gap-3">
        <button
          type="button"
          className={button}
          onClick={() => onChange(Math.max(value - 1, min))}
          disabled={value <= min}
          aria-label={`One fewer ${label.toLowerCase()}`}
        >
          −
        </button>

        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={value}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (Number.isFinite(next)) {
              onChange(Math.min(Math.max(next, min), max));
            }
          }}
          className="w-16 rounded-md border border-border-subtle bg-white py-2 text-center text-[0.9375rem] text-charcoal [appearance:textfield] focus:border-emerald focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />

        <button
          type="button"
          className={button}
          onClick={() => onChange(Math.min(value + 1, max))}
          disabled={value >= max}
          aria-label={`One more ${label.toLowerCase()}`}
        >
          +
        </button>
      </div>
    </div>
  );
}

/** Section wrapper inside a step, so long steps still read as groups. */
export function StepSection({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-4">
      {title ? (
        <h4 className="text-[0.75rem] font-semibold tracking-wide text-muted-foreground uppercase">
          {title}
        </h4>
      ) : null}
      {children}
    </div>
  );
}

export { Field };
