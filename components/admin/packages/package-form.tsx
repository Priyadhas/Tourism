"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useFieldArray, useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { GripVertical, Loader2, Plus, Save, Trash2 } from "lucide-react";

import { createPackage, updatePackage } from "@/actions/packages";
import { ImageUploader } from "@/components/admin/shared/image-uploader";
import { ListEditor } from "@/components/admin/shared/list-editor";
import { useToast } from "@/components/admin/shared/toast";
import { Card, CardHeader } from "@/components/admin/shared/ui";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { packageSchema, type PackageInput } from "@/lib/validations/package";
import { SUPPORTED_CURRENCIES } from "@/lib/validations/common";
import { slugify } from "@/lib/utils";

interface Props {
  packageId?: string;
  defaultValues: Partial<PackageInput>;
  destinations: { id: string; name: string }[];
  categories: { id: string; name: string }[];
}

const EMPTY: PackageInput = {
  title: "",
  slug: "",
  shortDescription: "",
  description: "",
  destinationId: "",
  categoryId: undefined,
  location: "",
  basePrice: 0,
  salePrice: undefined,
  currency: "USD",
  durationDays: 1,
  durationNights: 0,
  minimumPeople: 1,
  maximumPeople: undefined,
  difficulty: undefined,
  highlights: [],
  includedItems: [],
  excludedItems: [],
  themes: [],
  itinerary: [],
  coverImageUrl: "",
  coverImageAlt: "",
  galleryImages: [],
  availableFrom: undefined,
  availableUntil: undefined,
  cancellationPolicy: "",
  termsAndConditions: "",
  seoTitle: "",
  seoDescription: "",
  isActive: false,
  isFeatured: false,
};

/**
 * The package editor.
 *
 * Validated with the same Zod schema the Server Action uses, so the rules can
 * only be stated once. The client parse is for immediate feedback; the server
 * parse is the one that decides whether anything is written.
 */
