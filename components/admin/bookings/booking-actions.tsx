"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  Archive,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Trash2,
  XCircle,
} from "lucide-react";

import {
  addBookingNote,
  archiveBooking,
  deleteBookingPermanently,
  getBookingDeleteBlocker,
  recordPayment,
  restoreBooking,
  updateBookingStatus,
} from "@/actions/bookings";
import { ConfirmDialog } from "@/components/admin/shared/confirm-dialog";
import { useToast } from "@/components/admin/shared/toast";
import { Card, CardHeader } from "@/components/admin/shared/ui";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import type { BookingStatus } from "@/types/database.types";

/**
 * Which transitions are offered from each state.
 *
 * This mirrors `guard_booking_transitions` in the database. The database is
 * authoritative — this exists so the UI does not offer a button that will be
 * refused. Both must be updated together.
 */
const NEXT_STATUSES: Record<BookingStatus, { value: BookingStatus; label: string }[]> = {
  pending: [
    { value: "under_review", label: "Put under review" },
    { value: "confirmed", label: "Confirm booking" },
    { value: "rejected", label: "Reject booking" },
    { value: "cancelled", label: "Cancel booking" },
  ],
  under_review: [
    { value: "confirmed", label: "Confirm booking" },
    { value: "pending", label: "Back to pending" },
    { value: "rejected", label: "Reject booking" },
    { value: "cancelled", label: "Cancel booking" },
  ],
  confirmed: [
    { value: "completed", label: "Mark completed" },
    { value: "cancelled", label: "Cancel booking" },
    { value: "refunded", label: "Mark refunded" },
  ],
  completed: [{ value: "refunded", label: "Mark refunded" }],
  // Restoration routes through under_review and re-reserves capacity first.
  cancelled: [{ value: "under_review", label: "Restore for review" }],
  rejected: [{ value: "under_review", label: "Restore for review" }],
  refunded: [],
};

const NEEDS_REASON = new Set<BookingStatus>(["cancelled", "rejected"]);

interface Props {
  bookingId: string;
  bookingNumber: string;
  status: BookingStatus;
  isArchived: boolean;
  outstanding: number;
  currency: string;
  canManage: boolean;
  canTakePayments: boolean;
  canDelete: boolean;
}

