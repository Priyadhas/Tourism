"use client";

import { useId, useState, useTransition, type ReactNode } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";

import { useToast } from "@/components/admin/shared/toast";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/field";
import type { ActionResult } from "@/lib/utils/result";

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  /** Rendered above the confirm control — list what will be affected. */
  consequences?: string[];
  confirmLabel?: string;
  /** When set, the phrase must be typed exactly before confirming. */
  confirmPhrase?: string;
  /** Populated by the caller when the server says deletion is blocked. */
  blockedReason?: string | null;
  destructive?: boolean;
  /** Extra fields the action needs — e.g. a cancellation reason. */
  children?: ReactNode;
  /** Blocks confirmation until the caller's own fields are valid. */
  confirmDisabled?: boolean;
  onConfirm: () => Promise<ActionResult<unknown>>;
  onSuccess?: () => void;
}

/**
 * Destructive-action confirmation.
 *
 * For permanent deletion the caller passes `confirmPhrase="DELETE"`, which
 * gates the button. The same phrase is re-validated on the server — a disabled
 * button is a courtesy, not a control.
 */
export function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  consequences,
  confirmLabel = "Confirm",
  confirmPhrase,
  blockedReason,
  destructive = false,
  children,
  confirmDisabled = false,
  onConfirm,
  onSuccess,
}: ConfirmDialogProps) {
  const id = useId();
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { success, error: toastError } = useToast();

  // Reset when the dialog reopens so a previous attempt does not leak through.
  // Adjusting state during render on a prop change is the pattern React
  // recommends over an effect — it avoids a second render pass showing the
  // stale value first.
  const [wasOpen, setWasOpen] = useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setTyped("");
      setError(null);
    }
  }

  const phraseSatisfied = !confirmPhrase || typed === confirmPhrase;
  const blocked = Boolean(blockedReason);

  function handleConfirm() {
    setError(null);

    startTransition(async () => {
      const result = await onConfirm();

      if (result.success) {
        success(result.message ?? "Done.");
        onSuccess?.();
        onClose();
        return;
      }

      // Shown in the dialog rather than as a toast: the user is looking here,
      // and the dialog stays open so they can act on it.
      setError(result.error);
      toastError(result.error);
    });
  }

  return (
    <Dialog open={open} onClose={onClose} title={title} description={description}>
      <div className="space-y-5">
        {blocked ? (
          <div
            role="alert"
            className="flex gap-3 rounded-md border border-[#e0b96a] bg-[#fbf3e2] px-4 py-3"
          >
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0 text-[#8a5a12]"
              aria-hidden="true"
            />
            <div className="text-sm leading-relaxed text-[#6b4a12]">
              <p className="font-medium">This cannot be deleted permanently</p>
              <p className="mt-1">{blockedReason}</p>
            </div>
          </div>
        ) : null}

        {consequences && consequences.length > 0 && !blocked ? (
          <div className="rounded-md border border-border-subtle bg-ivory px-4 py-3">
            <p className="text-[0.8125rem] font-medium text-charcoal">
              This will also:
            </p>
            <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
              {consequences.map((item) => (
                <li key={item} className="flex gap-2">
                  <span aria-hidden="true" className="text-olive">
                    •
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {children && !blocked ? <div className="space-y-4">{children}</div> : null}

        {confirmPhrase && !blocked ? (
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`${id}-phrase`}
              className="text-[0.8125rem] font-medium text-charcoal"
            >
              Type <span className="font-mono font-semibold">{confirmPhrase}</span>{" "}
              to confirm
            </label>
            <Input
              id={`${id}-phrase`}
              value={typed}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setTyped(event.target.value)}
              aria-invalid={typed.length > 0 && !phraseSatisfied}
            />
          </div>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="rounded-md border border-coral-600/30 bg-coral-100/60 px-4 py-3 text-sm font-medium text-coral-600"
          >
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button
            variant={destructive ? "coral" : "primary"}
            onClick={handleConfirm}
            disabled={pending || !phraseSatisfied || blocked || confirmDisabled}
          >
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Working…
              </>
            ) : (
              confirmLabel
            )}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
