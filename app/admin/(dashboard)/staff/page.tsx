import type { Metadata } from "next";

import { StaffManager } from "@/components/admin/staff/staff-manager";
import { AdminBreadcrumbs } from "@/components/admin/shared/breadcrumbs";
import { PageHeading } from "@/components/admin/shared/ui";
import { requireSuperAdmin } from "@/lib/auth/session";
import { listStaff } from "@/actions/staff";
import { hasServiceRoleKey } from "@/lib/env";

export const metadata: Metadata = { title: "Staff" };
export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const user = await requireSuperAdmin();
  const staff = await listStaff();

  return (
    <>
      <AdminBreadcrumbs
        crumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Staff" }]}
      />

      <PageHeading
        title="Staff and access"
        description="Only a super admin can see or change this page."
      />

      <StaffManager
        currentUserId={user.id}
        staff={staff}
        canInvite={hasServiceRoleKey()}
      />
    </>
  );
}
