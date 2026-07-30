"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, Loader2, Mail } from "lucide-react";

import { requestPasswordReset } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import type { ActionResult } from "@/lib/utils/result";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" variant="primary" size="lg" disabled={pending} className="w-full">
      {pending ? (
        <>
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Sending…
        </>
      ) : (
        <>
          <Mail className="size-4" aria-hidden="true" />
          Send reset link
        </>
      )}
    </Button>
  );
}

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState<ActionResult | null, FormData>(
    requestPasswordReset,
    null,
  );

  /**
   * The success message is identical whether or not the address has an account.
   * Saying "no account found" would confirm which addresses are registered,
   * which is exactly what someone probing for accounts is after.
   */
  if (state?.success) {
    return (
      <div role="status" className="text-center">
        <CheckCircle2 className="mx-auto size-10 text-emerald" aria-hidden="true" />
        <h2 className="mt-5 font-display text-xl text-forest">Check your inbox</h2>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
          {state.message}
        </p>
        <p className="mt-4 text-xs text-muted-foreground">
          The link is valid for one hour. If nothing arrives, check your spam
          folder before trying again.
        </p>
      </div>
    );
  }

  const fieldErrors = state && !state.success ? state.fieldErrors : undefined;

  return (
    <form action={formAction} noValidate className="space-y-5">
      <Field
        label="Email"
        htmlFor="forgot-email"
        required
        hint="The address you signed up with."
        error={fieldErrors?.email?.[0]}
      >
        <Input
          id="forgot-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          data-autofocus
          aria-invalid={Boolean(fieldErrors?.email)}
        />
      </Field>

      <SubmitButton />
    </form>
  );
}
