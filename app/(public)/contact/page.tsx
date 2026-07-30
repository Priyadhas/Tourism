import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";

import { EnquiryForm } from "@/components/forms/enquiry-form";
import { JsonLd } from "@/components/shared/json-ld";
import { MapPlaceholder } from "@/components/shared/map-placeholder";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";
import { socialIconMap, WhatsappIcon } from "@/components/shared/social-icons";
import { getDestinationOptions } from "@/lib/data/destinations";
import { getPackageOptions } from "@/lib/data/packages";
import { breadcrumbSchema, buildMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import { photo } from "@/lib/utils";

export const metadata: Metadata = buildMetadata({
  title: "Contact us",
  description:
    "Talk to a Wanderly travel expert. Send an enquiry, call the London office, or message us on WhatsApp — we reply within one working day.",
  path: "/contact",
  image: photo("1486299267070-83823f5448dd", 1200),
  imageAlt: "The Houses of Parliament beside the River Thames in London",
});

const crumbs = [
  { name: "Home", href: "/" },
  { name: "Contact", href: "/contact" },
];

export const revalidate = 300;

export default async function ContactPage() {
  const [destinationOptions, packageOptions] = await Promise.all([
    getDestinationOptions(),
    getPackageOptions(),
  ]);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema(crumbs),
          {
            "@context": "https://schema.org",
            "@type": "ContactPage",
            name: "Contact Wanderly",
            url: `${siteConfig.url}/contact`,
            mainEntity: { "@id": `${siteConfig.url}/#organisation` },
          },
        ]}
      />

      <PageHero
        eyebrow="Contact"
        title="Talk to a travel expert"
        description="Tell us roughly what you have in mind. A specialist for that part of the world will reply within one working day — with an outline itinerary, not a brochure."
        image={{
          src: photo("1486299267070-83823f5448dd", 2200),
          alt: "The Houses of Parliament and Big Ben beside the River Thames in London",
        }}
        crumbs={crumbs}
      />

      <section className="section-y">
        <div className="container-page grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
          <div id="enquiry" className="scroll-mt-28">
            <p className="eyebrow text-emerald">Enquiry form</p>
            <h2 className="mt-4 mb-8 font-display text-[clamp(1.75rem,1.3rem+1.6vw,2.75rem)] leading-tight text-forest">
              Send us the outline
            </h2>
            <EnquiryForm
              destinations={destinationOptions.map((item) => ({
                id: item.id,
                name: item.name,
                country: item.country,
              }))}
              packages={packageOptions.map((item) => ({
                id: item.id,
                name: item.title,
              }))}
              source="contact-page"
            />
          </div>

          <aside className="space-y-8">
            <Reveal className="rounded-xl bg-white p-7 shadow-soft">
              <p className="eyebrow text-emerald">Direct</p>
              <ul className="mt-5 space-y-5 text-[0.9375rem]">
                <li className="flex gap-4">
                  <Phone className="mt-0.5 size-4.5 shrink-0 text-emerald" aria-hidden="true" />
                  <span>
                    <a
                      href={siteConfig.contact.phoneHref}
                      className="font-medium text-forest transition-colors hover:text-emerald"
                    >
                      {siteConfig.contact.phone}
                    </a>
                    <span className="block text-sm text-muted-foreground">
                      London office
                    </span>
                  </span>
                </li>
                <li className="flex gap-4">
                  <WhatsappIcon className="mt-0.5 size-4.5 shrink-0 text-emerald" />
                  <span>
                    <a
                      href={siteConfig.contact.whatsappHref}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="font-medium text-forest transition-colors hover:text-emerald"
                    >
                      {siteConfig.contact.whatsapp}
                    </a>
                    <span className="block text-sm text-muted-foreground">
                      WhatsApp — fastest for travellers already away
                    </span>
                  </span>
                </li>
                <li className="flex gap-4">
                  <Mail className="mt-0.5 size-4.5 shrink-0 text-emerald" aria-hidden="true" />
                  <span>
                    <a
                      href={`mailto:${siteConfig.contact.email}`}
                      className="font-medium text-forest transition-colors hover:text-emerald"
                    >
                      {siteConfig.contact.email}
                    </a>
                    <span className="block text-sm text-muted-foreground">
                      Answered within one working day
                    </span>
                  </span>
                </li>
              </ul>
            </Reveal>

            <Reveal delay={0.06} className="rounded-xl bg-white p-7 shadow-soft">
              <p className="eyebrow text-emerald">Office</p>
              <address className="mt-5 flex gap-4 text-[0.9375rem] not-italic text-charcoal">
                <MapPin className="mt-0.5 size-4.5 shrink-0 text-emerald" aria-hidden="true" />
                <span>
                  {siteConfig.contact.address.street}
                  <br />
                  {siteConfig.contact.address.city}{" "}
                  {siteConfig.contact.address.postcode}
                  <br />
                  {siteConfig.contact.address.country}
                </span>
              </address>

              <div className="mt-6 border-t border-border-subtle pt-6">
                <p className="flex items-center gap-2 text-xs tracking-[0.14em] text-olive uppercase">
                  <Clock className="size-3.5" aria-hidden="true" />
                  Business hours
                </p>
                <ul className="mt-4 space-y-2 text-[0.9375rem]">
                  {siteConfig.contact.hours.map((entry) => (
                    <li key={entry.days} className="flex flex-wrap gap-x-2">
                      <span className="font-medium text-forest">
                        {entry.days}
                      </span>
                      <span className="text-muted-foreground">{entry.time}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delay={0.12}>
              <MapPlaceholder
                name="Wanderly, Holborn, London"
                coordinates={{ lat: 51.5155, lng: -0.1206 }}
              />
            </Reveal>

            <Reveal delay={0.18} className="rounded-xl bg-white p-7 shadow-soft">
              <p className="eyebrow text-emerald">Follow</p>
              <ul className="mt-5 flex items-center gap-2">
                {siteConfig.social.map((item) => {
                  const Icon =
                    socialIconMap[item.name as keyof typeof socialIconMap];
                  return (
                    <li key={item.name}>
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noreferrer noopener"
                        aria-label={`Wanderly on ${item.name}`}
                        className="grid size-11 place-items-center rounded-full border border-border-subtle text-forest transition-colors hover:border-emerald hover:bg-emerald hover:text-white"
                      >
                        <Icon className="size-4.5" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          </aside>
        </div>
      </section>
    </>
  );
}
