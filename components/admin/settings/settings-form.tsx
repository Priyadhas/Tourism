"use client";

import { useState, useTransition } from "react";
import { Loader2, Lock, Save } from "lucide-react";

import { updateSetting } from "@/actions/settings";
import { useToast } from "@/components/admin/shared/toast";
import { Card, CardHeader } from "@/components/admin/shared/ui";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

type Settings = Record<string, unknown>;

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function text(source: Record<string, unknown>, key: string): string {
  const value = source[key];
  return value === null || value === undefined ? "" : String(value);
}

export function SettingsForm({ settings }: { settings: Settings }) {
  const { success, error } = useToast();
  const [pending, startTransition] = useTransition();
  const [saving, setSaving] = useState<string | null>(null);

  const [company, setCompany] = useState(() => {
    const source = record(settings.company_details);
    return {
      name: text(source, "name"),
      tagline: text(source, "tagline"),
      founded: text(source, "founded"),
      registration: text(source, "registration"),
    };
  });

  const [contact, setContact] = useState(() => {
    const source = record(settings.contact_information);
    return {
      email: text(source, "email"),
      phone: text(source, "phone"),
      whatsapp: text(source, "whatsapp"),
      address_street: text(source, "address_street"),
      address_city: text(source, "address_city"),
      address_postcode: text(source, "address_postcode"),
      address_country: text(source, "address_country"),
    };
  });

  const [booking, setBooking] = useState(() => {
    const source = record(settings.booking_settings);
    return {
      child_price_percent: text(source, "child_price_percent") || "75",
      tax_percent: text(source, "tax_percent") || "0",
      deposit_percent: text(source, "deposit_percent") || "20",
      cancellation_window_days: text(source, "cancellation_window_days") || "35",
      max_travellers_per_booking: text(source, "max_travellers_per_booking") || "30",
    };
  });

  const [social, setSocial] = useState(() => {
    const source = record(settings.social_links);
    return {
      instagram: text(source, "instagram"),
      facebook: text(source, "facebook"),
      youtube: text(source, "youtube"),
      linkedin: text(source, "linkedin"),
    };
  });

  function save(key: string, value: unknown) {
    setSaving(key);
    startTransition(async () => {
      const result = await updateSetting(key, value);
      setSaving(null);

      if (result.success) {
        success(result.message ?? "Settings saved.");
      } else {
        error(result.error);
      }
    });
  }

  const saveButton = (key: string) => (
    <Button
      variant="primary"
      size="sm"
      disabled={pending}
      onClick={() =>
        save(
          key,
          key === "company_details"
            ? company
            : key === "contact_information"
              ? contact
              : key === "booking_settings"
                ? booking
                : social,
        )
      }
    >
      {saving === key ? (
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <Save className="size-3.5" aria-hidden="true" />
      )}
      Save
    </Button>
  );

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title="Company details" action={saveButton("company_details")} />
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <Field label="Company name" htmlFor="company-name" required>
            <Input
              id="company-name"
              value={company.name}
              onChange={(event) =>
                setCompany((c) => ({ ...c, name: event.target.value }))
              }
            />
          </Field>
          <Field label="Tagline" htmlFor="company-tagline">
            <Input
              id="company-tagline"
              value={company.tagline}
              onChange={(event) =>
                setCompany((c) => ({ ...c, tagline: event.target.value }))
              }
            />
          </Field>
          <Field label="Founded" htmlFor="company-founded">
            <Input
              id="company-founded"
              value={company.founded}
              onChange={(event) =>
                setCompany((c) => ({ ...c, founded: event.target.value }))
              }
            />
          </Field>
          <Field label="Registration number" htmlFor="company-registration">
            <Input
              id="company-registration"
              value={company.registration}
              onChange={(event) =>
                setCompany((c) => ({ ...c, registration: event.target.value }))
              }
            />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Contact information"
          description="Shown in the footer and in structured data."
          action={saveButton("contact_information")}
        />
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <Field label="Email" htmlFor="contact-email" required>
            <Input
              id="contact-email"
              type="email"
              value={contact.email}
              onChange={(event) =>
                setContact((c) => ({ ...c, email: event.target.value }))
              }
            />
          </Field>
          <Field label="Phone" htmlFor="contact-phone">
            <Input
              id="contact-phone"
              value={contact.phone}
              onChange={(event) =>
                setContact((c) => ({ ...c, phone: event.target.value }))
              }
            />
          </Field>
          <Field label="WhatsApp" htmlFor="contact-whatsapp">
            <Input
              id="contact-whatsapp"
              value={contact.whatsapp}
              onChange={(event) =>
                setContact((c) => ({ ...c, whatsapp: event.target.value }))
              }
            />
          </Field>
          <Field label="Street" htmlFor="contact-street">
            <Input
              id="contact-street"
              value={contact.address_street}
              onChange={(event) =>
                setContact((c) => ({ ...c, address_street: event.target.value }))
              }
            />
          </Field>
          <Field label="City" htmlFor="contact-city">
            <Input
              id="contact-city"
              value={contact.address_city}
              onChange={(event) =>
                setContact((c) => ({ ...c, address_city: event.target.value }))
              }
            />
          </Field>
          <Field label="Postcode" htmlFor="contact-postcode">
            <Input
              id="contact-postcode"
              value={contact.address_postcode}
              onChange={(event) =>
                setContact((c) => ({ ...c, address_postcode: event.target.value }))
              }
            />
          </Field>
          <Field label="Country" htmlFor="contact-country">
            <Input
              id="contact-country"
              value={contact.address_country}
              onChange={(event) =>
                setContact((c) => ({ ...c, address_country: event.target.value }))
              }
            />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Booking rules"
          description="These change what customers are charged."
          action={saveButton("booking_settings")}
        />

        <div className="flex gap-3 border-b border-border-subtle bg-[#fbf3e2] px-5 py-3">
          <Lock className="mt-0.5 size-4 shrink-0 text-[#8a5a12]" aria-hidden="true" />
          <p className="text-sm leading-relaxed text-[#6b4a12]">
            The child percentage and tax rate are read directly by the server
            when it prices a booking. Changing them changes every quote from the
            next request onward. Existing bookings keep the price they were
            taken at.
          </p>
        </div>

        <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field
            label="Child price"
            htmlFor="child-percent"
            required
            hint="Percentage of the adult price. Infants always travel free."
          >
            <Input
              id="child-percent"
              type="number"
              min="0"
              max="100"
              value={booking.child_price_percent}
              onChange={(event) =>
                setBooking((b) => ({ ...b, child_price_percent: event.target.value }))
              }
            />
          </Field>

          <Field label="Tax rate" htmlFor="tax-percent" required hint="Percentage added to the subtotal.">
            <Input
              id="tax-percent"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={booking.tax_percent}
              onChange={(event) =>
                setBooking((b) => ({ ...b, tax_percent: event.target.value }))
              }
            />
          </Field>

          <Field label="Deposit" htmlFor="deposit-percent" required hint="Percentage taken to confirm.">
            <Input
              id="deposit-percent"
              type="number"
              min="0"
              max="100"
              value={booking.deposit_percent}
              onChange={(event) =>
                setBooking((b) => ({ ...b, deposit_percent: event.target.value }))
              }
            />
          </Field>

          <Field
            label="Free cancellation window"
            htmlFor="cancellation-window"
            required
            hint="Days before departure."
          >
            <Input
              id="cancellation-window"
              type="number"
              min="0"
              max="365"
              value={booking.cancellation_window_days}
              onChange={(event) =>
                setBooking((b) => ({
                  ...b,
                  cancellation_window_days: event.target.value,
                }))
              }
            />
          </Field>

          <Field label="Maximum travellers" htmlFor="max-travellers" required>
            <Input
              id="max-travellers"
              type="number"
              min="1"
              max="60"
              value={booking.max_travellers_per_booking}
              onChange={(event) =>
                setBooking((b) => ({
                  ...b,
                  max_travellers_per_booking: event.target.value,
                }))
              }
            />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title="Social links" action={saveButton("social_links")} />
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          {(["instagram", "facebook", "youtube", "linkedin"] as const).map((key) => (
            <Field
              key={key}
              label={key.charAt(0).toUpperCase() + key.slice(1)}
              htmlFor={`social-${key}`}
            >
              <Input
                id={`social-${key}`}
                type="url"
                placeholder="https://"
                value={social[key]}
                onChange={(event) =>
                  setSocial((s) => ({ ...s, [key]: event.target.value }))
                }
              />
            </Field>
          ))}
        </div>
      </Card>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Email provider credentials, the Supabase service-role key and any payment
        provider secrets live in environment variables, never in this table —
        settings rows are readable by the application and some are public.
      </p>
    </div>
  );
}
