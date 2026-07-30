import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import type { ImageAsset } from "@/types";

interface AuthShellProps {
  eyebrow?: string;
  title: string;
  description?: string;
  /** Background photograph. Sits behind a scrim so the card stays readable. */
  image: ImageAsset;
  children: ReactNode;
  /** Rendered under the card — sign-up prompts, staff links and so on. */
  footer?: ReactNode;
  className?: string;
}

/**
 * Centred layout for the customer auth pages.
 *
 * The card is centred in the viewport rather than stacked under a page hero:
 * these screens have one job, and a hero pushes the only thing that matters
 * below the fold. `min-h-svh` plus the header's height as padding means the
 * card lands in the optical centre of the space actually available.
 *
 * Shared by sign in, sign up, forgot password and reset password so the four
 * screens stay identical — they are the same moment in different words.
 */
export function AuthShell({
  eyebrow,
  title,
  description,
  image,
  children,
  footer,
  className,
}: AuthShellProps) {
  return (
    <div className="relative grid min-h-svh place-items-center px-5 pt-24 pb-16 lg:pt-28">
      {/* Background */}
      <div className="absolute inset-0 -z-10">
        <Image
          src={image.src}
          alt={image.alt}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        {/*
          Two layers: a wash that keeps the header's white nav legible against a
          bright sky, and a stronger vignette behind the card itself.
        */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-charcoal/55 via-charcoal/35 to-charcoal/60"
        />
      </div>

      <div className={cn("w-full max-w-md", className)}>
        {/* No logo here — the site header above already carries it. */}
        <div className="mb-7 text-center">
          {eyebrow ? (
            <p className="eyebrow text-sand">{eyebrow}</p>
          ) : null}

          <h1 className="mt-2 font-display text-[clamp(1.875rem,1.5rem+1.4vw,2.5rem)] leading-tight text-white">
            {title}
          </h1>

          {description ? (
            <p className="mx-auto mt-3 max-w-sm text-[0.9375rem] leading-relaxed text-white/75">
              {description}
            </p>
          ) : null}
        </div>

        <div className="rounded-xl bg-ivory p-6 shadow-panel sm:p-8">
          {children}
        </div>

        {footer ? (
          <div className="mt-6 text-center text-sm text-white/75">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}

/** Link styled for use inside an AuthShell footer, where the ground is dark. */
export function AuthShellLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="font-medium text-sand underline underline-offset-4 transition-colors hover:text-white"
    >
      {children}
    </Link>
  );
}
