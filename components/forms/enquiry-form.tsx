"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, Copy, Loader2, Send } from "lucide-react";

import { submitEnquiry } from "@/actions/enquiries";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { budgetRanges } from "@/data/site-content";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";
import { SUPPORTED_CURRENCIES } from "@/lib/validations/common";

export interface EnquiryOption {
  id: string;
  name: string;
  country?: string;
}

interface EnquiryFormProps {
  destinations: EnquiryOption[];
  packages: EnquiryOption[];
  /** Pre-select when the form opens from a destination or package page. */
  defaultDestinationId?: string;
  defaultPackageId?: string;
  source?: string;
  compact?: boolean;
  className?: string;
}

type FieldName =
  | "fullName"
  | "email"
  | "phone"
  | "country"
  | "destinationId"
  | "packageId"
  | "travelStartDate"
  | "travelEndDate"
  | "adults"
  | "children"
  | "estimatedBudget"
  | "preferredContactMethod"
  | "message"
  | "consent";

/**
 * The public enquiry form.
 *
 * Everything is submitted through the `submitEnquiry` Server Action, which
 * revalidates the schema server-side and writes through a rate-limited
 * database function. The client-side checks below are for immediate feedback
 * only — nothing here decides whether the enquiry is accepted.
 */
export function EnquiryForm({
  destinations,
  packages,
  defaultDestinationId,
  defaultPackageId,
  source = "website",
  compact = false,
  className,
}: EnquiryFormProps) {
  const id = useId();
  const [pending, startTransition] = useTransition();
  const [reference, setReference] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const [values, setValues] = useState({
    fullName: "",
    email: "",
    phone: "",
    country: "",
    destinationId: defaultDestinationId ?? "",
    packageId: defaultPackageId ?? "",
    travelStartDate: "",
    travelEndDate: "",
    adults: "2",
    children: "0",
    estimatedBudget: "",
    currency: "USD",
    preferredContactMethod: "email",
    message: "",
    consent: false,
    // Honeypot. Hidden from real users; a bot filling it is rejected server-side.
    website: "",
  });

  function update(field: string, value: string | boolean) {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    if (formError) setFormError(null);
  }

  function errorFor(field: FieldName) {
    return fieldErrors[field]?.[0];
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    startTransition(async () => {
      const result = await submitEnquiry({
        fullName: values.fullName,
        email: values.email,
        phone: values.phone || undefined,
        country: values.country || undefined,
        destinationId: values.destinationId || undefined,
        packageId: values.packageId || undefined,
        travelStartDate: values.travelStartDate || undefined,
        travelEndDate: values.travelEndDate || undefined,
        adults: values.adults,
        children: values.children,
        estimatedBudget: values.estimatedBudget || undefined,
        currency: values.currency,
        preferredContactMethod: values.preferredContactMethod,
        message: values.message,
        source,
        consent: values.consent,
        website: values.website,
      });

      if (result.success && result.data) {
        setReference(result.data.enquiryNumber);
        return;
      }

      if (!result.success) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});

        // Move focus to the first field with a problem so the error is not
        // announced somewhere off-screen.
        const firstField = Object.keys(result.fieldErrors ?? {})[0];
        if (firstField) {
          document.getElementById(`${id}-${firstField}`)?.focus();
        }
      }
    });
  }

  // ------------------------------------------------------------- success
  if (reference) {
    return (
      <div
        role="status"
        className={cn(
          "rounded-xl border border-emerald/25 bg-emerald/8 p-8 text-center",
          className,
        )}
      >
        <CheckCircle2
          className="mx-auto size-10 text-emerald"
          aria-hidden="true"
        />
        <h2 className="mt-5 font-display text-2xl text-forest">
          Thank you — we have your enquiry
        </h2>

        <p className="mx-auto mt-3 max-w-md text-[0.9375rem] leading-relaxed text-muted-foreground">
          A specialist will reply within one working day. Quote this reference if
          you get in touch before then.
        </p>

        <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald/30 bg-white px-5 py-2.5">
          <span className="font-mono text-lg font-semibold tracking-wide text-forest">
            {reference}
          </span>
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(reference)}
            aria-label="Copy reference number"
            className="grid size-7 place-items-center rounded-full text-olive transition-colors hover:bg-ivory hover:text-charcoal"
          >
            <Copy className="size-3.5" aria-hidden="true" />
          </button>
        </p>

        <p className="mt-5 text-sm text-muted-foreground">
          Urgent? Call us on{" "}
          <a
            href={siteConfig.contact.phoneHref}
            className="font-medium text-emerald underline underline-offset-4"
          >
            {siteConfig.contact.phone}
          </a>
          .
        </p>
      </div>
    );
  }

  // ------------------------------------------------------------- the form
  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={cn(
        compact ? "space-y-4" : "rounded-xl bg-white p-6 shadow-soft sm:p-8",
        className,
      )}
    >
      <fieldset disabled={pending} className="space-y-5">
        <legend className="sr-only">Travel enquiry</legend>

        {/*
          Honeypot: positioned off-screen and hidden from assistive technology,
          so no real person ever sees it. Anything in it fails validation.
        */}
        <div aria-hidden="true" className="absolute h-px w-px overflow-hidden opacity-0">
          <label htmlFor={`${id}-website`}>Leave this field empty</label>
          <input
            id={`${id}-website`}
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={values.website}
            onChange={(event) => update("website", event.target.value)}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Full name"
            htmlFor={`${id}-fullName`}
            required
            error={errorFor("fullName")}
          >
            <Input
              id={`${id}-fullName`}
              autoComplete="name"
              value={values.fullName}
              aria-invalid={Boolean(errorFor("fullName"))}
              onChange={(event) => update("fullName", event.target.value)}
            />
          </Field>

          <Field
            label="Email"
            htmlFor={`${id}-email`}
            required
            error={errorFor("email")}
          >
            <Input
              id={`${id}-email`}
              type="email"
              inputMode="email"
              autoComplete="email"
              value={values.email}
              aria-invalid={Boolean(errorFor("email"))}
              onChange={(event) => update("email", event.target.value)}
            />
          </Field>

          <Field label="Phone" htmlFor={`${id}-phone`} error={errorFor("phone")}>
            <Input
              id={`${id}-phone`}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+44 7700 900000"
              value={values.phone}
              aria-invalid={Boolean(errorFor("phone"))}
              onChange={(event) => update("phone", event.target.value)}
            />
          </Field>

          <Field
            label="Country of residence"
            htmlFor={`${id}-country`}
            error={errorFor("country")}
          >
            <Input
              id={`${id}-country`}
              autoComplete="country-name"
              value={values.country}
              onChange={(event) => update("country", event.target.value)}
            />
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Destination" htmlFor={`${id}-destinationId`}>
            <Select
              id={`${id}-destinationId`}
              value={values.destinationId}
              onChange={(event) => update("destinationId", event.target.value)}
            >
              <option value="">Not decided yet</option>
              {destinations.map((destination) => (
                <option key={destination.id} value={destination.id}>
                  {destination.name}
                  {destination.country ? `, ${destination.country}` : ""}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Package" htmlFor={`${id}-packageId`}>
            <Select
              id={`${id}-packageId`}
              value={values.packageId}
              onChange={(event) => update("packageId", event.target.value)}
            >
              <option value="">No particular trip yet</option>
              {packages.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Travelling from"
            htmlFor={`${id}-travelStartDate`}
            hint="Roughly is fine."
            error={errorFor("travelStartDate")}
          >
            <Input
              id={`${id}-travelStartDate`}
              type="date"
              value={values.travelStartDate}
              aria-invalid={Boolean(errorFor("travelStartDate"))}
              onChange={(event) => update("travelStartDate", event.target.value)}
            />
          </Field>

          <Field
            label="Returning"
            htmlFor={`${id}-travelEndDate`}
            error={errorFor("travelEndDate")}
          >
            <Input
              id={`${id}-travelEndDate`}
              type="date"
              value={values.travelEndDate}
              aria-invalid={Boolean(errorFor("travelEndDate"))}
              onChange={(event) => update("travelEndDate", event.target.value)}
            />
          </Field>

          <Field
            label="Adults"
            htmlFor={`${id}-adults`}
            required
            error={errorFor("adults")}
          >
            <Input
              id={`${id}-adults`}
              type="number"
              min={1}
              max={30}
              inputMode="numeric"
              value={values.adults}
              aria-invalid={Boolean(errorFor("adults"))}
              onChange={(event) => update("adults", event.target.value)}
            />
          </Field>

          <Field
            label="Children"
            htmlFor={`${id}-children`}
            error={errorFor("children")}
          >
            <Input
              id={`${id}-children`}
              type="number"
              min={0}
              max={30}
              inputMode="numeric"
              value={values.children}
              onChange={(event) => update("children", event.target.value)}
            />
          </Field>

          <Field label="Budget per person" htmlFor={`${id}-estimatedBudget`}>
            <Select
              id={`${id}-estimatedBudget`}
              value={values.estimatedBudget}
              onChange={(event) => update("estimatedBudget", event.target.value)}
            >
              <option value="">Prefer not to say</option>
              {budgetRanges.map((range) => {
                // The select shows a range; the value sent is its lower bound,
                // which is what the numeric budget column stores.
                const lower = range.replace(/[^0-9]/g, "").slice(0, 6);
                return (
                  <option key={range} value={lower || ""}>
                    {range}
                  </option>
                );
              })}
            </Select>
          </Field>

          <Field label="Currency" htmlFor={`${id}-currency`}>
            <Select
              id={`${id}-currency`}
              value={values.currency}
              onChange={(event) => update("currency", event.target.value)}
            >
              {SUPPORTED_CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field
          label="Your message"
          htmlFor={`${id}-message`}
          required
          error={errorFor("message")}
          hint="Who is travelling, what you would love to do, and anything you would rather avoid."
        >
          <Textarea
            id={`${id}-message`}
            rows={6}
            value={values.message}
            aria-invalid={Boolean(errorFor("message"))}
            onChange={(event) => update("message", event.target.value)}
          />
        </Field>

        <fieldset>
          <legend className="text-[0.8125rem] font-medium text-charcoal">
            Preferred contact method
          </legend>
          <div className="mt-3 flex flex-wrap gap-3">
            {[
              { value: "email", label: "Email" },
              { value: "phone", label: "Phone call" },
              { value: "whatsapp", label: "WhatsApp" },
            ].map((option) => (
              <label
                key={option.value}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border px-5 text-[0.9375rem] transition-colors",
                  values.preferredContactMethod === option.value
                    ? "border-emerald bg-emerald/8 text-emerald"
                    : "border-border-subtle bg-white text-charcoal hover:border-emerald/50",
                )}
              >
                <input
                  type="radio"
                  name={`${id}-contactMethod`}
                  value={option.value}
                  checked={values.preferredContactMethod === option.value}
                  onChange={(event) =>
                    update("preferredContactMethod", event.target.value)
                  }
                  className="size-4 accent-emerald"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={values.consent}
              onChange={(event) => update("consent", event.target.checked)}
              aria-invalid={Boolean(errorFor("consent"))}
              className="mt-0.5 size-4 shrink-0 accent-emerald"
            />
            <span className="text-sm leading-relaxed text-charcoal">
              I agree that Wanderly may use these details to answer my enquiry,
              in line with the{" "}
              <Link
                href="/privacy-policy"
                className="font-medium text-emerald underline underline-offset-4"
              >
                privacy policy
              </Link>
              .
            </span>
          </label>
          {errorFor("consent") ? (
            <p role="alert" className="mt-2 text-xs font-medium text-coral-600">
              {errorFor("consent")}
            </p>
          ) : null}
        </div>

        {formError ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-md border border-coral-600/30 bg-coral-100/60 px-4 py-3 text-sm font-medium text-coral-600"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {formError}
          </p>
        ) : null}

        <Button
          type="submit"
          variant="coral"
          size="lg"
          className="w-full sm:w-auto"
        >
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Sending…
            </>
          ) : (
            <>
              <Send className="size-4" aria-hidden="true" />
              Send enquiry
            </>
          )}
        </Button>

        <p className="text-xs leading-relaxed text-muted-foreground">
          We reply within one working day. Your details are used only to answer
          this enquiry and are never sold or shared.
        </p>
      </fieldset>
    </form>
  );
}
