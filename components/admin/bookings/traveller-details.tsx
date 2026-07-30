"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff, Loader2, ShieldAlert } from "lucide-react";

import { getTravellerDocuments } from "@/actions/travellers";
import { useToast } from "@/components/admin/shared/toast";
import { humanise } from "@/components/admin/shared/ui";
import { Button } from "@/components/ui/button";
import { formatShortDate } from "@/lib/utils";
import type { Tables } from "@/types/database.types";

/**
 * Sensitive traveller data, behind a deliberate click.
 *
 * Passport numbers and medical notes are not in the page's initial payload —
 * they are fetched only when someone actively asks for them, through an action
 * that re-checks the caller's role. That means an admin leaving a booking open
 * on a shared screen is not also leaving passport numbers on it, and the access
 * has a clear moment attached to it.
 */
export function TravellerDetails({ bookingId }: { bookingId: string }) {
  const { error } = useToast();
  const [pending, startTransition] = useTransition();
  const [rows, setRows] = useState<Tables<"booking_travellers">[] | null>(null);
  const [visible, setVisible] = useState(false);

  function reveal() {
    if (rows) {
      setVisible(true);
      return;
    }

    startTransition(async () => {
      const result = await getTravellerDocuments(bookingId);

      if (result.success) {
        setRows(result.data ?? []);
        setVisible(true);
      } else {
        error(result.error);
      }
    });
  }

  if (!visible) {
    return (
      <div>
        <Button variant="outline" size="sm" onClick={reveal} disabled={pending}>
          {pending ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Eye className="size-3.5" aria-hidden="true" />
          )}
          Show passport &amp; medical details
        </Button>
        <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
          <ShieldAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          Sensitive data. Loaded only when requested and never included in lists
          or exports.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-[0.8125rem] font-medium text-charcoal">
          Passport &amp; medical details
        </p>
        <Button variant="ghost" size="sm" onClick={() => setVisible(false)}>
          <EyeOff className="size-3.5" aria-hidden="true" />
          Hide
        </Button>
      </div>

      <ul className="space-y-4">
        {(rows ?? []).map((traveller) => (
          <li
            key={traveller.id}
            className="rounded-md border border-border-subtle bg-ivory p-4"
          >
            <p className="text-sm font-medium text-charcoal">
              {traveller.full_name}
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                {humanise(traveller.traveller_type)}
              </span>
            </p>

            <dl className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Date of birth</dt>
                <dd className="text-charcoal">
                  {traveller.date_of_birth
                    ? formatShortDate(traveller.date_of_birth)
                    : "Not given"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Nationality</dt>
                <dd className="text-charcoal">
                  {traveller.nationality ?? "Not given"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Passport number</dt>
                <dd className="font-mono text-charcoal">
                  {traveller.passport_number ?? "Not given"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Passport expiry</dt>
                <dd className="text-charcoal">
                  {traveller.passport_expiry_date
                    ? formatShortDate(traveller.passport_expiry_date)
                    : "Not given"}
                </dd>
              </div>
              {traveller.medical_notes ? (
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">Medical notes</dt>
                  <dd className="whitespace-pre-wrap text-charcoal">
                    {traveller.medical_notes}
                  </dd>
                </div>
              ) : null}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}
