import type { Tour, TourDifficulty, TourGuide } from "@/types";
import { photo } from "@/lib/utils";

export const tourDifficulties: TourDifficulty[] = ["Easy", "Moderate", "Challenging"];

const guides: Record<string, TourGuide> = {
  wayan: {
    name: "Wayan Sukerta",
    role: "Lead guide, Bali",
    bio: "Born in Sidemen and guiding since 2009. Wayan trained as a temple carver before moving into travel, and still helps with the family's ceremonies each year.",
    languages: ["Indonesian", "Balinese", "English"],
    yearsGuiding: 16,
    image: {
      src: photo("1507003211169-0a1dd7228f2d", 400),
      alt: "Portrait of a smiling guide in a white t-shirt",
    },
  },
  eleni: {
    name: "Eleni Marousaki",
    role: "Lead guide, Cyclades",
    bio: "An archaeologist by training who has worked on the Akrotiri excavation. Eleni sails her own boat and knows which coves are empty on which wind.",
    languages: ["Greek", "English", "French"],
    yearsGuiding: 11,
    image: {
      src: photo("1494790108377-be9c29b29330", 400),
      alt: "Portrait of a guide laughing, wearing a red top",
    },
  },
  lukas: {
    name: "Lukas Brunner",
    role: "Mountain leader, Bernese Oberland",
    bio: "A qualified Swiss mountain leader from Grindelwald, and a volunteer with the local rescue service. Lukas has walked every trail in this itinerary in all four seasons.",
    languages: ["German", "English", "French"],
    yearsGuiding: 14,
    image: {
      src: photo("1500648767791-00dcc994a43e", 400),
      alt: "Portrait of a mountain guide in a grey sweater",
    },
  },
  akiko: {
    name: "Akiko Tanabe",
    role: "Cultural guide, Kyoto",
    bio: "Kyoto-born, with a background in textile conservation. Akiko arranges the tea ceremony and the indigo workshop with makers she has known for years.",
    languages: ["Japanese", "English"],
    yearsGuiding: 9,
    image: {
      src: photo("1544005313-94ddf0286df2", 400),
      alt: "Portrait of a cultural guide in a striped shirt",
    },
  },
  emre: {
    name: "Emre Doğan",
    role: "Lead guide, Cappadocia",
    bio: "Grew up in Ürgüp and spent five years as a balloon crew chief before guiding. Emre knows the valleys well enough to walk them at night.",
    languages: ["Turkish", "English", "German"],
    yearsGuiding: 12,
    image: {
      src: photo("1552374196-c4e7ffc6e126", 400),
      alt: "Portrait of a guide with curly hair against a pale wall",
    },
  },
  amina: {
    name: "Amina Juma",
    role: "Lead guide, Zanzibar",
    bio: "A Stone Town historian and PADI divemaster. Amina leads the old-town walk in the morning and is usually on the reef boat by two.",
    languages: ["Swahili", "English", "Arabic"],
    yearsGuiding: 10,
    image: {
      src: photo("1438761681033-6461ffad8d80", 400),
      alt: "Portrait of a guide standing in front of a lake",
    },
  },
  mateo: {
    name: "Mateo Quispe",
    role: "Trek leader, Cusco",
    bio: "From Chinchero, a Quechua speaker and licensed trek leader with more than 120 Inca Trail crossings. Mateo also runs the porter welfare programme we support.",
    languages: ["Spanish", "Quechua", "English"],
    yearsGuiding: 15,
    image: {
      src: photo("1523419409543-a5e549c1faa8", 400),
      alt: "Portrait of a trek leader in a dark jacket",
    },
  },
  giulia: {
    name: "Giulia Ferrari",
    role: "Walking guide, Liguria",
    bio: "A Ligurian botanist who worked on the terrace restoration project after the 2011 floods. Giulia will stop to explain a dry-stone wall and you will not mind.",
    languages: ["Italian", "English", "Spanish"],
    yearsGuiding: 8,
    image: {
      src: photo("1517841905240-472988babdf9", 400),
      alt: "Portrait of a walking guide in a denim jacket",
    },
  },
};

