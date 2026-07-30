import type { Metadata } from "next";

import { AuthShell, AuthShellLink } from "@/components/auth/auth-shell";
import { buildMetadata } from "@/lib/seo";
import { photo } from "@/lib/utils";

import { CustomerLoginForm } from "./login-form";

export const metadata: Metadata = buildMetadata({
  title: "Sign in",
  description:
    "Sign in to Wanderly to track your bookings and keep your saved trips across devices.",
  path: "/login",
  noIndex: true,
});

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;

  return (
    <AuthShell
      eyebrow="Your account"
      title="Sign in"
      description="Track your bookings and keep your shortlist across devices."
      image={{
        src: photo("1507525428034-b723cf961d3e", 2400),
        alt: "Clear shallow water over pale sand on an empty beach",
      }}
      footer={
        <>
          <p>
            No account yet? <AuthShellLink href="/signup">Create one</AuthShellLink>
          </p>
          <p className="mt-2 text-xs text-white/55">
            Wanderly staff sign in{" "}
            <AuthShellLink href="/admin/login">here</AuthShellLink>.
          </p>
        </>
      }
    >
      <CustomerLoginForm next={next} initialError={error} />
    </AuthShell>
  );
}