export function BookingActions({
  bookingId,
  bookingNumber,
  status,
  isArchived,
  outstanding,
  currency,
  canManage,
  canTakePayments,
  canDelete,
}: Props) {
  const router = useRouter();
  const { success, error } = useToast();
  const [pending, startTransition] = useTransition();

  const [statusTarget, setStatusTarget] = useState<BookingStatus | null>(null);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [showPayment, setShowPayment] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteBlocker, setDeleteBlocker] = useState<string | null>(null);

  const [payment, setPayment] = useState({
    amount: "",
    method: "bank_transfer",
    reference: "",
    paidAt: new Date().toISOString().slice(0, 10),
    note: "",
  });

  function run(
    action: () => Promise<{ success: boolean; error?: string; message?: string }>,
    onDone?: () => void,
  ) {
    startTransition(async () => {
      const result = await action();
      if (result.success) {
        success(result.message ?? "Saved.");
        onDone?.();
        router.refresh();
      } else {
        error(result.error ?? "Something went wrong.");
      }
    });
  }

  async function openDeleteDialog() {
    // Ask the server why deletion might be blocked before showing the dialog,
    // so the reason is visible instead of arriving as a failure afterwards.
    const result = await getBookingDeleteBlocker(bookingId);
    setDeleteBlocker(result.success ? (result.data?.blocker ?? null) : null);
    setConfirmDelete(true);
  }

  const transitions = NEXT_STATUSES[status] ?? [];

  return (
    <div className="space-y-5">
      {canManage && !isArchived ? (
        <Card>
          <CardHeader
            title="Booking status"
            description="Only valid transitions are offered; the database enforces the same rules."
          />
          <div className="flex flex-wrap gap-2 p-5">
            {transitions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                This booking is in a final state. No further transitions are
                available.
              </p>
            ) : (
              transitions.map((transition) => (
                <Button
                  key={transition.value}
                  variant={
                    transition.value === "confirmed"
                      ? "secondary"
                      : transition.value === "cancelled" ||
                          transition.value === "rejected"
                        ? "coral"
                        : "outline"
                  }
                  size="sm"
                  disabled={pending}
                  onClick={() => {
                    setReason("");
                    setStatusTarget(transition.value);
                  }}
                >
                  {transition.value === "confirmed" ? (
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  ) : transition.value === "cancelled" ||
                    transition.value === "rejected" ? (
                    <XCircle className="size-3.5" aria-hidden="true" />
                  ) : null}
                  {transition.label}
                </Button>
              ))
            )}
          </div>
        </Card>
      ) : null}

      {canTakePayments && !isArchived && outstanding > 0 ? (
        <Card>
          <CardHeader
            title="Record a payment"
            description={`${new Intl.NumberFormat("en-GB", {
              style: "currency",
              currency,
            }).format(outstanding)} outstanding.`}
          />
          <div className="p-5">
            {showPayment ? (
              <div className="space-y-4">
                <Field label="Amount" htmlFor="payment-amount" required>
                  <Input
                    id="payment-amount"
                    type="number"
                    min="0.01"
                    max={outstanding}
                    step="0.01"
                    value={payment.amount}
                    onChange={(event) =>
                      setPayment((p) => ({ ...p, amount: event.target.value }))
                    }
                  />
                </Field>

                <Field label="Method" htmlFor="payment-method" required>
                  <Select
                    id="payment-method"
                    value={payment.method}
                    onChange={(event) =>
                      setPayment((p) => ({ ...p, method: event.target.value }))
                    }
                  >
                    <option value="bank_transfer">Bank transfer</option>
                    <option value="card">Card</option>
                    <option value="cash">Cash</option>
                    <option value="cheque">Cheque</option>
                    <option value="other">Other</option>
                  </Select>
                </Field>

                <Field label="Date received" htmlFor="payment-date" required>
                  <Input
                    id="payment-date"
                    type="date"
                    value={payment.paidAt}
                    onChange={(event) =>
                      setPayment((p) => ({ ...p, paidAt: event.target.value }))
                    }
                  />
                </Field>

                <Field
                  label="Reference"
                  htmlFor="payment-reference"
                  hint="Bank reference or receipt number."
                >
                  <Input
                    id="payment-reference"
                    value={payment.reference}
                    onChange={(event) =>
                      setPayment((p) => ({ ...p, reference: event.target.value }))
                    }
                  />
                </Field>

                <div className="flex gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={pending || !payment.amount}
                    onClick={() =>
                      run(
                        () =>
                          recordPayment({
                            bookingId,
                            amount: payment.amount,
                            method: payment.method,
                            reference: payment.reference || undefined,
                            paidAt: payment.paidAt,
                            note: payment.note || undefined,
                          }),
                        () => {
                          setShowPayment(false);
                          setPayment((p) => ({ ...p, amount: "", reference: "" }));
                        },
                      )
                    }
                  >
                    {pending ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : null}
                    Record payment
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPayment(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPayment(true)}
              >
                Record a manual payment
              </Button>
            )}
          </div>
        </Card>
      ) : null}

      <Card>
        <CardHeader title="Add an internal note" />
        <div className="space-y-3 p-5">
          <Textarea
            value={note}
            rows={4}
            placeholder="Anything the next person handling this booking should know."
            aria-label="Internal note"
            disabled={pending}
            onChange={(event) => setNote(event.target.value)}
          />
          <Button
            variant="primary"
            size="sm"
            disabled={pending || note.trim().length === 0}
            onClick={() =>
              run(
                () => addBookingNote(bookingId, note),
                () => setNote(""),
              )
            }
          >
            Add note
          </Button>
        </div>
      </Card>

      {canManage ? (
        <Card>
          <CardHeader title="Record" />
          <div className="flex flex-wrap gap-2 p-5">
            {!isArchived ? (
              <Button
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() => run(() => archiveBooking(bookingId))}
              >
                <Archive className="size-3.5" aria-hidden="true" />
                Archive
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() => run(() => restoreBooking(bookingId))}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Restore
              </Button>
            )}

            {canDelete && isArchived ? (
              <Button
                variant="coral"
                size="sm"
                disabled={pending}
                onClick={openDeleteDialog}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                Delete permanently
              </Button>
            ) : null}
          </div>
        </Card>
      ) : null}

      {/* -------------------------------------------- status confirmation */}
      <ConfirmDialog
        open={statusTarget !== null}
        onClose={() => setStatusTarget(null)}
        title={`Change ${bookingNumber} to ${statusTarget?.replace(/_/g, " ") ?? ""}?`}
        description={
          statusTarget && NEEDS_REASON.has(statusTarget)
            ? "Reserved places are returned to the departure and the reason is stored on the record."
            : statusTarget === "under_review" &&
                (status === "cancelled" || status === "rejected")
              ? "Places are re-reserved on the departure before the booking re-enters the pipeline. It does not go straight back to confirmed."
              : "This is recorded in the audit trail with your name and the time."
        }
        confirmLabel="Confirm change"
        destructive={statusTarget ? NEEDS_REASON.has(statusTarget) : false}
        // A cancellation without a reason is refused by the server; disable the
        // button rather than letting the admin discover that on submit.
        confirmDisabled={
          statusTarget !== null &&
          NEEDS_REASON.has(statusTarget) &&
          reason.trim().length < 3
        }
        onConfirm={async () => {
          if (!statusTarget) {
            return { success: false as const, error: "No status chosen." };
          }
          return updateBookingStatus({
            id: bookingId,
            status: statusTarget,
            reason: reason || undefined,
          });
        }}
        onSuccess={() => {
          setStatusTarget(null);
          setReason("");
          router.refresh();
        }}
      >
        {statusTarget && NEEDS_REASON.has(statusTarget) ? (
          <Field
            label="Reason"
            htmlFor="cancel-reason"
            required
            hint="Stored on the booking so its history explains itself later."
          >
            <Textarea
              id="cancel-reason"
              value={reason}
              rows={3}
              data-autofocus
              placeholder="e.g. Customer changed plans; departure did not reach minimum numbers."
              onChange={(event) => setReason(event.target.value)}
            />
          </Field>
        ) : null}
      </ConfirmDialog>

      {/* -------------------------------------------- delete confirmation */}
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={`Delete ${bookingNumber} permanently?`}
        description="This removes the booking from the database. It cannot be undone."
        destructive
        confirmPhrase="DELETE"
        confirmLabel="Delete permanently"
        blockedReason={deleteBlocker}
        consequences={[
          "Remove the booking and its traveller records",
          "Remove any documents attached to it",
          "Leave the audit-log entries, which are never deleted",
        ]}
        onConfirm={() =>
          deleteBookingPermanently({ id: bookingId, confirmation: "DELETE" })
        }
        onSuccess={() => router.push("/admin/bookings")}
      />
    </div>
  );
}
