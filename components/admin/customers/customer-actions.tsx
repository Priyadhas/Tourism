"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Archive, Loader2, RotateCcw, ShieldOff, UserX } from "lucide-react";

import {
  addCustomerNote,
  archiveCustomer,
  eraseCustomerData,
  restoreCustomer,
  setCustomerActive,
  updateCustomerProfile,
} from "@/actions/customers";
import { ConfirmDialog } from "@/components/admin/shared/confirm-dialog";
import { useToast } from "@/components/admin/shared/toast";
import { Card, CardHeader } from "@/components/admin/shared/ui";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";

export function CustomerActions({
  customerId,
  email,
  fullName,
  phone,
  country,
  isActive,
  isArchived,
  isAnonymised,
  bookingCount,
  canErase,
}: {
  customerId: string;
  email: string;
  fullName: string;
  phone: string;
  country: string;
  isActive: boolean;
  isArchived: boolean;
  isAnonymised: boolean;
  bookingCount: number;
  canErase: boolean;
}) {
  const router = useRouter();
  const { success, error } = useToast();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState("");
  const [confirmErase, setConfirmErase] = useState(false);
  const [eraseEmail, setEraseEmail] = useState("");
  const [confirmDisable, setConfirmDisable] = useState(false);

  const [draft, setDraft] = useState({ fullName, phone, country });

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

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title="Edit details" />
        <div className="p-5">
          {editing ? (
            <div className="space-y-4">
              <Field label="Full name" htmlFor="cust-name" required>
                <Input
                  id="cust-name"
                  value={draft.fullName}
                  onChange={(event) =>
                    setDraft((d) => ({ ...d, fullName: event.target.value }))
                  }
                />
              </Field>
              <Field label="Phone" htmlFor="cust-phone">
                <Input
                  id="cust-phone"
                  value={draft.phone}
                  onChange={(event) =>
                    setDraft((d) => ({ ...d, phone: event.target.value }))
                  }
                />
              </Field>
              <Field label="Country" htmlFor="cust-country">
                <Input
                  id="cust-country"
                  value={draft.country}
                  onChange={(event) =>
                    setDraft((d) => ({ ...d, country: event.target.value }))
                  }
                />
              </Field>

              <p className="text-xs text-muted-foreground">
                Email changes go through Supabase Auth so the new address can be
                verified — they cannot be made from here.
              </p>

              <div className="flex gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  disabled={pending}
                  onClick={() =>
                    run(
                      () =>
                        updateCustomerProfile({
                          id: customerId,
                          fullName: draft.fullName,
                          phone: draft.phone || undefined,
                          country: draft.country || undefined,
                        }),
                      () => setEditing(false),
                    )
                  }
                >
                  {pending ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  ) : null}
                  Save
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditing(true)}
              disabled={isAnonymised}
            >
              Edit safe fields
            </Button>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title="Account" />
        <div className="flex flex-wrap gap-2 p-5">
          {isActive ? (
            <Button
              variant="outline"
              size="sm"
              disabled={pending || isAnonymised}
              onClick={() => setConfirmDisable(true)}
            >
              <UserX className="size-3.5" aria-hidden="true" />
              Disable account
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={pending || isAnonymised}
              onClick={() =>
                run(() => setCustomerActive({ id: customerId, isActive: true }))
              }
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reactivate
            </Button>
          )}

          {!isArchived ? (
            <Button
              variant="outline"
              size="sm"
              disabled={pending || isAnonymised}
              onClick={() => run(() => archiveCustomer(customerId))}
            >
              <Archive className="size-3.5" aria-hidden="true" />
              Archive
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={pending || isAnonymised}
              onClick={() => run(() => restoreCustomer(customerId))}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Restore
            </Button>
          )}
        </div>
      </Card>

      {canErase && !isAnonymised ? (
        <Card>
          <CardHeader
            title="Data erasure"
            description="For a right-to-be-forgotten request."
          />
          <div className="space-y-3 p-5">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Personal details, passport data and medical notes are removed
              permanently. Booking totals, payment records and audit history are
              kept — statutory retention requires them, and they carry no
              personal data once this has run.
            </p>
            <Button
              variant="coral"
              size="sm"
              disabled={pending}
              onClick={() => {
                setEraseEmail("");
                setConfirmErase(true);
              }}
            >
              <ShieldOff className="size-3.5" aria-hidden="true" />
              Start erasure
            </Button>
          </div>
        </Card>
      ) : null}

      <Card>
        <CardHeader title="Add an internal note" />
        <div className="space-y-3 p-5">
          <Textarea
            value={note}
            rows={4}
            placeholder="Context for whoever speaks to this customer next."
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
                () => addCustomerNote(customerId, note),
                () => setNote(""),
              )
            }
          >
            Add note
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmDisable}
        onClose={() => setConfirmDisable(false)}
        title="Disable this account?"
        description="They will be signed out and unable to sign back in. Their bookings are untouched."
        confirmLabel="Disable account"
        destructive
        onConfirm={() =>
          setCustomerActive({ id: customerId, isActive: false })
        }
        onSuccess={() => {
          setConfirmDisable(false);
          router.refresh();
        }}
      />

      <ConfirmDialog
        open={confirmErase}
        onClose={() => setConfirmErase(false)}
        title="Erase this customer's personal data?"
        description="This cannot be undone. The account is closed and the personal data is gone for good."
        destructive
        confirmLabel="Erase personal data"
        confirmDisabled={eraseEmail.trim().toLowerCase() !== email.toLowerCase()}
        consequences={[
          "Replace the name, email, phone and country with placeholders",
          "Delete all passport numbers, dates of birth and medical notes",
          `Anonymise ${bookingCount} booking${bookingCount === 1 ? "" : "s"} while keeping their financial totals`,
          "Delete their saved trips",
          "Record the erasure in the audit log as proof it was carried out",
        ]}
        onConfirm={() =>
          eraseCustomerData({ id: customerId, confirmEmail: eraseEmail })
        }
        onSuccess={() => {
          setConfirmErase(false);
          router.refresh();
        }}
      >
        <Field
          label="Type the customer's email to confirm"
          htmlFor="erase-email"
          required
          hint={email}
        >
          <Input
            id="erase-email"
            value={eraseEmail}
            autoComplete="off"
            spellCheck={false}
            data-autofocus
            onChange={(event) => setEraseEmail(event.target.value)}
          />
        </Field>
      </ConfirmDialog>
    </div>
  );
}
