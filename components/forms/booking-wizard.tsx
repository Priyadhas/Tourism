"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Loader2,
  Users,
} from "lucide-react";

import { createBooking, quoteBooking, type PriceQuote } from "@/actions/bookings";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { cn, formatShortDate } from "@/lib/utils";

export interface BookingDeparture {
  id: string;
  startDate: string;
  endDate: string;
  remaining: number;
  status: string;
  price: number;
}

interface BookingWizardProps {
  packageId: string;
  packageTitle: string;
  currency: string;
  durationDays: number;
  minimumPeople: number;
  maximumPeople: number | null;
  cancellationPolicy?: string | null;
  departures: BookingDeparture[];
  onDone?: () => void;
}

interface Traveller {
  fullName: string;
  travellerType: "adult" | "child" | "infant";
  dateOfBirth: string;
  nationality: string;
  dietaryRequirements: string;
}

const STEPS = [
  "Departure",
  "Travellers",
  "Lead traveller",
  "Traveller details",
  "Requests",
  "Summary",
  "Confirm",
] as const;

/**
 * Multi-step booking form.
 *
 * The one thing to understand about this component: it never calculates a
 * price. The summary step asks the server for a quote, and submission calls
 * `create_booking`, which prices the trip again from the same source. If this
 * file were rewritten to send a total, the server would ignore it.
 */