export function PackageForm({
  packageId,
  defaultValues,
  destinations,
  categories,
}: Props) {
  const router = useRouter();
  const { success, error } = useToast();
  const [pending, startTransition] = useTransition();
  const [slugEdited, setSlugEdited] = useState(Boolean(defaultValues.slug));

  const form = useForm<PackageInput>({
    resolver: zodResolver(packageSchema) as Resolver<PackageInput>,
    defaultValues: { ...EMPTY, ...defaultValues },
    mode: "onBlur",
  });

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = form;

  const itinerary = useFieldArray({ control, name: "itinerary" });
  const coverImageUrl = watch("coverImageUrl");
  const galleryImages = watch("galleryImages");
  const isActive = watch("isActive");

  // The slug follows the title until someone edits it by hand, at which point
  // it stops moving — renaming a live package must not silently break its URL.
  function handleTitleBlur(value: string) {
    if (!slugEdited && value) {
      setValue("slug", slugify(value), { shouldValidate: true });
    }
  }

  function onSubmit(values: PackageInput) {
    startTransition(async () => {
      const result = packageId
        ? await updatePackage(packageId, values)
        : await createPackage(values);

      if (result.success) {
        success(result.message ?? "Saved.");
        if (!packageId && result.data) {
          router.push(`/admin/packages/${result.data.id}/edit`);
        } else {
          router.refresh();
        }
      } else {
        error(result.error);

        // Surface server-side field errors on the matching inputs, so a
        // failure that only the server can detect (a duplicate slug, say)
        // still lands next to the field that caused it.
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            form.setError(field as keyof PackageInput, {
              type: "server",
              message: messages[0],
            });
          }
        }
      }
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {/* 1. Basic information ------------------------------------------- */}
      <Card>
        <CardHeader title="Basic information" />
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <Field
            label="Title"
            htmlFor="title"
            required
            error={errors.title?.message}
            className="sm:col-span-2"
          >
            <Input
              id="title"
              {...register("title", {
                onBlur: (event) => handleTitleBlur(event.target.value),
              })}
              aria-invalid={Boolean(errors.title)}
            />
          </Field>

          <Field
            label="Web address"
            htmlFor="slug"
            required
            hint="Appears in the URL: /tours/your-slug"
            error={errors.slug?.message}
            className="sm:col-span-2"
          >
            <Input
              id="slug"
              {...register("slug", { onChange: () => setSlugEdited(true) })}
              aria-invalid={Boolean(errors.slug)}
            />
          </Field>

          <Field
            label="Summary"
            htmlFor="shortDescription"
            hint="One or two sentences for cards and search results."
            error={errors.shortDescription?.message}
            className="sm:col-span-2"
          >
            <Textarea
              id="shortDescription"
              rows={2}
              {...register("shortDescription")}
            />
          </Field>

          <Field
            label="Full description"
            htmlFor="description"
            hint="Leave a blank line between paragraphs."
            error={errors.description?.message}
            className="sm:col-span-2"
          >
            <Textarea id="description" rows={8} {...register("description")} />
          </Field>
        </div>
      </Card>

      {/* 2. Destination and category ------------------------------------ */}
      <Card>
        <CardHeader title="Destination and category" />
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <Field
            label="Destination"
            htmlFor="destinationId"
            required
            error={errors.destinationId?.message}
          >
            <Select
              id="destinationId"
              {...register("destinationId")}
              aria-invalid={Boolean(errors.destinationId)}
            >
              <option value="">Choose a destination</option>
              {destinations.map((destination) => (
                <option key={destination.id} value={destination.id}>
                  {destination.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Category" htmlFor="categoryId" error={errors.categoryId?.message}>
            <Select id="categoryId" {...register("categoryId")}>
              <option value="">No category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Location"
            htmlFor="location"
            hint="Shown on the card, e.g. “Ubud & East Bali”."
            error={errors.location?.message}
            className="sm:col-span-2"
          >
            <Input id="location" {...register("location")} />
          </Field>
        </div>
      </Card>

      {/* 3. Pricing ------------------------------------------------------ */}
      <Card>
        <CardHeader
          title="Pricing"
          description="Per adult. Children and tax are applied server-side from your booking settings."
        />
        <div className="grid gap-5 p-5 sm:grid-cols-3">
          <Field
            label="Standard price"
            htmlFor="basePrice"
            required
            error={errors.basePrice?.message}
          >
            <Input
              id="basePrice"
              type="number"
              min="0"
              step="0.01"
              {...register("basePrice")}
              aria-invalid={Boolean(errors.basePrice)}
            />
          </Field>

          <Field
            label="Sale price"
            htmlFor="salePrice"
            hint="Leave empty for no sale."
            error={errors.salePrice?.message}
          >
            <Input
              id="salePrice"
              type="number"
              min="0"
              step="0.01"
              {...register("salePrice")}
              aria-invalid={Boolean(errors.salePrice)}
            />
          </Field>

          <Field label="Currency" htmlFor="currency" required error={errors.currency?.message}>
            <Select id="currency" {...register("currency")}>
              {SUPPORTED_CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Card>

      {/* 4. Duration and capacity --------------------------------------- */}
      <Card>
        <CardHeader title="Duration and capacity" />
        <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Days" htmlFor="durationDays" required error={errors.durationDays?.message}>
            <Input id="durationDays" type="number" min="1" {...register("durationDays")} />
          </Field>

          <Field label="Nights" htmlFor="durationNights" error={errors.durationNights?.message}>
            <Input id="durationNights" type="number" min="0" {...register("durationNights")} />
          </Field>

          <Field
            label="Minimum group"
            htmlFor="minimumPeople"
            required
            error={errors.minimumPeople?.message}
          >
            <Input id="minimumPeople" type="number" min="1" {...register("minimumPeople")} />
          </Field>

          <Field
            label="Maximum group"
            htmlFor="maximumPeople"
            hint="Leave empty for no limit."
            error={errors.maximumPeople?.message}
          >
            <Input id="maximumPeople" type="number" min="1" {...register("maximumPeople")} />
          </Field>

          <Field label="Difficulty" htmlFor="difficulty" error={errors.difficulty?.message}>
            <Select id="difficulty" {...register("difficulty")}>
              <option value="">Not specified</option>
              <option value="Easy">Easy</option>
              <option value="Moderate">Moderate</option>
              <option value="Challenging">Challenging</option>
            </Select>
          </Field>
        </div>
      </Card>

      {/* 5-8. Editorial lists ------------------------------------------- */}
      <Card>
        <CardHeader
          title="Highlights, inclusions and exclusions"
          description="Each becomes a bullet on the tour page."
        />
        <div className="grid gap-6 p-5 lg:grid-cols-2">
          <ListEditor
            control={control}
            name="highlights"
            label="Highlights"
            placeholder="Sunrise on the ridge before the heat arrives"
          />
          <ListEditor
            control={control}
            name="themes"
            label="Experience themes"
            placeholder="island-escapes"
            hint="Used by the tour browser's experience filter."
          />
          <ListEditor
            control={control}
            name="includedItems"
            label="What's included"
            placeholder="All accommodation (7 nights)"
          />
          <ListEditor
            control={control}
            name="excludedItems"
            label="What's not included"
            placeholder="International flights"
          />
        </div>
      </Card>

      {/* 9. Itinerary ---------------------------------------------------- */}
      <Card>
        <CardHeader
          title="Itinerary"
          description="One entry per day. Day numbers must be unique."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                itinerary.append({
                  dayNumber: itinerary.fields.length + 1,
                  title: "",
                  description: "",
                  accommodation: "",
                  meals: [],
                  activities: [],
                })
              }
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Add day
            </Button>
          }
        />
        <div className="space-y-4 p-5">
          {itinerary.fields.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No itinerary days yet.
            </p>
          ) : (
            itinerary.fields.map((field, index) => (
              <div
                key={field.id}
                className="rounded-md border border-border-subtle bg-ivory p-4"
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-sm font-medium text-charcoal">
                    <GripVertical className="size-4 text-olive" aria-hidden="true" />
                    Day {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => itinerary.remove(index)}
                    className="grid size-8 place-items-center rounded-full text-coral-600 transition-colors hover:bg-white"
                    aria-label={`Remove day ${index + 1}`}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-4">
                  <Field
                    label="Day number"
                    htmlFor={`itinerary.${index}.dayNumber`}
                    required
                    error={errors.itinerary?.[index]?.dayNumber?.message}
                  >
                    <Input
                      id={`itinerary.${index}.dayNumber`}
                      type="number"
                      min="1"
                      {...register(`itinerary.${index}.dayNumber` as const)}
                    />
                  </Field>

                  <Field
                    label="Title"
                    htmlFor={`itinerary.${index}.title`}
                    required
                    error={errors.itinerary?.[index]?.title?.message}
                    className="sm:col-span-3"
                  >
                    <Input
                      id={`itinerary.${index}.title`}
                      {...register(`itinerary.${index}.title` as const)}
                    />
                  </Field>

                  <Field
                    label="Description"
                    htmlFor={`itinerary.${index}.description`}
                    className="sm:col-span-4"
                    error={errors.itinerary?.[index]?.description?.message}
                  >
                    <Textarea
                      id={`itinerary.${index}.description`}
                      rows={3}
                      {...register(`itinerary.${index}.description` as const)}
                    />
                  </Field>

                  <Field
                    label="Accommodation"
                    htmlFor={`itinerary.${index}.accommodation`}
                    className="sm:col-span-4"
                  >
                    <Input
                      id={`itinerary.${index}.accommodation`}
                      {...register(`itinerary.${index}.accommodation` as const)}
                    />
                  </Field>

                  <div className="sm:col-span-2">
                    <ListEditor
                      control={control}
                      name={`itinerary.${index}.meals`}
                      label="Meals"
                      placeholder="Breakfast"
                      compact
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <ListEditor
                      control={control}
                      name={`itinerary.${index}.activities`}
                      label="Activities"
                      placeholder="Ridge walk"
                      compact
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* 10. Images ------------------------------------------------------ */}
      <Card>
        <CardHeader
          title="Images"
          description="A cover image is required before the package can be published."
        />
        <div className="space-y-6 p-5">
          <ImageUploader
            bucket="package-images"
            entityId={packageId}
            label="Cover image"
            value={coverImageUrl ? [{ src: coverImageUrl, alt: watch("coverImageAlt") ?? "" }] : []}
            multiple={false}
            onChange={(images) => {
              setValue("coverImageUrl", images[0]?.src ?? "", { shouldDirty: true });
              setValue("coverImageAlt", images[0]?.alt ?? "", { shouldDirty: true });
            }}
            error={errors.coverImageUrl?.message}
          />

          <ImageUploader
            bucket="package-images"
            entityId={packageId}
            label="Gallery"
            value={galleryImages ?? []}
            multiple
            onChange={(images) =>
              setValue("galleryImages", images, { shouldDirty: true })
            }
          />
        </div>
      </Card>

      {/* 11. Selling window ---------------------------------------------- */}
      <Card>
        <CardHeader
          title="Selling window"
          description="Optional. Individual departure dates are managed under Availability."
        />
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <Field label="Available from" htmlFor="availableFrom" error={errors.availableFrom?.message}>
            <Input id="availableFrom" type="date" {...register("availableFrom")} />
          </Field>
          <Field
            label="Available until"
            htmlFor="availableUntil"
            error={errors.availableUntil?.message}
          >
            <Input id="availableUntil" type="date" {...register("availableUntil")} />
          </Field>
        </div>
      </Card>

      {/* 12. Policies ---------------------------------------------------- */}
      <Card>
        <CardHeader title="Policies" />
        <div className="grid gap-5 p-5">
          <Field
            label="Cancellation policy"
            htmlFor="cancellationPolicy"
            error={errors.cancellationPolicy?.message}
          >
            <Textarea id="cancellationPolicy" rows={4} {...register("cancellationPolicy")} />
          </Field>
          <Field
            label="Terms and conditions"
            htmlFor="termsAndConditions"
            error={errors.termsAndConditions?.message}
          >
            <Textarea id="termsAndConditions" rows={4} {...register("termsAndConditions")} />
          </Field>
        </div>
      </Card>

      {/* 13. SEO --------------------------------------------------------- */}
      <Card>
        <CardHeader
          title="Search engine listing"
          description="Falls back to the title and summary when left empty."
        />
        <div className="grid gap-5 p-5">
          <Field label="SEO title" htmlFor="seoTitle" error={errors.seoTitle?.message}>
            <Input id="seoTitle" maxLength={160} {...register("seoTitle")} />
          </Field>
          <Field
            label="SEO description"
            htmlFor="seoDescription"
            error={errors.seoDescription?.message}
          >
            <Textarea id="seoDescription" rows={2} maxLength={300} {...register("seoDescription")} />
          </Field>
        </div>
      </Card>

      {/* 14. Publishing --------------------------------------------------- */}
      <Card>
        <CardHeader title="Publishing" />
        <div className="space-y-4 p-5">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              {...register("isActive")}
              className="mt-0.5 size-4 accent-emerald"
            />
            <span>
              <span className="block text-sm font-medium text-charcoal">
                Published
              </span>
              <span className="block text-xs text-muted-foreground">
                Visible on the public website. Needs a cover image.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              {...register("isFeatured")}
              className="mt-0.5 size-4 accent-emerald"
            />
            <span>
              <span className="block text-sm font-medium text-charcoal">
                Featured
              </span>
              <span className="block text-xs text-muted-foreground">
                Promoted on the homepage and at the top of the tour listing.
              </span>
            </span>
          </label>

          {errors.coverImageUrl && isActive ? (
            <p role="alert" className="text-sm font-medium text-coral-600">
              {errors.coverImageUrl.message}
            </p>
          ) : null}
        </div>
      </Card>

      {/* Sticky save bar */}
      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle bg-ivory/95 px-4 py-4 backdrop-blur-sm sm:-mx-6 sm:px-6">
        <p className="text-sm text-muted-foreground">
          {isDirty ? "Unsaved changes" : "All changes saved"}
        </p>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => router.push("/admin/packages")}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Saving…
              </>
            ) : (
              <>
                <Save className="size-4" aria-hidden="true" />
                {packageId ? "Save changes" : "Create package"}
              </>
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}
