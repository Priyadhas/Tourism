"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, Loader2, LogIn } from "lucide-react";

import { signInAdmin } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import type { ActionResult } from "@/lib/utils/result";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant="primary"
      size="lg"
      disabled={pending}
      className="w-full"
    >
      {pending ? (
        <>
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Signing in…
        </>
      ) : (
        <>
          <LogIn className="size-4" aria-hidden="true" />
          Sign in
        </>
      )}
    </Button>
  );
}

export function AdminLoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [state, formAction] = useActionState<
    ActionResult<{ redirectTo: string }> | null,
    FormData
  >(signInAdmin, null);

  // Redirect from the client once the server confirms the session, so the
  // freshly-set auth cookies are in place before the dashboard renders.
  useEffect(() => {
    if (state?.success && state.data?.redirectTo) {
      router.replace(state.data.redirectTo);
      router.refresh();
    }
  }, [state, router]);

  const fieldErrors = state && !state.success ? state.fieldErrors : undefined;

  return (
    <form action={formAction} noValidate className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />

      <Field
        label="Email"
        htmlFor="admin-email"
        required
        error={fieldErrors?.email?.[0]}
      >
        <Input
          id="admin-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          required
          data-autofocus
          aria-invalid={Boolean(fieldErrors?.email)}
        />
      </Field>

      <Field
        label="Password"
        htmlFor="admin-password"
        required
        error={fieldErrors?.password?.[0]}
      >
        <Input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(fieldErrors?.password)}
        />
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2.5 text-sm text-charcoal">
          <input
            type="checkbox"
            name="rememberMe"
            className="size-4 accent-emerald"
          />
          Keep me signed in
        </label>

        <Link
          href="/forgot-password"
          className="text-sm font-medium text-emerald underline underline-offset-4"
        >
          Forgot password?
        </Link>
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
