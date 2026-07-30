"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Loader2, UserPlus } from "lucide-react";

import { signUpCustomer } from "@/actions/auth";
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
          Creating your account…
        </>
      ) : (
        <>
          <UserPlus className="size-4" aria-hidden="true" />
          Create account
        </>
      )}
    </Button>
  );
}

export function SignUpForm() {
  const [state, formAction] = useActionState<
    ActionResult<{ redirectTo: string }> | null,
    FormData
  >(signUpCustomer, null);

  // Success is a message, not a redirect: the account is not usable until the
  // email is confirmed, so sending them to a sign-in form would just fail.
  if (state?.success) {
    return (
      <div role="status" className="text-center">
        <CheckCircle2 className="mx-auto size-10 text-emerald" aria-hidden="true" />
        <h2 className="mt-5 font-display text-xl text-forest">Check your inbox</h2>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
          {state.message ?? "Confirm your email address to finish setting up your account."}
        </p>
        <p className="mt-5 text-sm text-muted-foreground">
          <Link href="/login" className="font-medium text-emerald underline underline-offset-4">
            Back to sign in
          </Link>
        </p>
      </div>
    );
  }

  const fieldErrors = state && !state.success ? state.fieldErrors : undefined;

  return (
    <form action={formAction} noValidate className="space-y-5">
      <Field
        label="Full name"
        htmlFor="signup-name"
        required
        error={fieldErrors?.fullName?.[0]}
      >
        <Input
          id="signup-name"
          name="fullName"
          autoComplete="name"
          required
          data-autofocus
          aria-invalid={Boolean(fieldErrors?.fullName)}
        />
      </Field>

      <Field label="Email" htmlFor="signup-email" required error={fieldErrors?.email?.[0]}>
        <Input
          id="signup-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          aria-invalid={Boolean(fieldErrors?.email)}
        />
      </Field>

      <Field label="Phone" htmlFor="signup-phone" error={fieldErrors?.phone?.[0]}>
        <Input id="signup-phone" name="phone" type="tel" autoComplete="tel" />
      </Field>

      <Field
        label="Password"
        htmlFor="signup-password"
        required
        hint="At least 10 characters. Length beats complexity."
        error={fieldErrors?.password?.[0]}
      >
        <Input
          id="signup-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          aria-invalid={Boolean(fieldErrors?.password)}
        />
      </Field>

      <Field
        label="Confirm password"
        htmlFor="signup-confirm"
        required
        error={fieldErrors?.confirmPassword?.[0]}
      >
        <Input
          id="signup-confirm"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={Boolean(fieldErrors?.confirmPassword)}
        />
      </Field>

      <div>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="acceptTerms"
            className="mt-0.5 size-4 shrink-0 accent-emerald"
          />
          <span className="text-sm leading-relaxed text-charcoal">
            I accept the{" "}
            <Link href="/terms" className="font-medium text-emerald underline underline-offset-4">
              booking conditions
            </Link>{" "}
            and the{" "}
            <Link
              href="/privacy-policy"
              className="font-medium text-emerald underline underline-offset-4"
            >
              privacy policy
            </Link>
            .
          </span>
        </label>
        {fieldErrors?.acceptTerms?.[0] ? (
          <p role="alert" className="mt-2 text-xs font-medium text-coral-600">
            {fieldErrors.acceptTerms[0]}
          </p>
        ) : null}
      </div>

      {state && !state.success ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-md border border-coral-600/30 bg-coral-100/60 px-4 py-3 text-sm font-medium text-coral-600"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      ) : null}

      <SubmitButton />
    </form>
  );
}
