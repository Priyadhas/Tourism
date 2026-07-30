"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";

import { createDestination, updateDestination } from "@/actions/destinations";
import { ImageUploader } from "@/components/admin/shared/image-uploader";
import { ListEditor } from "@/components/admin/shared/list-editor";
import { useToast } from "@/components/admin/shared/toast";
import { Card, CardHeader } from "@/components/admin/shared/ui";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { slugify } from "@/lib/utils";
import {
  DESTINATION_CATEGORIES,
  destinationSchema,
  type DestinationInput,
} from "@/lib/validations/destination";

const EMPTY: DestinationInput = {
  name: "",
  slug: "",
  country: "",
  city: "",
  region: "",
  continent: "",
  tagline: "",
  shortDescription: "",
  description: "",
  categories: [],
  bestTimeToVisit: "",
  bestTimeDetail: "",
  currency: "",
  language: "",
  timezone: "",
  averageTemperature: "",
  recommendedDuration: "",
  priceFrom: undefined,
  latitude: undefined,
  longitude: undefined,
  heroImageUrl: "",
  heroImageAlt: "",
  cardImageUrl: "",
  cardImageAlt: "",
  galleryImages: [],
  weather: [],
  attractions: [],
  thingsToDo: [],
  stays: [],
  food: [],
  travelTips: [],
  faqs: [],
  relatedSlugs: [],
  gridEmphasis: "standard",
  seoTitle: "",
  seoDescription: "",
  isActive: false,
  isFeatured: false,
};

