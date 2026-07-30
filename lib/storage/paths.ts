/**
 * Storage path and file validation.
 *
 * The original filename is never used. It is attacker-controlled: it can carry
 * `../`, a null byte, a second extension (`invoice.pdf.html`), or 4KB of
 * Unicode. We keep only a slug of the stem for readability and generate the
 * rest.
 */

export const BUCKETS = {
  packageImages: "package-images",
  destinationImages: "destination-images",
  profileImages: "profile-images",
  bookingDocuments: "booking-documents",
} as const;

export type BucketName = (typeof BUCKETS)[keyof typeof BUCKETS];

interface BucketRules {
  maxBytes: number;
  mimeTypes: string[];
  extensions: string[];
  isPublic: boolean;
}

/** Mirrors the limits declared on the buckets themselves in migration 006. */
export const BUCKET_RULES: Record<BucketName, BucketRules> = {
  "package-images": {
    maxBytes: 5 * 1024 * 1024,
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    extensions: ["jpg", "jpeg", "png", "webp", "avif"],
    isPublic: true,
  },
  "destination-images": {
    maxBytes: 5 * 1024 * 1024,
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    extensions: ["jpg", "jpeg", "png", "webp", "avif"],
    isPublic: true,
  },
  "profile-images": {
    maxBytes: 2 * 1024 * 1024,
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    extensions: ["jpg", "jpeg", "png", "webp", "avif"],
    isPublic: true,
  },
  "booking-documents": {
    maxBytes: 10 * 1024 * 1024,
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
    extensions: ["jpg", "jpeg", "png", "webp", "pdf"],
    isPublic: false,
  },
};

/** Combining diacritical marks, stripped after NFD normalisation. */
const COMBINING_MARKS = new RegExp("[\\u0300-\\u036f]", "g");

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface FileValidationResult {
  ok: boolean;
  error?: string;
}

/**
 * Validate a file against its bucket's rules.
 *
 * MIME type and extension are checked independently and must agree — a PDF
 * renamed to .jpg fails, and so does a .php declared as image/jpeg.
 */
export function validateFile(
  bucket: BucketName,
  file: { name: string; size: number; type: string },
): FileValidationResult {
  const rules = BUCKET_RULES[bucket];

  if (file.size <= 0) {
    return { ok: false, error: "That file appears to be empty." };
  }

  if (file.size > rules.maxBytes) {
    return {
      ok: false,
      error: `Files must be under ${Math.round(rules.maxBytes / 1024 / 1024)}MB.`,
    };
  }

  if (!rules.mimeTypes.includes(file.type)) {
    return {
      ok: false,
      error: `That file type is not allowed here. Accepted: ${rules.extensions.join(", ")}.`,
    };
  }

  const extension = extensionOf(file.name);

  if (!extension || !rules.extensions.includes(extension)) {
    return {
      ok: false,
      error: `That file extension is not allowed. Accepted: ${rules.extensions.join(", ")}.`,
    };
  }

  // The declared type and the extension must describe the same thing.
  if (!mimeMatchesExtension(file.type, extension)) {
    return {
      ok: false,
      error: "That file's type and extension do not match.",
    };
  }

  return { ok: true };
}

function extensionOf(filename: string): string | null {
  const match = /\.([a-zA-Z0-9]{1,8})$/.exec(filename);
  return match ? match[1]!.toLowerCase() : null;
}

const MIME_EXTENSIONS: Record<string, string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "image/avif": ["avif"],
  "application/pdf": ["pdf"],
};

function mimeMatchesExtension(mime: string, extension: string): boolean {
  return (MIME_EXTENSIONS[mime] ?? []).includes(extension);
}

/**
 * Build a storage key.
 *
 * Shape: `{entityId}/{timestamp}-{random}-{slug}.{ext}`
 *
 * The entity id is validated as a UUID, which is what stops `../` or another
 * record's prefix from appearing here — and migration 006 re-checks the same
 * thing in the storage policy, so a forged path is rejected twice.
 */
export function buildStoragePath(options: {
  entityId: string;
  originalName: string;
  bucket: BucketName;
}): string {
  const { entityId, originalName, bucket } = options;

  if (!UUID_PATTERN.test(entityId)) {
    throw new Error("Invalid upload target.");
  }

  const extension = extensionOf(originalName);
  const rules = BUCKET_RULES[bucket];

  if (!extension || !rules.extensions.includes(extension)) {
    throw new Error("That file extension is not allowed.");
  }

  const stem = originalName
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);

  const unique = `${Date.now().toString(36)}-${randomToken(8)}`;
  const name = stem ? `${unique}-${stem}` : unique;

  return `${entityId}/${name}.${extension}`;
}

function randomToken(length: number): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  const values = new Uint8Array(length);
  crypto.getRandomValues(values);
  return Array.from(values, (value) => alphabet[value % alphabet.length]).join("");
}

/** Public URL for an object in a public bucket. */
export function publicUrl(
  supabaseUrl: string,
  bucket: BucketName,
  path: string,
): string {
  return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${path}`;
}

/** Signed-URL lifetime for private documents. Short by design. */
export const SIGNED_URL_TTL_SECONDS = 300;
