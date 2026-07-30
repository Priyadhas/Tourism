import type { Author, BlogPost } from "@/types";
import { photo } from "@/lib/utils";

const authors: Record<string, Author> = {
  nadia: {
    name: "Nadia Ferreira",
    role: "Editor, Wanderly Journal",
    avatar: {
      src: photo("1517841905240-472988babdf9", 200),
      alt: "Portrait of Nadia Ferreira",
    },
  },
  james: {
    name: "James Okonkwo",
    role: "Asia specialist",
    avatar: {
      src: photo("1633332755192-727a05c4013d", 200),
      alt: "Portrait of James Okonkwo",
    },
  },
  clara: {
    name: "Clara Bergström",
    role: "Mountain travel lead",
    avatar: {
      src: photo("1438761681033-6461ffad8d80", 200),
      alt: "Portrait of Clara Bergström",
    },
  },
};

export const blogPosts: BlogPost[] = [
  {
    slug: "the-quiet-side-of-bali-most-travellers-miss",
    title: "The quiet side of Bali most travellers miss",
    excerpt:
      "Everyone lands in the south and drives to Ubud. Turn east instead, and the island you were promised is still there.",
    category: "Destination guide",
    readingTimeMinutes: 7,
    publishedAt: "2026-06-18",
    updatedAt: "2026-07-02",
    author: authors.james,
    image: {
      src: photo("1555400038-63f5ba517a47", 1800),
      alt: "Terraced rice fields stepping down a green valley near Ubud in Bali",
    },
    sections: [
      {
        paragraphs: [
          "There is a version of Bali that appears in almost every itinerary: land at Denpasar, three nights in Seminyak or Canggu, four in Ubud, a day trip to a waterfall, home. It is not a bad holiday. It is simply the same holiday that four million other people took that year, on the same roads, at the same hours.",
          "The island is 145km wide. The version above uses perhaps a fifth of it.",
        ],
      },
      {
        heading: "Go east before you go anywhere",
        paragraphs: [
          "Sidemen sits an hour and a half east of Ubud, in a valley of rice terraces below Mount Agung. It looks like the photographs people take of Ubud, except that nobody is standing in them. There are perhaps a dozen small guesthouses, a handful of warungs, and a river you can walk to in twenty minutes.",
          "Continue to the coast and you reach Amed, a string of fishing villages on black sand with a reef fifteen metres offshore. The snorkelling is genuinely good — a sunken Japanese patrol boat sits in five metres of water at Banyuning, coral-covered and swimmable without a boat.",
        ],
        quote:
          "The measure of a good day in east Bali is how little of it you spent in a car.",
      },
      {
        heading: "The highlands are cooler, greener and emptier",
        paragraphs: [
          "Munduk, in the central highlands at around 800m, is the part of Bali that surprises people most. It is cool enough at night to want a blanket. Coffee, cloves and vanilla grow on the slopes, and three significant waterfalls sit within a two-hour walk of each other.",
          "The lake temples — Ulun Danu Beratan and the smaller Ulun Danu Bratan shrines — are up here too. Arrive before eight and you will share Beratan with a handful of photographers and the people who work there. Arrive at eleven and you will share it with nine coaches.",
        ],
        image: {
          src: photo("1537996194471-e657df975ab4", 1600),
          alt: "The tiered roofs of Ulun Danu Beratan temple reflected in a still lake at dawn",
          caption: "Ulun Danu Beratan, shortly after seven",
        },
      },
      {
        heading: "How to actually do it",
        paragraphs: [
          "The practical obstacle is transport. Bali has no useful public transport for visitors and the roads are slow — a map app's ninety minutes is realistically two and a half hours between four and seven in the evening.",
          "Hire a driver for the long transfers rather than a car. It costs around $50 – 60 a day, removes the single biggest source of stress, and means someone else deals with the ceremony that has closed the road you planned to use.",
          "Then stay put. Three nights minimum in each base. The east and the highlands do not reward day trips; they reward mornings, which you only get if you woke up there.",
        ],
      },
    ],
    tags: ["Bali", "Indonesia", "Slow travel", "Island escapes"],
    featured: true,
    relatedSlugs: [
      "a-first-time-guide-to-exploring-kyoto",
      "how-to-plan-a-trip-that-does-not-exhaust-you",
    ],
    destinationSlug: "bali-indonesia",
  },
  {
    slug: "a-first-time-guide-to-exploring-kyoto",
    title: "A first-time guide to exploring Kyoto",
    excerpt:
      "Sixteen hundred temples and one very simple rule: the city belongs to whoever is awake at six.",
    category: "City guide",
    readingTimeMinutes: 6,
    publishedAt: "2026-05-27",
    author: authors.james,
    image: {
      src: photo("1493976040374-85c8e12f0c0e", 1800),
      alt: "Two people in kimono walking a stone lane towards Yasaka Pagoda in Kyoto",
    },
    sections: [
      {
        paragraphs: [
          "Kyoto has a reputation for being overwhelmed, and on a Saturday afternoon in November it is. What that reputation misses is how sharply the city empties either side of the middle of the day.",
          "Almost every complaint you will read about Kyoto is a complaint about being somewhere between ten and four.",
        ],
      },
      {
        heading: "The one rule",
        paragraphs: [
          "Fushimi Inari is open all night and has no gate. At half past six in the morning you can walk the first thousand torii with maybe twenty other people on the mountain. At eleven you will queue to move.",
          "The same applies at Kiyomizu-dera, at the Arashiyama bamboo grove, and along the Philosopher's Path. Set an alarm for two of your mornings and you will see a different city from the one most visitors describe.",
        ],
        quote:
          "Two early mornings will do more for your impression of Kyoto than two extra days.",
      },
      {
        heading: "Where to base yourself",
        paragraphs: [
          "Downtown Nakagyo, between the Kamo river and Karasuma, is the practical choice: walkable to Nishiki market and Pontocho, on both subway lines, and full of restaurants that are not aimed at visitors.",
          "Higashiyama is more atmospheric and more expensive, and puts you inside the temple district for those early starts. Kyoto Station is convenient and soulless — fine for one night, disappointing for four.",
        ],
        image: {
          src: photo("1533050487297-09b450131914", 1600),
          alt: "A narrow lantern-lit alley of small bars at night in Japan",
          caption: "Pontocho, once the day visitors have gone",
        },
      },
      {
        heading: "Getting around",
        paragraphs: [
          "Kyoto's subway is small — two lines — so buses do most of the work. Buy an IC card at the airport and tap on and off; it also works in convenience stores and vending machines.",
          "The city is flat and cycling is excellent. A hire bike costs around ¥1,000 a day and turns the 40-minute bus journey from Ginkaku-ji to the centre into a pleasant twenty minutes along the river.",
        ],
      },
      {
        heading: "What to skip",
        paragraphs: [
          "The Gion 'geisha spotting' walks. They are uncomfortable for everyone involved, and several streets in the district now prohibit photography for exactly this reason. Book a proper ozashiki experience if the culture interests you, or leave the working district alone.",
          "Kinkaku-ji, the golden pavilion, is beautiful and takes eleven minutes to see behind three rows of people. If your schedule is tight, Daitoku-ji's sub-temples give you more for the same hour.",
        ],
      },
    ],
    tags: ["Kyoto", "Japan", "First-time guide", "City breaks"],
    featured: false,
    relatedSlugs: [
      "the-quiet-side-of-bali-most-travellers-miss",
      "seven-unforgettable-days-through-the-swiss-alps",
    ],
    destinationSlug: "kyoto-japan",
  },
  {
    slug: "seven-unforgettable-days-through-the-swiss-alps",
    title: "Seven unforgettable days through the Swiss Alps",
    excerpt:
      "A week in the Bernese Oberland, planned so the lifts do the climbing and your legs get the good part.",
    category: "Itinerary",
    readingTimeMinutes: 8,
    publishedAt: "2026-07-09",
    author: authors.clara,
    image: {
      src: photo("1530122037265-a5f1f91d3b99", 1800),
      alt: "Chalets in the Lauterbrunnen valley beneath sheer cliffs and waterfalls",
    },
    sections: [
      {
        paragraphs: [
          "The Alps are unusual among great mountain ranges in being genuinely easy to travel in. A single pass covers trains, buses, boats and most cable cars. Trails are signposted in minutes rather than kilometres, and there is almost always somewhere serving lunch at the top.",
          "This is the week we recommend most often to people walking in Switzerland for the first time. It uses two bases rather than seven, which means unpacking twice.",
        ],
      },
      {
        heading: "Days one to three — Lauterbrunnen",
        paragraphs: [
          "Arrive into Interlaken and take the train up the valley. Spend the first afternoon on the flat path to the Staubbach and Trümmelbach falls; it is a gentle way to shake off a flight and the waterfalls are extraordinary.",
          "Day two is the Eiger Trail: train to Eigergletscher and walk down beneath the north face to Alpiglen. Six kilometres, all descent, with 1,800 metres of vertical rock immediately above you.",
          "Day three, take the cable car to Mürren for the balcony path along the terrace. The Jungfrau massif sits directly opposite for its full length, and the village is car-free.",
        ],
        image: {
          src: photo("1506905925346-21bda4d32df4", 1600),
          alt: "Snow-covered peaks rising above a sea of cloud at sunrise",
          caption: "Above the inversion, shortly after six",
        },
      },
      {
        heading: "Day four — go up and stay up",
        paragraphs: [
          "The single change that transforms this week is sleeping in a mountain hut. Serviced Alpine Club huts sit above 2,000m across the range, with dormitory bunks, a shared three-course dinner and a warden who has been there since June.",
          "You climb for three or four hours with a light pack, arrive in the afternoon, and watch the light go off the peaks while everyone else is on the last lift down. The following morning you are on empty trails at six.",
        ],
        quote: "One hut night is worth three hotel nights for the memory it leaves.",
      },
      {
        heading: "Days five to seven — Grindelwald and Kandersteg",
        paragraphs: [
          "Descend from the hut over the Grosse Scheidegg into Grindelwald — long, mostly downhill, and the best views of the week. Then take a rest day. Genuinely take it: the First cliff walk, a swim at Bachalpsee, or a chair and a book.",
          "Finish at Oeschinensee above Kandersteg, an ice-blue lake under limestone walls. The circuit above the shore takes about three hours and is quieter than the lakeside path everyone else follows.",
        ],
      },
      {
        heading: "What it costs, honestly",
        paragraphs: [
          "Switzerland is expensive and eating out is the reason. A mountain restaurant lunch is CHF 25 – 35; a valley dinner is CHF 40 – 60. Most walkers we work with eat one restaurant meal a day and rely on bakeries and hut lunches otherwise.",
          "A Swiss Travel Pass usually pays for itself from day three if you are using lifts daily. Buy the half-fare card instead if you are staying in one valley and walking most days.",
        ],
      },
    ],
    tags: ["Switzerland", "Walking", "Alps", "Itinerary"],
    featured: false,
    relatedSlugs: [
      "how-to-plan-a-trip-that-does-not-exhaust-you",
      "a-first-time-guide-to-exploring-kyoto",
    ],
    destinationSlug: "swiss-alps-switzerland",
  },
  {
    slug: "how-to-plan-a-trip-that-does-not-exhaust-you",
    title: "How to plan a trip that doesn't exhaust you",
    excerpt:
      "Most itineraries fail for the same reason: they are built around places rather than around days.",
    category: "Travel planning",
    readingTimeMinutes: 5,
    publishedAt: "2026-04-30",
    author: authors.nadia,
    image: {
      src: photo("1516546453174-5e1098a4b4af", 1800),
      alt: "Hands writing in a notebook beside a folded city map and coloured pencils",
    },
    sections: [
      {
        paragraphs: [
          "Ask someone what went wrong with their last holiday and the answer is rarely the destination. It is that they saw eleven things in nine days and cannot remember four of them.",
          "The fix is unglamorous. Plan fewer places, and plan the days rather than the list.",
        ],
      },
      {
        heading: "The three-night rule",
        paragraphs: [
          "Two nights in a place gives you one full day. By the time you have found the good coffee and worked out which direction the sea is in, you are packing.",
          "Three nights gives you two full days and, crucially, a morning that belongs to you rather than to a transfer. Almost every trip improves by cutting one destination and adding those nights elsewhere.",
        ],
        quote: "Cut one place. Give its nights to the two on either side.",
      },
      {
        heading: "Build around the hard-to-move things",
        paragraphs: [
          "Some things only happen at one time: sunrise at a viewpoint, a market that runs on Thursdays, a permit with a fixed date. Place those first and let everything else arrange itself around them.",
          "Then leave one genuinely empty day per week. Not a light day — an empty one. It absorbs the delayed ferry, the day you feel unwell, and the place you liked enough to want a second go at.",
        ],
      },
      {
        heading: "Be honest about transfer time",
        paragraphs: [
          "Door to door, a two-hour drive is a half day once you have packed, checked out, stopped, arrived and checked in. Count it as one, and a flight as most of a day.",
          "If your itinerary has more than one transfer every three days, it is a transport schedule with sightseeing attached.",
        ],
      },
    ],
    tags: ["Planning", "Slow travel", "Advice"],
    featured: false,
    relatedSlugs: [
      "the-quiet-side-of-bali-most-travellers-miss",
      "when-to-visit-cappadocia-and-why-the-morning-matters",
    ],
  },
  {
    slug: "when-to-visit-cappadocia-and-why-the-morning-matters",
    title: "When to visit Cappadocia — and why the morning matters",
    excerpt:
      "The balloons fly at dawn or not at all. Everything else about planning Cappadocia follows from that.",
    category: "Destination guide",
    readingTimeMinutes: 6,
    publishedAt: "2026-03-21",
    author: authors.nadia,
    image: {
      src: photo("1641128324972-af3212f0f6bd", 1800),
      alt: "Hot air balloons rising over the eroded rock valleys of Cappadocia at sunrise",
    },
    sections: [
      {
        paragraphs: [
          "Cappadocia is a landscape that happens to have an aviation industry attached. Around a hundred balloons fly on a good morning, all of them between roughly 05:30 and 07:00, and none of them if the wind is above about 12 knots.",
          "That single constraint should shape your entire trip.",
        ],
      },
      {
        heading: "Book the flight for your first morning",
        paragraphs: [
          "Roughly one morning in five is cancelled. If you schedule the flight for your last day, a cancellation means it does not happen. Schedule it for your first and you have two or three chances in hand.",
          "Operators refund cancelled flights, so there is no financial reason to do it the other way round — only the temptation to sleep after a late arrival.",
        ],
        quote: "Fly on day one. Keep the rest of your mornings as insurance.",
      },
      {
        heading: "The best months",
        paragraphs: [
          "April to June and September to October have the highest flight success rates, the mildest walking weather and the clearest light. July and August are hot enough that midday walking is unpleasant, though the flights themselves are reliable.",
          "Winter is genuinely beautiful — snow on the fairy chimneys — but cancellations rise sharply and several valley paths become slippery mud.",
        ],
        image: {
          src: photo("1445019980597-93fa8acb246c", 1600),
          alt: "A stone hotel terrace with sun loungers looking out over an arid valley at first light",
          caption: "Terraces face the launch fields for a reason",
        },
      },
      {
        heading: "What to do with the rest of the day",
        paragraphs: [
          "You will be back at your hotel by eight, having been awake since half past four. Sleep. Then walk in the afternoon, when Rose and Red valleys turn the colour they are named for.",
          "The underground cities are best in the middle of the day, when the surface is hot and eight storeys underground is not. Derinkuyu is deeper and narrower; Kaymaklı is roomier if enclosed spaces bother you.",
        ],
      },
    ],
    tags: ["Cappadocia", "Türkiye", "When to go"],
    featured: false,
    relatedSlugs: [
      "how-to-plan-a-trip-that-does-not-exhaust-you",
      "seven-unforgettable-days-through-the-swiss-alps",
    ],
    destinationSlug: "cappadocia-turkiye",
  },
];

export function getBlogPost(slug: string) {
  return blogPosts.find((post) => post.slug === slug);
}

export function getRelatedPosts(slug: string) {
  const post = getBlogPost(slug);
  if (!post) return [];
  return post.relatedSlugs
    .map((related) => getBlogPost(related))
    .filter((related): related is BlogPost => Boolean(related));
}

export const blogCategories = Array.from(
  new Set(blogPosts.map((post) => post.category)),
);
