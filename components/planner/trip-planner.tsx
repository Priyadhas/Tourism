"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useMemo, useRef, useState, useTransition } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Loader2,
  RotateCcw,
  Sparkles,
} from "lucide-react";

import { submitTripPlan } from "@/actions/trip-planner";
import {
  ChipCheckbox,
  ChipRadio,
  Counter,
  StepSection,
} from "@/components/planner/planner-fields";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { cn, formatPrice } from "@/lib/utils";
import { SUPPORTED_CURRENCIES } from "@/lib/validations/common";
import {
  ACCESSIBILITY_NEEDS,
  ACCOMMODATION_FEATURES,
  ACCOMMODATION_TYPES,
  ACTIVITIES,
  BUDGET_BASIS,
  BUDGET_RANGES,
  budgetPerPerson,
  CLIMATES,
  DATE_FLEXIBILITY,
  DEPARTURE_CITIES,
  DIETARY_REQUIREMENTS,
  DURATIONS,
  durationToNights,
  ENVIRONMENTS,
  FLIGHT_CLASSES,
  INCLUSIONS,
  PACES,
  REGIONS,
  TOUR_STYLES,
  TRIP_TYPES,
  tripBriefSchema,
  type TripBrief,
} from "@/lib/validations/trip-planner";
import type { Destination, Tour } from "@/types";

const STEPS = [
  { key: "trip", label: "Your trip" },
  { key: "travellers", label: "Travellers" },
  { key: "budget", label: "Budget & stay" },
  { key: "interests", label: "Interests" },
  { key: "requirements", label: "Requirements" },
  { key: "result", label: "Your plan" },
  { key: "contact", label: "Send it" },
] as const;

const BLANK: TripBrief = {
  environment: "any",
  departureCity: "dubai",
  departureCityOther: "",
  regions: [],
  departureDate: undefined,
  returnDate: undefined,
  dateFlexibility: "flexible",
  duration: "undecided",
  tripType: "couple",
  adults: 2,
  children: 0,
  infants: 0,
  childAges: [],
  rooms: 1,
  budgetBasis: "per_person",
  budgetRange: "unsure",
  budgetAmount: undefined,
  currency: "AED",
  accommodationType: "any",
  accommodationFeatures: [],
  flightClass: "economy",
  directFlightOnly: false,
  inclusions: ["hotel"],
  activities: [],
  pace: "balanced",
  climate: "any",
  tourStyle: "any",
  visaFreePreferred: false,
  dietary: [],
  accessibility: [],
  notes: "",
};

const BLANK_CONTACT = {
  fullName: "",
  email: "",
  phone: "",
  country: "",
  preferredContactMethod: "email",
  message: "",
  consent: false,
  website: "",
};

interface Recommendation {
  destination: Destination;
  tour: Tour | null;
  reasons: string[];
}

interface TripPlannerProps {
  /** Single-column form, used where the planner is embedded in a sidebar. */
  compact?: boolean;
  /** Constrain the planner to the height of a full-screen section. */
  fitToScreen?: boolean;
  /** The live catalogue, loaded by the Server Component that renders this. */
  destinations: Destination[];
  tours: Tour[];
}

/**
 * The trip planner.
 *
 * Five short steps gather a brief, a recommendation is shown, and only then
 * are contact details asked for. That order is deliberate: asking for an email
 * before giving anything back is the single biggest cause of abandonment on a
 * form this long.
 *
 * Nothing here prices anything. The brief describes what someone wants and a
 * specialist quotes it — the destination match below exists to make the ask
 * feel worthwhile, and says so.
 */
