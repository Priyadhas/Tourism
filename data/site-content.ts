import type { Benefit, FAQItem, GalleryItem } from "@/types";
import { photo } from "@/lib/utils";

export const navigation = [
  { label: "Destinations", href: "/destinations" },
  { label: "Experiences", href: "/experiences" },
  { label: "Tours", href: "/tours" },
  { label: "Travel Guide", href: "/travel-guide" },
  { label: "About", href: "/about" },
] as const;

export const footerLinks = {
  destinations: [
    { label: "Santorini, Greece", href: "/destinations/santorini-greece" },
    { label: "Bali, Indonesia", href: "/destinations/bali-indonesia" },
    { label: "Swiss Alps, Switzerland", href: "/destinations/swiss-alps-switzerland" },
    { label: "Kyoto, Japan", href: "/destinations/kyoto-japan" },
    { label: "Cappadocia, Türkiye", href: "/destinations/cappadocia-turkiye" },
    { label: "Zanzibar, Tanzania", href: "/destinations/zanzibar-tanzania" },
  ],
  experiences: [
    { label: "Island Escapes", href: "/experiences#island-escapes" },
    { label: "Mountain Adventures", href: "/experiences#mountain-adventures" },
    { label: "Cultural Journeys", href: "/experiences#cultural-journeys" },
    { label: "Wildlife Expeditions", href: "/experiences#wildlife-expeditions" },
    { label: "Luxury Retreats", href: "/experiences#luxury-retreats" },
    { label: "Romantic gateways", href: "/experiences#romantic-gateways" },
  ],
  company: [
    { label: "About Wanderly", href: "/about" },
    { label: "Travel Guide", href: "/travel-guide" },
    { label: "Stories from the road", href: "/blog" },
    { label: "Plan my trip", href: "/trip-planner" },
    { label: "Saved trips", href: "/saved-trips" },
  ],
  support: [
    { label: "Contact us", href: "/contact" },
    { label: "Talk to a travel expert", href: "/contact#enquiry" },
    { label: "Booking conditions", href: "/terms" },
    { label: "Privacy policy", href: "/privacy-policy" },
    { label: "Cookie policy", href: "/privacy-policy#cookies" },
  ],
} as const;

export const benefits: Benefit[] = [
  {
    title: "Handpicked experiences",
    description:
      "Every property and guide on this site has been visited by someone on our team within the last eighteen months. If we have not stayed there, it is not here.",
    icon: "compass",
  },
  {
    title: "Local travel experts",
    description:
      "Our guides live where they work. That is why a closed trail, a delayed ferry or a temple festival becomes a change of plan rather than a lost day.",
    icon: "users",
  },
  {
    title: "Flexible planning",
    description:
      "Move your departure date free of charge up to 35 days before travel, and hold your deposit as credit for two years if plans change entirely.",
    icon: "calendar-check",
  },
  {
    title: "Support throughout your journey",
    description:
      "A named coordinator from enquiry to return, plus a 24-hour line answered by a person in the region you are travelling in — not a call centre.",
    icon: "life-buoy",
  },
];

