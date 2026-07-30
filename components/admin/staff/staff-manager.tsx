"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertCircle, Loader2, UserPlus } from "lucide-react";

import { inviteStaff, revokeStaffAccess, updateUserRole } from "@/actions/staff";
import { ConfirmDialog } from "@/components/admin/shared/confirm-dialog";
import { useToast } from "@/components/admin/shared/toast";
import { Badge, Card, CardHeader } from "@/components/admin/shared/ui";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { ROLE_LABELS } from "@/lib/permissions";
import { formatShortDate } from "@/lib/utils";
import type { AppRole } from "@/types/database.types";

interface StaffMember {
  id: string;
  full_name: string | null;
  email: string | null;
  role: AppRole;
  is_active: boolean;
  created_at: string;
  deleted_at: string | null;
}

const ROLE_TONES: Record<AppRole, "danger" | "info" | "muted" | "neutral"> = {
  super_admin: "danger",
  admin: "info",
  staff: "neutral",
  customer: "muted",
};

const ROLE_DESCRIPTIONS: Record<string, string> = {
  super_admin:
    "Everything, including roles, permanent deletion and protected settings.",
  admin:
    "Manages packages, destinations, enquiries, bookings and customers. Cannot change roles or delete permanently.",
  staff:
    "Views operational data and updates enquiry and booking statuses. Cannot see or change money.",
};