export function TripPlanner({
  compact = false,
  fitToScreen = false,
  destinations,
  tours,
}: TripPlannerProps) {
  const id = useId();
  const [stepIndex, setStepIndex] = useState(0);
  const [brief, setBrief] = useState<TripBrief>(BLANK);
  const [contact, setContact] = useState(BLANK_CONTACT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const headingRef = useRef<HTMLParagraphElement>(null);

  const step = STEPS[stepIndex]!.key;
  const isResult = step === "result";
  const isContact = step === "contact";

  function update<K extends keyof TripBrief>(key: K, value: TripBrief[K]) {
    setBrief((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[key as string];
      return next;
    });
    setFormError(null);
  }

  function updateContact(key: keyof typeof BLANK_CONTACT, value: string | boolean) {
    setContact((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    setFormError(null);
  }

  /** Keep exactly one age input per child as the count changes. */
  function setChildCount(count: number) {
    setBrief((current) => {
      const ages = Array.from(
        { length: count },
        (_, index) => current.childAges[index] ?? 8,
      );
      return { ...current, children: count, childAges: ages };
    });
  }

  const recommendation = useMemo(
    () =>
      isResult || isContact ? recommend(brief, destinations, tours) : null,
    [isResult, isContact, brief, destinations, tours],
  );

  // ------------------------------------------------------------ validation
  function validateStep(): boolean {
    const found: Record<string, string> = {};
    const today = new Date().toISOString().slice(0, 10);

    if (step === "trip") {
      if (brief.departureDate && brief.departureDate < today) {
        found.departureDate = "Choose a date in the future.";
      }
      if (
        brief.departureDate &&
        brief.returnDate &&
        brief.returnDate < brief.departureDate
      ) {
        found.returnDate = "The return cannot be before the departure.";
      }
      if (brief.departureCity === "other" && !brief.departureCityOther?.trim()) {
        found.departureCityOther = "Tell us where you are flying from.";
      }
    }

    if (step === "travellers") {
      if (brief.adults < 1) found.adults = "At least one adult must travel.";
      if (brief.rooms > brief.adults + brief.children) {
        found.rooms = "That is more rooms than travellers.";
      }
    }

    if (step === "budget" && brief.budgetRange === "custom" && !brief.budgetAmount) {
      found.budgetAmount = "Enter your figure.";
    }

    if (step === "contact") {
      if (contact.fullName.trim().length < 2) {
        found.fullName = "Please tell us your name.";
      }
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(contact.email)) {
        found.email = "That email address doesn't look right.";
      }
      if (contact.preferredContactMethod !== "email" && !contact.phone.trim()) {
        found.phone = "Add a number if you would like us to call or message.";
      }
      if (!contact.consent) {
        found.consent = "Please confirm how we may use your details.";
      }
    }

    setErrors(found);

    if (Object.keys(found).length > 0) {
      setFormError("Please check the highlighted fields.");
      return false;
    }

    return true;
  }

  function next() {
    if (!validateStep()) return;

    // Run the whole brief through the server's schema before showing a plan —
    // better to catch a problem here than after the recommendation.
    if (STEPS[stepIndex + 1]?.key === "result") {
      const parsed = tripBriefSchema.safeParse(brief);

      if (!parsed.success) {
        const found: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const key = issue.path.join(".") || "_form";
          found[key] ??= issue.message;
        }
        setErrors(found);
        setFormError("Something in the brief needs checking.");
        return;
      }
    }

    setFormError(null);
    setStepIndex((current) => Math.min(current + 1, STEPS.length - 1));
    headingRef.current?.focus();
  }

  function back() {
    setFormError(null);
    setStepIndex((current) => Math.max(current - 1, 0));
    headingRef.current?.focus();
  }

  function submit() {
    if (!validateStep()) return;

    startTransition(async () => {
      const result = await submitTripPlan({
        brief,
        fullName: contact.fullName,
        email: contact.email,
        phone: contact.phone || undefined,
        country: contact.country || undefined,
        preferredContactMethod: contact.preferredContactMethod,
        message: contact.message || undefined,
        suggestedDestinationId: recommendation?.destination.id,
        suggestedPackageId: recommendation?.tour?.id ?? undefined,
        consent: contact.consent,
        website: contact.website,
      });

      if (result.success && result.data) {
        setReference(result.data.enquiryNumber);
        return;
      }

      if (!result.success) {
        setFormError(result.error);

        const fieldErrors: Record<string, string> = {};
        for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
          fieldErrors[key.replace(/^brief\./, "")] = messages[0] ?? "";
        }
        setErrors(fieldErrors);
      }
    });
  }

  function restart() {
    setBrief(BLANK);
    setContact(BLANK_CONTACT);
    setErrors({});
    setFormError(null);
    setReference(null);
    setStepIndex(0);
  }

  // ---------------------------------------------------------- confirmation
  if (reference) {
    return (
      <div
        role="status"
        className="mx-auto max-w-xl rounded-xl border border-emerald/25 bg-emerald/8 p-8 text-center"
      >
        <CheckCircle2 className="mx-auto size-10 text-emerald" aria-hidden="true" />
        <h3 className="mt-5 font-display text-2xl text-forest">
          Your brief is with us
        </h3>
        <p className="mx-auto mt-3 max-w-md text-[0.9375rem] leading-relaxed text-muted-foreground">
          A specialist will come back within one working day with a plan and a
          price built around what you have told us.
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

        <button
          type="button"
          onClick={restart}
          className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-emerald underline underline-offset-4"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Plan another trip
        </button>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "mx-auto w-full",
        compact ? "max-w-xl" : "max-w-3xl",
        fitToScreen && "flex min-h-0 flex-col",
      )}
    >
      {/* progress */}
      <ol
        aria-label="Planner steps"
        className="no-scrollbar -mx-1 mb-5 flex shrink-0 gap-1.5 overflow-x-auto px-1 sm:justify-center"
      >
        {STEPS.map((entry, index) => (
          <li key={entry.key} className="shrink-0">
            <span
              aria-current={index === stepIndex ? "step" : undefined}
              className={cn(
                "block rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
                index === stepIndex
                  ? "bg-forest text-white"
                  : index < stepIndex
                    ? "bg-emerald/12 text-emerald"
                    : "bg-ivory-dark text-muted-foreground",
              )}
            >
              {index + 1}. {entry.label}
            </span>
          </li>
        ))}
      </ol>

      <p
        ref={headingRef}
        tabIndex={-1}
        aria-live="polite"
        className="mb-5 shrink-0 text-center font-display text-2xl leading-tight text-forest outline-none"
      >
        {STEPS[stepIndex]!.label}
      </p>

      <div
        className={cn(
          "relative rounded-xl bg-white p-6 shadow-soft sm:p-8",
          fitToScreen && "min-h-0 flex-1 overflow-y-auto",
        )}
      >
        {/* Honeypot — invisible to people, irresistible to bots. */}
        <div
          aria-hidden="true"
          className="absolute h-px w-px overflow-hidden opacity-0"
        >
          <label htmlFor={`${id}-website`}>Leave empty</label>
          <input
            id={`${id}-website`}
            tabIndex={-1}
            autoComplete="off"
            value={contact.website}
            onChange={(event) => updateContact("website", event.target.value)}
          />
        </div>

        {/* ------------------------------------------------ 1. Your trip */}
        {step === "trip" ? (
          <div className="space-y-7">
            <ChipRadio
              label="What kind of place?"
              name={`${id}-environment`}
              options={ENVIRONMENTS}
              value={brief.environment}
              onChange={(value) =>
                update("environment", value as TripBrief["environment"])
              }
            />

            <StepSection title="Where from">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Travelling from" htmlFor={`${id}-departure`} required>
                  <Select
                    id={`${id}-departure`}
                    value={brief.departureCity}
                    onChange={(event) =>
                      update(
                        "departureCity",
                        event.target.value as TripBrief["departureCity"],
                      )
                    }
                  >
                    {DEPARTURE_CITIES.map((city) => (
                      <option key={city.value} value={city.value}>
                        {city.label}
                      </option>
                    ))}
                  </Select>
                </Field>

                {brief.departureCity === "other" ? (
                  <Field
                    label="Which city?"
                    htmlFor={`${id}-departure-other`}
                    required
                    error={errors.departureCityOther}
                  >
                    <Input
                      id={`${id}-departure-other`}
                      value={brief.departureCityOther ?? ""}
                      onChange={(event) =>
                        update("departureCityOther", event.target.value)
                      }
                    />
                  </Field>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">
                Flight cost, visa rules and package pricing all depend on where
                you set off from.
              </p>
            </StepSection>

            <ChipCheckbox
              label="Any regions in mind?"
              hint="Leave empty and we will look everywhere."
              options={REGIONS}
              values={brief.regions}
              onChange={(values) =>
                update("regions", values as TripBrief["regions"])
              }
            />

            <StepSection title="When">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Departure date"
                  htmlFor={`${id}-depart-date`}
                  hint="Approximate is fine."
                  error={errors.departureDate}
                >
                  <Input
                    id={`${id}-depart-date`}
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={brief.departureDate ?? ""}
                    onChange={(event) =>
                      update("departureDate", event.target.value || undefined)
                    }
                  />
                </Field>

                <Field
                  label="Return date"
                  htmlFor={`${id}-return-date`}
                  error={errors.returnDate}
                >
                  <Input
                    id={`${id}-return-date`}
                    type="date"
                    min={
                      brief.departureDate ?? new Date().toISOString().slice(0, 10)
                    }
                    value={brief.returnDate ?? ""}
                    onChange={(event) =>
                      update("returnDate", event.target.value || undefined)
                    }
                  />
                </Field>
              </div>

              <ChipRadio
                label="How firm are those dates?"
                name={`${id}-flexibility`}
                options={DATE_FLEXIBILITY}
                value={brief.dateFlexibility}
                onChange={(value) =>
                  update("dateFlexibility", value as TripBrief["dateFlexibility"])
                }
              />

              <Field label="Roughly how long?" htmlFor={`${id}-duration`}>
                <Select
                  id={`${id}-duration`}
                  value={brief.duration}
                  onChange={(event) =>
                    update("duration", event.target.value as TripBrief["duration"])
                  }
                >
                  {DURATIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </StepSection>
          </div>
        ) : null}

        {/* ---------------------------------------------- 2. Travellers */}
        {step === "travellers" ? (
          <div className="space-y-7">
            <ChipRadio
              label="Who is travelling?"
              name={`${id}-trip-type`}
              options={TRIP_TYPES}
              value={brief.tripType}
              onChange={(value) => update("tripType", value as TripBrief["tripType"])}
            />

            <StepSection title="How many">
              <div className="grid gap-5 sm:grid-cols-3">
                <Counter
                  id={`${id}-adults`}
                  label="Adults"
                  hint="16 and over"
                  value={brief.adults}
                  min={1}
                  max={40}
                  onChange={(value) => update("adults", value)}
                />
                <Counter
                  id={`${id}-children`}
                  label="Children"
                  hint="2–15"
                  value={brief.children}
                  min={0}
                  max={20}
                  onChange={setChildCount}
                />
                <Counter
                  id={`${id}-infants`}
                  label="Infants"
                  hint="Under 2"
                  value={brief.infants}
                  min={0}
                  max={10}
                  onChange={(value) => update("infants", value)}
                />
              </div>

              {errors.adults ? (
                <p role="alert" className="text-xs font-medium text-coral-600">
                  {errors.adults}
                </p>
              ) : null}

              {brief.children > 0 ? (
                <div>
                  <p className="text-[0.8125rem] font-medium text-charcoal">
                    How old will the children be when you travel?
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Hotel and flight prices change by age, so this affects the
                    quote.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {brief.childAges.map((age, index) => (
                      <label key={index} className="flex flex-col gap-1">
                        <span className="text-xs text-muted-foreground">
                          Child {index + 1}
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={17}
                          value={age}
                          aria-label={`Age of child ${index + 1}`}
                          onChange={(event) => {
                            const next = [...brief.childAges];
                            next[index] = Number(event.target.value);
                            update("childAges", next);
                          }}
                          className="w-20 rounded-md border border-border-subtle bg-white px-3 py-2 text-center text-[0.9375rem] text-charcoal focus:border-emerald focus:outline-none"
                        />
                      </label>
                    ))}
                  </div>
                  {errors.childAges ? (
                    <p
                      role="alert"
                      className="mt-2 text-xs font-medium text-coral-600"
                    >
                      {errors.childAges}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="max-w-40">
                <Counter
                  id={`${id}-rooms`}
                  label="Rooms"
                  value={brief.rooms}
                  min={1}
                  max={20}
                  onChange={(value) => update("rooms", value)}
                />
                {errors.rooms ? (
                  <p role="alert" className="mt-2 text-xs font-medium text-coral-600">
                    {errors.rooms}
                  </p>
                ) : null}
              </div>
            </StepSection>
          </div>
        ) : null}

        {/* ------------------------------------------- 3. Budget & stay */}
        {step === "budget" ? (
          <div className="space-y-7">
            <StepSection title="Budget">
              <ChipRadio
                label="Is that figure per person or for the whole trip?"
                name={`${id}-basis`}
                options={BUDGET_BASIS}
                value={brief.budgetBasis}
                onChange={(value) =>
                  update("budgetBasis", value as TripBrief["budgetBasis"])
                }
              />

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Currency" htmlFor={`${id}-currency`}>
                  <Select
                    id={`${id}-currency`}
                    value={brief.currency}
                    onChange={(event) =>
                      update("currency", event.target.value as TripBrief["currency"])
                    }
                  >
                    {SUPPORTED_CURRENCIES.map((code) => (
                      <option key={code} value={code}>
                        {code}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Budget" htmlFor={`${id}-budget`}>
                  <Select
                    id={`${id}-budget`}
                    value={brief.budgetRange}
                    onChange={(event) =>
                      update(
                        "budgetRange",
                        event.target.value as TripBrief["budgetRange"],
                      )
                    }
                  >
                    {BUDGET_RANGES.map((range) => (
                      <option key={range.value} value={range.value}>
                        {range.value === "custom" || range.value === "unsure"
                          ? range.label
                          : `${brief.currency} ${range.label}`}
                      </option>
                    ))}
                  </Select>
                </Field>

                {brief.budgetRange === "custom" ? (
                  <Field
                    label={`Your figure (${brief.currency}, ${
                      brief.budgetBasis === "per_person" ? "per person" : "total"
                    })`}
                    htmlFor={`${id}-budget-amount`}
                    required
                    error={errors.budgetAmount}
                  >
                    <Input
                      id={`${id}-budget-amount`}
                      type="number"
                      min={0}
                      step={100}
                      value={brief.budgetAmount ?? ""}
                      onChange={(event) =>
                        update(
                          "budgetAmount",
                          event.target.value
                            ? Number(event.target.value)
                            : undefined,
                        )
                      }
                    />
                  </Field>
                ) : null}
              </div>
            </StepSection>

            <StepSection title="Where you stay">
              <Field label="Accommodation" htmlFor={`${id}-accommodation`}>
                <Select
                  id={`${id}-accommodation`}
                  value={brief.accommodationType}
                  onChange={(event) =>
                    update(
                      "accommodationType",
                      event.target.value as TripBrief["accommodationType"],
                    )
                  }
                >
                  {ACCOMMODATION_TYPES.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <ChipCheckbox
                label="Anything that matters about the room?"
                options={ACCOMMODATION_FEATURES}
                values={brief.accommodationFeatures}
                onChange={(values) =>
                  update(
                    "accommodationFeatures",
                    values as TripBrief["accommodationFeatures"],
                  )
                }
              />
            </StepSection>

            <StepSection title="Flights">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Cabin" htmlFor={`${id}-cabin`}>
                  <Select
                    id={`${id}-cabin`}
                    value={brief.flightClass}
                    onChange={(event) =>
                      update(
                        "flightClass",
                        event.target.value as TripBrief["flightClass"],
                      )
                    }
                  >
                    {FLIGHT_CLASSES.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              {brief.flightClass !== "none" ? (
                <label className="flex items-center gap-2.5 text-[0.9375rem] text-charcoal">
                  <input
                    type="checkbox"
                    checked={brief.directFlightOnly}
                    onChange={(event) =>
                      update("directFlightOnly", event.target.checked)
                    }
                    className="size-4 accent-emerald"
                  />
                  Direct flights only
                </label>
              ) : null}
            </StepSection>

            <ChipCheckbox
              label="What should the package include?"
              hint="Tick everything you would like quoted."
              options={INCLUSIONS}
              values={brief.inclusions}
              onChange={(values) =>
                update("inclusions", values as TripBrief["inclusions"])
              }
            />
          </div>
        ) : null}

        {/* ---------------------------------------------- 4. Interests */}
        {step === "interests" ? (
          <div className="space-y-7">
            <ChipCheckbox
              label="What do you want to spend time on?"
              hint="Choose as many as you like — it changes what we suggest."
              options={ACTIVITIES}
              values={brief.activities}
              onChange={(values) =>
                update("activities", values as TripBrief["activities"])
              }
            />

            <ChipRadio
              label="What pace suits you?"
              name={`${id}-pace`}
              options={PACES}
              value={brief.pace}
              onChange={(value) => update("pace", value as TripBrief["pace"])}
              columns
            />

            <ChipRadio
              label="Preferred climate"
              name={`${id}-climate`}
              options={CLIMATES}
              value={brief.climate}
              onChange={(value) => update("climate", value as TripBrief["climate"])}
            />

            <ChipRadio
              label="Private or small group?"
              name={`${id}-tour-style`}
              options={TOUR_STYLES}
              value={brief.tourStyle}
              onChange={(value) =>
                update("tourStyle", value as TripBrief["tourStyle"])
              }
            />

            <label className="flex items-center gap-2.5 text-[0.9375rem] text-charcoal">
              <input
                type="checkbox"
                checked={brief.visaFreePreferred}
                onChange={(event) =>
                  update("visaFreePreferred", event.target.checked)
                }
                className="size-4 accent-emerald"
              />
              Prefer somewhere visa-free or visa-on-arrival
            </label>
          </div>
        ) : null}

        {/* ------------------------------------------- 5. Requirements */}
        {step === "requirements" ? (
          <div className="space-y-7">
            <ChipCheckbox
              label="Food requirements"
              options={DIETARY_REQUIREMENTS}
              values={brief.dietary}
              onChange={(values) => update("dietary", values as TripBrief["dietary"])}
            />

            <ChipCheckbox
              label="Accessibility and care"
              hint="So we only suggest places that will actually work for you."
              options={ACCESSIBILITY_NEEDS}
              values={brief.accessibility}
              onChange={(values) =>
                update("accessibility", values as TripBrief["accessibility"])
              }
            />

            <Field
              label="Anything else we should know?"
              htmlFor={`${id}-notes`}
              hint="An occasion to mark, somewhere you have already been, something to avoid."
              error={errors.notes}
            >
              <Textarea
                id={`${id}-notes`}
                rows={4}
                value={brief.notes ?? ""}
                onChange={(event) => update("notes", event.target.value)}
              />
            </Field>
          </div>
        ) : null}

        {/* ------------------------------------------------- 6. Result */}
        {isResult ? (
          <div aria-live="polite">
            {recommendation ? (
              <article className="overflow-hidden rounded-lg border border-border-subtle">
                <div className="relative aspect-16/9">
                  <Image
                    src={recommendation.destination.cardImage.src}
                    alt={recommendation.destination.cardImage.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 640px"
                    className="object-cover"
                  />
                  <div className="scrim-bottom absolute inset-0" aria-hidden="true" />
                  <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                    <p className="eyebrow text-sand">Suggested for you</p>
                    <h3 className="mt-2 font-display text-3xl leading-tight">
                      {recommendation.destination.name},{" "}
                      {recommendation.destination.country}
                    </h3>
                  </div>
                </div>

                <div className="p-6">
                  <p className="text-[0.9375rem] leading-relaxed text-muted-foreground">
                    {recommendation.destination.shortDescription}
                  </p>

                  <ul className="mt-5 space-y-2">
                    {recommendation.reasons.map((reason) => (
                      <li key={reason} className="flex gap-2.5 text-sm text-charcoal">
                        <Sparkles
                          className="mt-0.5 size-3.5 shrink-0 text-emerald"
                          aria-hidden="true"
                        />
                        {reason}
                      </li>
                    ))}
                  </ul>

                  {recommendation.tour ? (
                    <div className="mt-6 rounded-md border border-border-subtle bg-ivory p-4">
                      <p className="text-[0.75rem] font-medium tracking-wide text-muted-foreground uppercase">
                        A trip that fits
                      </p>
                      <Link
                        href={`/tours/${recommendation.tour.slug}`}
                        className="mt-1 block font-display text-lg text-forest underline-offset-4 hover:underline"
                      >
                        {recommendation.tour.title}
                      </Link>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {recommendation.tour.durationDays} days · from{" "}
                        {formatPrice(recommendation.tour.price)} per person
                      </p>
                    </div>
                  ) : null}

                  <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
                    This is a starting point, not a quote. Send the brief over
                    and a specialist will build the real itinerary and price
                    around everything you have told us.
                  </p>
                </div>
              </article>
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">
                Nothing in our current collection matches that brief exactly —
                send it over and a specialist will suggest something.
              </p>
            )}
          </div>
        ) : null}

        {/* ------------------------------------------------ 7. Contact */}
        {isContact ? (
          <div className="space-y-5">
            <p className="text-[0.9375rem] leading-relaxed text-muted-foreground">
              Last step. Tell us where to send the plan.
            </p>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Full name"
                htmlFor={`${id}-name`}
                required
                error={errors.fullName}
              >
                <Input
                  id={`${id}-name`}
                  autoComplete="name"
                  value={contact.fullName}
                  onChange={(event) => updateContact("fullName", event.target.value)}
                />
              </Field>

              <Field
                label="Email"
                htmlFor={`${id}-email`}
                required
                error={errors.email}
              >
                <Input
                  id={`${id}-email`}
                  type="email"
                  autoComplete="email"
                  value={contact.email}
                  onChange={(event) => updateContact("email", event.target.value)}
                />
              </Field>

              <Field
                label="Phone or WhatsApp"
                htmlFor={`${id}-phone`}
                error={errors.phone}
              >
                <Input
                  id={`${id}-phone`}
                  type="tel"
                  autoComplete="tel"
                  value={contact.phone}
                  onChange={(event) => updateContact("phone", event.target.value)}
                />
              </Field>

              <Field label="Country of residence" htmlFor={`${id}-country`}>
                <Input
                  id={`${id}-country`}
                  autoComplete="country-name"
                  value={contact.country}
                  onChange={(event) => updateContact("country", event.target.value)}
                />
              </Field>
            </div>

            <ChipRadio
              label="How should we reach you?"
              name={`${id}-contact-method`}
              options={[
                { value: "email", label: "Email" },
                { value: "phone", label: "Phone call" },
                { value: "whatsapp", label: "WhatsApp" },
              ]}
              value={contact.preferredContactMethod}
              onChange={(value) => updateContact("preferredContactMethod", value)}
            />

            <Field label="Anything to add?" htmlFor={`${id}-message`}>
              <Textarea
                id={`${id}-message`}
                rows={3}
                value={contact.message}
                onChange={(event) => updateContact("message", event.target.value)}
              />
            </Field>

            <div>
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={contact.consent}
                  onChange={(event) => updateContact("consent", event.target.checked)}
                  className="mt-0.5 size-4 shrink-0 accent-emerald"
                />
                <span className="text-sm leading-relaxed text-charcoal">
                  I agree that Wanderly may use these details to plan this trip,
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
              {errors.consent ? (
                <p role="alert" className="mt-2 text-xs font-medium text-coral-600">
                  {errors.consent}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* --------------------------------------------------- controls */}
        {formError ? (
          <p
            role="alert"
            className="mt-6 flex items-start gap-2 rounded-md border border-coral-600/30 bg-coral-100/60 px-4 py-3 text-sm font-medium text-coral-600"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {formError}
          </p>
        ) : null}

        <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-border-subtle pt-6">
          {stepIndex > 0 ? (
            <Button variant="outline" onClick={back} disabled={pending}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back
            </Button>
          ) : null}

          {isContact ? (
            <Button variant="coral" size="lg" onClick={submit} disabled={pending}>
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Sending…
                </>
              ) : (
                "Get my personalised plan"
              )}
            </Button>
          ) : (
            <Button variant={isResult ? "coral" : "primary"} onClick={next}>
              {isResult ? "Send this brief to a specialist" : "Continue"}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          )}

          {stepIndex > 0 ? (
            <button
              type="button"
              onClick={restart}
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-forest"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Start again
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Matching
// ---------------------------------------------------------------------------

const ENVIRONMENT_CATEGORY: Record<string, string> = {
  beach: "beach",
  island: "beach",
  mountains: "mountains",
  countryside: "mountains",
  city: "city",
};

const ACTIVITY_CATEGORY: Record<string, string> = {
  beaches: "beach",
  diving: "beach",
  wellness: "beach",
  nature: "mountains",
  hiking: "mountains",
  wildlife: "adventure",
  adventure: "adventure",
  history: "culture",
  food: "culture",
  photography: "culture",
  nightlife: "city",
  shopping: "city",
};

/**
 * Score every destination against the brief and return the best fit.
 *
 * Deliberately simple and explainable: every point scored produces a sentence
 * the visitor can read back. On a page whose job is to earn an enquiry, a
 * reason someone can agree with is worth more than a cleverer model nobody can
 * see inside.
 */
function recommend(
  brief: TripBrief,
  destinations: Destination[],
  tours: Tour[],
): Recommendation | null {
  if (destinations.length === 0) return null;

  const scored = destinations.map((destination) => {
    let score = destination.rating; // gentle tiebreak
    const reasons: string[] = [];

    const wanted = ENVIRONMENT_CATEGORY[brief.environment];
    if (wanted && destination.categories.includes(wanted as never)) {
      score += 5;
      reasons.push(`The kind of ${brief.environment} you described`);
    }

    const activityHits = brief.activities.filter((activity) => {
      const category = ACTIVITY_CATEGORY[activity];
      return category && destination.categories.includes(category as never);
    });

    if (activityHits.length > 0) {
      score += activityHits.length * 2;
      reasons.push(`Good for ${activityHits.slice(0, 3).join(", ")}`);
    }

    // Climate is inferred from the destination's categories — the catalogue
    // carries no climate field, and inventing one here would be worse.
    if (brief.climate === "warm" || brief.climate === "tropical") {
      if (destination.categories.includes("beach" as never)) {
        score += 3;
        reasons.push("Warm at most times of year");
      }
    } else if (brief.climate === "cool" || brief.climate === "snow") {
      if (destination.categories.includes("mountains" as never)) {
        score += 3;
        reasons.push("Cool air and high country");
      }
    }

    const perPerson = budgetPerPerson(brief);
    if (perPerson !== null && destination.priceFrom > 0) {
      if (destination.priceFrom <= perPerson) {
        score += 3;
        reasons.push(
          `Trips from ${formatPrice(destination.priceFrom)} sit inside your budget`,
        );
      } else {
        score -= 2;
      }
    }

    if (
      (brief.tripType === "honeymoon" || brief.tripType === "couple") &&
      destination.categories.includes("beach" as never)
    ) {
      score += 2;
      reasons.push("A quiet choice for two");
    }

    return { destination, score, reasons };
  });

  scored.sort((a, b) => b.score - a.score);
  const best = scored[0]!;

  // Prefer a tour at that destination whose length matches the brief.
  const nights = durationToNights(brief.duration);
  const candidates = tours.filter(
    (tour) => tour.destinationSlug === best.destination.slug,
  );

  const tour =
    (nights
      ? candidates.find(
          (candidate) =>
            candidate.durationNights >= nights.min &&
            candidate.durationNights <= nights.max,
        )
      : undefined) ??
    candidates[0] ??
    null;

  const reasons = best.reasons.length
    ? best.reasons
    : [
        `Our highest-rated destination for a ${brief.tripType} trip`,
        `${best.destination.recommendedDuration} is the length we usually suggest`,
      ];

  return { destination: best.destination, tour, reasons: reasons.slice(0, 4) };
}
