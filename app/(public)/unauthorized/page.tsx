import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import { buttonClasses } from "@/components/ui/button";
import { getSessionUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Not authorised",
  robots: { index: false, follow: false },
};

/**
 * Shown when a signed-in user reaches an area their role does not cover.
 *
 * Deliberately says nothing about what lives behind the wall — no page names,
 * no hint about which role would be needed.
 */
export default async function UnauthorizedPage() {
  const user = await getSessionUser();

  return (
    <div className="grid min-h-[70svh] place-items-center px-5 py-20">
      <div className="max-w-md text-center">
        <span className="mx-auto mb-6 grid size-14 place-items-center rounded-full bg-coral-100 text-coral-600">
          <ShieldAlert className="size-6" aria-hidden="true" />
        </span>

        <h1 className="font-display text-3xl leading-tight text-forest">
          You do not have access to this page
        </h1>

        <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">
          {user
            ? "Your account is signed in, but it does not have permission for this area. If you think that is wrong, ask a Wanderly administrator to check your role."
            : "Sign in with an account that has permission for this area."}
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className={buttonClasses("primary", "md")}>
            Back to the website
          </Link>
          {user ? null : (
            <Link href="/login" className={buttonClasses("outline", "md")}>
              Sign in
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
