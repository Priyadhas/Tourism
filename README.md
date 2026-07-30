# Wanderly

**Go further. Feel more.**

A production-quality tourism and travel platform built with Next.js 16 (App
Router), TypeScript and Tailwind CSS v4. Editorial layouts, real photography,
full SEO and structured data, and a design system built around a
nature-inspired palette.

---

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Other scripts:

```bash
npm run build      # production build (also runs a full type check)
npm run start      # serve the production build
npm run lint       # ESLint (next/core-web-vitals + next/typescript)
npm run typecheck  # tsc --noEmit
```

### Environment

No environment variables are required to run the site. One is supported:

| Variable               | Purpose                                                     | Default                     |
| ---------------------- | ----------------------------------------------------------- | --------------------------- |
| `NEXT_PUBLIC_SITE_URL` | Absolute origin used for canonicals, Open Graph and sitemap | `https://wanderly.travel`   |

Set it before deploying so canonical URLs and `sitemap.xml` point at the real
domain:

```bash
NEXT_PUBLIC_SITE_URL=https://your-domain.com npm run build
```

---

## Project structure

```
app/
  layout.tsx                  Root layout: fonts, header, footer, org JSON-LD
  page.tsx                    Homepage
  globals.css                 Design system: palette, type, motion, utilities
  icon.svg                    Browser tab favicon (the Wanderly pin mark)
  apple-icon.png              180×180 iOS home-screen icon
  sitemap.ts  robots.ts       Generated from the content in data/
  error.tsx   not-found.tsx   Error and 404 states
  destinations/               Listing + [slug] detail + loading skeleton
  tours/                      Listing (filterable) + [slug] detail
  experiences/                Six experience categories
  trip-planner/               Interactive planner
  travel-guide/               Practical advice + country table + FAQs
  blog/                       Journal listing + [slug] article
  about/  contact/            Company pages
  saved-trips/                localStorage shortlist
  privacy-policy/  terms/     Legal pages

components/
  layout/     Header, MobileNavigation, Footer, BackToTop, Logo, SiteSearch
  home/       Hero, TripSearch, and every homepage section
  destinations/  DestinationCard, DestinationGrid, filters
  tours/      TourCard, TourBrowser, Itinerary
  experiences/   ExperienceCard
  planner/    TripPlanner
  forms/      BookingForm, ContactForm, NewsletterForm, EnquiryButton
  shared/     SectionHeading, Rating, PriceDisplay, FavouriteButton,
              Breadcrumbs, FAQAccordion, PageHero, PhotoGrid, Lightbox,
              MapPlaceholder, LegalPage, JsonLd, Reveal, states, icons
  ui/         Button, Field/Input/Select/Textarea, Dialog

data/         destinations, tours, experiences, testimonials, blog,
              seasonal, site-content (nav, benefits, gallery, FAQs)
lib/          utils, seo, site config
types/        destination, tour, content, common
hooks/        use-saved-trips
```

---

## Design system

Defined once in `app/globals.css` via Tailwind v4 `@theme`.

| Token           | Value     | Used for                                  |
| --------------- | --------- | ----------------------------------------- |
| Deep Forest     | `#16352C` | Dark sections, footer, primary buttons    |
| Emerald         | `#2D6A4F` | Accents, links, focus rings               |
| Sand            | `#D8C3A5` | Eyebrows and accents on dark backgrounds  |
| Warm Ivory      | `#F7F4ED` | Page background                           |
| Sunset Coral    | `#E9785D` | Conversion CTAs only, used sparingly      |
| Charcoal        | `#1D2421` | Body text                                 |
| Muted Olive     | `#87917B` | Meta text, icon rests                     |

Type: **Playfair Display** for headings, **Inter** for body — both loaded with
`next/font` and exposed as `--font-display` / `--font-sans`.

Reusable utilities: `container-page`, `section-y`, `section-screen`,
`section-fill`, `eyebrow`, `scrim-hero`, `scrim-bottom`, `scrim-card`,
`glass-panel`, `skeleton`, `no-scrollbar`.