export const tours: Tour[] = [
  {
    slug: "eight-days-across-beautiful-bali",
    title: "Eight Days Across Beautiful Bali",
    destinationSlug: "bali-indonesia",
    location: "Ubud, Munduk, Amed & the Bukit",
    country: "Indonesia",
    summary:
      "A cross-island route from the rice terraces of Ubud to the reefs of the east coast, staying in small owner-run properties and travelling with the same guide throughout.",
    overview: [
      "This is the trip we send people on when they want Bali rather than a resort in Bali. It moves west to east across the island, spending long enough in each place to unpack properly, and it deliberately avoids the Kuta strip entirely.",
      "You start in the river valley above Ubud, climb into the Munduk highlands for waterfalls and lake temples, drop to the black-sand coast at Amed for reef snorkelling, and finish on the Bukit cliffs with two unhurried days.",
      "Group sizes are capped at twelve. All internal transport is private, and the pace assumes you would rather see four things properly than eight things briefly.",
    ],
    heroImage: {
      src: photo("1518548419970-58e3b4079ab2", 2400),
      alt: "Tanah Lot temple on a rocky outcrop as the sun sets over the sea in Bali",
    },
    gallery: [
      {
        src: photo("1555400038-63f5ba517a47", 1600),
        alt: "Terraced rice fields stepping down a valley near Ubud",
        caption: "Tegallalang, day two",
      },
      {
        src: photo("1537996194471-e657df975ab4", 1600),
        alt: "Ulun Danu Beratan temple reflected in a still lake in the Bali highlands",
        caption: "Ulun Danu Beratan",
      },
      {
        src: photo("1517760444937-f6397edcbbcd", 1600),
        alt: "A person standing on a rock before a tall jungle waterfall",
        caption: "Munduk waterfalls, day three",
      },
      {
        src: photo("1539367628448-4bc5c9d171c8", 1600),
        alt: "A green headland above a curve of white sand and turquoise sea",
        caption: "Nusa Penida crossing",
      },
      {
        src: photo("1544551763-46a013bb70d5", 1600),
        alt: "A diver beside a school of yellow-striped fish on a reef",
        caption: "Reef snorkelling at Amed",
      },
      {
        src: photo("1540541338287-41700207dee6", 1600),
        alt: "A clifftop infinity pool overlooking the Indian Ocean",
        caption: "The Bukit, final two nights",
      },
    ],
    durationDays: 8,
    durationNights: 7,
    price: 2190,
    compareAtPrice: 2450,
    rating: 4.9,
    reviewCount: 268,
    groupSize: { min: 4, max: 12 },
    difficulty: "Easy",
    themes: ["island-escapes", "cultural-journeys", "romantic-gateways"],
    highlights: [
      "Sunrise at Ulun Danu Beratan before the coaches arrive",
      "Three-waterfall walk in the Munduk highlands",
      "Reef snorkelling straight off the beach at Amed",
      "Offerings and cooking with a family in Sidemen",
      "Two unstructured days on the Bukit cliffs",
    ],
    included: [
      "7 nights in boutique and family-run accommodation",
      "Airport transfers on arrival and departure",
      "All internal transport by private air-conditioned vehicle",
      "Daily breakfast, 3 lunches and 2 dinners",
      "English-speaking Balinese guide throughout",
      "All temple entries, donations and sarong hire",
      "Cooking class, waterfall walk and snorkelling equipment",
    ],
    excluded: [
      "International flights",
      "Travel insurance (required)",
      "Visa on arrival fee",
      "Meals not listed and all drinks",
      "Optional surf lessons and spa treatments",
      "Tips for guides and drivers",
    ],
    benefits: [
      "Boutique accommodation",
      "Airport transfers",
      "Selected meals",
      "Local guide",
      "Cultural experiences",
      "Flexible cancellation",
    ],
    itinerary: [
      {
        day: 1,
        title: "Arrival in Ubud",
        description:
          "Met at Denpasar and driven up to the Ayung river valley. The afternoon is yours to sleep off the flight, followed by an introduction dinner with your guide and the group.",
        meals: ["Dinner"],
        stay: "River-valley retreat, Ubud",
      },
      {
        day: 2,
        title: "Temples and rice terraces",
        description:
          "An early start for the Tegallalang terraces before the light gets hard, then Gunung Kawi's rock-cut shrines and Tirta Empul's spring temple. Afternoon free in Ubud town.",
        meals: ["Breakfast", "Lunch"],
        stay: "River-valley retreat, Ubud",
      },
      {
        day: 3,
        title: "Waterfall adventure in Munduk",
        description:
          "North into the highlands, stopping at Ulun Danu Beratan on the way. A three-waterfall walk through coffee and clove smallholdings, with a swim at the last one if the flow allows.",
        meals: ["Breakfast", "Lunch"],
        stay: "Highland guesthouse, Munduk",
      },
      {
        day: 4,
        title: "Island transfer to the east coast",
        description:
          "A slow drive east through Sidemen, with a cooking class and canang sari workshop in a village home. Arrive at the black-sand coast at Amed in time to swim before dark.",
        meals: ["Breakfast", "Lunch", "Dinner"],
        stay: "Beachfront guesthouse, Amed",
      },
      {
        day: 5,
        title: "Reefs and fishing boats",
        description:
          "Morning snorkelling on the house reef and the Japanese wreck, both reached from the shore. The afternoon is free — most people sleep, some walk the coast road to the salt farms.",
        meals: ["Breakfast"],
        stay: "Beachfront guesthouse, Amed",
      },
      {
        day: 6,
        title: "Across to the Bukit",
        description:
          "The long transfer south, breaking at Klungkung's painted ceiling and a seafood lunch at Jimbaran. Check in on the Bukit cliffs by late afternoon, in time for the Uluwatu kecak.",
        meals: ["Breakfast", "Lunch"],
        stay: "Clifftop hotel, Uluwatu",
      },
      {
        day: 7,
        title: "An unstructured day",
        description:
          "Nothing scheduled. Optional surf lesson at Balangan, a half-day trip to Nusa Penida, or the beach and a book. Farewell dinner above the water at sunset.",
        meals: ["Breakfast", "Dinner"],
        stay: "Clifftop hotel, Uluwatu",
      },
      {
        day: 8,
        title: "Departure",
        description:
          "A late check-out where the schedule allows, then a private transfer to Denpasar for your flight. Extensions to the Gilis or Nusa Lembongan can be added here.",
        meals: ["Breakfast"],
        stay: "—",
      },
    ],
    departures: [
      { id: "bali-2026-09-12", date: "2026-09-12", price: 2190, status: "limited", spotsLeft: 3 },
      { id: "bali-2026-10-03", date: "2026-10-03", price: 2190, status: "available" },
      { id: "bali-2026-10-24", date: "2026-10-24", price: 2290, status: "available" },
      { id: "bali-2026-11-14", date: "2026-11-14", price: 1990, status: "available" },
      { id: "bali-2026-08-15", date: "2026-08-15", price: 2390, status: "sold-out" },
    ],
    accommodation: [
      {
        name: "Ayung valley retreat",
        nights: 2,
        location: "Ubud",
        description:
          "Open-sided rooms above the river gorge, twenty minutes' walk from the centre of Ubud.",
        image: {
          src: photo("1520250497591-112f2f40a3f4", 900),
          alt: "A pool beside thatched villas with jungle behind",
        },
      },
      {
        name: "Munduk highland guesthouse",
        nights: 1,
        location: "Munduk",
        description:
          "A family-run guesthouse on a coffee smallholding, with the lake visible from breakfast.",
        image: {
          src: photo("1517760444937-f6397edcbbcd", 900),
          alt: "A tall waterfall falling into a pool in dense jungle",
        },
      },
      {
        name: "Amed beachfront rooms",
        nights: 2,
        location: "Amed",
        description:
          "Simple rooms on the black-sand shore, with the house reef fifteen metres from the door.",
        image: {
          src: photo("1582719508461-905c673771fd", 900),
          alt: "Loungers on a beach deck beneath palms at sunset",
        },
      },
      {
        name: "Bukit clifftop hotel",
        nights: 2,
        location: "Uluwatu",
        description:
          "A small clifftop property with an infinity pool over the Indian Ocean and a surf break below.",
        image: {
          src: photo("1540541338287-41700207dee6", 900),
          alt: "A clifftop infinity pool above the ocean",
        },
      },
    ],
    guide: guides.wayan,
    reviews: [
      {
        id: "bali-r1",
        name: "Hannah Whitfield",
        country: "United Kingdom",
        rating: 5,
        date: "2026-05-18",
        title: "The east coast made the trip",
        body: "We nearly skipped Amed because it looked like the least glamorous stop. It turned out to be the part we talk about most — snorkelling before breakfast with almost nobody else in the water. Wayan judged the pace well and never once made us feel rushed.",
        avatar: {
          src: photo("1544005313-94ddf0286df2", 200),
          alt: "Portrait of a traveller in a striped shirt",
        },
      },
      {
        id: "bali-r2",
        name: "Daniel Okafor",
        country: "Canada",
        rating: 5,
        date: "2026-04-02",
        title: "Well judged, honestly described",
        body: "Everything was as advertised, which sounds like faint praise but isn't. The Munduk guesthouse is basic and the trip notes say so. The clifftop hotel at the end is lovely and the notes say that too. No surprises in either direction.",
        avatar: {
          src: photo("1633332755192-727a05c4013d", 200),
          alt: "Portrait of a traveller wearing glasses",
        },
      },
      {
        id: "bali-r3",
        name: "Sofia Lindqvist",
        country: "Sweden",
        rating: 4,
        date: "2026-03-11",
        title: "Long transfer on day six",
        body: "A genuinely good trip, though the drive south on day six is four hours and no one enjoyed it. Worth knowing in advance. The cooking class in Sidemen was the highlight for our family, including the teenagers.",
        avatar: {
          src: photo("1438761681033-6461ffad8d80", 200),
          alt: "Portrait of a traveller beside water",
        },
      },
    ],
    faqs: [
      {
        question: "How much walking is involved?",
        answer:
          "Very little that is compulsory. The waterfall walk on day three is about 4km with steps, and the temple visits involve some stairs. Everything else is optional and there is always the choice to stay put.",
      },
      {
        question: "Can you accommodate dietary requirements?",
        answer:
          "Yes. Vegetarian and vegan travellers are well catered for in Bali, and we brief every kitchen in advance. Tell us about allergies at the time of booking so we can check the local dishes with the cooks directly.",
      },
      {
        question: "What is the cancellation policy?",
        answer:
          "Free cancellation up to 35 days before departure with a full refund of everything except the deposit, which stays on file as credit for two years. Between 35 and 14 days, 50% is refundable.",
      },
      {
        question: "Is this suitable for solo travellers?",
        answer:
          "About a third of each group travels solo. There is a single supplement of $380, and we can pair same-sex travellers who prefer to share to avoid it.",
      },
    ],
    featured: true,
  },
  {
    slug: "santorini-and-the-small-cyclades",
    title: "Santorini and the Small Cyclades",
    destinationSlug: "santorini-greece",
    location: "Santorini, Folegandros & Milos",
    country: "Greece",
    summary:
      "Seven days island-hopping west from Santorini by ferry and private boat, trading the caldera crowds for cliff paths, empty coves and village tavernas.",
    overview: [
      "Santorini is the reason most people come to the Cyclades, and it deserves two days. This trip gives it exactly that, then keeps moving west to the islands where the pace slows sharply.",
      "Folegandros has one hilltop town, a handful of beaches reachable on foot and no airport. Milos has the strangest coastline in Greece — white rock formations at Sarakiniko that look like a lunar landscape.",
      "Ferries do the long legs; a private caïque handles the coves. Walking is optional every day but there is a good path somewhere on each island if you want it.",
    ],
    heroImage: {
      src: photo("1570077188670-e3a8d69ac5ff", 2400),
      alt: "Oia village glowing above the Santorini caldera at dusk",
    },
    gallery: [
      {
        src: photo("1613395877344-13d4a8e0d49e", 1600),
        alt: "Blue-domed churches above the sea in Oia, Santorini",
        caption: "Oia, day one",
      },
      {
        src: photo("1533105079780-92b9be482077", 1600),
        alt: "Whitewashed steps leading down towards the Aegean Sea",
        caption: "Walking down to the water",
      },
      {
        src: photo("1500375592092-40eb2168fd21", 1600),
        alt: "A wave breaking in clear blue water near a rocky shore",
        caption: "Swim stops by caïque",
      },
      {
        src: photo("1414235077428-338989a2e8c0", 1600),
        alt: "A plated dish served at a candlelit table",
        caption: "Taverna dinners",
      },
    ],
    durationDays: 7,
    durationNights: 6,
    price: 1980,
    rating: 4.8,
    reviewCount: 152,
    groupSize: { min: 4, max: 10 },
    difficulty: "Easy",
    themes: ["island-escapes", "romantic-gateways", "cultural-journeys"],
    highlights: [
      "The Fira to Oia caldera path, walked early",
      "Assyrtiko tasting at a family vineyard",
      "Private caïque along the Milos coastline",
      "Folegandros' Chora after the day boats leave",
      "Sarakiniko's white rock at first light",
    ],
    included: [
      "6 nights in small hotels and village guesthouses",
      "All inter-island ferry tickets",
      "Private caïque day on Milos",
      "Daily breakfast and 3 dinners",
      "Winery visit and tasting",
      "Local guide on Santorini and Milos",
      "Port transfers throughout",
    ],
    excluded: [
      "Flights to Santorini and from Milos",
      "Travel insurance (required)",
      "Lunches and drinks",
      "Optional boat trips and museum entries",
      "Tips",
    ],
    benefits: [
      "Boutique accommodation",
      "Port transfers",
      "Selected meals",
      "Local guide",
      "Small group",
      "Flexible cancellation",
    ],
    itinerary: [
      {
        day: 1,
        title: "Arrival in Santorini",
        description:
          "Transfer to a village hotel inland from the rim. An evening walk into Pyrgos and dinner on the square, well away from the sunset queues.",
        meals: ["Dinner"],
        stay: "Village hotel, Pyrgos",
      },
      {
        day: 2,
        title: "The caldera path and the vineyards",
        description:
          "An early start to walk Fira to Oia before the heat. Lunch in Ammoudi, then an afternoon tasting at a family winery among the basket-trained vines.",
        meals: ["Breakfast"],
        stay: "Village hotel, Pyrgos",
      },
      {
        day: 3,
        title: "Ferry to Folegandros",
        description:
          "A morning ferry west. Folegandros' Chora sits on a 200m cliff, and the walk up to the Panagia church at dusk is the whole island in twenty minutes.",
        meals: ["Breakfast", "Dinner"],
        stay: "Guesthouse, Folegandros Chora",
      },
      {
        day: 4,
        title: "Beaches on foot",
        description:
          "A morning path down to Agali and Agios Nikolaos for swimming, returning by small boat. The afternoon is free; there is nothing you are required to do.",
        meals: ["Breakfast"],
        stay: "Guesthouse, Folegandros Chora",
      },
      {
        day: 5,
        title: "On to Milos",
        description:
          "Ferry to Milos and a first look at Sarakiniko's white rock in the late afternoon light. Dinner at the fishing village of Klima, where the boat houses meet the water.",
        meals: ["Breakfast", "Dinner"],
        stay: "Harbour hotel, Adamas",
      },
      {
        day: 6,
        title: "The coastline by caïque",
        description:
          "A full day at sea on a private wooden caïque — Kleftiko's sea caves, Gerakas, and three or four swim stops that depend entirely on the wind.",
        meals: ["Breakfast", "Lunch"],
        stay: "Harbour hotel, Adamas",
      },
      {
        day: 7,
        title: "Departure",
        description:
          "A slow morning and a transfer to Milos airport or the ferry port for Athens.",
        meals: ["Breakfast"],
        stay: "—",
      },
    ],
    departures: [
      { id: "cyc-2026-09-05", date: "2026-09-05", price: 1980, status: "available" },
      { id: "cyc-2026-09-19", date: "2026-09-19", price: 1980, status: "limited", spotsLeft: 2 },
      { id: "cyc-2026-10-10", date: "2026-10-10", price: 1880, status: "available" },
      { id: "cyc-2027-05-08", date: "2027-05-08", price: 2050, status: "available" },
    ],
    accommodation: [
      {
        name: "Pyrgos village hotel",
        nights: 2,
        location: "Santorini",
        description:
          "A restored house in the island's old capital, quieter and better value than the caldera rim.",
        image: {
          src: photo("1571003123894-1f0594d2b5d9", 900),
          alt: "Poolside cabanas at dusk framed by palms",
        },
      },
      {
        name: "Chora guesthouse",
        nights: 2,
        location: "Folegandros",
        description:
          "Six rooms off a car-free square, with breakfast served under the plane trees.",
        image: {
          src: photo("1533105079780-92b9be482077", 900),
          alt: "Whitewashed steps descending towards the sea",
        },
      },
      {
        name: "Adamas harbour hotel",
        nights: 2,
        location: "Milos",
        description: "A simple, well-run hotel two minutes from the caïque mooring.",
        image: {
          src: photo("1445019980597-93fa8acb246c", 900),
          alt: "A stone terrace with loungers overlooking a valley",
        },
      },
    ],
    guide: guides.eleni,
    reviews: [
      {
        id: "cyc-r1",
        name: "Marta Oliveira",
        country: "Portugal",
        rating: 5,
        date: "2026-06-02",
        title: "Folegandros was the surprise",
        body: "Santorini was as expected — beautiful and busy. Folegandros was the reason to book this rather than a hotel. We walked down to a beach, swam, ate, and saw perhaps twelve other people all day.",
        avatar: {
          src: photo("1517841905240-472988babdf9", 200),
          alt: "Portrait of a traveller in a denim jacket",
        },
      },
      {
        id: "cyc-r2",
        name: "Tom Bradshaw",
        country: "Australia",
        rating: 4,
        date: "2026-05-24",
        title: "Ferries are ferries",
        body: "The islands and the boat day were excellent. Be aware that Greek ferries run late and one of ours was delayed two hours, which cost us an afternoon. Eleni handled it well and rearranged dinner.",
        avatar: {
          src: photo("1552374196-c4e7ffc6e126", 200),
          alt: "Portrait of a traveller with curly hair",
        },
      },
    ],
    faqs: [
      {
        question: "How much walking is there?",
        answer:
          "The Fira to Oia path is 10km and takes around four hours; there is a bus alternative for anyone who would rather not. Everything else is under an hour, and the beach paths on Folegandros can be replaced by the boat.",
      },
      {
        question: "What happens if the caïque day is cancelled?",
        answer:
          "It happens perhaps one trip in six, almost always for the meltemi wind. We move it to the following morning where possible, and refund it in full if the weather does not clear.",
      },
      {
        question: "Are the ferries included?",
        answer:
          "Yes, all inter-island ferry tickets are booked and paid for before you arrive. Flights into Santorini and out of Milos are not included.",
      },
    ],
    featured: true,
  },
  {
    slug: "bernese-oberland-walking-week",
    title: "Bernese Oberland Walking Week",
    destinationSlug: "swiss-alps-switzerland",
    location: "Lauterbrunnen, Mürren, Grindelwald & Kandersteg",
    country: "Switzerland",
    summary:
      "Six days of high trails beneath the Eiger, Mönch and Jungfrau, staying in car-free villages and using lifts to do the climbing so your legs do the good part.",
    overview: [
      "The Oberland is built for walkers. Cable cars lift you to the ridge lines, trails are signposted in minutes rather than kilometres, and a mountain restaurant appears roughly when you need one.",
      "This itinerary stays in two bases rather than moving every night, so you unpack twice. Each day offers a shorter and a longer option, and the guide walks the longer one — you can always take the lift down.",
      "One night is spent in a mountain hut above 2,000m, which is the part people remember: dinner at a long table, sunset over the Jungfrau, and the trail to yourself at six the next morning.",
    ],
    heroImage: {
      src: photo("1530122037265-a5f1f91d3b99", 2400),
      alt: "Wooden chalets in the Lauterbrunnen valley beneath sheer cliffs and waterfalls",
    },
    gallery: [
      {
        src: photo("1506905925346-21bda4d32df4", 1600),
        alt: "Snow-covered peaks above a sea of cloud at sunrise",
        caption: "Hut morning, above the cloud",
      },
      {
        src: photo("1533240332313-0db49b459ad6", 1600),
        alt: "A hiker on a narrow ridge path high above a turquoise lake",
        caption: "The ridge to Brienzer Rothorn",
      },
      {
        src: photo("1527668752968-14dc70a27c95", 1600),
        alt: "Alpine meadows and chalets beside a lake below snowy peaks",
        caption: "Summer pasture",
      },
      {
        src: photo("1508672019048-805c876b67e2", 1600),
        alt: "A wooden jetty reaching into a still mountain lake",
        caption: "Rest day by the lake",
      },
    ],
    durationDays: 8,
    durationNights: 7,
    price: 3140,
    rating: 4.9,
    reviewCount: 194,
    groupSize: { min: 4, max: 10 },
    difficulty: "Moderate",
    themes: ["mountain-adventures", "luxury-retreats"],
    highlights: [
      "The Eiger Trail directly beneath the north face",
      "A night in a serviced mountain hut at 2,200m",
      "Car-free Mürren on the terrace above the valley",
      "Oeschinensee, and the walk around it most people miss",
      "A rest day with a lake swim and no alarm",
    ],
    included: [
      "7 nights: 6 in village hotels, 1 in a mountain hut",
      "Swiss Travel Pass covering trains, buses and most lifts",
      "Daily breakfast, 5 packed lunches and 4 dinners",
      "Qualified Swiss mountain leader for 6 walking days",
      "Luggage transfer between the two bases",
      "Arrival transfer from Interlaken",
    ],
    excluded: [
      "International flights and rail to Interlaken",
      "Travel insurance including mountain rescue (required)",
      "Meals not listed and all drinks",
      "Walking poles and personal equipment hire",
      "Tips",
    ],
    benefits: [
      "Village hotels",
      "Travel pass included",
      "Selected meals",
      "Qualified mountain leader",
      "Luggage transfers",
      "Flexible cancellation",
    ],
    itinerary: [
      {
        day: 1,
        title: "Arrival in Lauterbrunnen",
        description:
          "Transfer from Interlaken into the valley. A short afternoon walk to the Staubbach and Trümmelbach falls to get the legs moving, then a briefing over dinner.",
        meals: ["Dinner"],
        stay: "Valley hotel, Lauterbrunnen",
      },
      {
        day: 2,
        title: "The Eiger Trail",
        description:
          "Train to Eigergletscher and walk down beneath the north face to Alpiglen — 6km, steep but not technical, with the wall above you the entire way.",
        meals: ["Breakfast", "Lunch"],
        stay: "Valley hotel, Lauterbrunnen",
      },
      {
        day: 3,
        title: "Mürren and the Northface Trail",
        description:
          "Cable car to the car-free terrace at Mürren, then a balcony path with the Jungfrau massif opposite for its full length. Afternoon free in the village.",
        meals: ["Breakfast", "Lunch"],
        stay: "Valley hotel, Lauterbrunnen",
      },
      {
        day: 4,
        title: "Up to the hut",
        description:
          "A steady 700m climb to a serviced Alpine Club hut at 2,200m. Dinner at a long shared table, and a sunset that justifies carrying a small pack all day.",
        meals: ["Breakfast", "Lunch", "Dinner"],
        stay: "Mountain hut, 2,200m",
      },
      {
        day: 5,
        title: "Hut to Grindelwald",
        description:
          "Out early on empty trails, traversing to the Grosse Scheidegg and down into Grindelwald. Long, mostly downhill, and the best views of the week.",
        meals: ["Breakfast", "Lunch", "Dinner"],
        stay: "Village hotel, Grindelwald",
      },
      {
        day: 6,
        title: "Rest day",
        description:
          "Nothing scheduled. Options include the First cliff walk, a lake swim at Bachalpsee, paragliding, or a chair and a book on the terrace.",
        meals: ["Breakfast"],
        stay: "Village hotel, Grindelwald",
      },
      {
        day: 7,
        title: "Oeschinensee",
        description:
          "Train to Kandersteg and a circuit above the lake, ice-blue under limestone walls. A final dinner back in Grindelwald.",
        meals: ["Breakfast", "Lunch", "Dinner"],
        stay: "Village hotel, Grindelwald",
      },
      {
        day: 8,
        title: "Departure",
        description:
          "Trains to Interlaken and onward. Your travel pass remains valid until midnight if you want to add a lake steamer on the way out.",
        meals: ["Breakfast"],
        stay: "—",
      },
    ],
    departures: [
      { id: "ber-2026-08-22", date: "2026-08-22", price: 3140, status: "limited", spotsLeft: 2 },
      { id: "ber-2026-09-05", date: "2026-09-05", price: 3140, status: "available" },
      { id: "ber-2026-09-19", date: "2026-09-19", price: 3040, status: "available" },
      { id: "ber-2026-07-11", date: "2026-07-11", price: 3240, status: "sold-out" },
    ],
    accommodation: [
      {
        name: "Lauterbrunnen valley hotel",
        nights: 3,
        location: "Lauterbrunnen",
        description:
          "A family-run hotel on the valley floor, with the Staubbach falls visible from the breakfast room.",
        image: {
          src: photo("1530122037265-a5f1f91d3b99", 900),
          alt: "Chalets on a green slope beneath high cliffs",
        },
      },
      {
        name: "Alpine Club hut",
        nights: 1,
        location: "2,200m",
        description:
          "Dormitory bunks, shared washrooms and a three-course dinner. Bring a liner; blankets are provided.",
        image: {
          src: photo("1506905925346-21bda4d32df4", 900),
          alt: "Peaks rising above a sea of cloud at sunrise",
        },
      },
      {
        name: "Grindelwald village hotel",
        nights: 3,
        location: "Grindelwald",
        description:
          "Balcony rooms facing the Eiger, with a sauna that is very welcome on day five.",
        image: {
          src: photo("1527668752968-14dc70a27c95", 900),
          alt: "Alpine chalets beside a lake below snowy mountains",
        },
      },
    ],
    guide: guides.lukas,
    reviews: [
      {
        id: "ber-r1",
        name: "Priya Raghunathan",
        country: "India",
        rating: 5,
        date: "2026-07-08",
        title: "The hut night sold it",
        body: "I was nervous about the dormitory and it turned out to be the best evening of the week. Lukas set a pace that worked for the slowest of us without making anyone feel slow. The rest day is well placed.",
        avatar: {
          src: photo("1494790108377-be9c29b29330", 200),
          alt: "Portrait of a traveller in a red top",
        },
      },
      {
        id: "ber-r2",
        name: "Jonas Meyer",
        country: "Germany",
        rating: 5,
        date: "2026-06-20",
        title: "Genuinely moderate, not hard",
        body: "The grading is honest. Day five is long — around six hours — but almost all of it is downhill and there are places to stop. Anyone who walks regularly at home will be fine.",
        avatar: {
          src: photo("1500648767791-00dcc994a43e", 200),
          alt: "Portrait of a traveller in a grey sweater",
        },
      },
    ],
    faqs: [
      {
        question: "What level of fitness do I need?",
        answer:
          "You should be comfortable walking four to six hours with 400 – 700m of ascent, on consecutive days. Lifts remove most of the climbing, and every day has a shorter alternative that rejoins the group for lunch.",
      },
      {
        question: "What do I need for the hut night?",
        answer:
          "A sleeping bag liner, earplugs, a headtorch and a change of clothes in a 25-litre pack. Your main luggage goes ahead to Grindelwald by transfer.",
      },
      {
        question: "What happens in bad weather?",
        answer:
          "Lukas reroutes to lower trails, and if a day is genuinely unwalkable we switch to the rail and lake alternatives. The hut night is moved to a village hotel if the forecast is severe.",
      },
    ],
    featured: true,
  },
  {
    slug: "kyoto-temples-and-old-roads",
    title: "Kyoto: Temples and Old Roads",
    destinationSlug: "kyoto-japan",
    location: "Kyoto, Nara & the Nakasendō",
    country: "Japan",
    summary:
      "Six days of early-morning temples, craft workshops and two days walking a preserved section of the old post road between Magome and Tsumago.",
    overview: [
      "Kyoto rewards early risers, so this trip is built around them. You are at Fushimi Inari before seven and Higashiyama before the coaches, and the middle of the day is left for markets, workshops and lunch.",
      "The second half moves into the Kiso valley to walk part of the Nakasendō, the Edo-period road between Kyoto and Tokyo. The Magome to Tsumago section is eight kilometres of forest and stone, ending in a town that has banned visible power lines.",
      "Two nights are in a ryokan with a hot spring bath, and one in a machiya townhouse in Kyoto itself.",
    ],
    heroImage: {
      src: photo("1493976040374-85c8e12f0c0e", 2400),
      alt: "A stone lane in Kyoto's Higashiyama district leading towards Yasaka Pagoda at dusk",
    },
    gallery: [
      {
        src: photo("1545569341-9eb8b30979d9", 1600),
        alt: "A pagoda above autumn trees with Kyoto beyond at sunset",
        caption: "Autumn over the eastern hills",
      },
      {
        src: photo("1533050487297-09b450131914", 1600),
        alt: "A narrow lantern-lit alley of small bars at night",
        caption: "Evening in Pontocho",
      },
      {
        src: photo("1524413840807-0c3cb6fa808d", 1600),
        alt: "Cherry blossom lit at night above a canal",
        caption: "Blossom departures, early April",
      },
      {
        src: photo("1553621042-f6e147245754", 1600),
        alt: "Sushi and maki arranged on a wooden serving boat",
        caption: "Nishiki market lunch",
      },
    ],
    durationDays: 6,
    durationNights: 5,
    price: 2680,
    rating: 4.9,
    reviewCount: 178,
    groupSize: { min: 4, max: 10 },
    difficulty: "Easy",
    themes: ["cultural-journeys", "luxury-retreats"],
    highlights: [
      "Fushimi Inari's torii gates before seven",
      "A full tea ceremony in a private tatami room",
      "Indigo dyeing with a fourth-generation workshop",
      "Walking the Nakasendō from Magome to Tsumago",
      "A ryokan night with kaiseki dinner and onsen",
    ],
    included: [
      "5 nights: 3 machiya townhouse, 2 ryokan with onsen",
      "All rail travel within the itinerary, including reserved seats",
      "Daily breakfast, 2 lunches and 2 kaiseki dinners",
      "English-speaking cultural guide for 4 days",
      "Tea ceremony, indigo workshop and market tour",
      "Luggage forwarding to the Kiso valley",
    ],
    excluded: [
      "International flights",
      "Travel insurance (required)",
      "Japan Rail Pass beyond the itinerary",
      "Meals not listed and drinks",
      "Temple entries on free days",
    ],
    benefits: [
      "Machiya and ryokan stays",
      "Rail travel included",
      "Selected meals",
      "Cultural guide",
      "Craft workshops",
      "Flexible cancellation",
    ],
    itinerary: [
      {
        day: 1,
        title: "Arrival in Kyoto",
        description:
          "Airport express from Kansai and check in to a restored machiya in Nakagyo. An evening orientation walk through Pontocho, ending at a counter for yakitori.",
        meals: ["Dinner"],
        stay: "Machiya townhouse, Kyoto",
      },
      {
        day: 2,
        title: "Eastern hills, early",
        description:
          "Fushimi Inari at first light, then Kiyomizu-dera and the Higashiyama lanes before the crowds. Afternoon at Nishiki market and free time.",
        meals: ["Breakfast", "Lunch"],
        stay: "Machiya townhouse, Kyoto",
      },
      {
        day: 3,
        title: "Tea, indigo and Arashiyama",
        description:
          "A full tea ceremony in the morning and an indigo dyeing workshop after lunch. Late afternoon in the Arashiyama bamboo grove, quiet once the day trippers leave.",
        meals: ["Breakfast"],
        stay: "Machiya townhouse, Kyoto",
      },
      {
        day: 4,
        title: "Into the Kiso valley",
        description:
          "Rail north to Nakatsugawa and on to Magome. An afternoon walk on the first section of the old road, arriving at a ryokan in time for the bath before dinner.",
        meals: ["Breakfast", "Dinner"],
        stay: "Ryokan, Kiso valley",
      },
      {
        day: 5,
        title: "Magome to Tsumago",
        description:
          "Eight kilometres of the Nakasendō through cedar forest, past waterfalls and bear bells, into a post town preserved as it stood. Kaiseki dinner and onsen back at the ryokan.",
        meals: ["Breakfast", "Lunch", "Dinner"],
        stay: "Ryokan, Kiso valley",
      },
      {
        day: 6,
        title: "Departure",
        description:
          "Rail back to Nagoya for the shinkansen to Tokyo or Kansai. Extensions to Kanazawa or Hakone can be added from here.",
        meals: ["Breakfast"],
        stay: "—",
      },
    ],
    departures: [
      { id: "kyo-2026-10-17", date: "2026-10-17", price: 2680, status: "available" },
      { id: "kyo-2026-11-07", date: "2026-11-07", price: 2880, status: "limited", spotsLeft: 4 },
      { id: "kyo-2026-11-21", date: "2026-11-21", price: 2880, status: "sold-out" },
      { id: "kyo-2027-04-03", date: "2027-04-03", price: 2980, status: "available" },
    ],
    accommodation: [
      {
        name: "Nakagyo machiya",
        nights: 3,
        location: "Kyoto",
        description:
          "A restored merchant townhouse with tatami rooms, a courtyard garden and a cypress bath.",
        image: {
          src: photo("1517248135467-4c7edcad34c4", 900),
          alt: "A calm interior with timber screens and warm lighting",
        },
      },
      {
        name: "Kiso valley ryokan",
        nights: 2,
        location: "Tsumago",
        description:
          "Futon bedding, yukata, kaiseki dinner and an indoor and outdoor hot spring bath.",
        image: {
          src: photo("1571896349842-33c89424de2d", 900),
          alt: "A lit pavilion reflected in still water at dusk",
        },
      },
    ],
    guide: guides.akiko,
    reviews: [
      {
        id: "kyo-r1",
        name: "Rachel Adeyemi",
        country: "United Kingdom",
        rating: 5,
        date: "2026-04-19",
        title: "Worth the early alarms",
        body: "Fushimi Inari at 6:40am with maybe fifteen other people on the mountain. By the time we came down it was shoulder to shoulder. That contrast is the whole argument for this trip.",
        avatar: {
          src: photo("1438761681033-6461ffad8d80", 200),
          alt: "Portrait of a traveller by the water",
        },
      },
      {
        id: "kyo-r2",
        name: "Lars Andersen",
        country: "Denmark",
        rating: 5,
        date: "2026-03-30",
        title: "The Nakasendō days",
        body: "I expected the temples to be the highlight and it was the walk. Cedar forest, almost no one on the path, and Tsumago in the evening with the lights on and no cars. Akiko's workshop contacts are clearly real relationships.",
        avatar: {
          src: photo("1523419409543-a5e549c1faa8", 200),
          alt: "Portrait of a traveller in a dark jacket",
        },
      },
    ],
    faqs: [
      {
        question: "Are the early starts compulsory?",
        answer:
          "No, but they are the point. If you would rather sleep, the guide will tell you where to meet the group later and the machiya is a five-minute walk from the subway.",
      },
      {
        question: "Is the Nakasendō walk difficult?",
        answer:
          "It is 8km with a gentle 200m climb on a mostly stone and gravel path. Any regular walker manages it in three hours including stops. Luggage is forwarded so you carry a day pack only.",
      },
      {
        question: "Do I need to remove shoes and use shared baths?",
        answer:
          "Shoes come off in the machiya and the ryokan; slippers are provided. The onsen is gender-separated and bathing is unclothed, which surprises some travellers — private baths are bookable at the ryokan.",
      },
    ],
    featured: false,
  },
  {
    slug: "cappadocia-balloons-and-underground-cities",
    title: "Cappadocia: Balloons and Underground Cities",
    destinationSlug: "cappadocia-turkiye",
    location: "Göreme, Uçhisar & the Ihlara Valley",
    country: "Türkiye",
    summary:
      "A short, well-paced four days built around a sunrise balloon flight, two valley walks and the eighteen levels of Derinkuyu.",
    overview: [
      "Four days is enough for Cappadocia if the days are planned properly. This trip puts the balloon flight on the first morning so that a wind cancellation can be rebooked rather than lost.",
      "The walking is the part people underestimate: Rose and Red valleys in the last hours of daylight, and the Ihlara gorge with its rock-cut churches down at river level.",
      "You stay in a cave hotel in Göreme — genuinely carved into the tuff, cool in summer, warm in winter, and about a minute from the launch field.",
    ],
    heroImage: {
      src: photo("1641128324972-af3212f0f6bd", 2400),
      alt: "Hot air balloons rising over the rock valleys of Cappadocia at sunrise",
    },
    gallery: [
      {
        src: photo("1641128324972-af3212f0f6bd", 1600),
        alt: "Balloons drifting above pale eroded rock formations at dawn",
        caption: "Launch, 05:40",
      },
      {
        src: photo("1445019980597-93fa8acb246c", 1600),
        alt: "A stone terrace with loungers overlooking an arid valley at first light",
        caption: "Cave hotel terrace",
      },
      {
        src: photo("1527838832700-5059252407fa", 1600),
        alt: "Minarets and domes against a pink dusk sky in Istanbul",
        caption: "Istanbul, if you add nights",
      },
    ],
    durationDays: 4,
    durationNights: 3,
    price: 1180,
    rating: 4.8,
    reviewCount: 143,
    groupSize: { min: 2, max: 12 },
    difficulty: "Easy",
    themes: ["cultural-journeys", "mountain-adventures"],
    highlights: [
      "Sunrise balloon flight over Göreme",
      "Rose and Red valleys walked at golden hour",
      "Derinkuyu's eighteen underground levels",
      "Ihlara valley gorge and its painted churches",
      "A pottery wheel in Avanos with a Kızılırmak clay family",
    ],
    included: [
      "3 nights in a Göreme cave hotel",
      "Sunrise balloon flight with a licensed operator",
      "Airport transfers from Nevşehir or Kayseri",
      "Daily breakfast and 2 dinners",
      "Guided valley walks and underground city entry",
      "Pottery workshop in Avanos",
    ],
    excluded: [
      "Flights to Türkiye",
      "Travel insurance (required)",
      "Lunches and drinks",
      "Optional horse riding and ATV tours",
      "Tips",
    ],
    benefits: [
      "Cave hotel",
      "Airport transfers",
      "Balloon flight included",
      "Local guide",
      "Small group",
      "Flexible cancellation",
    ],
    itinerary: [
      {
        day: 1,
        title: "Arrival and the first valley",
        description:
          "Transfer from the airport and a late-afternoon walk into Love and Rose valleys, timed for the light. Dinner on the hotel terrace with the balloon briefing.",
        meals: ["Dinner"],
        stay: "Cave hotel, Göreme",
      },
      {
        day: 2,
        title: "Balloon flight and Göreme",
        description:
          "Collection at 04:45 for an hour in the air over the fairy chimneys. Back for breakfast, then the Göreme Open Air Museum's frescoed chapels and an afternoon free.",
        meals: ["Breakfast"],
        stay: "Cave hotel, Göreme",
      },
      {
        day: 3,
        title: "Underground and the Ihlara gorge",
        description:
          "Derinkuyu in the morning — eight storeys down through ventilation shafts and stone doors — then the Ihlara valley walk beside the river, and pottery in Avanos on the way back.",
        meals: ["Breakfast", "Dinner"],
        stay: "Cave hotel, Göreme",
      },
      {
        day: 4,
        title: "Departure",
        description:
          "A final terrace breakfast watching the balloons, then a transfer to the airport. Many travellers add two nights in Istanbul from here.",
        meals: ["Breakfast"],
        stay: "—",
      },
    ],
    departures: [
      { id: "cap-2026-09-08", date: "2026-09-08", price: 1180, status: "available" },
      { id: "cap-2026-09-29", date: "2026-09-29", price: 1180, status: "available" },
      { id: "cap-2026-10-13", date: "2026-10-13", price: 1120, status: "limited", spotsLeft: 5 },
      { id: "cap-2027-04-20", date: "2027-04-20", price: 1240, status: "available" },
    ],
    accommodation: [
      {
        name: "Göreme cave hotel",
        nights: 3,
        location: "Göreme",
        description:
          "Rooms carved into the tuff with vaulted ceilings and a terrace facing the launch fields.",
        image: {
          src: photo("1445019980597-93fa8acb246c", 900),
          alt: "A stone terrace with sun loungers overlooking a valley",
        },
      },
    ],
    guide: guides.emre,
    reviews: [
      {
        id: "cap-r1",
        name: "Nora Haddad",
        country: "France",
        rating: 5,
        date: "2026-05-06",
        title: "Flight on day two, as promised",
        body: "Ours was cancelled on the first attempt for wind and rebooked the next morning at no extra cost. Having the spare day built in is clearly deliberate and it saved the trip.",
        avatar: {
          src: photo("1544005313-94ddf0286df2", 200),
          alt: "Portrait of a traveller in a striped shirt",
        },
      },
      {
        id: "cap-r2",
        name: "Peter Nowak",
        country: "Poland",
        rating: 4,
        date: "2026-04-14",
        title: "Derinkuyu is tighter than expected",
        body: "Fascinating but genuinely narrow in places, and I am not usually claustrophobic. Emre offered to bring me back up twice without any fuss, which I appreciated.",
        avatar: {
          src: photo("1507003211169-0a1dd7228f2d", 200),
          alt: "Portrait of a traveller in a white t-shirt",
        },
      },
    ],
    faqs: [
      {
        question: "What if the balloon flight is cancelled?",
        answer:
          "We hold a second slot on day three for exactly this reason. If both mornings are unflyable, the flight is refunded in full — usually within a week of your return.",
      },
      {
        question: "Is there a weight or age limit for the flight?",
        answer:
          "Operators require passengers to be six or older and able to climb into the basket unaided. There is no formal weight limit but very tall passengers should tell us in advance for basket allocation.",
      },
      {
        question: "How cold is the early start?",
        answer:
          "Colder than people expect — the plateau is at 1,000m and dawn in spring or autumn is often 3 – 6°C. Bring a proper jacket even in September.",
      },
    ],
    featured: false,
  },
  {
    slug: "zanzibar-reefs-and-spice-coast",
    title: "Zanzibar: Reefs and the Spice Coast",
    destinationSlug: "zanzibar-tanzania",
    location: "Stone Town, Matemwe & Mnemba",
    country: "Tanzania",
    summary:
      "Seven days between a coral-stone old town and the north-east reef, with a spice farm, a dhow at sunset and as much time in the water as you want.",
    overview: [
      "Two nights in Stone Town and four on the coast, which is the split most travellers wish they had chosen. Stone Town rewards a guide — the doors, the market and the former slave market need context — and then you stop thinking entirely.",
      "Matemwe faces Mnemba Atoll, the best reef in the archipelago, and the boat is twenty minutes away. Snorkelling is included on two mornings; certified divers can swap in dives at cost.",
      "This trip pairs naturally with a mainland safari, and we can add the Serengeti or Ngorongoro either side.",
    ],
    heroImage: {
      src: photo("1590523741831-ab7e8b8f9c7f", 2400),
      alt: "Palms leaning over white sand beside turquoise water on the Zanzibar coast",
    },
    gallery: [
      {
        src: photo("1544551763-46a013bb70d5", 1600),
        alt: "A diver beside a dense school of yellow-striped fish on a reef",
        caption: "Mnemba Atoll",
      },
      {
        src: photo("1589979481223-deb893043163", 1600),
        alt: "Loungers and umbrellas on a shaded deck above clear water",
        caption: "Afternoons at Matemwe",
      },
      {
        src: photo("1566073771259-6a8506099945", 1600),
        alt: "A thatched beach lodge with a pool facing the ocean",
        caption: "The lodge",
      },
      {
        src: photo("1509233725247-49e657c54213", 1600),
        alt: "Palm trunks framing pale sand and turquoise water",
        caption: "Low tide walk",
      },
    ],
    durationDays: 7,
    durationNights: 6,
    price: 2340,
    rating: 4.7,
    reviewCount: 118,
    groupSize: { min: 2, max: 12 },
    difficulty: "Easy",
    themes: ["island-escapes", "wildlife-expeditions", "romantic-gateways"],
    highlights: [
      "Stone Town's doors and history with a local historian",
      "Snorkelling Mnemba Atoll on two mornings",
      "A working spice farm and a Swahili cooking lesson",
      "Sunset dhow with a sandbank swim stop",
      "Jozani Forest and the endemic red colobus",
    ],
    included: [
      "6 nights: 2 in Stone Town, 4 on the north-east coast",
      "All island transfers by private vehicle",
      "Daily breakfast, 2 lunches and 3 dinners",
      "Two guided snorkelling trips to Mnemba",
      "Stone Town walking tour and spice farm visit",
      "Sunset dhow sail",
    ],
    excluded: [
      "International flights",
      "Travel insurance (required)",
      "Tanzania visa",
      "Scuba diving (available at cost)",
      "Meals not listed and drinks",
      "Marine park fees, payable locally in USD",
    ],
    benefits: [
      "Beach lodge and heritage riad",
      "All transfers",
      "Selected meals",
      "Local guide and divemaster",
      "Snorkelling included",
      "Flexible cancellation",
    ],
    itinerary: [
      {
        day: 1,
        title: "Arrival in Stone Town",
        description:
          "Transfer to a restored merchant house in the old town. An evening walk to the Forodhani night market for grilled seafood and Zanzibar pizza.",
        meals: ["Dinner"],
        stay: "Heritage riad, Stone Town",
      },
      {
        day: 2,
        title: "Stone Town and the spice farms",
        description:
          "A morning walk through the alleys with a local historian, including the former slave market and the Old Fort. Afternoon at a working spice farm with a cooking lesson.",
        meals: ["Breakfast", "Lunch"],
        stay: "Heritage riad, Stone Town",
      },
      {
        day: 3,
        title: "Jozani and the coast",
        description:
          "North-east via Jozani Forest to look for red colobus, arriving at the beach lodge in time for a swim. Nothing else planned.",
        meals: ["Breakfast", "Dinner"],
        stay: "Beach lodge, Matemwe",
      },
      {
        day: 4,
        title: "Mnemba Atoll",
        description:
          "An early boat to the reef before the wind builds — turtles are common on the north side. Back by lunch, with the afternoon free.",
        meals: ["Breakfast"],
        stay: "Beach lodge, Matemwe",
      },
      {
        day: 5,
        title: "Reef and dhow",
        description:
          "A second snorkelling trip in the morning, then a traditional dhow sail at sunset with a swim stop on a sandbank.",
        meals: ["Breakfast", "Dinner"],
        stay: "Beach lodge, Matemwe",
      },
      {
        day: 6,
        title: "Free day",
        description:
          "Kitesurfing, a village walk at low tide, a spa afternoon, or nothing at all. Optional dive trip for certified divers.",
        meals: ["Breakfast", "Lunch"],
        stay: "Beach lodge, Matemwe",
      },
      {
        day: 7,
        title: "Departure",
        description:
          "A transfer to Zanzibar airport, or a connecting flight to the Serengeti if you are adding a safari.",
        meals: ["Breakfast"],
        stay: "—",
      },
    ],
    departures: [
      { id: "zan-2026-08-30", date: "2026-08-30", price: 2340, status: "available" },
      { id: "zan-2026-09-20", date: "2026-09-20", price: 2340, status: "limited", spotsLeft: 4 },
      { id: "zan-2026-12-06", date: "2026-12-06", price: 2540, status: "available" },
      { id: "zan-2027-01-17", date: "2027-01-17", price: 2540, status: "available" },
    ],
    accommodation: [
      {
        name: "Stone Town riad",
        nights: 2,
        location: "Stone Town",
        description:
          "A restored merchant house around a courtyard, with a rooftop terrace over the harbour.",
        image: {
          src: photo("1582719508461-905c673771fd", 900),
          alt: "Loungers on a timber deck beneath palms at sunset",
        },
      },
      {
        name: "Matemwe beach lodge",
        nights: 4,
        location: "Matemwe",
        description:
          "Thatched rooms opening onto the sand, facing Mnemba, with a pool for high tide and a reef for low.",
        image: {
          src: photo("1566073771259-6a8506099945", 900),
          alt: "A thatched beach lodge with a pool beside the sea",
        },
      },
    ],
    guide: guides.amina,
    reviews: [
      {
        id: "zan-r1",
        name: "Grace Mwangi",
        country: "Kenya",
        rating: 5,
        date: "2026-02-08",
        title: "Amina's Stone Town walk",
        body: "Two hours that completely changed how I saw the town. She does not soften the history and she does not sensationalise it either. The reef mornings were excellent — turtles both days.",
        avatar: {
          src: photo("1494790108377-be9c29b29330", 200),
          alt: "Portrait of a traveller in a red top",
        },
      },
      {
        id: "zan-r2",
        name: "Michael Turner",
        country: "United States",
        rating: 4,
        date: "2026-01-22",
        title: "Check the tides",
        body: "Great trip, but at Matemwe the sea goes out a very long way twice a day. We knew from the trip notes and planned around it; the couple next to us clearly hadn't read them and were unhappy.",
        avatar: {
          src: photo("1500648767791-00dcc994a43e", 200),
          alt: "Portrait of a traveller in a grey sweater",
        },
      },
    ],
    faqs: [
      {
        question: "Can I add a safari?",
        answer:
          "Yes — this is the most common extension we arrange. Direct flights connect Zanzibar with the Serengeti airstrips and Arusha in under two hours, and four to six nights on the mainland pairs well either side.",
      },
      {
        question: "Do I need to be able to swim well?",
        answer:
          "For the snorkelling, comfortably. Buoyancy vests are provided and the boat crew stay in the water with the group, but Mnemba has current on some tides and it is not a place to learn.",
      },
      {
        question: "What should I wear away from the beach?",
        answer:
          "Shoulders and knees covered in Stone Town and villages, for both men and women. Swimwear is fine at the lodge and on the boats.",
      },
    ],
    featured: false,
  },
  {
    slug: "inca-trail-to-machu-picchu",
    title: "The Inca Trail to Machu Picchu",
    destinationSlug: "sacred-valley-peru",
    location: "Cusco, the Sacred Valley & the Inca Trail",
    country: "Peru",
    summary:
      "Nine days with three acclimatising in the Sacred Valley before the classic four-day trail, arriving at the Sun Gate on foot in the early morning.",
    overview: [
      "The trail itself is four days, but the days before it decide how much you enjoy them. This trip spends three nights in the Sacred Valley at 2,800m — lower than Cusco — walking gently and letting your body catch up.",
      "The trek crosses two passes, the higher at 4,215m, and covers 43km on original Inca paving for much of it. Porters carry the camp; you carry a day pack.",
      "We work with a single porter team on a fixed wage above the legal minimum, with weight limits enforced at every checkpoint. It is why this trip costs more than the cheapest option in Cusco.",
    ],
    heroImage: {
      src: photo("1526392060635-9d6019884377", 2400),
      alt: "The stone terraces of Machu Picchu beneath cloud-wrapped Andean peaks",
    },
    gallery: [
      {
        src: photo("1551632811-561732d1e306", 1600),
        alt: "Two trekkers on a mountain path heading towards jagged peaks",
        caption: "Day two, towards the first pass",
      },
      {
        src: photo("1464822759023-fed622ff2c3b", 1600),
        alt: "A forested valley opening towards distant snow-covered ranges",
        caption: "Descending into cloud forest",
      },
      {
        src: photo("1526392060635-9d6019884377", 1600),
        alt: "Machu Picchu's stonework and terraces below Huayna Picchu",
        caption: "From the Sun Gate",
      },
      {
        src: photo("1504674900247-0877df9cc836", 1600),
        alt: "Plated Andean dishes with herbs and chilli on a wooden table",
        caption: "Cusco, the night after",
      },
    ],
    durationDays: 9,
    durationNights: 8,
    price: 2960,
    rating: 4.8,
    reviewCount: 207,
    groupSize: { min: 4, max: 12 },
    difficulty: "Challenging",
    themes: ["mountain-adventures", "cultural-journeys"],
    highlights: [
      "Three acclimatising nights in the Sacred Valley",
      "Maras salt pans and the terraces at Moray",
      "Dead Woman's Pass at 4,215m",
      "Sunrise from the Sun Gate above Machu Picchu",
      "A fair-wage porter team and enforced weight limits",
    ],
    included: [
      "8 nights: 5 hotel, 3 camping with full crew",
      "Inca Trail permits, park fees and Machu Picchu entry",
      "All meals on trek, daily breakfast elsewhere",
      "Licensed bilingual trek leader and porter team",
      "Two-person tents, sleeping mats and dining tent",
      "Return train and bus from Aguas Calientes",
    ],
    excluded: [
      "International flights and the flight to Cusco",
      "Travel insurance covering trekking to 4,500m (required)",
      "Sleeping bag hire (available)",
      "Meals in Cusco and the valley beyond breakfast",
      "Tips for the trek crew",
    ],
    benefits: [
      "Permits secured",
      "Fair-wage porter team",
      "All trek meals",
      "Licensed trek leader",
      "Acclimatisation days",
      "Flexible cancellation",
    ],
    itinerary: [
      {
        day: 1,
        title: "Arrival and straight to the valley",
        description:
          "Met at Cusco airport and driven directly down to Urubamba at 2,800m, which is 600m lower and considerably easier on arrival. Rest, eat, sleep.",
        meals: ["Dinner"],
        stay: "Valley hacienda, Urubamba",
      },
      {
        day: 2,
        title: "Moray, Maras and the terraces",
        description:
          "A gentle acclimatisation day: the concentric terraces at Moray, the salt pans at Maras, and a short walk between them at altitude.",
        meals: ["Breakfast", "Lunch"],
        stay: "Valley hacienda, Urubamba",
      },
      {
        day: 3,
        title: "Ollantaytambo and Chinchero",
        description:
          "The fortress terraces above Ollantaytambo in the morning, then a weaving cooperative in Chinchero. Kit check and trek briefing after dinner.",
        meals: ["Breakfast", "Dinner"],
        stay: "Valley hacienda, Urubamba",
      },
      {
        day: 4,
        title: "Trek day one — KM82 to Ayapata",
        description:
          "An easy first day, 11km along the Urubamba with the Llactapata ruins below the path. Camp at 3,300m with the crew already set up.",
        meals: ["Breakfast", "Lunch", "Dinner"],
        stay: "Camp, Ayapata",
      },
      {
        day: 5,
        title: "Trek day two — Dead Woman's Pass",
        description:
          "The hardest day: 1,200m of ascent to the 4,215m pass, then a long descent on stone steps into the Pacaymayo valley. Slow is the correct speed.",
        meals: ["Breakfast", "Lunch", "Dinner"],
        stay: "Camp, Pacaymayo",
      },
      {
        day: 6,
        title: "Trek day three — two passes and cloud forest",
        description:
          "Over Runkurakay and Sayacmarca, then a beautiful traverse into cloud forest past Phuyupatamarca. The longest day at 16km, but far easier than day five.",
        meals: ["Breakfast", "Lunch", "Dinner"],
        stay: "Camp, Wiñay Wayna",
      },
      {
        day: 7,
        title: "Trek day four — the Sun Gate",
        description:
          "Up at 03:30 to be at the checkpoint when it opens, then an hour to Inti Punku and the first view of Machu Picchu. Guided tour of the site, then the bus down.",
        meals: ["Breakfast", "Lunch"],
        stay: "Hotel, Aguas Calientes",
      },
      {
        day: 8,
        title: "Return to Cusco",
        description:
          "An optional second entry to Machu Picchu in the morning, then the afternoon train and transfer to Cusco. Celebration dinner in San Blas.",
        meals: ["Breakfast", "Dinner"],
        stay: "Hotel, Cusco",
      },
      {
        day: 9,
        title: "Departure",
        description:
          "A free morning in Cusco before your transfer to the airport. Extensions to Lake Titicaca or the Amazon can be added here.",
        meals: ["Breakfast"],
        stay: "—",
      },
    ],
    departures: [
      { id: "inc-2026-09-01", date: "2026-09-01", price: 2960, status: "sold-out" },
      { id: "inc-2026-10-06", date: "2026-10-06", price: 2960, status: "limited", spotsLeft: 2 },
      { id: "inc-2027-05-04", date: "2027-05-04", price: 3060, status: "available" },
      { id: "inc-2027-06-08", date: "2027-06-08", price: 3060, status: "available" },
    ],
    accommodation: [
      {
        name: "Sacred Valley hacienda",
        nights: 3,
        location: "Urubamba",
        description:
          "An adobe lodge in valley gardens at 2,800m, with oxygen available and an early kitchen.",
        image: {
          src: photo("1445019980597-93fa8acb246c", 900),
          alt: "A stone terrace with loungers above a dry mountain valley",
        },
      },
      {
        name: "Trail camps",
        nights: 3,
        location: "Inca Trail",
        description:
          "Two-person tents pitched by the crew before you arrive, with a dining tent and hot meals.",
        image: {
          src: photo("1551632811-561732d1e306", 900),
          alt: "Trekkers on a high mountain trail",
        },
      },
      {
        name: "Aguas Calientes and Cusco hotels",
        nights: 2,
        location: "Machu Picchu Pueblo & Cusco",
        description:
          "A functional hotel at the foot of the mountain, and a colonial courtyard hotel in San Blas.",
        image: {
          src: photo("1517248135467-4c7edcad34c4", 900),
          alt: "A warm restaurant interior with timber detail",
        },
      },
    ],
    guide: guides.mateo,
    reviews: [
      {
        id: "inc-r1",
        name: "Chloe Bennett",
        country: "New Zealand",
        rating: 5,
        date: "2026-06-11",
        title: "The valley days matter",
        body: "I did this after a friend went straight to Cusco and spent two days feeling terrible. Arriving into the valley first made an enormous difference. Day five is hard and Mateo never once made me feel slow.",
        avatar: {
          src: photo("1517841905240-472988babdf9", 200),
          alt: "Portrait of a traveller in a denim jacket",
        },
      },
      {
        id: "inc-r2",
        name: "Ahmed Farouk",
        country: "Egypt",
        rating: 5,
        date: "2026-05-19",
        title: "The porter team",
        body: "Worth paying more for. The crew were treated properly, loads were weighed, and they ate the same food we did. That is not universal in Cusco and you notice it.",
        avatar: {
          src: photo("1633332755192-727a05c4013d", 200),
          alt: "Portrait of a traveller wearing glasses",
        },
      },
      {
        id: "inc-r3",
        name: "Ingrid Larsen",
        country: "Norway",
        rating: 4,
        date: "2026-04-27",
        title: "Camping is camping",
        body: "Tents are good and the food was genuinely impressive, but three nights on a mat at altitude is three nights on a mat at altitude. Bring a proper pillow. Everything else exceeded expectations.",
        avatar: {
          src: photo("1438761681033-6461ffad8d80", 200),
          alt: "Portrait of a traveller beside water",
        },
      },
    ],
    faqs: [
      {
        question: "How far ahead do I need to book?",
        answer:
          "Permits are capped at 500 people a day including crew, and the popular months sell out five to six months ahead. For a May to September departure, book by December.",
      },
      {
        question: "What if I cannot get a permit?",
        answer:
          "We offer the same itinerary on the Salkantay route, which needs no permit, reaches 4,600m and is arguably the more scenic walk. It joins Machu Picchu by a different approach.",
      },
      {
        question: "Can I hire a personal porter?",
        answer:
          "Yes, for around $180 for the trek, carrying up to 8kg of your kit. Book it in advance so the team allocation is correct at the checkpoint.",
      },
    ],
    featured: false,
  },
  {
    slug: "cinque-terre-coastal-walk",
    title: "The Cinque Terre Coastal Walk",
    destinationSlug: "cinque-terre-italy",
    location: "Monterosso, Vernazza, Manarola & Riomaggiore",
    country: "Italy",
    summary:
      "Five days walking between the five villages on the coastal path and the quieter sanctuary trails above them, staying two nights in each of two villages.",
    overview: [
      "The Sentiero Azzurro links all five villages along the cliff, and it is the walk everyone comes for. The sanctuary paths above are steeper, emptier and, on a clear day, better.",
      "You stay in Monterosso and Vernazza, walking between villages by day and using the train or boat when the legs have had enough. Luggage moves once, by transfer.",
      "One afternoon is spent in the terraces with a grower, which is the fastest way to understand why this landscape looks the way it does and how close it came to being lost.",
    ],
    heroImage: {
      src: photo("1499678329028-101435549a4e", 2400),
      alt: "Vernazza lit at dusk on a headland above the Ligurian Sea",
    },
    gallery: [
      {
        src: photo("1516483638261-f4dbaf036963", 1600),
        alt: "The pastel houses of Manarola above the rocks and sea",
        caption: "Manarola from the path",
      },
      {
        src: photo("1499678329028-101435549a4e", 1600),
        alt: "Vernazza harbour and church at dusk",
        caption: "Vernazza, evening",
      },
      {
        src: photo("1517248135467-4c7edcad34c4", 1600),
        alt: "A warmly lit restaurant interior with timber screens",
        caption: "Long Ligurian lunches",
      },
    ],
    durationDays: 5,
    durationNights: 4,
    price: 1620,
    rating: 4.7,
    reviewCount: 96,
    groupSize: { min: 4, max: 12 },
    difficulty: "Moderate",
    themes: ["island-escapes", "cultural-journeys", "mountain-adventures"],
    highlights: [
      "Monterosso to Vernazza, the best section of the blue trail",
      "A sanctuary path climb with almost nobody on it",
      "Terrace winery visit and Sciacchetrà tasting",
      "The coastal boat back at golden hour",
      "Sea kayaks to coves you cannot walk to",
    ],
    included: [
      "4 nights in village hotels, 2 in each of two villages",
      "Cinque Terre Card covering trains and trail access",
      "Daily breakfast and 2 dinners",
      "Walking guide for 3 days",
      "Winery visit with tasting",
      "Luggage transfer between villages",
    ],
    excluded: [
      "Flights and rail to La Spezia",
      "Travel insurance (required)",
      "Lunches and drinks",
      "Kayak hire",
      "Tips",
    ],
    benefits: [
      "Village hotels",
      "Park card included",
      "Selected meals",
      "Walking guide",
      "Luggage transfers",
      "Flexible cancellation",
    ],
    itinerary: [
      {
        day: 1,
        title: "Arrival in Monterosso",
        description:
          "Train from La Spezia and check in near the beach. An easy afternoon walk up to the Capuchin monastery for the view back over the bay.",
        meals: ["Dinner"],
        stay: "Hotel, Monterosso al Mare",
      },
      {
        day: 2,
        title: "Monterosso to Vernazza",
        description:
          "The hardest and best section of the blue trail: 3.5km of steps with the sea beneath you throughout. Lunch in Vernazza, boat back in the afternoon.",
        meals: ["Breakfast"],
        stay: "Hotel, Monterosso al Mare",
      },
      {
        day: 3,
        title: "The high sanctuary path",
        description:
          "Up through the terraces to the sanctuary of Soviore and along the ridge, with a winery visit and Sciacchetrà tasting on the way down. Move to Vernazza for the night.",
        meals: ["Breakfast", "Dinner"],
        stay: "Guesthouse, Vernazza",
      },
      {
        day: 4,
        title: "Corniglia, Manarola and Riomaggiore",
        description:
          "Train to Corniglia and walk the southern villages, finishing at Manarola's viewpoint for blue hour. Optional sea kayak from Riomaggiore in the afternoon.",
        meals: ["Breakfast"],
        stay: "Guesthouse, Vernazza",
      },
      {
        day: 5,
        title: "Departure",
        description:
          "A last swim off the rocks if the sea allows, then trains to La Spezia and onward to Florence, Milan or Pisa.",
        meals: ["Breakfast"],
        stay: "—",
      },
    ],
    departures: [
      { id: "cin-2026-09-14", date: "2026-09-14", price: 1620, status: "available" },
      { id: "cin-2026-10-05", date: "2026-10-05", price: 1560, status: "limited", spotsLeft: 3 },
      { id: "cin-2027-05-11", date: "2027-05-11", price: 1680, status: "available" },
      { id: "cin-2027-06-15", date: "2027-06-15", price: 1680, status: "available" },
    ],
    accommodation: [
      {
        name: "Monterosso hotel",
        nights: 2,
        location: "Monterosso al Mare",
        description:
          "A short walk from the only real beach in the Cinque Terre, with lift access and no stairs to the rooms.",
        image: {
          src: photo("1499678329028-101435549a4e", 900),
          alt: "Vernazza harbour glowing at dusk",
        },
      },
      {
        name: "Vernazza guesthouse",
        nights: 2,
        location: "Vernazza",
        description:
          "Rooms in a tall painted house above the harbour. Expect stairs; the view is the compensation.",
        image: {
          src: photo("1516483638261-f4dbaf036963", 900),
          alt: "Pastel houses stacked on a cliff above the sea",
        },
      },
    ],
    guide: guides.giulia,
    reviews: [
      {
        id: "cin-r1",
        name: "Elena Rossi",
        country: "Italy",
        rating: 5,
        date: "2026-06-14",
        title: "The high path is the reason to book",
        body: "Everyone walks the blue trail. Almost nobody goes up to the sanctuaries, and it is where Giulia is at her best — she explains the terraces and the flood restoration in a way that stays with you.",
        avatar: {
          src: photo("1544005313-94ddf0286df2", 200),
          alt: "Portrait of a traveller in a striped shirt",
        },
      },
      {
        id: "cin-r2",
        name: "Robert Klein",
        country: "Germany",
        rating: 4,
        date: "2026-05-30",
        title: "Steps, many steps",
        body: "Moderate is accurate. Day two is essentially a staircase along a cliff for two hours. Spectacular, but if your knees are unreliable take the boat and walk the flatter southern sections instead.",
        avatar: {
          src: photo("1552374196-c4e7ffc6e126", 200),
          alt: "Portrait of a traveller with curly hair",
        },
      },
    ],
    faqs: [
      {
        question: "What if a trail section is closed?",
        answer:
          "Closures after heavy rain are common and we plan around them. Giulia checks the park status each evening and reroutes onto the high paths, which are almost always open when the coastal route is not.",
      },
      {
        question: "How busy does it get?",
        answer:
          "Very, between 10:00 and 16:00 in high season. Walking early and staying overnight puts you on the trails and in the villages at the hours when they empty out.",
      },
      {
        question: "Can I swim?",
        answer:
          "Yes. Monterosso has a sand beach, and Vernazza and Riomaggiore have rock entries. The sea is warm enough from June to early October.",
      },
    ],
    featured: false,
  },
];

export function getTour(slug: string) {
  return tours.find((tour) => tour.slug === slug);
}

export function getToursByDestination(destinationSlug: string) {
  return tours.filter((tour) => tour.destinationSlug === destinationSlug);
}

export function getToursByTheme(theme: string) {
  return tours.filter((tour) => tour.themes.includes(theme));
}

export const featuredTour = tours[0];

export const featuredTours = tours.filter((tour) => tour.featured);