export function StaffManager({
  currentUserId,
  staff,
  canInvite,
}: {
  currentUserId: string;
  staff: StaffMember[];
  canInvite: boolean;
}) {
  const router = useRouter();
  const { success, error } = useToast();
  const [pending, startTransition] = useTransition();
  const [inviting, setInviting] = useState(false);
  const [revoking, setRevoking] = useState<StaffMember | null>(null);
  const [draft, setDraft] = useState({ email: "", fullName: "", role: "staff" });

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

  const activeSuperAdmins = staff.filter(
    (member) => member.role === "super_admin" && member.is_active && !member.deleted_at,
  ).length;

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title={`${staff.length} staff-side account${staff.length === 1 ? "" : "s"}`}
          action={
            !inviting && canInvite ? (
              <Button variant="primary" size="sm" onClick={() => setInviting(true)}>
                <UserPlus className="size-3.5" aria-hidden="true" />
                Invite someone
              </Button>
            ) : undefined
          }
        />

        {!canInvite ? (
          <div className="flex gap-3 border-b border-border-subtle bg-[#fbf3e2] px-5 py-3">
            <AlertCircle
              className="mt-0.5 size-4 shrink-0 text-[#8a5a12]"
              aria-hidden="true"
            />
            <p className="text-sm text-[#6b4a12]">
              Invitations need <code>SUPABASE_SERVICE_ROLE_KEY</code> in the
              environment. Roles for existing accounts can still be changed below.
            </p>
          </div>
        ) : null}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] border-collapse text-left">
            <caption className="sr-only">Staff accounts</caption>
            <thead>
              <tr className="border-b border-border-subtle bg-ivory text-[0.75rem] tracking-wide text-muted-foreground uppercase">
                <th scope="col" className="px-5 py-3 font-medium">Person</th>
                <th scope="col" className="px-5 py-3 font-medium">Role</th>
                <th scope="col" className="px-5 py-3 font-medium">Status</th>
                <th scope="col" className="px-5 py-3 font-medium">Added</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {staff.map((member) => {
                const isSelf = member.id === currentUserId;
                // Removing the last super admin would lock role management out
                // of the dashboard entirely.
                const isLastSuperAdmin =
                  member.role === "super_admin" && activeSuperAdmins <= 1;

                return (
                  <tr key={member.id} className="hover:bg-ivory/50">
                    <td className="max-w-64 px-5 py-3.5">
                      <span className="block truncate text-sm font-medium text-charcoal">
                        {member.full_name ?? "Unnamed"}
                        {isSelf ? (
                          <span className="ml-2 text-xs font-normal text-muted-foreground">
                            (you)
                          </span>
                        ) : null}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {member.email}
                      </span>
                    </td>

                    <td className="px-5 py-3.5">
                      {isSelf ? (
                        <Badge tone={ROLE_TONES[member.role]}>
                          {ROLE_LABELS[member.role]}
                        </Badge>
                      ) : (
                        <Select
                          value={member.role}
                          disabled={pending}
                          aria-label={`Role for ${member.full_name ?? member.email}`}
                          className="min-w-36 py-2 text-sm"
                          onChange={(event) =>
                            run(() =>
                              updateUserRole({
                                userId: member.id,
                                role: event.target.value,
                              }),
                            )
                          }
                        >
                          <option value="super_admin">Super admin</option>
                          <option value="admin">Admin</option>
                          <option value="staff">Staff</option>
                          <option value="customer">Customer (no access)</option>
                        </Select>
                      )}
                    </td>

                    <td className="px-5 py-3.5">
                      <Badge tone={member.is_active ? "success" : "warning"}>
                        {member.is_active ? "Active" : "Disabled"}
                      </Badge>
                    </td>

                    <td className="px-5 py-3.5 text-sm whitespace-nowrap text-muted-foreground">
                      {formatShortDate(member.created_at.slice(0, 10))}
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      {!isSelf && !isLastSuperAdmin ? (
                        <button
                          type="button"
                          onClick={() => setRevoking(member)}
                          disabled={pending}
                          className="text-sm font-medium text-coral-600 underline underline-offset-4 disabled:opacity-50"
                        >
                          Revoke access
                        </button>
                      ) : (
                        <span className="text-xs text-olive">
                          {isSelf ? "—" : "Last super admin"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {inviting ? (
        <Card>
          <CardHeader
            title="Invite a colleague"
            description="They receive an email to set their own password. No password passes through this dashboard."
          />
          <div className="grid gap-5 p-5 sm:grid-cols-2">
            <Field label="Full name" htmlFor="invite-name" required>
              <Input
                id="invite-name"
                value={draft.fullName}
                onChange={(event) =>
                  setDraft((d) => ({ ...d, fullName: event.target.value }))
                }
              />
            </Field>

            <Field label="Email" htmlFor="invite-email" required>
              <Input
                id="invite-email"
                type="email"
                value={draft.email}
                onChange={(event) =>
                  setDraft((d) => ({ ...d, email: event.target.value }))
                }
              />
            </Field>

            <Field
              label="Role"
              htmlFor="invite-role"
              required
              hint={ROLE_DESCRIPTIONS[draft.role]}
              className="sm:col-span-2"
            >
              <Select
                id="invite-role"
                value={draft.role}
                onChange={(event) =>
                  setDraft((d) => ({ ...d, role: event.target.value }))
                }
              >
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
                <option value="super_admin">Super admin</option>
              </Select>
            </Field>
          </div>

          <div className="flex gap-2 border-t border-border-subtle px-5 py-4">
            <Button
              variant="primary"
              size="sm"
              disabled={pending || !draft.email || !draft.fullName}
              onClick={() =>
                run(
                  () => inviteStaff(draft),
                  () => {
                    setInviting(false);
                    setDraft({ email: "", fullName: "", role: "staff" });
                  },
                )
              }
            >
              {pending ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              Send invitation
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setInviting(false)}>
              Cancel
            </Button>
          </div>
        </Card>
      ) : null}

      <ConfirmDialog
        open={revoking !== null}
        onClose={() => setRevoking(null)}
        title={`Revoke access for ${revoking?.full_name ?? revoking?.email}?`}
        description="Their account becomes a disabled customer account. Nothing they created is deleted."
        destructive
        confirmLabel="Revoke access"
        consequences={[
          "Remove all dashboard access immediately",
          "Keep their name on the enquiries and bookings they handled",
          "Keep their entries in the audit log",
        ]}
        onConfirm={() => revokeStaffAccess(revoking!.id)}
        onSuccess={() => {
          setRevoking(null);
          router.refresh();
        }}
      />
    </div>
  );
}
