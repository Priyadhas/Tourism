import type { Metadata } from "next";

import { AuthShell, AuthShellLink } from "@/components/auth/auth-shell";
import { buildMetadata } from "@/lib/seo";
import { photo } from "@/lib/utils";

import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = buildMetadata({
  title: "Reset your password",
  description: "Request a password reset link for your Wanderly account.",
  path: "/forgot-password",
  noIndex: true,
});

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="Your account"
      title="Reset your password"
      description="We will email you a link to set a new one."
      image={{
        src: photo("1519677100203-a0e668c92439", 2400),
        alt: "Charles Bridge and the rooftops of Prague at sunset",
      }}
      footer={
        <p>
          Remembered it? <AuthShellLink href="/login">Sign in</AuthShellLink>
        </p>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
