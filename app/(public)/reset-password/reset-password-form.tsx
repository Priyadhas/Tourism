"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from "lucide-react";

import { updatePassword } from "@/actions/auth";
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
          Saving…
        </>
      ) : (
        <>
          <KeyRound className="size-4" aria-hidden="true" />
          Set new password
        </>
      )}
    </Button>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const [state, formAction] = useActionState<ActionResult | null, FormData>(
    updatePassword,
    null,
  );

  useEffect(() => {
    if (!state?.success) return;

    // Give the confirmation a moment to be read before moving on.
    const timer = window.setTimeout(() => {
      router.replace("/account");
      router.refresh();
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [state, router]);

  if (state?.success) {
    return (
      <div role="status" className="text-center">
        <CheckCircle2 className="mx-auto size-10 text-emerald" aria-hidden="true" />
        <h2 className="mt-5 font-display text-xl text-forest">Password updated</h2>
        <p className="mt-3 text-[0.9375rem] text-muted-foreground">
          Taking you to your account…
        </p>
      </div>
    );
  }

  const fieldErrors = state && !state.success ? state.fieldErrors : undefined;
  const expired = state && !state.success && /expired/i.test(state.error);

  return (
    <form action={formAction} noValidate className="space-y-5">
      <Field
        label="New password"
        htmlFor="reset-password"
        required
        hint="At least 10 characters."
        error={fieldErrors?.password?.[0]}
      >
        <Input
          id="reset-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          data-autofocus
          aria-invalid={Boolean(fieldErrors?.password)}
        />
      </Field>

      <Field
        label="Confirm new password"
        htmlFor="reset-confirm"
        required
        error={fieldErrors?.confirmPassword?.[0]}
      >
        <Input
          id="reset-confirm"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={Boolean(fieldErrors?.confirmPassword)}
        />
      </Field>

      {state && !state.success ? (
        <div
          role="alert"
          className="rounded-md border border-coral-600/30 bg-coral-100/60 px-4 py-3"
        >
          <p className="flex items-start gap-2 text-sm font-medium text-coral-600">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {state.error}
          </p>
          {expired ? (
            <p className="mt-2 pl-6 text-sm">
              <Link
                href="/forgot-password"
                className="font-medium text-emerald underline underline-offset-4"
              >
                Request a new reset link
              </Link>
            </p>
          ) : null}
        </div>
      ) : null}

      <SubmitButton />
    </form>
  );
}
