"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Heart, Menu, Search } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { SiteSearch } from "@/components/layout/site-search";
import { buttonClasses } from "@/components/ui/button";
import { navigation } from "@/data/site-content";
import { useSavedTrips } from "@/hooks/use-saved-trips";
import { cn } from "@/lib/utils";

export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { items, hydrated } = useSavedTrips();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close transient UI when the route changes, including on back/forward.
  const [lastPathname, setLastPathname] = useState(pathname);
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setMenuOpen(false);
    setSearchOpen(false);
  }

  const savedCount = hydrated ? items.length : 0;
  const solid = scrolled;

  const iconButton = cn(
    "grid size-10 place-items-center rounded-full transition-colors duration-300",
    solid
      ? "text-forest hover:bg-forest/8"
      : "text-white hover:bg-white/15",
  );

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-200 focus:rounded-full focus:bg-forest focus:px-5 focus:py-3 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>

      <header
        className={cn(
          "fixed inset-x-0 top-0 z-80 transition-[background-color,box-shadow,backdrop-filter] duration-500 ease-[var(--ease-out-soft)]",
          solid
            ? "bg-ivory/88 shadow-soft backdrop-blur-xl"
            : "bg-transparent",
          !solid && "on-dark",
        )}
      >
        <div className="container-page flex h-18 items-center justify-between gap-6 lg:h-20">
          <Logo tone={solid ? "dark" : "light"} />

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {navigation.map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative inline-flex min-h-10 items-center rounded-full px-4 text-[0.9375rem] transition-colors duration-300",
                        solid
                          ? active
                            ? "text-emerald"
                            : "text-charcoal hover:text-emerald"
                          : active
                            ? "text-sand"
                            : "text-white/90 hover:text-white",
                      )}
                    >
                      {item.label}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute inset-x-4 -bottom-0.5 h-px origin-left scale-x-0 transition-transform duration-300 ease-[var(--ease-out-soft)]",
                          solid ? "bg-emerald" : "bg-sand",
                          active && "scale-x-100",
                        )}
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className={iconButton}
              aria-label="Search destinations, tours and stories"
            >
              <Search className="size-[1.15rem]" aria-hidden="true" />
            </button>

            <Link
              href="/saved-trips"
              className={cn(iconButton, "relative")}
              aria-label={
                savedCount > 0
                  ? `Saved trips, ${savedCount} saved`
                  : "Saved trips"
              }
            >
              <Heart className="size-[1.15rem]" aria-hidden="true" />
              {savedCount > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full bg-coral px-1 text-[0.6875rem] font-semibold text-charcoal"
                >
                  {savedCount}
                </span>
              ) : null}
            </Link>

            <Link
              href="/login"
              className={cn(
                "ml-1 hidden min-h-10 items-center rounded-full px-4 text-[0.9375rem] font-medium transition-colors duration-300 sm:inline-flex",
                solid
                  ? "text-charcoal hover:bg-forest/8 hover:text-emerald"
                  : "text-white/90 hover:bg-white/15 hover:text-white",
              )}
            >
              Log in
            </Link>

            <Link
              href="/trip-planner"
              className={buttonClasses(
                solid ? "primary" : "light",
                "sm",
                "hidden sm:inline-flex",
              )}
            >
              Plan My Trip
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className={cn(iconButton, "lg:hidden")}
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <MobileNavigation
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        pathname={pathname}
        savedCount={savedCount}
      />
      <SiteSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
