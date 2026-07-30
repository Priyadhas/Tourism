"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";
import { AlertCircle, ImagePlus, Loader2, X } from "lucide-react";

import { deleteUpload, uploadImage } from "@/actions/storage";
import { useToast } from "@/components/admin/shared/toast";
import { Input } from "@/components/ui/field";
import { BUCKET_RULES, validateFile, type BucketName } from "@/lib/storage/paths";
import { cn } from "@/lib/utils";

export interface UploadedImage {
  src: string;
  alt: string;
  /** Storage key, present only for files uploaded in this session. */
  path?: string;
}

/**
 * Image upload with previews, progress and alt text.
 *
 * Two details worth noting:
 *
 *  * `entityId` is required by the storage path convention. Before a package
 *    exists there is no id to file under, so uploading is disabled until the
 *    draft is saved — that is what stops orphaned files accumulating under a
 *    placeholder prefix.
 *
 *  * Removing an image that was uploaded during this session also deletes the
 *    object. Removing one that was already saved only detaches it, because the
 *    same file may be referenced elsewhere.
 */
export function ImageUploader({
  bucket,
  entityId,
  label,
  value,
  multiple = false,
  onChange,
  error: fieldError,
}: {
  bucket: BucketName;
  entityId?: string;
  label: string;
  value: UploadedImage[];
  multiple?: boolean;
  onChange: (images: UploadedImage[]) => void;
  error?: string;
}) {
  const id = useId();
  const { success, error } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);

  const rules = BUCKET_RULES[bucket];
  const canUpload = Boolean(entityId);

  async function handleFiles(files: FileList) {
    if (!entityId) return;

    const selected = Array.from(files).slice(0, multiple ? 12 : 1);
    setUploading(selected.length);

    const uploaded: UploadedImage[] = [];

    for (const file of selected) {
      const validation = validateFile(bucket, {
        name: file.name,
        size: file.size,
        type: file.type,
      });

      if (!validation.ok) {
        error(`${file.name}: ${validation.error}`);
        continue;
      }

      const formData = new FormData();
      formData.set("file", file);
      formData.set("bucket", bucket);
      formData.set("entityId", entityId);

      const result = await uploadImage(formData);

      if (result.success && result.data) {
        uploaded.push({ src: result.data.url, alt: "", path: result.data.path });
      } else {
        error(result.success ? "Upload failed." : result.error);
      }

      setUploading((count) => count - 1);
    }

    setUploading(0);

    if (uploaded.length > 0) {
      onChange(multiple ? [...value, ...uploaded] : uploaded);
      success(
        uploaded.length === 1
          ? "Image uploaded."
          : `${uploaded.length} images uploaded.`,
      );
    }

    if (inputRef.current) inputRef.current.value = "";
  }

  async function remove(index: number) {
    const image = value[index];
    onChange(value.filter((_, position) => position !== index));

    // Only clean up objects this session created — see the note above.
    if (image?.path) {
      await deleteUpload(bucket, image.path);
    }
  }

  function updateAlt(index: number, alt: string) {
    onChange(
      value.map((image, position) =>
        position === index ? { ...image, alt } : image,
      ),
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <span className="text-[0.8125rem] font-medium text-charcoal">{label}</span>

      {value.length > 0 ? (
        <ul
          className={cn(
            "grid gap-3",
            multiple ? "sm:grid-cols-2 lg:grid-cols-3" : "max-w-sm",
          )}
        >
          {value.map((image, index) => (
            <li
              key={`${image.src}-${index}`}
              className="overflow-hidden rounded-md border border-border-subtle bg-white"
            >
              <div className="relative aspect-4/3 bg-ivory-dark">
                <Image
                  src={image.src}
                  alt={image.alt || "Uploaded image preview"}
                  fill
                  sizes="(min-width: 1024px) 20vw, 50vw"
                  className="object-cover"
                  unoptimized
                />
                <button
                  type="button"
                  onClick={() => remove(index)}
                  aria-label={`Remove image ${index + 1}`}
                  className="absolute top-2 right-2 grid size-8 place-items-center rounded-full border border-white/40 bg-charcoal/60 text-white backdrop-blur-sm transition-colors hover:bg-charcoal/85"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="p-2.5">
                <Input
                  value={image.alt}
                  placeholder="Describe this image"
                  aria-label={`Alt text for image ${index + 1}`}
                  onChange={(event) => updateAlt(index, event.target.value)}
                  className="py-2 text-xs"
                />
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {canUpload ? (
        <div>
          <label
            htmlFor={`${id}-file`}
            className={cn(
              "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-border-subtle bg-white px-5 text-sm font-medium text-charcoal transition-colors hover:border-emerald hover:text-emerald",
              uploading > 0 && "pointer-events-none opacity-60",
            )}
          >
            {uploading > 0 ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Uploading {uploading}…
              </>
            ) : (
              <>
                <ImagePlus className="size-4" aria-hidden="true" />
                {value.length > 0 && !multiple ? "Replace image" : "Add image"}
              </>
            )}
          </label>
          <input
            ref={inputRef}
            id={`${id}-file`}
            type="file"
            className="sr-only"
            accept={rules.mimeTypes.join(",")}
            multiple={multiple}
            disabled={uploading > 0}
            onChange={(event) => {
              if (event.target.files) void handleFiles(event.target.files);
            }}
          />
          <p className="mt-2 text-xs text-muted-foreground">
            {rules.extensions.join(", ").toUpperCase()} up to{" "}
            {Math.round(rules.maxBytes / 1024 / 1024)}MB.
          </p>
        </div>
      ) : (
        <p className="flex items-start gap-2 rounded-md border border-dashed border-border-subtle px-4 py-3 text-sm text-muted-foreground">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Save this record first — uploads are filed under its id, so it needs to
          exist before images can be attached.
        </p>
      )}

      {fieldError ? (
        <p role="alert" className="text-xs font-medium text-coral-600">
          {fieldError}
        </p>
      ) : null}
    </div>
  );
}
