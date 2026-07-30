"use client";

import Image from "next/image";
import { useCallback, useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

import type { ImageAsset } from "@/types";

interface LightboxProps {
  images: ImageAsset[];
  index: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

/** Full-screen image viewer with keyboard navigation and a focus-safe close. */
export function Lightbox({
  images,
  index,
  onClose,
  onNavigate,
}: LightboxProps) {
  const open = index !== null;

  const step = useCallback(
    (direction: -1 | 1) => {
      if (index === null) return;
      onNavigate((index + direction + images.length) % images.length);
    },
    [index, images.length, onNavigate],
  );

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };

    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose, step]);

  if (index === null) return null;
  const image = images[index];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Image ${index + 1} of ${images.length}`}
      className="fixed inset-0 z-100 flex flex-col bg-charcoal/95 motion-safe:animate-[fade-in_220ms_ease-out]"
    >
      <div className="flex items-center justify-between px-5 py-4 text-white/80 sm:px-8">
        <p className="text-sm tabular-nums">
          {index + 1} / {images.length}
        </p>
        <button
          type="button"
          onClick={onClose}
          autoFocus
          aria-label="Close gallery"
          className="grid size-11 place-items-center rounded-full border border-white/25 text-white transition-colors hover:bg-white/12"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="relative flex-1">
        <Image
          key={image.src}
          src={image.src}
          alt={image.alt}
          fill
          sizes="100vw"
          className="object-contain motion-safe:animate-[fade-in_260ms_ease-out]"
        />
      </div>

      <div className="flex items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous image"
          className="grid size-12 shrink-0 place-items-center rounded-full border border-white/25 text-white transition-colors hover:bg-white/12"
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <p className="max-w-xl text-center text-sm text-white/75">
          {image.caption ?? image.alt}
        </p>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Next image"
          className="grid size-12 shrink-0 place-items-center rounded-full border border-white/25 text-white transition-colors hover:bg-white/12"
        >
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