### One-screen sections

The homepage, both listing pages (`/destinations`, `/tours`) and the
`/experiences`, `/trip-planner` and `/travel-guide` landing pages use
`section-screen`: from `lg` up, each section is exactly `100svh` tall with its
content vertically centred, so no section runs past the fold.

`section-fill` marks the region inside a panel that absorbs the leftover
height. Grids inside it use `auto-rows-[minmax(0,1fr)]` so rows divide the
available space, and cards use the `fill` layout — an overlay treatment where
the image covers the whole card and the detail sits over a stronger
`scrim-card` gradient. That is how all eight destinations, all eight tours or
all six experiences fit a single screen without shrinking the type.

The one genuinely dense region — the country table on `/travel-guide` —
scrolls inside its own panel, with a masked bottom edge signalling more
content.

Detail pages (destination, tour, article) stay long-form: an itinerary or a
destination guide cannot fit one screen without hiding required content.

Below `lg` the utility degrades to ordinary flow padding, because a
viewport-height panel on a phone only creates empty space.

---

## What is implemented

- **Header** — transparent over the hero, solid blurred after scroll, active
  nav states, search dialog, saved-trips badge, accessible mobile drawer with
  focus trap.
- **Homepage** — cinematic hero with slow zoom and frosted trip-search panel,
  editorial intro, filterable destinations, experience grid, featured tour,
  benefits, interactive planner, seasonal picks, journal, testimonial
  carousel, gallery with lightbox, newsletter.
- **Destinations** — editorial grid with category filters; detail pages with
  overview, weather, attractions, things to do, available tours, stays, food,
  map placeholder, tips, gallery, FAQs, related destinations and a sticky
  enquiry panel.
- **Tours** — filter and sort by destination, experience, difficulty and
  duration; detail pages with gallery, day-by-day itinerary, inclusions,
  departures, accommodation, guide, reviews, FAQs and a sticky booking summary.
- **Trip planner** — six inputs plus activity chips produce a scored
  destination recommendation and a matching tour, with an enquiry modal.
- **Saved trips** — heart any destination or tour; persisted to
  `localStorage` and synchronised across components and browser tabs through a
  `useSyncExternalStore` store.
- **Forms** — booking, contact and newsletter forms with inline validation and
  idle / loading / disabled / success / error states. Submissions are mocked;
  swap the `delay()` call for your endpoint.
- **States** — loading skeletons, empty states with recovery actions, a 404
  page and an error boundary.

## Accessibility

Semantic landmarks and heading order, skip link, visible focus rings (light
variants on dark surfaces via `.on-dark`), labelled form controls with
`aria-invalid` and `role="alert"` messages, `aria-live` announcements for
filters and saved trips, focus-trapped dialogs that restore focus on close,
44px minimum tap targets, descriptive alt text on every image, and full
`prefers-reduced-motion` support.

## SEO

Metadata API with per-page titles, descriptions, canonicals, Open Graph and
Twitter cards; dynamic metadata for destinations, tours and articles;
`sitemap.ts` and `robots.ts` generated from the content; breadcrumbs on every
deep page; and JSON-LD for `TravelAgency`, `TouristDestination`,
`TouristAttraction`, `Trip`, `Offer`, `Review`, `Article`, `Blog`, `FAQPage`,
`ItemList` and `BreadcrumbList`.

## Performance

Server Components by default — client components only where interaction
requires them. `next/image` with AVIF/WebP, explicit `sizes` on every image
and `priority` only on above-the-fold art. `next/font` with `display: swap`.
No layout shift from images (every one is `fill` inside a sized box or has
explicit dimensions). Fixed aspect ratios and skeletons hold space while
content loads.

## Content and imagery

All copy and data are mock content in `data/`, typed against `types/`. Imagery
is served from Unsplash's CDN; every URL was verified to resolve and every
photo was reviewed so its alt text matches what is actually in the frame. To
move to local images, drop files into `public/images/` and change the `photo()`
helper in `lib/utils.ts` — nothing else references the CDN directly.
