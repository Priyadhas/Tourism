export const siteConfig = {
  name: "Wanderly",
  tagline: "Go further. Feel more.",
  description:
    "Wanderly designs handpicked journeys around the world — curated destinations, small-group tours and thoughtfully planned itineraries for travellers who want more than an ordinary holiday.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://wanderly.travel",
  locale: "en_GB",
  founded: "2013",
  contact: {
    email: "hello@wanderly.travel",
    phone: "+44 20 7946 0321",
    phoneHref: "tel:+442079460321",
    whatsapp: "+44 7700 900164",
    whatsappHref: "https://wa.me/447700900164",
    address: {
      street: "18 Kingsway Court, Holborn",
      city: "London",
      postcode: "WC2B 6UN",
      country: "United Kingdom",
    },
    hours: [
      { days: "Monday – Friday", time: "09:00 – 18:30 GMT" },
      { days: "Saturday", time: "10:00 – 16:00 GMT" },
      { days: "Sunday", time: "Closed — urgent traveller line open 24/7" },
    ],
  },
  social: [
    { name: "Instagram", href: "https://instagram.com/wanderly" },
    { name: "Facebook", href: "https://facebook.com/wanderly" },
    { name: "YouTube", href: "https://youtube.com/@wanderly" },
    { name: "LinkedIn", href: "https://linkedin.com/company/wanderly" },
  ],
} as const;

export type SiteConfig = typeof siteConfig;