export const galleryItems: GalleryItem[] = [
  {
    id: "g1",
    image: {
      src: photo("1570077188670-e3a8d69ac5ff", 1400),
      alt: "Oia village glowing above the Santorini caldera at dusk",
    },
    label: "Blue hour over the caldera",
    location: "Oia, Greece",
    emphasis: "tall",
  },
  {
    id: "g2",
    image: {
      src: photo("1555400038-63f5ba517a47", 1400),
      alt: "Terraced rice fields stepping down a valley near Ubud",
    },
    label: "Terraces above Ubud",
    location: "Bali, Indonesia",
    emphasis: "standard",
  },
  {
    id: "g3",
    image: {
      src: photo("1641128324972-af3212f0f6bd", 1400),
      alt: "Hot air balloons rising over the rock valleys of Cappadocia at dawn",
    },
    label: "Balloons at 05:40",
    location: "Göreme, Türkiye",
    emphasis: "wide",
  },
  {
    id: "g4",
    image: {
      src: photo("1493976040374-85c8e12f0c0e", 1400),
      alt: "A stone lane in Kyoto leading towards Yasaka Pagoda at dusk",
    },
    label: "Higashiyama, before seven",
    location: "Kyoto, Japan",
    emphasis: "standard",
  },
  {
    id: "g5",
    image: {
      src: photo("1533240332313-0db49b459ad6", 1400),
      alt: "A hiker on a ridge path high above a turquoise alpine lake",
    },
    label: "The ridge above the lake",
    location: "Bernese Oberland, Switzerland",
    emphasis: "tall",
  },
  {
    id: "g6",
    image: {
      src: photo("1544551763-46a013bb70d5", 1400),
      alt: "A diver beside a dense school of yellow-striped fish on a reef",
    },
    label: "Mnemba Atoll",
    location: "Zanzibar, Tanzania",
    emphasis: "standard",
  },
  {
    id: "g7",
    image: {
      src: photo("1526392060635-9d6019884377", 1400),
      alt: "Machu Picchu's terraces beneath cloud-wrapped Andean peaks",
    },
    label: "From the Sun Gate",
    location: "Sacred Valley, Peru",
    emphasis: "wide",
  },
  {
    id: "g8",
    image: {
      src: photo("1516483638261-f4dbaf036963", 1400),
      alt: "The pastel houses of Manarola stacked above the sea",
    },
    label: "Manarola from the path",
    location: "Cinque Terre, Italy",
    emphasis: "standard",
  },
];

export const generalFaqs: FAQItem[] = [
  {
    question: "How does booking with Wanderly work?",
    answer:
      "Send an enquiry or call us, and a specialist for that region will come back to you within one working day with an outline itinerary and a price. Nothing is charged until you are happy with the plan and pay a deposit, typically 20% of the trip cost.",
  },
  {
    question: "Are your trips guided the whole way through?",
    answer:
      "Group tours travel with a lead guide throughout and local specialists at particular sites. Tailor-made trips can be arranged either way — fully guided, guided on selected days, or self-guided with everything booked and a 24-hour support line.",
  },
  {
    question: "What is your cancellation policy?",
    answer:
      "You can move a departure date free of charge up to 35 days before travel. Cancelling more than 35 days out refunds everything except the deposit, which stays on file as credit for two years. Between 35 and 14 days, half the trip cost is refundable.",
  },
  {
    question: "Do you arrange flights?",
    answer:
      "We do not sell flights, which keeps our advice about them independent. We will tell you which routings work with the itinerary and which to avoid, and we hold your place while you book.",
  },
  {
    question: "Is travel insurance required?",
    answer:
      "Yes, for every trip. It must cover medical repatriation, and for trekking itineraries it must cover the maximum altitude on the route. We ask for the policy number before departure.",
  },
  {
    question: "Can you plan a trip for a family or a private group?",
    answer:
      "Around half our bookings are private departures. Any itinerary on the site can be run privately on your own dates, and we regularly adjust pace, walking distances and accommodation for families and multi-generational groups.",
  },
];

export const contactSubjects = [
  "Plan a tailor-made trip",
  "Question about a specific tour",
  "Existing booking",
  "Group or private departure",
  "Press or partnerships",
  "Something else",
] as const;

export const budgetRanges = [
  "Under $1,500 per person",
  "$1,500 – $2,500 per person",
  "$2,500 – $4,000 per person",
  "$4,000 – $7,000 per person",
  "Over $7,000 per person",
  "Not sure yet",
] as const;

export const travelMonths = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const activityChips = [
  "Beaches",
  "Food",
  "History",
  "Nature",
  "Adventure",
  "Wellness",
  "Nightlife",
  "Shopping",
] as const;

export const tripDurations = [
  "Long weekend (3 – 4 days)",
  "One week",
  "Ten days",
  "Two weeks",
  "Three weeks or more",
] as const;
