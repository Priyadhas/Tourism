"use client";

import { useId, useState } from "react";
import { Plus } from "lucide-react";

import { cn, slugify } from "@/lib/utils";
import type { FAQItem } from "@/types";

interface FAQAccordionProps {
  items: FAQItem[];
  /** Index of the panel open on first render, or null for all closed. */
  defaultOpen?: number | null;
  className?: string;
}

export function FAQAccordion({
  items,
  defaultOpen = 0,
  className,
}: FAQAccordionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(defaultOpen);
  const baseId = useId();

  return (
    <div className={cn("divide-y divide-border-subtle border-y border-border-subtle", className)}>
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        const buttonId = `${baseId}-${slugify(item.question).slice(0, 32)}-${index}`;
        const panelId = `${buttonId}-panel`;

        return (
          <div key={item.question}>
            <h3>
              <button
                type="button"
                id={buttonId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="flex w-full items-start justify-between gap-6 py-5 text-left transition-colors hover:text-emerald"
              >
                <span className="font-display text-lg leading-snug text-forest">
                  {item.question}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border border-border-subtle transition-transform duration-300 ease-[var(--ease-out-soft)]",
                    isOpen && "rotate-45 border-emerald bg-emerald text-white",
                  )}
                >
                  <Plus className="size-4" />
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className="pb-6"
            >
              <p className="max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
                {item.answer}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
