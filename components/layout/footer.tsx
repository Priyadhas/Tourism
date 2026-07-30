import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { NewsletterForm } from "@/components/forms/newsletter-form";
import { socialIconMap } from "@/components/shared/social-icons";
import { footerLinks } from "@/data/site-content";
import { siteConfig } from "@/lib/site";

const columns = [
  { title: "Destinations", links: footerLinks.destinations },
  { title: "Experiences", links: footerLinks.experiences },
  { title: "Company", links: footerLinks.company },
  { title: "Support", links: footerLinks.support },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="on-dark bg-forest text-ivory">
      <div className="container-page py-16 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.15fr_2fr]">
          <div className="max-w-sm">
            <Logo tone="light" showTagline />
            <p className="mt-6 text-[0.9375rem] leading-relaxed text-ivory/70">
              Wanderly has been designing journeys since {siteConfig.founded} —
              small groups, local guides and itineraries built around the days
              rather than the checklist.
            </p>

            <div className="mt-8">
              <p className="eyebrow text-sand">Travel notes, monthly</p>
              <NewsletterForm tone="light" compact className="mt-3" />
              <p className="mt-2.5 text-xs text-ivory/55">
                One email a month. Unsubscribe in a click.
              </p>
            </div>

            <ul className="mt-8 flex items-center gap-2">
              {siteConfig.social.map((item) => {
                const Icon = socialIconMap[item.name as keyof typeof socialIconMap];
                return (
                  <li key={item.name}>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label={`Wanderly on ${item.name}`}
                      className="grid size-10 place-items-center rounded-full border border-white/18 transition-colors duration-300 hover:border-sand hover:bg-white/10"
                    >
                      <Icon className="size-4.5" aria-hidden="true" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {columns.map((column) => (
              <nav key={column.title} aria-labelledby={`footer-${column.title}`}>
                <h2
                  id={`footer-${column.title}`}
                  className="eyebrow font-sans text-sand"
                >
                  {column.title}
                </h2>
                <ul className="mt-5 space-y-3">
                  {column.links.map((link) => (
                    <li key={`${column.title}-${link.href}-${link.label}`}>
                      <Link
                        href={link.href}
                        className="text-sm text-ivory/72 transition-colors hover:text-white"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-14 grid gap-6 border-t border-white/12 pt-10 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <h2 className="eyebrow font-sans text-sand">Office</h2>
            <address className="mt-4 flex gap-3 text-sm not-italic text-ivory/72">
              <MapPin className="mt-0.5 size-4 shrink-0 text-sand" aria-hidden="true" />
              <span>
                {siteConfig.contact.address.street}
                <br />
                {siteConfig.contact.address.city}{" "}
                {siteConfig.contact.address.postcode}
                <br />
                {siteConfig.contact.address.country}
              </span>
            </address>
          </div>
          <div>
            <h2 className="eyebrow font-sans text-sand">Talk to us</h2>
            <ul className="mt-4 space-y-3 text-sm text-ivory/72">
              <li>
                <a
                  href={siteConfig.contact.phoneHref}
                  className="flex items-center gap-3 transition-colors hover:text-white"
                >
                  <Phone className="size-4 shrink-0 text-sand" aria-hidden="true" />
                  {siteConfig.contact.phone}
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${siteConfig.contact.email}`}
                  className="flex items-center gap-3 transition-colors hover:text-white"
                >
                  <Mail className="size-4 shrink-0 text-sand" aria-hidden="true" />
                  {siteConfig.contact.email}
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="eyebrow font-sans text-sand">Opening hours</h2>
            <ul className="mt-4 space-y-2 text-sm text-ivory/72">
              {siteConfig.contact.hours.map((entry) => (
                <li key={entry.days} className="flex flex-wrap gap-x-2">
                  <span className="text-ivory/90">{entry.days}</span>
                  <span>{entry.time}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-white/12">
        <div className="container-page flex flex-col gap-4 py-6 text-xs text-ivory/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} Wanderly Travel Ltd. Registered in England &amp; Wales.
            ATOL protected 11482.
          </p>
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <li>
              <Link href="/privacy-policy" className="transition-colors hover:text-white">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="transition-colors hover:text-white">
                Terms and Conditions
              </Link>
            </li>
            <li>
              <Link
                href="/privacy-policy#cookies"
                className="transition-colors hover:text-white"
              >
                Cookie Policy
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
