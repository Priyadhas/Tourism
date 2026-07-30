import type { Testimonial } from "@/types";
import { photo } from "@/lib/utils";

export const testimonials: Testimonial[] = [
  {
    id: "t1",
    name: "Amara Osei",
    country: "United Kingdom",
    trip: "Eight Days Across Beautiful Bali",
    rating: 5,
    quote:
      "What I noticed most was how little we were moved around. Three or four nights in a place, a guide who knew the family running it, and time to actually sit still. The cooking afternoon in Sidemen was the part my daughter still talks about.",
    date: "2026-05-22",
    avatar: {
      src: photo("1494790108377-be9c29b29330", 200),
      alt: "Portrait of Amara Osei",
    },
  },
  {
    id: "t2",
    name: "Tomás Herrera",
    country: "Spain",
    trip: "Bernese Oberland Walking Week",
    rating: 5,
    quote:
      "I booked this nervous about the grading and it was judged well. Lukas offered a shorter route every day and never made anyone feel they had taken it. The hut night is the memory I came home with.",
    date: "2026-07-04",
    avatar: {
      src: photo("1500648767791-00dcc994a43e", 200),
      alt: "Portrait of Tomás Herrera",
    },
  },
  {
    id: "t3",
    name: "Mei Lin Chua",
    country: "Singapore",
    trip: "Santorini and the Small Cyclades",
    rating: 5,
    quote:
      "Our ferry ran two hours late and Eleni had rebooked dinner before we docked. Small thing, but it is the difference between a holiday you enjoy and one you spend solving problems.",
    date: "2026-06-09",
    avatar: {
      src: photo("1544005313-94ddf0286df2", 200),
      alt: "Portrait of Mei Lin Chua",
    },
  },
  {
    id: "t4",
    name: "Erik Nordvik",
    country: "Norway",
    trip: "Kyoto: Temples and Old Roads",
    rating: 4,
    quote:
      "The early mornings are not for everyone and the trip notes say so plainly. We took them and had Fushimi Inari nearly to ourselves. The Nakasendō walk was better than any of the temples.",
    date: "2026-04-16",
    avatar: {
      src: photo("1552374196-c4e7ffc6e126", 200),
      alt: "Portrait of Erik Nordvik",
    },
  },
];
