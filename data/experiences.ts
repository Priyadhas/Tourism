import type { Experience } from "@/types";
import { photo } from "@/lib/utils";

export const experiences: Experience[] = [
  {
    slug: "island-escapes",
    name: "Island Escapes",
    description:
      "Reefs, sandbanks and coastlines where the plan is to swim, eat and do very little else.",
    image: {
      src: photo("1509233725247-49e657c54213", 1400),
      alt: "Palm trunks framing pale sand and clear turquoise water",
    },
    experienceCount: 34,
    icon: "palmtree",
    destinationSlugs: ["bali-indonesia", "zanzibar-tanzania", "santorini-greece"],
  },
  {
    slug: "mountain-adventures",
    name: "Mountain Adventures",
    description:
      "High trails, hut nights and passes that take a morning to climb and a lifetime to forget.",
    image: {
      src: photo("1533240332313-0db49b459ad6", 1400),
      alt: "A hiker on a ridge path high above an alpine lake",
    },
    experienceCount: 28,
    icon: "mountain",
    destinationSlugs: ["swiss-alps-switzerland", "sacred-valley-peru", "cinque-terre-italy"],
  },
  {
    slug: "cultural-journeys",
    name: "Cultural Journeys",
    description:
      "Temples, workshops and markets, guided by people who grew up in the streets you are walking.",
    image: {
      src: photo("1493976040374-85c8e12f0c0e", 1400),
      alt: "A stone lane in Kyoto leading towards a wooden pagoda at dusk",
    },
    experienceCount: 41,
    icon: "landmark",
    destinationSlugs: ["kyoto-japan", "cappadocia-turkiye", "sacred-valley-peru"],
  },
  {
    slug: "wildlife-expeditions",
    name: "Wildlife Expeditions",
    description:
      "Reef dives, forest walks and game drives with guides who track for a living, not for a season.",
    image: {
      src: photo("1516426122078-c23e76319801", 1400),
      alt: "A safari vehicle crossing golden grassland as the sun sets",
    },
    experienceCount: 19,
    icon: "binoculars",
    destinationSlugs: ["zanzibar-tanzania", "bali-indonesia", "sacred-valley-peru"],
  },
  {
    slug: "luxury-retreats",
    name: "Luxury Retreats",
    description:
      "Small properties with real character — cave rooms, ryokan baths and clifftop pools.",
    image: {
      src: photo("1571003123894-1f0594d2b5d9", 1400),
      alt: "Poolside cabanas lit at dusk beside palm trees",
    },
    experienceCount: 23,
    icon: "gem",
    destinationSlugs: ["santorini-greece", "kyoto-japan", "bali-indonesia"],
  },
  {
    slug: "romantic-gateways",
    name: "Romantic gateways",
    description:
      "Long dinners, empty coves and the kind of quiet that only comes when nobody else has found it.",
    image: {
      src: photo("1570077188670-e3a8d69ac5ff", 1400),
      alt: "Oia glowing above the Santorini caldera at dusk",
    },
    experienceCount: 26,
    icon: "heart",
    destinationSlugs: ["santorini-greece", "cinque-terre-italy", "zanzibar-tanzania"],
  },
];

export function getExperience(slug: string) {
  return experiences.find((experience) => experience.slug === slug);
}
