"use client";

import { useEffect } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";

import { Button, ButtonLink } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface the failure for whatever monitoring is wired up in production.
    console.error(error);
  }, [error]);

  return (
    <section className="flex min-h-[70svh] items-center">
      <div className="container-page py-24 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-coral-100 text-coral-600">
          <TriangleAlert className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mx-auto mt-6 max-w-xl text-[clamp(1.75rem,1.4rem+1.8vw,2.75rem)] leading-tight text-forest">
          Something went wrong on our side
        </h1>
        <p className="mx-auto mt-4 max-w-md text-[0.9375rem] leading-relaxed text-muted-foreground">
          The page failed to load. Try again — and if it keeps happening, call
          us and we will sort it out directly.
        </p>
        {error.digest ? (
          <p className="mt-3 font-mono text-xs text-olive">
            Reference: {error.digest}
          </p>
        ) : null}
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button variant="primary" size="lg" onClick={reset}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Try again
          </Button>
          <ButtonLink href="/contact" variant="outline" size="lg">
            Contact us
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
