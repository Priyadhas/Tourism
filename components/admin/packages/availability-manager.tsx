"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";

import { deleteAvailability, saveAvailability } from "@/actions/packages";
import { ConfirmDialog } from "@/components/admin/shared/confirm-dialog";
import { useToast } from "@/components/admin/shared/toast";
import { Badge, humanise } from "@/components/admin/shared/ui";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { formatShortDate } from "@/lib/utils";

interface Departure {
  id: string;
  startDate: string;
  endDate: string;
  availableSlots: number;
  bookedSlots: number;
  priceOverride: number | null;
  status: string;
}

const STATUS_TONES: Record<string, "success" | "warning" | "danger" | "muted"> = {
  available: "success",
  limited: "warning",
  sold_out: "danger",
  closed: "muted",
};

export function AvailabilityManager({
  packageId,
  departures,
  currency,
}: {
  packageId: string;
  departures: Departure[];
  currency: string;
}) {
  const router = useRouter();
  const { success, error } = useToast();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<Departure | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Departure | null>(null);

  const [draft, setDraft] = useState({
    startDate: "",
    endDate: "",
    availableSlots: "12",
    priceOverride: "",
    status: "available",
  });

  function openAdd() {
    setDraft({
      startDate: "",
      endDate: "",
      availableSlots: "12",
      priceOverride: "",
      status: "available",
    });
    setEditing(null);
    setAdding(true);
  }

  function openEdit(departure: Departure) {
    setDraft({
      startDate: departure.startDate,
      endDate: departure.endDate,
      availableSlots: String(departure.availableSlots),
      priceOverride:
        departure.priceOverride === null ? "" : String(departure.priceOverride),
      status: departure.status,
    });
    setAdding(false);
    setEditing(departure);
  }

  function save() {
    startTransition(async () => {
      const result = await saveAvailability({
        id: editing?.id,
        packageId,
        startDate: draft.startDate,
        endDate: draft.endDate,
        availableSlots: draft.availableSlots,
        priceOverride: draft.priceOverride || undefined,
        status: draft.status,
      });

      if (result.success) {
        success(result.message ?? "Departure saved.");
        setAdding(false);
        setEditing(null);
        router.refresh();
      } else {
        error(result.error);
      }
    });
  }

  const showForm = adding || editing !== null;

  return (
    <div className="space-y-4">
      {departures.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No departures yet. Without one, the booking form asks for a preferred
          date instead of offering a fixed departure.
        </p>
      ) : (
        <ul className="space-y-2">
          {departures.map((departure) => {
            const remaining = departure.availableSlots - departure.bookedSlots;

            return (
              <li
                key={departure.id}
                className="flex flex-wrap items-center gap-3 rounded-md border border-border-subtle bg-ivory px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-charcoal">
                    {formatShortDate(departure.startDate)} –{" "}
                    {formatShortDate(departure.endDate)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {departure.bookedSlots} booked · {remaining} left of{" "}
                    {departure.availableSlots}
                    {departure.priceOverride !== null
                      ? ` · ${currency} ${departure.priceOverride} override`
                      : ""}
                  </p>
                </div>

                <Badge tone={STATUS_TONES[departure.status] ?? "neutral"}>
                  {humanise(departure.status)}
                </Badge>

                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(departure)}
                    className="rounded-full px-3 py-1.5 text-xs font-medium text-emerald transition-colors hover:bg-white"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(departure)}
                    aria-label="Remove departure"
                    className="grid size-8 place-items-center rounded-full text-coral-600 transition-colors hover:bg-white"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {showForm ? (
        <div className="rounded-md border border-emerald/30 bg-white p-4">
          <p className="mb-4 text-sm font-medium text-charcoal">
            {editing ? "Edit departure" : "New departure"}
          </p>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Start date" htmlFor="dep-start" required>
              <Input
                id="dep-start"
                type="date"
                value={draft.startDate}
                onChange={(event) =>
                  setDraft((d) => ({ ...d, startDate: event.target.value }))
                }
              />
            </Field>

            <Field label="End date" htmlFor="dep-end" required>
              <Input
                id="dep-end"
                type="date"
                value={draft.endDate}
                onChange={(event) =>
                  setDraft((d) => ({ ...d, endDate: event.target.value }))
                }
              />
            </Field>

            <Field
              label="Capacity"
              htmlFor="dep-slots"
              required
              hint={
                editing
                  ? `Cannot go below ${editing.bookedSlots} booked.`
                  : undefined
              }
            >
              <Input
                id="dep-slots"
                type="number"
                min={editing?.bookedSlots ?? 0}
                value={draft.availableSlots}
                onChange={(event) =>
                  setDraft((d) => ({ ...d, availableSlots: event.target.value }))
                }
              />
            </Field>

            <Field
              label="Price override"
              htmlFor="dep-price"
              hint="Blank uses the package price."
            >
              <Input
                id="dep-price"
                type="number"
                min="0"
                step="0.01"
                value={draft.priceOverride}
                onChange={(event) =>
                  setDraft((d) => ({ ...d, priceOverride: event.target.value }))
                }
              />
            </Field>

            <Field
              label="Status"
              htmlFor="dep-status"
              hint="Available / limited / sold out follow the counts automatically. Choose Closed to stop sales."
              className="sm:col-span-2"
            >
              <Select
                id="dep-status"
                value={draft.status}
                onChange={(event) =>
                  setDraft((d) => ({ ...d, status: event.target.value }))
                }
              >
                <option value="available">Open</option>
                <option value="closed">Closed</option>
              </Select>
            </Field>
          </div>

          <div className="mt-4 flex gap-2">
            <Button variant="primary" size="sm" onClick={save} disabled={pending}>
              {pending ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              Save departure
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setAdding(false);
                setEditing(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="outline" size="sm" onClick={openAdd}>
          <Plus className="size-3.5" aria-hidden="true" />
          Add a departure
        </Button>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Remove this departure?"
        description={
          deleting && deleting.bookedSlots > 0
            ? `${deleting.bookedSlots} places are booked on this date. It cannot be removed — close it instead.`
            : "The departure will no longer be offered on the booking form."
        }
        destructive
        confirmLabel="Remove departure"
        blockedReason={
          deleting && deleting.bookedSlots > 0
            ? `${deleting.bookedSlots} booking${
                deleting.bookedSlots === 1 ? " is" : "s are"
              } attached to this departure. Removing it would orphan them. Set the status to Closed instead.`
            : null
        }
        onConfirm={() => deleteAvailability(deleting!.id)}
        onSuccess={() => {
          setDeleting(null);
          router.refresh();
        }}
      />
    </div>
  );
}