export function BookingWizard({
  packageId,
  packageTitle,
  currency,
  durationDays,
  minimumPeople,
  maximumPeople,
  cancellationPolicy,
  departures,
  onDone,
}: BookingWizardProps) {
  const id = useId();
  const [step, setStep] = useState(0);
  const [pending, startTransition] = useTransition();
  const [quote, setQuote] = useState<PriceQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  /**
   * Minted on the first submit attempt and reused for every retry, so a
   * double-click or a dropped connection cannot produce two bookings —
   * `create_booking` returns the original when it sees a key it has already
   * used. Generated in the handler rather than during render, because
   * randomness during render is not pure.
   */
  const idempotencyKeyRef = useRef<string | null>(null);

  const openDepartures = departures.filter(
    (departure) => departure.status !== "sold_out" && departure.status !== "closed",
  );

  const [values, setValues] = useState({
    availabilityId: openDepartures[0]?.id ?? "",
    travelStartDate: "",
    adults: String(Math.max(minimumPeople, 1)),
    children: "0",
    infants: "0",
    leadTravellerName: "",
    leadTravellerEmail: "",
    leadTravellerPhone: "",
    leadTravellerCountry: "",
    specialRequests: "",
    acceptTerms: false,
    consent: false,
    website: "",
  });

  /**
   * Details are stored against a stable key (`adult-0`, `child-1`, …) and the
   * visible rows are derived from the counts below. Changing a count therefore
   * adds or removes rows without an effect, and without losing what was typed.
   */
  const [travellerDetails, setTravellerDetails] = useState<
    Record<string, Traveller>
  >({});

  const adults = Number(values.adults) || 0;
  const children = Number(values.children) || 0;
  const infants = Number(values.infants) || 0;
  const totalTravellers = adults + children + infants;

  const selectedDeparture = openDepartures.find(
    (departure) => departure.id === values.availabilityId,
  );

  function update(field: string, value: string | boolean) {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    if (formError) setFormError(null);
    // Any change to what is being bought invalidates the quote.
    setQuote(null);
  }

  const travellerKeys = useMemo(() => {
    const keys: { key: string; type: Traveller["travellerType"] }[] = [];

    const add = (type: Traveller["travellerType"], count: number) => {
      for (let index = 0; index < count; index += 1) {
        keys.push({ key: `${type}-${index}`, type });
      }
    };

    add("adult", adults);
    add("child", children);
    add("infant", infants);

    return keys;
  }, [adults, children, infants]);

  const blankTraveller = (
    type: Traveller["travellerType"],
  ): Traveller => ({
    fullName: "",
    travellerType: type,
    dateOfBirth: "",
    nationality: "",
    dietaryRequirements: "",
  });

  const travellers = travellerKeys.map(
    ({ key, type }) => travellerDetails[key] ?? blankTraveller(type),
  );

  function updateTraveller(key: string, patch: Partial<Traveller>) {
    setTravellerDetails((current) => {
      const type = key.split("-")[0] as Traveller["travellerType"];
      const existing = current[key] ?? blankTraveller(type);
      return { ...current, [key]: { ...existing, ...patch } };
    });
  }

  // Move focus to the step heading on navigation, so screen-reader users are
  // told where they are instead of being left at the bottom of the last step.
  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  async function fetchQuote() {
    setQuoting(true);
    const result = await quoteBooking({
      packageId,
      availabilityId: values.availabilityId || undefined,
      adults,
      children,
      infants,
    });
    setQuoting(false);

    if (result.success && result.data) {
      setQuote(result.data);
    } else if (!result.success) {
      setFormError(result.error);
    }
  }

  function validateStep(): string | null {
    switch (STEPS[step]) {
      case "Departure":
        if (openDepartures.length > 0 && !values.availabilityId) {
          return "Choose a departure date.";
        }
        if (openDepartures.length === 0 && !values.travelStartDate) {
          return "Tell us roughly when you would like to travel.";
        }
        return null;

      case "Travellers":
        if (adults < 1) return "At least one adult must travel.";
        if (totalTravellers < minimumPeople) {
          return `This trip needs at least ${minimumPeople} travellers.`;
        }
        if (maximumPeople && totalTravellers > maximumPeople) {
          return `This trip takes at most ${maximumPeople} travellers.`;
        }
        if (
          selectedDeparture &&
          totalTravellers > selectedDeparture.remaining
        ) {
          return `Only ${selectedDeparture.remaining} place${
            selectedDeparture.remaining === 1 ? "" : "s"
          } remain on that departure.`;
        }
        return null;

      case "Lead traveller":
        if (values.leadTravellerName.trim().length < 2) {
          return "Enter the lead traveller's full name.";
        }
        if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(values.leadTravellerEmail)) {
          return "Enter a valid email address.";
        }
        return null;

      case "Confirm":
        if (!values.acceptTerms) return "Please accept the booking conditions.";
        if (!values.consent) return "Please confirm how we may use your details.";
        return null;

      default:
        return null;
    }
  }

  function next() {
    const problem = validateStep();
    if (problem) {
      setFormError(problem);
      return;
    }

    setFormError(null);

    const target = Math.min(step + 1, STEPS.length - 1);
    setStep(target);

    // Ask the server for a price as we arrive at the summary. Doing it here
    // rather than in an effect keeps the request tied to the user action that
    // caused it, and avoids re-requesting on every unrelated re-render.
    if (STEPS[target] === "Summary") {
      void fetchQuote();
    }
  }

  function back() {
    setFormError(null);
    setStep((current) => Math.max(current - 1, 0));
  }

  function submit() {
    const problem = validateStep();
    if (problem) {
      setFormError(problem);
      return;
    }

    idempotencyKeyRef.current ??=
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? `bk-${crypto.randomUUID()}`
        : `bk-${Date.now().toString(36)}`;

    startTransition(async () => {
      const result = await createBooking({
        packageId,
        availabilityId: values.availabilityId || undefined,
        leadTravellerName: values.leadTravellerName,
        leadTravellerEmail: values.leadTravellerEmail,
        leadTravellerPhone: values.leadTravellerPhone || undefined,
        leadTravellerCountry: values.leadTravellerCountry || undefined,
        travelStartDate: values.travelStartDate || undefined,
        adults,
        children,
        infants,
        travellers: travellers
          .filter((traveller) => traveller.fullName.trim())
          .map((traveller) => ({
            fullName: traveller.fullName,
            travellerType: traveller.travellerType,
            dateOfBirth: traveller.dateOfBirth || undefined,
            nationality: traveller.nationality || undefined,
            dietaryRequirements: traveller.dietaryRequirements || undefined,
          })),
        specialRequests: values.specialRequests || undefined,
        acceptTerms: values.acceptTerms,
        consent: values.consent,
        idempotencyKey: idempotencyKeyRef.current ?? undefined,
        website: values.website,
      });

      if (result.success && result.data) {
        setConfirmation(result.data.bookingNumber);
        onDone?.();
        return;
      }

      if (!result.success) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        // Capacity errors are only meaningful back on the departure step.
        if (/places? remain|departure/i.test(result.error)) setStep(0);
      }
    });
  }

  const money = (value: number) =>
    new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(value);

  // ---------------------------------------------------------- confirmation
  if (confirmation) {
    return (
      <div role="status" className="rounded-xl border border-emerald/25 bg-emerald/8 p-8 text-center">
        <CheckCircle2 className="mx-auto size-10 text-emerald" aria-hidden="true" />
        <h2 className="mt-5 font-display text-2xl text-forest">
          Your booking is with us
        </h2>
        <p className="mx-auto mt-3 max-w-md text-[0.9375rem] leading-relaxed text-muted-foreground">
          We will confirm availability and email you within one working day.
          Nothing is charged until we have confirmed the trip.
        </p>

        <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald/30 bg-white px-5 py-2.5">
          <span className="font-mono text-lg font-semibold tracking-wide text-forest">
            {confirmation}
          </span>
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(confirmation)}
            aria-label="Copy booking reference"
            className="grid size-7 place-items-center rounded-full text-olive transition-colors hover:bg-ivory hover:text-charcoal"
          >
            <Copy className="size-3.5" aria-hidden="true" />
          </button>
        </p>

        <p className="mt-6 text-sm text-muted-foreground">
          <Link href="/my-bookings" className="font-medium text-emerald underline underline-offset-4">
            Sign in to track this booking
          </Link>
        </p>
      </div>
    );
  }

  const isLast = step === STEPS.length - 1;

  return (
    <div className="space-y-5">
      {/* progress */}
      <ol
        aria-label="Booking steps"
        className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1 text-xs"
      >
        {STEPS.map((label, index) => (
          <li key={label} className="flex shrink-0 items-center gap-1">
            <span
              aria-current={index === step ? "step" : undefined}
              className={cn(
                "rounded-full px-2.5 py-1 font-medium whitespace-nowrap transition-colors",
                index === step
                  ? "bg-forest text-white"
                  : index < step
                    ? "bg-emerald/12 text-emerald"
                    : "bg-ivory-dark text-muted-foreground",
              )}
            >
              {index + 1}. {label}
            </span>
          </li>
        ))}
      </ol>

      <h3
        ref={headingRef}
        tabIndex={-1}
        className="font-display text-xl text-forest outline-none"
      >
        {STEPS[step]}
      </h3>

      {/* honeypot */}
      <div aria-hidden="true" className="absolute h-px w-px overflow-hidden opacity-0">
        <label htmlFor={`${id}-website`}>Leave empty</label>
        <input
          id={`${id}-website`}
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={(event) => update("website", event.target.value)}
        />
      </div>

      <fieldset disabled={pending} className="space-y-5">
        {/* 1. Departure ------------------------------------------------- */}
        {STEPS[step] === "Departure" ? (
          openDepartures.length > 0 ? (
            <div className="space-y-2">
              {openDepartures.map((departure) => (
                <label
                  key={departure.id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 transition-colors",
                    values.availabilityId === departure.id
                      ? "border-emerald bg-emerald/6"
                      : "border-border-subtle bg-white hover:border-emerald/50",
                  )}
                >
                  <input
                    type="radio"
                    name={`${id}-departure`}
                    value={departure.id}
                    checked={values.availabilityId === departure.id}
                    onChange={() => update("availabilityId", departure.id)}
                    className="size-4 accent-emerald"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-charcoal">
                      {formatShortDate(departure.startDate)} –{" "}
                      {formatShortDate(departure.endDate)}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {departure.remaining} place
                      {departure.remaining === 1 ? "" : "s"} left
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-medium text-forest">
                    {money(departure.price)}
                    <span className="ml-1 text-xs font-normal text-muted-foreground">
                      pp
                    </span>
                  </span>
                </label>
              ))}
            </div>
          ) : (
            <Field
              label="Preferred start date"
              htmlFor={`${id}-travelStartDate`}
              required
              hint={`This trip runs for ${durationDays} days. We will confirm the exact dates with you.`}
            >
              <Input
                id={`${id}-travelStartDate`}
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={values.travelStartDate}
                onChange={(event) => update("travelStartDate", event.target.value)}
              />
            </Field>
          )
        ) : null}

        {/* 2. Travellers ------------------------------------------------ */}
        {STEPS[step] === "Travellers" ? (
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Adults" htmlFor={`${id}-adults`} required hint="16 and over">
              <Input
                id={`${id}-adults`}
                type="number"
                min={1}
                max={30}
                value={values.adults}
                onChange={(event) => update("adults", event.target.value)}
              />
            </Field>
            <Field label="Children" htmlFor={`${id}-children`} hint="2–15">
              <Input
                id={`${id}-children`}
                type="number"
                min={0}
                max={30}
                value={values.children}
                onChange={(event) => update("children", event.target.value)}
              />
            </Field>
            <Field label="Infants" htmlFor={`${id}-infants`} hint="Under 2 — travel free">
              <Input
                id={`${id}-infants`}
                type="number"
                min={0}
                max={10}
                value={values.infants}
                onChange={(event) => update("infants", event.target.value)}
              />
            </Field>

            <p className="flex items-center gap-2 text-sm text-muted-foreground sm:col-span-3">
              <Users className="size-4 text-olive" aria-hidden="true" />
              {totalTravellers} traveller{totalTravellers === 1 ? "" : "s"}
              {selectedDeparture
                ? ` · ${selectedDeparture.remaining} place${
                    selectedDeparture.remaining === 1 ? "" : "s"
                  } available on that departure`
                : ""}
            </p>
          </div>
        ) : null}

        {/* 3. Lead traveller -------------------------------------------- */}
        {STEPS[step] === "Lead traveller" ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Full name"
              htmlFor={`${id}-leadTravellerName`}
              required
              error={fieldErrors.leadTravellerName?.[0]}
            >
              <Input
                id={`${id}-leadTravellerName`}
                autoComplete="name"
                value={values.leadTravellerName}
                onChange={(event) => update("leadTravellerName", event.target.value)}
              />
            </Field>
            <Field
              label="Email"
              htmlFor={`${id}-leadTravellerEmail`}
              required
              error={fieldErrors.leadTravellerEmail?.[0]}
            >
              <Input
                id={`${id}-leadTravellerEmail`}
                type="email"
                autoComplete="email"
                value={values.leadTravellerEmail}
                onChange={(event) => update("leadTravellerEmail", event.target.value)}
              />
            </Field>
            <Field label="Phone" htmlFor={`${id}-leadTravellerPhone`}>
              <Input
                id={`${id}-leadTravellerPhone`}
                type="tel"
                autoComplete="tel"
                value={values.leadTravellerPhone}
                onChange={(event) => update("leadTravellerPhone", event.target.value)}
              />
            </Field>
            <Field label="Country" htmlFor={`${id}-leadTravellerCountry`}>
              <Input
                id={`${id}-leadTravellerCountry`}
                autoComplete="country-name"
                value={values.leadTravellerCountry}
                onChange={(event) => update("leadTravellerCountry", event.target.value)}
              />
            </Field>
          </div>
        ) : null}

        {/* 4. Traveller details ----------------------------------------- */}
        {STEPS[step] === "Traveller details" ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Optional now — we will ask for passport details closer to
              departure. Names help us hold the right rooms.
            </p>
            {travellerKeys.map(({ key, type }, index) => {
              const traveller = travellerDetails[key] ?? blankTraveller(type);

              return (
              <div
                key={key}
                className="rounded-md border border-border-subtle bg-ivory p-4"
              >
                <p className="mb-3 text-sm font-medium text-charcoal">
                  Traveller {index + 1}
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    {traveller.travellerType}
                  </span>
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Full name" htmlFor={`${id}-t${index}-name`}>
                    <Input
                      id={`${id}-t${index}-name`}
                      value={traveller.fullName}
                      onChange={(event) =>
                        updateTraveller(key, { fullName: event.target.value })
                      }
                    />
                  </Field>
                  <Field label="Nationality" htmlFor={`${id}-t${index}-nationality`}>
                    <Input
                      id={`${id}-t${index}-nationality`}
                      value={traveller.nationality}
                      onChange={(event) =>
                        updateTraveller(key, { nationality: event.target.value })
                      }
                    />
                  </Field>
                  <Field
                    label="Dietary requirements"
                    htmlFor={`${id}-t${index}-diet`}
                    className="sm:col-span-2"
                  >
                    <Input
                      id={`${id}-t${index}-diet`}
                      value={traveller.dietaryRequirements}
                      onChange={(event) =>
                        updateTraveller(key, { dietaryRequirements: event.target.value })
                      }
                    />
                  </Field>
                </div>
              </div>
              );
            })}
          </div>
        ) : null}

        {/* 5. Requests --------------------------------------------------- */}
        {STEPS[step] === "Requests" ? (
          <Field
            label="Anything we should know?"
            htmlFor={`${id}-specialRequests`}
            hint="Room preferences, accessibility needs, an occasion we should mark."
          >
            <Textarea
              id={`${id}-specialRequests`}
              rows={5}
              value={values.specialRequests}
              onChange={(event) => update("specialRequests", event.target.value)}
            />
          </Field>
        ) : null}

        {/* 6. Summary ---------------------------------------------------- */}
        {STEPS[step] === "Summary" ? (
          <div className="rounded-md border border-border-subtle bg-white p-5">
            <p className="text-sm font-medium text-charcoal">{packageTitle}</p>
            {selectedDeparture ? (
              <p className="mt-1 text-sm text-muted-foreground">
                {formatShortDate(selectedDeparture.startDate)} –{" "}
                {formatShortDate(selectedDeparture.endDate)}
              </p>
            ) : values.travelStartDate ? (
              <p className="mt-1 text-sm text-muted-foreground">
                From {formatShortDate(values.travelStartDate)} · {durationDays} days
              </p>
            ) : null}

            {quoting ? (
              <p className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Working out the price…
              </p>
            ) : quote ? (
              <dl className="mt-5 space-y-2.5 border-t border-border-subtle pt-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">
                    {adults} adult{adults === 1 ? "" : "s"} at{" "}
                    {money(quote.unitPrice)}
                  </dt>
                  <dd className="text-charcoal tabular-nums">
                    {money(quote.unitPrice * adults)}
                  </dd>
                </div>
                {children > 0 ? (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">
                      {children} child{children === 1 ? "" : "ren"}
                    </dt>
                    <dd className="text-charcoal tabular-nums">
                      {money(quote.subtotal - quote.unitPrice * adults)}
                    </dd>
                  </div>
                ) : null}
                {infants > 0 ? (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">
                      {infants} infant{infants === 1 ? "" : "s"}
                    </dt>
                    <dd className="text-emerald">Free</dd>
                  </div>
                ) : null}
                {quote.taxAmount > 0 ? (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Tax</dt>
                    <dd className="text-charcoal tabular-nums">
                      {money(quote.taxAmount)}
                    </dd>
                  </div>
                ) : null}
                <div className="flex justify-between gap-4 border-t border-border-subtle pt-3 text-base font-medium">
                  <dt className="text-charcoal">Total</dt>
                  <dd className="text-forest tabular-nums">
                    {money(quote.totalAmount)}
                  </dd>
                </div>
              </dl>
            ) : null}

            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              This price is calculated on our server, not in your browser.
              Nothing is charged now — we confirm availability first.
            </p>
          </div>
        ) : null}

        {/* 7. Confirm ---------------------------------------------------- */}
        {STEPS[step] === "Confirm" ? (
          <div className="space-y-4">
            {cancellationPolicy ? (
              <div className="max-h-48 overflow-y-auto rounded-md border border-border-subtle bg-ivory p-4">
                <p className="text-[0.8125rem] font-medium text-charcoal">
                  Cancellation policy
                </p>
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
                  {cancellationPolicy}
                </p>
              </div>
            ) : null}

            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={values.acceptTerms}
                onChange={(event) => update("acceptTerms", event.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-emerald"
              />
              <span className="text-sm leading-relaxed text-charcoal">
                I accept the{" "}
                <Link
                  href="/terms"
                  target="_blank"
                  className="font-medium text-emerald underline underline-offset-4"
                >
                  booking conditions
                </Link>{" "}
                and the cancellation policy above.
              </span>
            </label>

            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={values.consent}
                onChange={(event) => update("consent", event.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-emerald"
              />
              <span className="text-sm leading-relaxed text-charcoal">
                I agree that Wanderly may use these details to arrange this trip,
                in line with the{" "}
                <Link
                  href="/privacy-policy"
                  target="_blank"
                  className="font-medium text-emerald underline underline-offset-4"
                >
                  privacy policy
                </Link>
                .
              </span>
            </label>
          </div>
        ) : null}

        {formError ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-md border border-coral-600/30 bg-coral-100/60 px-4 py-3 text-sm font-medium text-coral-600"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {formError}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-3">
          {step > 0 ? (
            <Button variant="outline" onClick={back} disabled={pending}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back
            </Button>
          ) : null}

          {isLast ? (
            <Button
              variant="coral"
              size="lg"
              onClick={submit}
              disabled={pending}
              className="flex-1 sm:flex-none"
            >
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Sending booking…
                </>
              ) : (
                "Confirm booking"
              )}
            </Button>
          ) : (
            <Button
              variant="primary"
              onClick={next}
              disabled={pending}
              className="flex-1 sm:flex-none"
            >
              Continue
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </fieldset>
    </div>
  );
}
