import { signOutAdmin } from "@/actions/auth";
import { AdminSidebar } from "@/components/admin/shared/sidebar";
import { ToastProvider } from "@/components/admin/shared/toast";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/**
 * The authenticated dashboard shell — the second of three gates.
 *
 *   1. middleware.ts redirects unauthenticated or non-staff visitors. Fast, but
 *      skippable by anything that does not match its matcher.
 *   2. requireStaff() here re-reads the session and profile server-side. This
 *      is the gate that actually protects the pages.
 *   3. RLS decides what any query can return, whatever the UI allowed.
 *
 * Losing any one of these still leaves the data protected.
 *
 * /admin/login deliberately sits outside this route group so it stays reachable
 * while signed out — layouts compose rather than replace, so a gate on
 * app/admin/layout.tsx would loop the login page back to itself.
 */
export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireStaff();
  const supabase = await createClient();

  // Sidebar badge counts. `head: true` returns the count without the rows.
  const [newEnquiries, pendingBookings] = await Promise.all([
    supabase
      .from("enquiries")
      .select("id", { count: "exact", head: true })
      .eq("status", "new")
      .is("deleted_at", null),
    supabase
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .in("booking_status", ["pending", "under_review"])
      .is("deleted_at", null),
  ]);

  return (
    <ToastProvider>
      <div className="flex min-h-svh flex-col bg-background lg:flex-row">
        <AdminSidebar
          role={user.profile.role}
          name={user.profile.full_name ?? ""}
          email={user.email}
          counts={{
            newEnquiries: newEnquiries.count ?? 0,
            pendingBookings: pendingBookings.count ?? 0,
          }}
          signOut={signOutAdmin}
        />

        <div className="min-w-0 flex-1">
          <main id="admin-main" className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
