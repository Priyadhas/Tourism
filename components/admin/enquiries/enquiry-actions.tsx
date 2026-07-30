"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Archive, Ban, Loader2, RotateCcw, Trash2, UserPlus } from "lucide-react";

import {
  archiveEnquiry,
  assignEnquiry,
  addEnquiryNote,
  deleteEnquiryPermanently,
  restoreEnquiry,
  updateEnquiryStatus,
} from "@/actions/enquiries";
import { ConfirmDialog } from "@/components/admin/shared/confirm-dialog";
import { useToast } from "@/components/admin/shared/toast";
import { Card, CardHeader } from "@/components/admin/shared/ui";
import { Button } from "@/components/ui/button";
import { Field, Select, Textarea } from "@/components/ui/field";

const STATUSES = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "qualified", label: "Qualified" },
  { value: "proposal_sent", label: "Proposal sent" },
  { value: "converted", label: "Converted" },
  { value: "closed", label: "Closed" },
];

interface Props {
  enquiryId: string;
  status: string;
  assignedTo: string | null;
  isArchived: boolean;
  canManage: boolean;
  canAssign: boolean;
  canDelete: boolean;
  staff: { id: string; full_name: string | null; email: string | null }[];
}

export function EnquiryActions({
  enquiryId,
  status,
  assignedTo,
  isArchived,
  canManage,
  canAssign,
  canDelete,
  staff,
}: Props) {
  const router = useRouter();
  const { success, error } = useToast();
  const [pending, startTransition] = useTransition();
  const [note, setNote] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmSpam, setConfirmSpam] = useState(false);

  function run(action: () => Promise<{ success: boolean; error?: string; message?: string }>) {
    startTransition(async () => {
      const result = await action();
      if (result.success) {
        success(result.message ?? "Saved.");
        router.refresh();
      } else {
        error(result.error ?? "Something went wrong.");
      }
    });
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title="Actions" />

        <div className="space-y-4 p-5">
          <Field label="Status" htmlFor="enquiry-status">
            <Select
              id="enquiry-status"
              value={status}
              disabled={pending || isArchived}
              onChange={(event) =>
                run(() =>
                  updateEnquiryStatus({
                    id: enquiryId,
                    status: event.target.value,
                  }),
                )
              }
            >
              {STATUSES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>

          {canAssign ? (
            <Field label="Assigned to" htmlFor="enquiry-assignee">
              <Select
                id="enquiry-assignee"
                value={assignedTo ?? ""}
                disabled={pending || isArchived}
                onChange={(event) =>
                  run(() =>
                    assignEnquiry({
                      id: enquiryId,
                      assignedTo: event.target.value,
                    }),
                  )
                }
              >
                <option value="">Unassigned</option>
                {staff.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.full_name ?? member.email}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}

          <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-4">
            {canManage && !isArchived ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={() => setConfirmSpam(true)}
                >
                  <Ban className="size-3.5" aria-hidden="true" />
                  Mark as spam
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={() => run(() => archiveEnquiry(enquiryId))}
                >
                  <Archive className="size-3.5" aria-hidden="true" />
                  Archive
                </Button>
              </>
            ) : null}

            {canManage && isArchived ? (
              <Button
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() => run(() => restoreEnquiry(enquiryId))}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Restore
              </Button>
            ) : null}

            {canDelete && isArchived ? (
              <Button
                variant="coral"
                size="sm"
                disabled={pending}
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                Delete permanently
              </Button>
            ) : null}

            {pending ? (
              <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                Working…
              </span>
            ) : null}
          </div>

          {canManage && !isArchived && status !== "converted" ? (
            <div className="border-t border-border-subtle pt-4">
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  router.push(`/admin/bookings/new?enquiry=${enquiryId}`)
                }
              >
                <UserPlus className="size-3.5" aria-hidden="true" />
                Convert to booking
              </Button>
              <p className="mt-2 text-xs text-muted-foreground">
                The enquiry is marked converted only once the booking is
                successfully created.
              </p>
            </div>
          ) : null}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Add an internal note"
          description="Visible to staff only — never shown to the customer."
        />
        <div className="space-y-3 p-5">
          <Textarea
            value={note}
            rows={4}
            placeholder="What happened, what was agreed, what comes next…"
            aria-label="Internal note"
            disabled={pending}
            onChange={(event) => setNote(event.target.value)}
          />
          <Button
            variant="primary"
            size="sm"
            disabled={pending || note.trim().length === 0}
            onClick={() =>
              run(async () => {
                const result = await addEnquiryNote({
                  entityId: enquiryId,
                  note,
                  isPrivate: true,
                });
                if (result.success) setNote("");
                return result;
              })
            }
          >
            Add note
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmSpam}
        onClose={() => setConfirmSpam(false)}
        title="Mark this enquiry as spam?"
        description="It will be moved out of the active pipeline. Nothing is deleted."
        confirmLabel="Mark as spam"
        onConfirm={() => updateEnquiryStatus({ id: enquiryId, status: "spam" })}
        onSuccess={() => router.refresh()}
      />

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete this enquiry permanently?"
        description="This removes the record from the database. It cannot be undone."
        destructive
        confirmPhrase="DELETE"
        confirmLabel="Delete permanently"
        consequences={[
          "Remove the enquiry and its message from the database",
          "Remove any internal notes attached to it",
          "Leave the audit-log entries, which are never deleted",
        ]}
        onConfirm={() =>
          deleteEnquiryPermanently({ id: enquiryId, confirmation: "DELETE" })
        }
        onSuccess={() => router.push("/admin/enquiries")}
      />
    </div>
  );
}
