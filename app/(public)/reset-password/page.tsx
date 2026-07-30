import type { Metadata } from "next";

import { AuthShell } from "@/components/auth/auth-shell";
import { buildMetadata } from "@/lib/seo";
import { photo } from "@/lib/utils";

import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = buildMetadata({
  title: "Set a new password",
  description: "Choose a new password for your Wanderly account.",
  path: "/reset-password",
  noIndex: true,
});

/**
 * Reached from the emailed recovery link, which passes through /auth/callback
 * first — that exchanges the code for a session, so by the time this page
 * renders the visitor is authenticated well enough to change their own
 * password and nothing else.
 */
export default function ResetPasswordPage() {
  return (
    <AuthShell
      eyebrow="Your account"
      title="Set a new password"
      description="Choose something long. Length matters more than symbols."
      image={{
        src: photo("1551632811-561732d1e306", 2400),
        alt: "Two trekkers following a mountain path towards jagged peaks",
      }}
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
