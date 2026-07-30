"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { MoreHorizontal } from "lucide-react";

import {
  archivePackage,
  deletePackagePermanently,
  getPackageDeleteBlocker,
  restorePackage,
  setPackagePublished,
} from "@/actions/packages";
import { ConfirmDialog } from "@/components/admin/shared/confirm-dialog";
import { useToast } from "@/components/admin/shared/toast";
import { cn } from "@/lib/utils";

/**
 * Row-level actions menu.
 *
 * Permanent deletion asks the server for its blocker *before* opening the
 * dialog, so the admin is told why it is refused rather than discovering it on
 * submit.
 */
export function PackageRowActions({
  packageId,
  title,
  isActive,
  isArchived,
  canDelete,
}: {
  packageId: string;
  title: string;
  isActive: boolean;
  isArchived: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const { success, error } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [blocker, setBlocker] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function run(action: () => Promise<{ success: boolean; error?: string; message?: string }>) {
    setOpen(false);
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

  async function openDelete() {
    setOpen(false);
    const result = await getPackageDeleteBlocker(packageId);
    setBlocker(result.success ? (result.data?.blocker ?? null) : null);
    setConfirmDelete(true);
  }

  const itemClass =
    "block w-full px-4 py-2.5 text-left text-sm text-charcoal transition-colors hover:bg-ivory disabled:opacity-50";

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Actions for ${title}`}
        disabled={pending}
        className="grid size-9 place-items-center rounded-full text-olive transition-colors hover:bg-ivory hover:text-charcoal disabled:opacity-50"
      >
        <MoreHorizontal className="size-4" aria-hidden="true" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute top-full right-0 z-30 mt-1 w-56 overflow-hidden rounded-md border border-border-subtle bg-white shadow-lifted"
        >
          <a href={`/admin/packages/${packageId}/edit`} role="menuitem" className={itemClass}>
            Edit package
          </a>

          {!isArchived ? (
            <>
              <button
                type="button"
                role="menuitem"
                className={itemClass}
                onClick={() => run(() => setPackagePublished(packageId, !isActive))}
              >
                {isActive ? "Unpublish" : "Publish"}
              </button>
              <button
                type="button"
                role="menuitem"
                className={cn(itemClass, "border-t border-border-subtle")}
                onClick={() => run(() => archivePackage(packageId))}
              >
                Archive
              </button>
            </>
          ) : (
            <button
              type="button"
              role="menuitem"
              className={itemClass}
              onClick={() => run(() => restorePackage(packageId))}
            >
              Restore
            </button>
          )}

          {canDelete && isArchived ? (
            <button
              type="button"
              role="menuitem"
              className={cn(
                itemClass,
                "border-t border-border-subtle text-coral-600 hover:bg-coral-100/60",
              )}
              onClick={openDelete}
            >
              Delete permanently
            </button>
          ) : null}
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={`Delete "${title}" permanently?`}
        description="This removes the package from the database. It cannot be undone."
        destructive
        confirmPhrase="DELETE"
        confirmLabel="Delete permanently"
        blockedReason={blocker}
        consequences={[
          "Remove the package, its itinerary and its departure dates",
          "Remove its images from storage",
          "Leave the audit-log entries, which are never deleted",
        ]}
        onConfirm={() =>
          deletePackagePermanently({ id: packageId, confirmation: "DELETE" })
        }
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