export function DestinationForm({
  destinationId,
  defaultValues,
}: {
  destinationId?: string;
  defaultValues: Partial<DestinationInput>;
}) {
  const router = useRouter();
  const { success, error } = useToast();
  const [pending, startTransition] = useTransition();
  const [slugEdited, setSlugEdited] = useState(Boolean(defaultValues.slug));

  const form = useForm<DestinationInput>({
    resolver: zodResolver(destinationSchema) as Resolver<DestinationInput>,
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

  const heroImageUrl = watch("heroImageUrl");
  const cardImageUrl = watch("cardImageUrl");
  const galleryImages = watch("galleryImages");
  const categories = watch("categories");

  function onSubmit(values: DestinationInput) {
    startTransition(async () => {
      const result = destinationId
        ? await updateDestination(destinationId, values)
        : await createDestination(values);

      if (result.success) {
        success(result.message ?? "Saved.");
        if (!destinationId && result.data) {
          router.push(`/admin/destinations/${result.data.id}/edit`);
        } else {
          router.refresh();
        }
      } else {
        error(result.error);
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            form.setError(field as keyof DestinationInput, {
              type: "server",
              message: messages[0],
            });
          }
        }
      }
    });
  }

  function toggleCategory(value: (typeof DESTINATION_CATEGORIES)[number]) {
    const current = categories ?? [];
    setValue(
      "categories",
      current.includes(value)
        ? current.filter((entry) => entry !== value)
        : [...current, value],
      { shouldDirty: true, shouldValidate: true },
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <Card>
        <CardHeader title="Basic information" />
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <Field label="Name" htmlFor="name" required error={errors.name?.message}>
            <Input
              id="name"
              {...register("name", {
                onBlur: (event) => {
                  if (!slugEdited && event.target.value) {
                    setValue("slug", slugify(event.target.value), {
                      shouldValidate: true,
                    });
                  }
                },
              })}
            />
          </Field>

          <Field
            label="Web address"
            htmlFor="slug"
            required
            hint="/destinations/your-slug"
            error={errors.slug?.message}
          >
            <Input
              id="slug"
              {...register("slug", { onChange: () => setSlugEdited(true) })}
            />
          </Field>

          <Field label="Country" htmlFor="country" required error={errors.country?.message}>
            <Input id="country" {...register("country")} />
          </Field>

          <Field label="City or main town" htmlFor="city" error={errors.city?.message}>
            <Input id="city" {...register("city")} />
          </Field>

          <Field label="Region" htmlFor="region" error={errors.region?.message}>
            <Input id="region" placeholder="Cyclades" {...register("region")} />
          </Field>

          <Field label="Continent" htmlFor="continent" error={errors.continent?.message}>
            <Input id="continent" placeholder="Europe" {...register("continent")} />
          </Field>

          <Field
            label="Tagline"
            htmlFor="tagline"
            hint="One line, shown over the hero image."
            error={errors.tagline?.message}
            className="sm:col-span-2"
          >
            <Input id="tagline" {...register("tagline")} />
          </Field>

          <Field
            label="Summary"
            htmlFor="shortDescription"
            error={errors.shortDescription?.message}
            className="sm:col-span-2"
          >
            <Textarea id="shortDescription" rows={2} {...register("shortDescription")} />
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

          <fieldset className="sm:col-span-2">
            <legend className="text-[0.8125rem] font-medium text-charcoal">
              Categories
            </legend>
            <p className="mt-1 text-xs text-muted-foreground">
              Used by the destination filter on the public listing.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {DESTINATION_CATEGORIES.map((category) => {
                const active = (categories ?? []).includes(category);
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => toggleCategory(category)}
                    aria-pressed={active}
                    className={
                      active
                        ? "min-h-9 rounded-full border border-forest bg-forest px-4 text-sm font-medium text-white"
                        : "min-h-9 rounded-full border border-border-subtle bg-white px-4 text-sm text-charcoal transition-colors hover:border-forest/45"
                    }
                  >
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>
      </Card>

      <Card>
        <CardHeader title="Practical detail" />
        <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field
            label="Best time to visit"
            htmlFor="bestTimeToVisit"
            error={errors.bestTimeToVisit?.message}
          >
            <Input
              id="bestTimeToVisit"
              placeholder="April to October"
              {...register("bestTimeToVisit")}
            />
          </Field>

          <Field label="Currency" htmlFor="currency" error={errors.currency?.message}>
            <Input id="currency" placeholder="EUR" {...register("currency")} />
          </Field>

          <Field label="Language" htmlFor="language" error={errors.language?.message}>
            <Input id="language" placeholder="Greek" {...register("language")} />
          </Field>

          <Field label="Time zone" htmlFor="timezone" error={errors.timezone?.message}>
            <Input id="timezone" placeholder="Europe/Athens" {...register("timezone")} />
          </Field>

          <Field
            label="Average temperature"
            htmlFor="averageTemperature"
            error={errors.averageTemperature?.message}
          >
            <Input id="averageTemperature" placeholder="18–28°C" {...register("averageTemperature")} />
          </Field>

          <Field
            label="Recommended duration"
            htmlFor="recommendedDuration"
            error={errors.recommendedDuration?.message}
          >
            <Input id="recommendedDuration" placeholder="4–6 days" {...register("recommendedDuration")} />
          </Field>

          <Field label="Price from" htmlFor="priceFrom" error={errors.priceFrom?.message}>
            <Input id="priceFrom" type="number" min="0" step="1" {...register("priceFrom")} />
          </Field>

          <Field label="Latitude" htmlFor="latitude" error={errors.latitude?.message}>
            <Input id="latitude" type="number" step="0.000001" {...register("latitude")} />
          </Field>

          <Field label="Longitude" htmlFor="longitude" error={errors.longitude?.message}>
            <Input id="longitude" type="number" step="0.000001" {...register("longitude")} />
          </Field>

          <Field
            label="Best time — detail"
            htmlFor="bestTimeDetail"
            className="sm:col-span-2 lg:col-span-3"
            error={errors.bestTimeDetail?.message}
          >
            <Textarea id="bestTimeDetail" rows={2} {...register("bestTimeDetail")} />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title="Images" description="A hero image is required before publishing." />
        <div className="space-y-6 p-5">
          <ImageUploader
            bucket="destination-images"
            entityId={destinationId}
            label="Hero image"
            multiple={false}
            value={heroImageUrl ? [{ src: heroImageUrl, alt: watch("heroImageAlt") ?? "" }] : []}
            onChange={(images) => {
              setValue("heroImageUrl", images[0]?.src ?? "", { shouldDirty: true });
              setValue("heroImageAlt", images[0]?.alt ?? "", { shouldDirty: true });
            }}
            error={errors.heroImageUrl?.message}
          />

          <ImageUploader
            bucket="destination-images"
            entityId={destinationId}
            label="Card image"
            multiple={false}
            value={cardImageUrl ? [{ src: cardImageUrl, alt: watch("cardImageAlt") ?? "" }] : []}
            onChange={(images) => {
              setValue("cardImageUrl", images[0]?.src ?? "", { shouldDirty: true });
              setValue("cardImageAlt", images[0]?.alt ?? "", { shouldDirty: true });
            }}
          />

          <ImageUploader
            bucket="destination-images"
            entityId={destinationId}
            label="Gallery"
            multiple
            value={galleryImages ?? []}
            onChange={(images) => setValue("galleryImages", images, { shouldDirty: true })}
          />
        </div>
      </Card>

      <Card>
        <CardHeader title="Travel tips" description="Short practical lines shown on the detail page." />
        <div className="p-5">
          <ListEditor
            control={control}
            name="travelTips"
            label="Tips"
            placeholder="Ferries can be cancelled in high wind — keep the last day flexible."
          />
        </div>
      </Card>

      <Card>
        <CardHeader title="Layout and search" />
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <Field
            label="Grid emphasis"
            htmlFor="gridEmphasis"
            hint="Controls the card size in the editorial grid."
          >
            <Select id="gridEmphasis" {...register("gridEmphasis")}>
              <option value="standard">Standard</option>
              <option value="hero">Hero</option>
              <option value="tall">Tall</option>
              <option value="wide">Wide</option>
            </Select>
          </Field>

          <Field label="SEO title" htmlFor="seoTitle" error={errors.seoTitle?.message}>
            <Input id="seoTitle" maxLength={160} {...register("seoTitle")} />
          </Field>

          <Field
            label="SEO description"
            htmlFor="seoDescription"
            className="sm:col-span-2"
            error={errors.seoDescription?.message}
          >
            <Textarea id="seoDescription" rows={2} maxLength={300} {...register("seoDescription")} />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title="Publishing" />
        <div className="space-y-4 p-5">
          <label className="flex items-start gap-3">
            <input type="checkbox" {...register("isActive")} className="mt-0.5 size-4 accent-emerald" />
            <span>
              <span className="block text-sm font-medium text-charcoal">Published</span>
              <span className="block text-xs text-muted-foreground">
                Visible on the public website. Needs a hero image.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-3">
            <input type="checkbox" {...register("isFeatured")} className="mt-0.5 size-4 accent-emerald" />
            <span>
              <span className="block text-sm font-medium text-charcoal">Featured</span>
              <span className="block text-xs text-muted-foreground">
                Promoted on the homepage.
              </span>
            </span>
          </label>
        </div>
      </Card>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle bg-ivory/95 px-4 py-4 backdrop-blur-sm sm:-mx-6 sm:px-6">
        <p className="text-sm text-muted-foreground">
          {isDirty ? "Unsaved changes" : "All changes saved"}
        </p>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => router.push("/admin/destinations")}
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
                {destinationId ? "Save changes" : "Create destination"}
              </>
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}
