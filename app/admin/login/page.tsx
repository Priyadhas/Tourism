import type { Metadata } from "next";
import Link from "next/link";

import { Logo } from "@/components/layout/logo";

import { AdminLoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

/**
 * The admin login sits outside app/admin/layout.tsx's auth gate — it has its
 * own route segment layout below so an unauthenticated visitor can actually
 * reach it.
 */
export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <main className="grid min-h-svh place-items-center bg-forest px-5 py-12">
      <div className="w-full max-w-md">
        <div className="on-dark mb-8 text-center">
          <Logo tone="light" />
          <h1 className="mt-8 font-display text-3xl leading-tight text-white">
            Admin sign in
          </h1>
          <p className="mt-3 text-[0.9375rem] text-white/70">
            For Wanderly staff. Customers can sign in{" "}
            <Link
              href="/login"
              className="font-medium text-sand underline underline-offset-4"
            >
              here
            </Link>
            .
          </p>
        </div>

        <div className="rounded-xl bg-ivory p-6 shadow-panel sm:p-8">
          <AdminLoginForm next={next} />
        </div>

        <p className="mt-6 text-center text-xs text-white/50">
          This area is monitored. Sign-ins and administrative actions are logged.
        </p>
      </div>
    </main>
  );
}
