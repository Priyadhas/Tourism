import Image from "next/image";

import { NewsletterForm } from "@/components/forms/newsletter-form";
import { Reveal } from "@/components/shared/reveal";
import { photo } from "@/lib/utils";

export function NewsletterSection() {
  return (
    <section className="section-screen">
      <div className="container-page">
        <Reveal className="on-dark relative isolate overflow-hidden rounded-2xl bg-emerald">
          <Image
            src={photo("1471922694854-ff1b63b20054", 1800)}
            alt=""
            aria-hidden="true"
            fill
            sizes="100vw"
            className="object-cover opacity-25"
          />
          <div
            className="absolute inset-0 bg-linear-to-r from-forest/92 via-forest/78 to-forest/45"
            aria-hidden="true"
          />

          <div className="relative grid gap-10 p-8 sm:p-12 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:p-16">
            <div>
              <p className="eyebrow text-sand">Wanderly dispatch</p>
              <h2 className="mt-4 text-[clamp(1.875rem,1.4rem+2.2vw,3rem)] leading-[1.08] text-white">
                Let the world come to your inbox.
              </h2>
              <p className="mt-5 max-w-lg leading-relaxed text-white/80">
                Receive destination inspiration, travel guides, seasonal
                recommendations, and thoughtfully selected offers.
              </p>
            </div>

            <div>
              <NewsletterForm tone="light" />
              <p className="mt-4 text-xs leading-relaxed text-white/60">
                One email a month. We never share your address, and every
                dispatch has a one-click unsubscribe. Read our{" "}
                <a
                  href="/privacy-policy"
                  className="underline underline-offset-4 hover:text-white"
                >
                  privacy policy
                </a>
                .
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
