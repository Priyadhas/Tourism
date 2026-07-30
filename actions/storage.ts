"use server";

import { revalidatePath } from "next/cache";

import { authoriseAdmin, authoriseStaff, getSessionUser } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { toSafeError } from "@/lib/utils/errors";
import { fail, ok, type ActionResult } from "@/lib/utils/result";
import {
  BUCKET_RULES,
  buildStoragePath,
  publicUrl,
  SIGNED_URL_TTL_SECONDS,
  validateFile,
  type BucketName,
} from "@/lib/storage/paths";

export interface UploadedFile {
  path: string;
  url: string;
  bucket: BucketName;
}

/**
 * Upload an image to a public bucket.
 *
 * Validation happens three times, deliberately: here (friendly message), on the
 * bucket (`allowed_mime_types` / `file_size_limit`), and in the storage policy
 * (`storage_prefix_is_uuid`). Only the last two are security boundaries — this
 * one exists so the admin gets a sentence instead of a 400.
 */
export async function uploadImage(
  formData: FormData,
): Promise<ActionResult<UploadedFile>> {
  const auth = await authoriseStaff();
  if (!auth.ok) return fail(auth.error);

  const file = formData.get("file");
  const bucket = String(formData.get("bucket") ?? "") as BucketName;
  const entityId = String(formData.get("entityId") ?? "");

  if (!(file instanceof File)) {
    return fail("No file was received.");
  }

  if (!(bucket in BUCKET_RULES)) {
    return fail("Unknown upload target.");
  }

  if (bucket === "booking-documents") {
    return fail("Use uploadBookingDocument for private documents.");
  }

  const validation = validateFile(bucket, {
    name: file.name,
    size: file.size,
    type: file.type,
  });

  if (!validation.ok) return fail(validation.error ?? "That file was rejected.");

  let path: string;
  try {
    // Throws on a non-UUID entity id, which is what blocks a crafted path.
    path = buildStoragePath({ entityId, originalName: file.name, bucket });
  } catch {
    return fail("That upload target is not valid.");
  }

  const supabase = await createClient();

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type,
    cacheControl: "31536000",
    upsert: false,
  });

  if (error) return fail(toSafeError("storage.upload", error));

  return ok({
    path,
    url: publicUrl(env.NEXT_PUBLIC_SUPABASE_URL, bucket, path),
    bucket,
  });
}

/**
 * Remove an uploaded object.
 *
 * Used both for deliberate deletion and for cleanup when a draft record fails
 * to save — an orphaned image in a bucket is a slow leak nobody notices.
 */
export async function deleteUpload(
  bucket: BucketName,
  path: string,
): Promise<ActionResult> {
  const auth = await authoriseStaff();
  if (!auth.ok) return fail(auth.error);

  if (!(bucket in BUCKET_RULES)) return fail("Unknown storage bucket.");

  // A path must stay inside its prefix; `..` never reaches the API.
  if (path.includes("..") || path.startsWith("/")) {
    return fail("That file path is not valid.");
  }

  const supabase = await createClient();

  const { error } = await supabase.storage.from(bucket).remove([path]);

  if (error) return fail(toSafeError("storage.delete", error));

  return ok(undefined, "File removed.");
}

/** Best-effort cleanup after a failed create. Never surfaces its own errors. */
export async function cleanupUploads(
  bucket: BucketName,
  paths: string[],
): Promise<void> {
  if (paths.length === 0) return;

  try {
    const auth = await authoriseStaff();
    if (!auth.ok) return;

    const supabase = await createClient();
    await supabase.storage
      .from(bucket)
      .remove(paths.filter((path) => !path.includes("..")));
  } catch (error) {
    console.error("[storage.cleanup]", error);
  }
}

/**
 * Upload a private booking document.
 *
 * The bucket is not public and the storage policy limits reads to the owning
 * customer plus staff, so the object is never reachable by URL guessing.
 */
export async function uploadBookingDocument(
  formData: FormData,
): Promise<ActionResult<{ path: string }>> {
  const user = await getSessionUser();
  if (!user) return fail("Please sign in to upload documents.");

  const file = formData.get("file");
  const bookingId = String(formData.get("bookingId") ?? "");

  if (!(file instanceof File)) return fail("No file was received.");

  const validation = validateFile("booking-documents", {
    name: file.name,
    size: file.size,
    type: file.type,
  });

  if (!validation.ok) return fail(validation.error ?? "That file was rejected.");

  const supabase = await createClient();

  // RLS on `bookings` means a customer only sees their own; a staff member sees
  // all. Either way, an unrelated customer's booking id returns nothing here.
  const { data: booking } = await supabase
    .from("bookings")
    .select("id")
    .eq("id", bookingId)
    .maybeSingle();

  if (!booking) return fail("We could not find that booking.");

  let path: string;
  try {
    path = buildStoragePath({
      entityId: bookingId,
      originalName: file.name,
      bucket: "booking-documents",
    });
  } catch {
    return fail("That upload target is not valid.");
  }

  const { error } = await supabase.storage
    .from("booking-documents")
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) return fail(toSafeError("storage.bookingDocument", error));

  revalidatePath(`/admin/bookings/${bookingId}`);

  return ok({ path }, "Document uploaded.");
}

/**
 * Short-lived signed URL for a private document.
 *
 * Five minutes, generated on demand. A long-lived or permanent link would
 * outlive the session that was allowed to see it — and would end up pasted into
 * an email thread.
 */
export async function getBookingDocumentUrl(
  path: string,
): Promise<ActionResult<{ url: string }>> {
  const user = await getSessionUser();
  if (!user) return fail("Please sign in to view documents.");

  if (path.includes("..") || path.startsWith("/")) {
    return fail("That file path is not valid.");
  }

  const supabase = await createClient();

  const { data, error } = await supabase.storage
    .from("booking-documents")
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);

  if (error || !data) {
    return fail(toSafeError("storage.signedUrl", error));
  }

  return ok({ url: data.signedUrl });
}

/** List the documents attached to a booking. Staff and above. */
export async function listBookingDocuments(
  bookingId: string,
): Promise<ActionResult<{ name: string; path: string; size: number; createdAt: string }[]>> {
  const auth = await authoriseStaff();
  if (!auth.ok) return fail(auth.error);

  const supabase = await createClient();

  const { data, error } = await supabase.storage
    .from("booking-documents")
    .list(bookingId, { limit: 100, sortBy: { column: "created_at", order: "desc" } });

  if (error) return fail(toSafeError("storage.list", error));

  return ok(
    (data ?? []).map((item) => ({
      name: item.name,
      path: `${bookingId}/${item.name}`,
      size: item.metadata?.size ?? 0,
      createdAt: item.created_at ?? "",
    })),
  );
}

export async function deleteBookingDocument(
  path: string,
): Promise<ActionResult> {
  const auth = await authoriseAdmin();
  if (!auth.ok) return fail(auth.error);

  if (path.includes("..") || path.startsWith("/")) {
    return fail("That file path is not valid.");
  }

  const supabase = await createClient();

  const { error } = await supabase.storage
    .from("booking-documents")
    .remove([path]);

  if (error) return fail(toSafeError("storage.deleteDocument", error));

  const bookingId = path.split("/")[0];
  if (bookingId) revalidatePath(`/admin/bookings/${bookingId}`);

  return ok(undefined, "Document removed.");
}
