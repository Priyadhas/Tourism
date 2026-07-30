"use client";

import { useId, useState, type FormEvent } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn, delay, isValidEmail } from "@/lib/utils";
import type { FormStatus } from "@/types";

interface NewsletterFormProps {
  tone?: "dark" | "light";
  compact?: boolean;
  className?: string;
}

export function NewsletterForm({
  tone = "dark",
  compact = false,
  className,
}: NewsletterFormProps) {
  const inputId = useId();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<FormStatus>("idle");
  const [error, setError] = useState("");
  const light = tone === "light";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!email.trim()) {
      setError("Enter your email address so we know where to send it.");
      setStatus("error");
      return;
    }
    if (!isValidEmail(email)) {
      setError("That email address doesn't look right — please check it.");
      setStatus("error");
      return;
    }

    setError("");
    setStatus("submitting");

    // Mock submission; swap for a real endpoint when the API is available.
    await delay(900);
    setStatus("success");
    setEmail("");
  }

  if (status === "success") {
    return (
      <p
        role="status"
        className={cn(
          "flex items-center gap-3 rounded-md px-5 py-4 text-[0.9375rem]",
          light
            ? "bg-white/12 text-white"
            : "bg-emerald/10 text-emerald-600",
          className,
        )}
      >
        <Check className="size-5 shrink-0" aria-hidden="true" />
        You&rsquo;re on the list. The next dispatch goes out at the start of the
        month.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={cn("w-full", className)}>
      <label htmlFor={inputId} className="sr-only">
        Email address
      </label>
      <div
        className={cn(
          "flex flex-col gap-3",
          compact ? "sm:flex-row" : "sm:flex-row sm:gap-2",
        )}
      >
        <input
          id={inputId}
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          disabled={status === "submitting"}
          aria-invalid={status === "error"}
          aria-describedby={status === "error" ? `${inputId}-error` : undefined}
          onChange={(event) => {
            setEmail(event.target.value);
            if (status === "error") setStatus("idle");
          }}
          className={cn(
            "min-h-12 w-full rounded-full px-5 text-[0.9375rem] transition-colors duration-200 disabled:opacity-60",
            light
              ? "border border-white/25 bg-white/12 text-white placeholder:text-white/55 focus:border-sand focus:outline-none"
              : "border border-border-subtle bg-white text-charcoal placeholder:text-olive focus:border-emerald focus:outline-none",
            status === "error" && "border-coral",
          )}
        />
        <Button
          type="submit"
          variant={light ? "coral" : "primary"}
          size="md"
          disabled={status === "submitting"}
          className={cn("shrink-0", compact ? "sm:w-auto" : "")}
        >
          {status === "submitting" ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Subscribing…
            </>
          ) : (
            <>
              Subscribe
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
      {status === "error" ? (
        <p
          id={`${inputId}-error`}
          role="alert"
          className={cn(
            "mt-2.5 text-xs font-medium",
            light ? "text-coral-100" : "text-coral-600",
          )}
        >
          {error}
        </p>
      ) : null}
    </form>
  );
}
