"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { Download, FileText, Loader2, Trash2, Upload } from "lucide-react";

import {
  deleteBookingDocument,
  getBookingDocumentUrl,
  listBookingDocuments,
  uploadBookingDocument,
} from "@/actions/storage";
import { useToast } from "@/components/admin/shared/toast";
import { BUCKET_RULES, validateFile } from "@/lib/storage/paths";
import { formatShortDate } from "@/lib/utils";

interface DocumentRow {
  name: string;
  path: string;
  size: number;
  createdAt: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * Private booking documents.
 *
 * Files live in a non-public bucket. Nothing here holds a durable URL — a
 * signed link is minted at the moment someone clicks, expires in five minutes,
 * and is opened rather than rendered into the DOM.
 */
export function BookingDocuments({
  bookingId,
  canDelete,
}: {
  bookingId: string;
  canDelete: boolean;
}) {
  const { success, error } = useToast();
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();

  const load = useCallback(async () => {
    const result = await listBookingDocuments(bookingId);
    if (result.success) setDocuments(result.data ?? []);
    setLoading(false);
  }, [bookingId]);

  useEffect(() => {
    // The loading flag starts true, so this effect only has to resolve it —
    // there is no synchronous setState in the body to cascade a render.
    let cancelled = false;

    void (async () => {
      const result = await listBookingDocuments(bookingId);
      if (cancelled) return;
      if (result.success) setDocuments(result.data ?? []);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [bookingId]);

  async function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    // Checked here for a fast, specific message; the bucket and the storage
    // policy check the same things again server-side.
    const validation = validateFile("booking-documents", {
      name: file.name,
      size: file.size,
      type: file.type,
    });

    if (!validation.ok) {
      error(validation.error ?? "That file was rejected.");
      event.target.value = "";
      return;
    }

    setUploading(true);

    const formData = new FormData();
    formData.set("file", file);
    formData.set("bookingId", bookingId);

    const result = await uploadBookingDocument(formData);

    setUploading(false);
    event.target.value = "";

    if (result.success) {
      success(result.message ?? "Document uploaded.");
      await load();
    } else {
      error(result.error);
    }
  }

  async function handleOpen(path: string) {
    const result = await getBookingDocumentUrl(path);

    if (result.success && result.data) {
      window.open(result.data.url, "_blank", "noopener,noreferrer");
    } else {
      error(result.success ? "Could not open that document." : result.error);
    }
  }

  function handleDelete(path: string) {
    startTransition(async () => {
      const result = await deleteBookingDocument(path);
      if (result.success) {
        success(result.message ?? "Removed.");
        await load();
      } else {
        error(result.error);
      }
    });
  }

  const rules = BUCKET_RULES["booking-documents"];

  return (
    <div className="space-y-4">
      {loading ? (
        <div className="space-y-2" role="status" aria-label="Loading documents">
          <div className="skeleton h-12 rounded-md" aria-hidden="true" />
          <div className="skeleton h-12 rounded-md" aria-hidden="true" />
        </div>
      ) : documents.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No documents attached yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {documents.map((document) => (
            <li
              key={document.path}
              className="flex items-center gap-3 rounded-md border border-border-subtle bg-ivory px-4 py-3"
            >
              <FileText className="size-4 shrink-0 text-olive" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-charcoal">{document.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatBytes(document.size)}
                  {document.createdAt
                    ? ` · ${formatShortDate(document.createdAt.slice(0, 10))}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleOpen(document.path)}
                className="grid size-9 shrink-0 place-items-center rounded-full text-emerald transition-colors hover:bg-white"
                aria-label={`Open ${document.name}`}
              >
                <Download className="size-4" aria-hidden="true" />
              </button>
              {canDelete ? (
                <button
                  type="button"
                  onClick={() => handleDelete(document.path)}
                  disabled={pending}
                  className="grid size-9 shrink-0 place-items-center rounded-full text-coral-600 transition-colors hover:bg-white disabled:opacity-50"
                  aria-label={`Delete ${document.name}`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <div>
        <label className="inline-flex cursor-pointer">
          <input
            type="file"
            className="sr-only"
            accept={rules.mimeTypes.join(",")}
            disabled={uploading}
            onChange={handleUpload}
          />
          <span className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border-subtle bg-white px-4 text-sm font-medium text-charcoal transition-colors hover:border-emerald hover:text-emerald">
            {uploading ? (
              <>
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                Uploading…
              </>
            ) : (
              <>
                <Upload className="size-3.5" aria-hidden="true" />
                Upload a document
              </>
            )}
          </span>
        </label>
        <p className="mt-2 text-xs text-muted-foreground">
          {rules.extensions.join(", ").toUpperCase()} up to{" "}
          {Math.round(rules.maxBytes / 1024 / 1024)}MB.
        </p>
      </div>
    </div>
  );
}
