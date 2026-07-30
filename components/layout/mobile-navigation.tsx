"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight, Heart, LogIn, Phone, X } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { buttonClasses } from "@/components/ui/button";
import { navigation } from "@/data/site-content";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

interface MobileNavigationProps {
  open: boolean;
  onClose: () => void;
  pathname: string;
  savedCount: number;
}

export function MobileNavigation({
  open,
  onClose,
  pathname,
  savedCount,
}: MobileNavigationProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;

      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled])',
        ),
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-90 lg:hidden">
      <button
        type="button"
        aria-label="Close menu"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-charcoal/50 backdrop-blur-[2px] motion-safe:animate-[fade-in_200ms_ease-out]"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        className="on-dark absolute inset-y-0 right-0 flex w-[min(22rem,92vw)] flex-col bg-forest text-white shadow-panel motion-safe:animate-[rise-in_280ms_var(--ease-out-soft)]"
      >
        <div className="flex items-center justify-between border-b border-white/12 px-6 py-5">
          <Logo tone="light" />
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="grid size-10 place-items-center rounded-full border border-white/25 transition-colors hover:bg-white/12"
          >
            <X className="size-4.5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Main" className="flex-1 overflow-y-auto px-6 py-8">
          <ul className="space-y-1">
            {navigation.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center justify-between rounded-md px-3 py-3.5 font-display text-2xl transition-colors",
                      active ? "text-sand" : "text-white hover:text-sand",
                    )}
                  >
                    {item.label}
                    <ArrowRight className="size-4 opacity-45" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-8 border-t border-white/12 pt-6">
            <Link
              href="/saved-trips"
              onClick={onClose}
              className="flex items-center gap-3 rounded-md px-3 py-3 text-[0.9375rem] text-white/85 transition-colors hover:text-white"
            >
              <Heart className="size-4" aria-hidden="true" />
              Saved trips
              {savedCount > 0 ? (
                <span className="ml-auto rounded-full bg-coral px-2 py-0.5 text-xs font-semibold text-charcoal">
                  {savedCount}
                </span>
              ) : null}
            </Link>
            <Link
              href="/login"
              onClick={onClose}
              className="flex items-center gap-3 rounded-md px-3 py-3 text-[0.9375rem] text-white/85 transition-colors hover:text-white"
            >
              <LogIn className="size-4" aria-hidden="true" />
              Log in
            </Link>
            <a
              href={siteConfig.contact.phoneHref}
              className="flex items-center gap-3 rounded-md px-3 py-3 text-[0.9375rem] text-white/85 transition-colors hover:text-white"
            >
              <Phone className="size-4" aria-hidden="true" />
              {siteConfig.contact.phone}
            </a>
          </div>
        </nav>

        <div className="border-t border-white/12 p-6">
          <Link
            href="/trip-planner"
            onClick={onClose}
            className={buttonClasses("coral", "lg", "w-full")}
          >
            Plan My Trip
          </Link>
        </div>
      </div>
    </div>
  );
}
