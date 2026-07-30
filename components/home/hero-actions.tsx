"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowRight, Play } from "lucide-react";

import { Dialog } from "@/components/ui/dialog";
import { ButtonLink, Button } from "@/components/ui/button";
import { photo } from "@/lib/utils";

export function HeroActions() {
  const [storyOpen, setStoryOpen] = useState(false);

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <ButtonLink href="/destinations" variant="coral" size="lg">
          Explore Destinations
          <ArrowRight className="size-4" aria-hidden="true" />
        </ButtonLink>
        <Button variant="light" size="lg" onClick={() => setStoryOpen(true)}>
          <Play className="size-4" aria-hidden="true" />
          Watch Our Story
        </Button>
      </div>

      <Dialog
        open={storyOpen}
        onClose={() => setStoryOpen(false)}
        title="Twelve years of designing journeys"
        description="A short film about how a Wanderly trip is put together — and the guides who make it work."
        size="xl"
      >
        <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-forest">
          <Image
            src={photo("1504609773096-104ff2c73ba4", 1400)}
            alt="A film still: travel notebook, camera and compass laid out on a wooden table"
            fill
            sizes="(max-width: 768px) 100vw, 800px"
            className="object-cover opacity-70"
          />
          <div className="absolute inset-0 grid place-items-center">
            <span className="grid size-16 place-items-center rounded-full bg-white/90 text-forest shadow-lifted">
              <Play className="ml-0.5 size-6" aria-hidden="true" />
            </span>
          </div>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">
          The film runs for four minutes and is captioned. Prefer to read it?
          Our story is written out in full on the{" "}
          <a
            href="/about"
            className="font-medium text-emerald underline underline-offset-4"
          >
            about page
          </a>
          .
        </p>
      </Dialog>
    </>
  );
}
