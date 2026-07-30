"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Archive,
  CalendarRange,
  ChevronDown,
  CreditCard,
  FileClock,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Menu,
  MessageSquare,
  Package,
  Settings,
  Shield,
  Tags,
  Ticket,
  Users,
  X,
} from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { can, ROLE_LABELS, type Capability } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import type { AppRole } from "@/types/database.types";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  capability?: Capability;
  /** Shown as a count chip, e.g. new enquiries awaiting a reply. */
  badge?: number;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

/**
 * Navigation is filtered by capability so nobody is offered a page that will
 * bounce them. That is a usability decision — the route itself is protected by
 * the middleware and by `requireRole()` inside each page.
 */
function buildNav(counts: { newEnquiries: number; pendingBookings: number }): NavSection[] {
  return [
    {
      title: "Overview",
      items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }],
    },
    {
      title: "Pipeline",
      items: [
        {
          href: "/admin/enquiries",
          label: "Enquiries",
          icon: MessageSquare,
          capability: "enquiries.view",
          badge: counts.newEnquiries,
        },
        {
          href: "/admin/bookings",
          label: "Bookings",
          icon: Ticket,
          capability: "bookings.view",
          badge: counts.pendingBookings,
        },
        {
          href: "/admin/payments",
          label: "Payments",
          icon: CreditCard,
          capability: "bookings.payments",
        },
      ],
    },
    {
      title: "Catalogue",
      items: [
        {
          href: "/admin/packages",
          label: "Packages",
          icon: Package,
          capability: "packages.view",
        },
        {
          href: "/admin/destinations",
          label: "Destinations",
          icon: MapPinned,
          capability: "destinations.view",
        },
        {
          href: "/admin/categories",
          label: "Categories",
          icon: Tags,
          capability: "categories.manage",
        },
        {
          href: "/admin/availability",
          label: "Availability",
          icon: CalendarRange,
          capability: "availability.manage",
        },
      ],
    },
    {
      title: "People",
      items: [
        {
          href: "/admin/customers",
          label: "Customers",
          icon: Users,
          capability: "customers.view",
        },
        {
          href: "/admin/staff",
          label: "Staff",
          icon: Shield,
          capability: "staff.manage",
        },
      ],
    },
    {
      title: "System",
      items: [
        {
          href: "/admin/archive",
          label: "Archive",
          icon: Archive,
          capability: "records.archive",
        },
        {
          href: "/admin/audit-logs",
          label: "Audit log",
          icon: FileClock,
          capability: "audit.view",
        },
        {
          href: "/admin/settings",
          label: "Settings",
          icon: Settings,
          capability: "settings.manage",
        },
      ],
    },
  ];
}

interface SidebarProps {
  role: AppRole;
  name: string;
  email: string;
  counts: { newEnquiries: number; pendingBookings: number };
  signOut: () => Promise<void>;
}

export function AdminSidebar({ role, name, email, counts, signOut }: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the drawer and user menu on navigation, including via back/forward.
  // Same render-time pattern the public header uses.
  const [lastPathname, setLastPathname] = useState(pathname);

  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setMobileOpen(false);
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!mobileOpen) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [mobileOpen]);

  const sections = buildNav(counts).filter((section) =>
    section.items.some((item) => !item.capability || can(role, item.capability)),
  );

  const nav = (
    <nav aria-label="Admin" className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
      {sections.map((section) => {
        const visible = section.items.filter(
          (item) => !item.capability || can(role, item.capability),
        );

        if (visible.length === 0) return null;

        return (
          <div key={section.title}>
            <p className="px-3 pb-2 text-[0.6875rem] font-semibold tracking-wider text-white/40 uppercase">
              {section.title}
            </p>
            <ul className="space-y-0.5">
              {visible.map((item) => {
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-md px-3 py-2.5 text-[0.9375rem] transition-colors duration-200",
                        active
                          ? "bg-white/12 font-medium text-white"
                          : "text-white/70 hover:bg-white/8 hover:text-white",
                      )}
                    >
                      <item.icon className="size-4 shrink-0" aria-hidden="true" />
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge && item.badge > 0 ? (
                        <span className="rounded-full bg-coral px-2 py-0.5 text-[0.6875rem] font-semibold text-charcoal">
                          {item.badge > 99 ? "99+" : item.badge}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  const userMenu = (
    <div className="relative border-t border-white/12 p-3">
      <button
        type="button"
        onClick={() => setMenuOpen((open) => !open)}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors hover:bg-white/8"
      >
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald text-sm font-semibold text-white"
        >
          {initials(name || email)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-white">
            {name || email}
          </span>
          <span className="block truncate text-xs text-white/55">
            {ROLE_LABELS[role]}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-white/55 transition-transform",
            menuOpen && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {menuOpen ? (
        <div
          role="menu"
          className="absolute right-3 bottom-full left-3 mb-1 overflow-hidden rounded-md border border-white/12 bg-forest-700 shadow-panel"
        >
          <Link
            href="/"
            role="menuitem"
            className="block px-4 py-3 text-sm text-white/80 transition-colors hover:bg-white/8 hover:text-white"
          >
            View the website
          </Link>
          <form action={signOut}>
            <button
              type="submit"
              role="menuitem"
              className="flex w-full items-center gap-2 border-t border-white/10 px-4 py-3 text-left text-sm text-white/80 transition-colors hover:bg-white/8 hover:text-white"
            >
              <LogOut className="size-4" aria-hidden="true" />
              Sign out
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="on-dark sticky top-0 z-70 flex h-16 items-center justify-between gap-3 border-b border-white/12 bg-forest px-4 lg:hidden">
        <Logo tone="light" />
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open admin menu"
          aria-expanded={mobileOpen}
          className="grid size-10 place-items-center rounded-full text-white transition-colors hover:bg-white/12"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
      </div>

      {/* Desktop sidebar */}
      <aside className="on-dark sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r border-white/10 bg-forest lg:flex">
        <div className="flex h-16 items-center border-b border-white/12 px-5">
          <Logo tone="light" />
        </div>
        {nav}
        {userMenu}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-90 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            tabIndex={-1}
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default bg-charcoal/55 backdrop-blur-[2px] motion-safe:animate-[fade-in_200ms_ease-out]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Admin menu"
            className="on-dark absolute inset-y-0 left-0 flex w-[min(17rem,88vw)] flex-col bg-forest shadow-panel motion-safe:animate-[rise-in_260ms_var(--ease-out-soft)]"
          >
            <div className="flex h-16 items-center justify-between border-b border-white/12 px-5">
              <Logo tone="light" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="grid size-9 place-items-center rounded-full border border-white/25 text-white transition-colors hover:bg-white/12"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            {nav}
            {userMenu}
          </div>
        </div>
      ) : null}
    </>
  );
}

function initials(value: string): string {
  const parts = value.trim().split(/[\s@.]+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
}
