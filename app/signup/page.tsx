import type { Metadata } from "next";

import { AuthShell, AuthShellLink } from "@/components/auth/auth-shell";
import { buildMetadata } from "@/lib/seo";
import { photo } from "@/lib/utils";

import { SignUpForm } from "./signup-form";

export const metadata: Metadata = buildMetadata({
  title: "Create an account",
  description:
    "Create a Wanderly account to track your bookings and keep your saved trips across devices.",
  path: "/signup",
  noIndex: true,
});

export default function SignUpPage() {
  return (
    <AuthShell
      eyebrow="Your account"
      title="Create an account"
      description="Keep your shortlist across devices and follow your bookings from anywhere."
      image={{
        src: photo("1533158307587-828f0a76ef46", 2400),
        alt: "Printed travel photographs scattered across a table",
      }}
      footer={
        <p>
          Already have an account? <AuthShellLink href="/login">Sign in</AuthShellLink>
        </p>
      }
    >
      <SignUpForm />
    </AuthShell>
  );
}
