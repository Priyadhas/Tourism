"use client";

import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";

import { updateOwnProfile } from "@/actions/customers";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

/**
 * A customer editing their own details.
 *
 * Only three fields, and that is the point: role, account status and email are
 * not editable here, and the database refuses them even if this form were
 * modified to send them.
 */
export function AccountForm({
  fullName,
  phone,
  country,
}: {
  fullName: string;
  phone: string;
  country: string;
}) {
  const [pending, startTransition] = useTransition();
  const [values, setValues] = useState({ fullName, phone, country });
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    setFieldErrors({});

    startTransition(async () => {
      const result = await updateOwnProfile({
        fullName: values.fullName,
        phone: values.phone || undefined,
        country: values.country || undefined,
      });

      if (result.success) {
        setMessage(result.message ?? "Saved.");
      } else {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <Field
        label="Full name"
        htmlFor="account-name"
        required
        error={fieldErrors.fullName?.[0]}
      >
        <Input
          id="account-name"
          autoComplete="name"
          value={values.fullName}
          disabled={pending}
          onChange={(event) =>
            setValues((current) => ({ ...current, fullName: event.target.value }))
          }
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone" htmlFor="account-phone" error={fieldErrors.phone?.[0]}>
          <Input
            id="account-phone"
            type="tel"
            autoComplete="tel"
            value={values.phone}
            disabled={pending}
            onChange={(event) =>
              setValues((current) => ({ ...current, phone: event.target.value }))
            }
          />
        </Field>

        <Field label="Country" htmlFor="account-country" error={fieldErrors.country?.[0]}>
          <Input
            id="account-country"
            autoComplete="country-name"
            value={values.country}
            disabled={pending}
            onChange={(event) =>
              setValues((current) => ({ ...current, country: event.target.value }))
            }
          />
        </Field>
      </div>

      {message ? (
        <p
          role="status"
          className="flex items-center gap-2 rounded-md border border-emerald/30 bg-emerald/8 px-4 py-3 text-sm font-medium text-emerald"
        >
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          {message}
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-md border border-coral-600/30 bg-coral-100/60 px-4 py-3 text-sm font-medium text-coral-600"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}

      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Saving…
          </>
        ) : (
          <>
            <Save className="size-4" aria-hidden="true" />
            Save details
          </>
        )}
      </Button>
    </form>
  );
}
