"use client";

import { useController, type Control, type FieldValues, type Path } from "react-hook-form";
import { Plus, X } from "lucide-react";

import { Input } from "@/components/ui/field";
import { cn } from "@/lib/utils";

/**
 * Dynamic string-list field.
 *
 * Used for highlights, inclusions, exclusions, themes, meals and activities —
 * anywhere the form needs "a list of short lines".
 *
 * Built on `useController` rather than `useFieldArray`: the latter is typed for
 * arrays of objects only, and these are arrays of plain strings. Controlling
 * the whole array as one value keeps it part of a single validated submission
 * rather than separate state that has to be reconciled at save time.
 */
export function ListEditor<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  hint,
  compact = false,
}: {
  control: Control<T>;
  name: Path<T>;
  label: string;
  placeholder?: string;
  hint?: string;
  compact?: boolean;
}) {
  const { field } = useController({ control, name });

  const items: string[] = Array.isArray(field.value) ? field.value : [];

  const update = (next: string[]) => field.onChange(next);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[0.8125rem] font-medium text-charcoal">{label}</span>
        <button
          type="button"
          onClick={() => update([...items, ""])}
          className="inline-flex items-center gap-1 text-xs font-medium text-emerald underline-offset-4 hover:underline"
        >
          <Plus className="size-3" aria-hidden="true" />
          Add
        </button>
      </div>

      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}

      {items.length === 0 ? (
        <p
          className={cn(
            "rounded-md border border-dashed border-border-subtle px-4 text-sm text-muted-foreground",
            compact ? "py-3" : "py-5",
          )}
        >
          Nothing added yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, index) => (
            // Index keys are correct here: entries have no stable identity and
            // reordering is not supported, so position *is* the identity.
            <li key={index} className="flex items-center gap-2">
              <Input
                value={item}
                placeholder={placeholder}
                aria-label={`${label} item ${index + 1}`}
                className={compact ? "py-2 text-sm" : undefined}
                onChange={(event) =>
                  update(
                    items.map((entry, position) =>
                      position === index ? event.target.value : entry,
                    ),
                  )
                }
                onBlur={field.onBlur}
              />
              <button
                type="button"
                onClick={() =>
                  update(items.filter((_, position) => position !== index))
                }
                aria-label={`Remove ${label} item ${index + 1}`}
                className="grid size-9 shrink-0 place-items-center rounded-full text-olive transition-colors hover:bg-ivory hover:text-coral-600"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
