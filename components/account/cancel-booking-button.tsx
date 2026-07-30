"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";

import { cancelOwnBooking } from "@/actions/bookings";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/field";

/**
 * Customer-side cancellation.
 *
 * Eligibility is decided by the server — the `bookings_update_own_cancel`
 * policy limits which rows, and `guard_customer_booking_columns` limits which
 * columns. This button is only shown when the same conditions hold, so the two
 * agree; if they ever disagree, the server wins and says so.
 */
export function CancelBookingButton({
  bookingId,
  bookingNumber,
}: {
  bookingId: string;
  bookingNumber: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function confirm() {
    setError(null);

    startTransition(async () => {
      const result = await cancelOwnBooking({ id: bookingId, reason });

      if (result.success) {
        setOpen(false);
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm font-medium text-coral-600 underline underline-offset-4"
      >
        Cancel this booking
      </button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Cancel ${bookingNumber}?`}
        description="Your places are released back to the departure. This cannot be undone from here — you would need to talk to us to rebook."
      >
        <div className="space-y-5">
          <Field
            label="Why are you cancelling?"
            htmlFor="cancel-reason"
            hint="Optional, but it helps us improve."
          >
            <Textarea
              id="cancel-reason"
              rows={3}
              value={reason}
              data-autofocus
              onChange={(event) => setReason(event.target.value)}
            />
          </Field>

          {error ? (
            <p
              role="alert"
              className="rounded-md border border-coral-600/30 bg-coral-100/60 px-4 py-3 text-sm font-medium text-coral-600"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Keep my booking
            </Button>
            <Button variant="coral" onClick={confirm} disabled={pending}>
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Cancelling…
                </>
              ) : (
                "Cancel booking"
              )}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
