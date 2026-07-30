"use client";

import { useState, type ReactNode } from "react";

import { EnquiryForm } from "@/components/forms/enquiry-form";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

interface EnquiryButtonProps {
  /** What the enquiry is about — used in the dialog copy. */
  subject: string;
  /**
   * Pre-fills the enquiry. The matching selector is omitted when one is
   * supplied, because the visitor has already chosen by being on that page.
   */
  packageId?: string;
  destinationId?: string;
  source?: string;
  variant?: "primary" | "secondary" | "coral" | "outline" | "light" | "ghost";
  size?: "sm" | "md" | "lg";
  className?: string;
  children: ReactNode;
  dialogTitle?: string;
  dialogDescription?: string;
}

/**
 * Opens the enquiry dialog — used by every "Enquire" CTA.
 *
 * Submits through the same Server Action as the full contact form, so the
 * validation, rate limiting and audit trail are identical however the visitor
 * reached it.
 */
export function EnquiryButton({
  subject,
  packageId,
  destinationId,
  source = "enquiry-dialog",
  variant = "coral",
  size = "lg",
  className,
  children,
  dialogTitle,
  dialogDescription,
}: EnquiryButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={className}
        onClick={() => setOpen(true)}
      >
        {children}
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={dialogTitle ?? `Enquire about ${subject}`}
        description={
          dialogDescription ??
          "Tell us a little about your plans and a specialist will come back to you with an outline itinerary and a price."
        }
        size="lg"
      >
        <EnquiryForm
          // Empty option lists: the context is fixed by the page, so the
          // destination and package selects have nothing to offer.
          destinations={[]}
          packages={[]}
          defaultPackageId={packageId}
          defaultDestinationId={destinationId}
          source={source}
          compact
        />
      </Dialog>
    </>
  );
}
