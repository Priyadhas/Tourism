"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, Loader2, LogIn } from "lucide-react";

import { signInCustomer } from "@/actions/auth";
import { syncSavedTrips } from "@/actions/saved-trips";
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

/** Reads the shortlist this device built while signed out. */
function readLocalShortlist(): { packageSlugs: string[]; destinationSlugs: string[] } {
  try {
    const raw = window.localStorage.getItem("wanderly:saved-trips");
    if (!raw) return { packageSlugs: [], destinationSlugs: [] };

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { packageSlugs: [], destinationSlugs: [] };

    const packageSlugs: string[] = [];
    const destinationSlugs: string[] = [];

    for (const item of parsed) {
      if (typeof item !== "object" || item === null) continue;
      const entry = item as { id?: unknown; type?: unknown };
      if (typeof entry.id !== "string") continue;
      if (entry.type === "tour") packageSlugs.push(entry.id);
      if (entry.type === "destination") destinationSlugs.push(entry.id);
    }

    return { packageSlugs, destinationSlugs };
  } catch {
    return { packageSlugs: [], destinationSlugs: [] };
  }
}

export function CustomerLoginForm({
  next,
  initialError,
}: {
  next?: string;
  initialError?: string;
}) {
  const router = useRouter();
  const [state, formAction] = useActionState<
    ActionResult<{ redirectTo: string }> | null,
    FormData
  >(signInCustomer, null);

  useEffect(() => {
    if (!state?.success || !state.data?.redirectTo) return;

    const destination = state.data.redirectTo;

    // Merge anything shortlisted on this device before signing in, so a visitor
    // who saved three trips as a guest keeps them on their account.
    void (async () => {
      const shortlist = readLocalShortlist();

      if (shortlist.packageSlugs.length || shortlist.destinationSlugs.length) {
        await syncSavedTrips(shortlist);
      }

      router.replace(destination);
      router.refresh();
    })();
  }, [state, router]);

  const fieldErrors = state && !state.success ? state.fieldErrors : undefined;
  const errorMessage = state && !state.success ? state.error : initialError;

  return (
    <form action={formAction} noValidate className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />

      <Field label="Email" htmlFor="login-email" required error={fieldErrors?.email?.[0]}>
        <Input
          id="login-email"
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
        htmlFor="login-password"
        required
        error={fieldErrors?.password?.[0]}
      >
        <Input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(fieldErrors?.password)}
        />
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2.5 text-sm text-charcoal">
          <input type="checkbox" name="rememberMe" className="size-4 accent-emerald" />
          Keep me signed in
        </label>

        <Link
          href="/forgot-password"
          className="text-sm font-medium text-emerald underline underline-offset-4"
        >
          Forgot password?
        </Link>
      </div>

      {errorMessage ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-md border border-coral-600/30 bg-coral-100/60 px-4 py-3 text-sm font-medium text-coral-600"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {errorMessage}
        </p>
      ) : null}

      <SubmitButton />
    </form>
  );
}
