import type { Destination, DestinationCategory } from "@/types";
import { photo } from "@/lib/utils";

export const destinationCategories: {
  value: DestinationCategory | "all";
  label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "beach", label: "Beach" },
  { value: "mountains", label: "Mountains" },
  { value: "city", label: "City" },
  { value: "culture", label: "Culture" },
  { value: "adventure", label: "Adventure" },
];

export const destinations: Destination[] = [
  {
    slug: "santorini-greece",
    name: "Santorini",
    country: "Greece",
    region: "Cyclades",
    continent: "Europe",
    categories: ["beach", "culture"],
    tagline: "Volcanic cliffs, whitewashed villages and the longest sunsets in the Aegean",
    shortDescription:
      "A crescent of volcanic rock in the Aegean where whitewashed villages balance above a flooded caldera.",
    overview: [
      "Santorini is what remains of a volcano that collapsed into the sea roughly 3,600 years ago. The result is a crescent-shaped island whose western edge falls away in coloured cliffs, with Fira, Imerovigli and Oia strung along the rim like a necklace.",
      "Most visitors come for the caldera views, but the island rewards anyone willing to walk. The path from Fira to Oia takes around four hours and passes chapels, vineyards and stretches of quiet that the cruise-ship crowds never reach.",
      "The interior is farmland: low-trained vines coiled into baskets against the wind, cherry tomatoes, white aubergine and capers. Book a winery visit and Santorini stops being a postcard and becomes a place people actually live.",
    ],
    heroImage: {
      src: photo("1570077188670-e3a8d69ac5ff", 2400),
      alt: "Whitewashed houses of Oia tumbling down the caldera cliffs of Santorini at dusk",
    },
    cardImage: {
      src: photo("1613395877344-13d4a8e0d49e", 1200),
      alt: "Blue-domed churches above the Aegean Sea in Oia, Santorini",
    },
    gallery: [
      {
        src: photo("1613395877344-13d4a8e0d49e", 1600),
        alt: "Blue-domed churches overlooking the sea in Oia, Santorini",
        caption: "The blue domes of Oia",
      },
      {
        src: photo("1533105079780-92b9be482077", 1600),
        alt: "Whitewashed steps descending between terracotta walls towards the Aegean Sea",
        caption: "Steps down to the caldera",
      },
      {
        src: photo("1570077188670-e3a8d69ac5ff", 1600),
        alt: "Oia village glowing at dusk above the Santorini caldera",
        caption: "Oia at blue hour",
      },
      {
        src: photo("1500375592092-40eb2168fd21", 1600),
        alt: "A small wave breaking in clear Aegean water near the shore",
        caption: "Swimming off the volcanic coast",
      },
      {
        src: photo("1414235077428-338989a2e8c0", 1600),
        alt: "A plated dish being served at a candlelit restaurant table",
        caption: "Caldera-side dining",
      },
    ],
    bestTimeToVisit: {
      window: "Late April – early June, and September – October",
      detail:
        "The shoulder seasons give you warm sea, open tavernas and roughly half the crowds of August. July and August are hot, busy and considerably more expensive.",
    },
    weather: [
      { months: "Apr – Jun", summary: "Warm, dry, breezy", temperature: "19 – 27°C" },
      { months: "Jul – Aug", summary: "Hot with strong meltemi winds", temperature: "26 – 31°C" },
      { months: "Sep – Oct", summary: "Warm sea, softer light", temperature: "20 – 27°C" },
      { months: "Nov – Mar", summary: "Mild, wet, many venues closed", temperature: "11 – 17°C" },
    ],
    language: "Greek (English widely spoken)",
    currency: "Euro (EUR)",
    timeZone: "GMT+3 (EEST)",
    recommendedDuration: "4 – 6 days",
    priceFrom: 1180,
    rating: 4.8,
    reviewCount: 1284,
    coordinates: { lat: 36.3932, lng: 25.4615 },
    attractions: [
      {
        name: "Oia and the caldera rim",
        description:
          "The most photographed village in Greece. Arrive before 10am or after the sunset crowds disperse and it is a genuinely quiet place.",
      },
      {
        name: "Ancient Akrotiri",
        description:
          "A Bronze Age town buried by the eruption and preserved beneath ash, now under a modern roof with raised walkways.",
      },
      {
        name: "Red Beach and Vlychada",
        description:
          "Volcanic beaches where the cliffs are the attraction — rust-red at one, wind-sculpted grey at the other.",
      },
      {
        name: "Assyrtiko vineyards",
        description:
          "Vines woven into low baskets to survive the wind, producing a dry white wine grown in ash rather than soil.",
      },
    ],
    thingsToDo: [
      {
        title: "Walk the Fira to Oia caldera path",
        description:
          "Ten kilometres along the rim with the whole caldera on your left. Start early and carry water — there is little shade.",
        duration: "4 hours",
      },
      {
        title: "Sail the caldera at golden hour",
        description:
          "A catamaran out to the hot springs and Thirassia, timed so the return leg coincides with sunset.",
        duration: "5 hours",
      },
      {
        title: "Taste Assyrtiko at a family winery",
        description:
          "A guided tasting through volcanic whites and sun-dried Vinsanto, usually with a plate of local cheese.",
        duration: "2 hours",
      },
      {
        title: "Cook a Cycladic lunch",
        description:
          "A small-group class using island produce — tomatokeftedes, fava, white aubergine — in a village kitchen.",
        duration: "3 hours",
      },
    ],
    stays: [
      {
        name: "Caldera cave suites",
        style: "Boutique · Imerovigli",
        description:
          "Traditional cave rooms cut into the cliff, most with a plunge pool and an uninterrupted view west.",
        priceFrom: 320,
        image: {
          src: photo("1445019980597-93fa8acb246c", 900),
          alt: "Sun loungers on a stone terrace overlooking a hillside at sunrise",
        },
      },
      {
        name: "Village guesthouses in Pyrgos",
        style: "Mid-range · Inland",
        description:
          "Quieter, better value and a short drive from the rim — the choice of most returning visitors.",
        priceFrom: 145,
        image: {
          src: photo("1571003123894-1f0594d2b5d9", 900),
          alt: "Poolside cabanas lit softly at dusk beside palm trees",
        },
      },
    ],
    food: [
      {
        name: "Tomatokeftedes",
        description:
          "Fritters of Santorini cherry tomatoes, mint and onion — small, sweet and grown without irrigation.",
        whereToTry: "Tavernas in Megalochori and Pyrgos",
      },
      {
        name: "Fava Santorinis",
        description:
          "Yellow split peas puréed to a silk, dressed with olive oil, capers and raw onion.",
        whereToTry: "Almost everywhere, best in the villages",
      },
      {
        name: "Brantada",
        description: "Salt cod in a garlic and skordalia sauce, a Lenten dish eaten year round.",
        whereToTry: "Ammoudi Bay fish tavernas",
      },
    ],
    travelTips: [
      "Book the Oia sunset dinner tables two to three weeks ahead; walk-ins in high season are unrealistic.",
      "Hire a small car rather than a quad — the caldera road is narrow and often windy.",
      "Ferries from Athens take 5 – 8 hours; the flight is 45 minutes and often cheaper in shoulder season.",
      "The steps down to Ammoudi are steep and unshaded. Go down for dinner, take a taxi back up.",
    ],
    faqs: [
      {
        question: "How many days do I need in Santorini?",
        answer:
          "Four to six days is the sweet spot. Two days covers the caldera villages, and the remaining time lets you add a boat day, a winery afternoon and a beach on the eastern coast without rushing.",
      },
      {
        question: "Is Santorini suitable for a family holiday?",
        answer:
          "Yes, though the caldera villages involve a lot of steps. Families are usually happier based near Kamari or Perissa on the flat eastern side, driving up to Fira and Oia for the views.",
      },
      {
        question: "Do I need to hire a car?",
        answer:
          "Not essential — buses connect the main villages and taxis are available — but a car makes the wineries, Akrotiri and the quieter beaches far easier. Book it before you arrive in summer.",
      },
    ],
    relatedSlugs: ["cinque-terre-italy", "cappadocia-turkiye", "zanzibar-tanzania"],
    featured: true,
    emphasis: "hero",
  },
  {
    slug: "bali-indonesia",
    name: "Bali",
    country: "Indonesia",
    region: "Lesser Sunda Islands",
    continent: "Asia",
    categories: ["beach", "culture", "adventure"],
    tagline: "Temples on the tide line, rice terraces in the hills, and a coastline that keeps giving",
    shortDescription:
      "An island where daily offerings, volcanic ridges and warm surf breaks sit within an hour of each other.",
    overview: [
      "Bali is small — you can drive its width in three hours — but it holds several very different holidays. The south is beaches and restaurants, the centre around Ubud is rice terrace, river gorge and craft villages, and the north and east are quiet, volcanic and largely unvisited.",
      "The island is Hindu in a Muslim-majority country, and that shapes everything from the canang sari offerings on shop steps each morning to the temple festivals that will, occasionally and delightfully, close the road you planned to drive down.",
      "Go east or north for the Bali people describe when they say it has changed. Amed, Sidemen and the Munduk highlands are within easy reach and still move at their own pace.",
    ],
    heroImage: {
      src: photo("1518548419970-58e3b4079ab2", 2400),
      alt: "Tanah Lot temple silhouetted on a rocky outcrop as the sun sets over the sea in Bali",
    },
    cardImage: {
      src: photo("1555400038-63f5ba517a47", 1200),
      alt: "Terraced rice paddies stepping down a green valley near Ubud, Bali",
    },
    gallery: [
      {
        src: photo("1537996194471-e657df975ab4", 1600),
        alt: "The tiered roofs of Ulun Danu Beratan temple reflected in a still mountain lake",
        caption: "Ulun Danu Beratan at first light",
      },
      {
        src: photo("1539367628448-4bc5c9d171c8", 1600),
        alt: "Kelingking Beach on Nusa Penida, a green headland above a curve of white sand",
        caption: "Kelingking Beach, Nusa Penida",
      },
      {
        src: photo("1555400038-63f5ba517a47", 1600),
        alt: "Palm trees rising between terraced rice fields in the hills above Ubud",
        caption: "Tegallalang rice terraces",
      },
      {
        src: photo("1546484475-7f7bd55792da", 1600),
        alt: "Woven lanterns hanging above a Bali beach club as the sky turns pink at sunset",
        caption: "Sunset on the west coast",
      },
      {
        src: photo("1540541338287-41700207dee6", 1600),
        alt: "A clifftop infinity pool overlooking the Indian Ocean in southern Bali",
        caption: "Clifftop pools in Uluwatu",
      },
      {
        src: photo("1502680390469-be75c86b636f", 1600),
        alt: "A surfer riding inside the curl of a clear turquoise wave",
        caption: "Reef breaks on the Bukit Peninsula",
      },
    ],
    bestTimeToVisit: {
      window: "May – September",
      detail:
        "The dry season brings clear mornings and reliable surf. April and October are quieter with occasional showers. January and February are the wettest months.",
    },
    weather: [
      { months: "May – Sep", summary: "Dry season, low humidity", temperature: "24 – 31°C" },
      { months: "Oct – Nov", summary: "Building humidity, short showers", temperature: "25 – 32°C" },
      { months: "Dec – Feb", summary: "Wet season, heavy afternoon rain", temperature: "24 – 31°C" },
      { months: "Mar – Apr", summary: "Clearing, green and quiet", temperature: "24 – 31°C" },
    ],
    language: "Indonesian and Balinese (English widely spoken)",
    currency: "Indonesian Rupiah (IDR)",
    timeZone: "GMT+8 (WITA)",
    recommendedDuration: "8 – 12 days",
    priceFrom: 1420,
    rating: 4.9,
    reviewCount: 2140,
    coordinates: { lat: -8.4095, lng: 115.1889 },
    attractions: [
      {
        name: "Ulun Danu Beratan",
        description:
          "A water temple on the edge of a crater lake in the central highlands, at its best in the mist before eight.",
      },
      {
        name: "Tegallalang rice terraces",
        description:
          "Steep, hand-cut terraces fed by the subak irrigation system — a UNESCO-listed practice more than a thousand years old.",
      },
      {
        name: "Nusa Penida",
        description:
          "A rugged island 45 minutes by fast boat, with the cliff viewpoints most people picture when they picture Bali.",
      },
      {
        name: "Uluwatu and the Bukit cliffs",
        description:
          "Limestone headlands, a clifftop temple, and the kecak fire dance performed at sunset.",
      },
    ],
    thingsToDo: [
      {
        title: "Sunrise trek up Mount Batur",
        description:
          "A two-hour climb in the dark to watch the sun come up over the caldera and Lake Batur.",
        duration: "6 hours",
      },
      {
        title: "Canyon and waterfall day in Munduk",
        description:
          "Short jungle walks between three waterfalls, with a swim under Sekumpul if the flow allows.",
        duration: "Full day",
      },
      {
        title: "Learn to surf at Canggu",
        description:
          "Forgiving beach breaks and a large pool of patient instructors — the best place in Bali to start.",
        duration: "2 hours",
      },
      {
        title: "Offerings and cooking in a village home",
        description:
          "Make canang sari with a family, then cook base gede — the spice paste behind most Balinese food.",
        duration: "4 hours",
      },
    ],
    stays: [
      {
        name: "Ubud river-valley retreats",
        style: "Boutique · Central Bali",
        description:
          "Open-sided rooms above the Ayung gorge, close enough to walk into town but far enough to hear the river.",
        priceFrom: 190,
        image: {
          src: photo("1520250497591-112f2f40a3f4", 900),
          alt: "A swimming pool beside thatched villas with limestone cliffs behind",
        },
      },
      {
        name: "Bukit clifftop hotels",
        style: "Luxury · Uluwatu",
        description:
          "Rooms cut into the limestone with the Indian Ocean two hundred feet below and the surf audible all night.",
        priceFrom: 410,
        image: {
          src: photo("1540541338287-41700207dee6", 900),
          alt: "A clifftop infinity pool overlooking the ocean in southern Bali",
        },
      },
      {
        name: "Amed beach guesthouses",
        style: "Value · East coast",
        description:
          "Simple black-sand-beach rooms in a fishing village, with reef snorkelling straight off the shore.",
        priceFrom: 65,
        image: {
          src: photo("1582719508461-905c673771fd", 900),
          alt: "Wooden sun loungers on a beach deck beneath palms at sunset",
        },
      },
    ],
    food: [
      {
        name: "Babi guling",
        description:
          "Spit-roast suckling pig with lawar and crackling — a ceremonial dish now served daily, usually until sold out by early afternoon.",
        whereToTry: "Warungs around Ubud and Gianyar",
      },
      {
        name: "Nasi campur",
        description:
          "A plate of rice ringed with small portions — sate lilit, tempeh, greens, sambal. The everyday meal of the island.",
        whereToTry: "Any busy warung at lunchtime",
      },
      {
        name: "Sate lilit",
        description:
          "Minced fish and coconut wrapped around lemongrass stalks and grilled over coconut husk.",
        whereToTry: "Jimbaran beach grills",
      },
    ],
    travelTips: [
      "Traffic between the south and Ubud is heavy from 4pm. Budget double the time your map app suggests.",
      "Carry a sarong — many temples require one and rental queues are long at the popular sites.",
      "Fast boats to Nusa Penida and the Gilis can be rough. If you are prone to seasickness, take the morning crossing.",
      "Use a licensed driver for full-day trips; hiring a scooter without the right licence invalidates most travel insurance.",
    ],
    faqs: [
      {
        question: "Is ten days enough for Bali?",
        answer:
          "Comfortably. A typical split is three nights in Ubud, three on the coast, two on Nusa Penida or the east coast, and the rest for travel and slower days. Trying to see the whole island in a week means spending most of it in a car.",
      },
      {
        question: "When is the surf best?",
        answer:
          "The west coast — Canggu, Uluwatu, Balangan — works from April to October. From November to March the east coast around Sanur and Nusa Dua comes alive instead.",
      },
      {
        question: "Do I need vaccinations or a visa?",
        answer:
          "Most visitors receive a visa on arrival or an e-VOA valid for 30 days. Check routine vaccinations are current and speak to a travel clinic about hepatitis A and typhoid at least six weeks before travel.",
      },
    ],
    relatedSlugs: ["zanzibar-tanzania", "kyoto-japan", "santorini-greece"],
    featured: true,
    emphasis: "tall",
  },
  {
    slug: "swiss-alps-switzerland",
    name: "Swiss Alps",
    country: "Switzerland",
    region: "Bernese Oberland & Valais",
    continent: "Europe",
    categories: ["mountains", "adventure"],
    tagline: "Valleys of waterfalls, trains that climb into the snow, and trails for every pair of legs",
    shortDescription:
      "Cable cars, cog railways and 65,000km of marked paths make the high Alps unusually easy to reach.",
    overview: [
      "The Swiss Alps are the most accessible high mountains in the world. A single travel pass links trains, buses, boats and most cable cars, running to a timetable you can genuinely plan a day around.",
      "The Bernese Oberland — Lauterbrunnen, Wengen, Mürren, Grindelwald — is the classic first visit: a glacial valley with 72 waterfalls, car-free villages on the terraces above, and the Eiger, Mönch and Jungfrau closing the end of it.",
      "Valais to the south is drier, sunnier and higher, with the Matterhorn above Zermatt and a network of huts that make multi-day walking straightforward without carrying a tent.",
    ],
    heroImage: {
      src: photo("1530122037265-a5f1f91d3b99", 2400),
      alt: "The village of Lauterbrunnen beneath sheer cliffs and waterfalls in the Swiss Alps",
    },
    cardImage: {
      src: photo("1527668752968-14dc70a27c95", 1200),
      alt: "Green alpine meadows and wooden chalets beside a lake below snow-covered peaks",
    },
    gallery: [
      {
        src: photo("1527668752968-14dc70a27c95", 1600),
        alt: "Alpine meadows and scattered chalets beside a small lake below snowy peaks",
        caption: "Summer pastures above the treeline",
      },
      {
        src: photo("1506905925346-21bda4d32df4", 1600),
        alt: "Snow-covered peaks rising above a sea of cloud at sunrise",
        caption: "Dawn above the cloud inversion",
      },
      {
        src: photo("1533240332313-0db49b459ad6", 1600),
        alt: "A lone hiker following a ridge path high above a turquoise alpine lake",
        caption: "Ridge walking above the lakes",
      },
      {
        src: photo("1508672019048-805c876b67e2", 1600),
        alt: "A person sitting at the end of a wooden jetty on a still mountain lake",
        caption: "Still water, early morning",
      },
      {
        src: photo("1476514525535-07fb3b4ae5f1", 1600),
        alt: "The bow of a wooden rowing boat on a green alpine lake ringed by rock faces",
        caption: "Rowing boats on the lake",
      },
      {
        src: photo("1519681393784-d120267933ba", 1600),
        alt: "The Milky Way arcing above snow-covered mountain peaks at night",
        caption: "Clear alpine night skies",
      },
    ],
    bestTimeToVisit: {
      window: "Late June – September for walking, December – March for snow",
      detail:
        "High trails clear of snow from late June. September brings stable weather and thinner crowds. The ski season runs mid-December to early April depending on altitude.",
    },
    weather: [
      { months: "Jun – Aug", summary: "Warm valleys, cool tops, afternoon storms", temperature: "8 – 25°C" },
      { months: "Sep – Oct", summary: "Clear, stable, cold mornings", temperature: "3 – 18°C" },
      { months: "Nov – Mar", summary: "Snow above 1,200m, short days", temperature: "-8 – 5°C" },
      { months: "Apr – May", summary: "Thaw, waterfalls at full flow", temperature: "2 – 16°C" },
    ],
    language: "German, French, Italian, Romansh (English widely spoken)",
    currency: "Swiss Franc (CHF)",
    timeZone: "GMT+1 (CET)",
    recommendedDuration: "6 – 9 days",
    priceFrom: 1960,
    rating: 4.9,
    reviewCount: 1673,
    coordinates: { lat: 46.5936, lng: 7.9091 },
    attractions: [
      {
        name: "Lauterbrunnen valley",
        description:
          "A U-shaped glacial trench with vertical walls and 72 waterfalls, including the 300m Staubbach.",
      },
      {
        name: "Jungfraujoch",
        description:
          "Europe's highest railway station at 3,454m, reached by a tunnel bored through the Eiger.",
      },
      {
        name: "Zermatt and the Matterhorn",
        description:
          "A car-free village beneath the most recognisable peak in the Alps, with lifts running year round.",
      },
      {
        name: "Aletsch Glacier",
        description:
          "The longest glacier in the Alps at 20km, walkable along its flank from Bettmeralp.",
      },
    ],
    thingsToDo: [
      {
        title: "Walk the Eiger Trail",
        description:
          "Six kilometres directly beneath the north face, from Eigergletscher down to Alpiglen. Steep but not technical.",
        duration: "3 hours",
      },
      {
        title: "Ride the Glacier Express",
        description:
          "Zermatt to St Moritz across 291 bridges and through 91 tunnels, in a panoramic carriage.",
        duration: "8 hours",
      },
      {
        title: "Sleep in a mountain hut",
        description:
          "A serviced SAC hut above 2,000m — dormitory bunks, a shared dinner, and sunrise before anyone else arrives.",
        duration: "Overnight",
      },
      {
        title: "Paraglide from Mürren",
        description:
          "A tandem flight off the terrace above Lauterbrunnen, landing on the valley floor twenty minutes later.",
        duration: "1 hour",
      },
    ],
    stays: [
      {
        name: "Car-free village chalets",
        style: "Boutique · Wengen & Mürren",
        description:
          "Timber rooms reached only by train or cable car, with balconies facing the Jungfrau massif.",
        priceFrom: 290,
        image: {
          src: photo("1530122037265-a5f1f91d3b99", 900),
          alt: "Wooden chalets on a green slope beneath high cliffs in a Swiss valley",
        },
      },
      {
        name: "Valley guesthouses",
        style: "Mid-range · Lauterbrunnen & Grindelwald",
        description:
          "Family-run inns on the valley floor — better value and the easiest base for trail hopping.",
        priceFrom: 165,
        image: {
          src: photo("1508672019048-805c876b67e2", 900),
          alt: "A wooden jetty extending into a calm alpine lake surrounded by mountains",
        },
      },
    ],
    food: [
      {
        name: "Älplermagronen",
        description:
          "Herdsman's macaroni with potato, cream, mountain cheese and crisp onions, served with apple sauce.",
        whereToTry: "Mountain restaurants above Grindelwald",
      },
      {
        name: "Raclette",
        description:
          "Half a wheel of cheese melted at the edge and scraped over potatoes, gherkins and pickled onions.",
        whereToTry: "Valais, where the cheese is made",
      },
      {
        name: "Rösti",
        description: "Grated potato fried into a crisp cake, the reliable end to any long walk.",
        whereToTry: "Any Berghaus on the trail network",
      },
    ],
    travelTips: [
      "A Swiss Travel Pass usually pays for itself from day three if you are using mountain lifts.",
      "Check the last lift down before you set off — several run to 17:00 even in midsummer.",
      "Weather turns fast above 2,000m. Carry a shell layer even on a clear morning.",
      "Restaurants in small villages often stop serving between 14:00 and 18:00.",
    ],
    faqs: [
      {
        question: "Do I need to be a strong walker?",
        answer:
          "No. Lifts do most of the climbing, so you can choose downhill-only routes and flat valley paths. Trails are graded and signposted, with times marked in minutes at every junction.",
      },
      {
        question: "Is Switzerland as expensive as people say?",
        answer:
          "Eating out is genuinely costly. Most of our travellers eat one restaurant meal a day and use bakeries, supermarkets and hut lunches otherwise, which brings daily spend down considerably.",
      },
      {
        question: "Which base is better, Grindelwald or Lauterbrunnen?",
        answer:
          "Grindelwald has more shops, restaurants and lift options. Lauterbrunnen is quieter and more dramatic, and gives quicker access to the car-free terraces at Wengen and Mürren.",
      },
    ],
    relatedSlugs: ["sacred-valley-peru", "cinque-terre-italy", "cappadocia-turkiye"],
    featured: true,
    emphasis: "standard",
  },
  {
    slug: "kyoto-japan",
    name: "Kyoto",
    country: "Japan",
    region: "Kansai",
    continent: "Asia",
    categories: ["city", "culture"],
    tagline: "Sixteen hundred temples, a working geisha district, and mountains on three sides",
    shortDescription:
      "Japan's former capital, where 1,600 temples and 400 shrines sit inside an ordinary working city.",
    overview: [
      "Kyoto was the imperial capital for over a thousand years and escaped the worst of the twentieth century's bombing, which is why so much of it survives. What that means in practice is a modern city of 1.5 million people with World Heritage sites at the end of ordinary residential streets.",
      "The eastern hills — Higashiyama — hold the postcard Kyoto: Kiyomizu-dera, Yasaka Pagoda, the stone lanes of Ninenzaka. Go at seven in the morning and you will have them nearly to yourself.",
      "The rest of the city rewards a slower pace: the covered length of Nishiki market, the machiya townhouses of Nakagyo, and the northern temples of Daitoku-ji where you can sit in a dry garden for an hour and see almost nobody.",
    ],
    heroImage: {
      src: photo("1493976040374-85c8e12f0c0e", 2400),
      alt: "Two people in kimono walking a stone lane in Higashiyama towards Yasaka Pagoda at dusk",
    },
    cardImage: {
      src: photo("1545569341-9eb8b30979d9", 1200),
      alt: "A wooden pagoda above autumn trees with the city of Kyoto beyond at sunset",
    },
    gallery: [
      {
        src: photo("1493976040374-85c8e12f0c0e", 1600),
        alt: "A stone lane in the Higashiyama district leading towards Yasaka Pagoda",
        caption: "Higashiyama before the crowds",
      },
      {
        src: photo("1545569341-9eb8b30979d9", 1600),
        alt: "A pagoda rising above autumn foliage with Kyoto spread out below at sunset",
        caption: "Autumn colour over the city",
      },
      {
        src: photo("1524413840807-0c3cb6fa808d", 1600),
        alt: "Cherry blossom branches lit at night above a narrow canal in Japan",
        caption: "Blossom season along the canals",
      },
      {
        src: photo("1533050487297-09b450131914", 1600),
        alt: "A narrow lantern-lit alley of small izakaya bars at night in Japan",
        caption: "Evening in the back lanes",
      },
      {
        src: photo("1553621042-f6e147245754", 1600),
        alt: "An assortment of sushi and maki rolls arranged on a wooden serving boat",
        caption: "Nishiki market and the counters around it",
      },
    ],
    bestTimeToVisit: {
      window: "Late March – April, and November",
      detail:
        "Cherry blossom peaks in early April and maple colour in mid to late November. Both are spectacular and both are busy — May and October are the quiet compromise.",
    },
    weather: [
      { months: "Mar – May", summary: "Mild, blossom then fresh green", temperature: "8 – 24°C" },
      { months: "Jun – Jul", summary: "Rainy season then humid heat", temperature: "21 – 32°C" },
      { months: "Aug – Sep", summary: "Hot and humid, typhoon risk", temperature: "23 – 35°C" },
      { months: "Oct – Nov", summary: "Clear, dry, autumn colour", temperature: "10 – 22°C" },
    ],
    language: "Japanese (limited English outside tourist areas)",
    currency: "Japanese Yen (JPY)",
    timeZone: "GMT+9 (JST)",
    recommendedDuration: "5 – 7 days",
    priceFrom: 1680,
    rating: 4.9,
    reviewCount: 1946,
    coordinates: { lat: 35.0116, lng: 135.7681 },
    attractions: [
      {
        name: "Fushimi Inari Taisha",
        description:
          "Thousands of vermilion torii gates climbing a wooded mountain. Open all night and genuinely quiet after nine.",
      },
      {
        name: "Kiyomizu-dera",
        description:
          "A wooden stage built out over the hillside without a single nail, with the city below and forest behind.",
      },
      {
        name: "Arashiyama bamboo grove",
        description:
          "Best combined with Tenryu-ji's garden and the walk up to the Iwatayama monkey park.",
      },
      {
        name: "Gion and Pontocho",
        description:
          "The geiko districts. Both are working neighbourhoods — walk them quietly and photograph the streets, not the people.",
      },
    ],
    thingsToDo: [
      {
        title: "Sit a tea ceremony",
        description:
          "A full temae in a tatami room with a host who explains each movement rather than performing it.",
        duration: "90 minutes",
      },
      {
        title: "Cycle the Kamo river",
        description:
          "Flat paths the length of the city, connecting the northern temples with the centre in about forty minutes.",
        duration: "Half day",
      },
      {
        title: "Walk the Philosopher's Path at dawn",
        description:
          "Two kilometres of canal-side cherry trees between Ginkaku-ji and Nanzen-ji, empty before eight.",
        duration: "2 hours",
      },
      {
        title: "Eat through Nishiki market",
        description:
          "A guided walk of the 400-year-old covered market, tasting pickles, tamagoyaki, yuba and sake.",
        duration: "3 hours",
      },
    ],
    stays: [
      {
        name: "Machiya townhouses",
        style: "Boutique · Nakagyo",
        description:
          "Restored merchant houses with tatami rooms, a small courtyard garden and a deep cypress bath.",
        priceFrom: 240,
        image: {
          src: photo("1517248135467-4c7edcad34c4", 900),
          alt: "A calm restaurant interior with warm timber screens and low lighting",
        },
      },
      {
        name: "Ryokan with onsen",
        style: "Luxury · Higashiyama",
        description:
          "Full kaiseki dinner, futon laid while you bathe, and a hot spring bath open through the night.",
        priceFrom: 480,
        image: {
          src: photo("1571896349842-33c89424de2d", 900),
          alt: "A lit pavilion reflected in a still pool at dusk",
        },
      },
    ],
    food: [
      {
        name: "Kaiseki",
        description:
          "A seasonal tasting menu of eight to twelve small courses, built around what is at its peak that fortnight.",
        whereToTry: "Restaurants in Gion and along Pontocho",
      },
      {
        name: "Yudofu",
        description:
          "Simmered tofu in kombu broth — a Zen temple dish and a Kyoto speciality, eaten in winter.",
        whereToTry: "Temple restaurants near Nanzen-ji",
      },
      {
        name: "Obanzai",
        description:
          "Kyoto home cooking: small vegetable-forward dishes served together, often at a counter.",
        whereToTry: "Nishiki market and the lanes around it",
      },
    ],
    travelTips: [
      "Buy an IC card at the airport — it works on buses, subways and in convenience stores.",
      "City buses are the practical way to reach the temple districts, and they are slow between 16:00 and 18:00.",
      "Many temples close at 16:30 and stop admitting visitors thirty minutes before that.",
      "Carry a small bag for rubbish. Public bins are rare and taking your litter with you is the norm.",
    ],
    faqs: [
      {
        question: "Is Kyoto walkable?",
        answer:
          "Within districts, yes. Between them it is larger than it looks — Arashiyama to Higashiyama is around 10km. Most travellers walk one district per half-day and use buses, subway or a bike between them.",
      },
      {
        question: "Can I visit Kyoto without speaking Japanese?",
        answer:
          "Yes. Signage on trains and at major sites is bilingual and staff at hotels speak English. A translation app covers small restaurants, where menus are often Japanese only.",
      },
      {
        question: "Is it worth staying overnight rather than a day trip from Osaka?",
        answer:
          "Strongly. The best hours in Kyoto are before nine and after six, and neither is available to a day tripper.",
      },
    ],
    relatedSlugs: ["bali-indonesia", "cappadocia-turkiye", "sacred-valley-peru"],
    featured: true,
    emphasis: "wide",
  },
  {
    slug: "cappadocia-turkiye",
    name: "Cappadocia",
    country: "Türkiye",
    region: "Central Anatolia",
    continent: "Asia",
    categories: ["adventure", "culture"],
    tagline: "Rock-cut churches, underground cities and a sky full of balloons at dawn",
    shortDescription:
      "A volcanic plateau carved into valleys, cave dwellings and hidden cities beneath the ground.",
    overview: [
      "Three volcanoes buried central Anatolia in ash. It compressed into soft tuff, then wind and water spent several million years cutting it into the ridges, cones and hollows that make up the Cappadocian landscape.",
      "People have lived inside that rock since at least the Bronze Age — carving houses, monasteries, dovecotes and, when raiders came, entire cities eight storeys deep with ventilation shafts and rolling stone doors.",
      "The balloons are the famous image and they are worth the alarm call, but the valleys are best on foot. Rose, Red and Love valleys connect into a half-day walk with almost no one else on the path.",
    ],
    heroImage: {
      src: photo("1641128324972-af3212f0f6bd", 2400),
      alt: "Dozens of hot air balloons rising over the eroded rock valleys of Cappadocia at sunrise",
    },
    cardImage: {
      src: photo("1445019980597-93fa8acb246c", 1200),
      alt: "A stone terrace with sun loungers looking out over an arid valley at first light",
    },
    gallery: [
      {
        src: photo("1641128324972-af3212f0f6bd", 1600),
        alt: "Hot air balloons drifting above pale rock formations in Cappadocia at dawn",
        caption: "Sunrise over Göreme",
      },
      {
        src: photo("1445019980597-93fa8acb246c", 1600),
        alt: "A stone hotel terrace with loungers overlooking a dry valley in the early morning",
        caption: "Cave hotel terraces",
      },
      {
        src: photo("1527838832700-5059252407fa", 1600),
        alt: "The minarets and domes of the Blue Mosque against a pink dusk sky in Istanbul",
        caption: "Istanbul — the usual stopover en route",
      },
      {
        src: photo("1524231757912-21f4fe3a7200", 1600),
        alt: "Galata Tower rising above the rooftops of Istanbul in afternoon light",
        caption: "Galata, Istanbul",
      },
    ],
    bestTimeToVisit: {
      window: "April – June, and September – October",
      detail:
        "Mild days for walking and the highest balloon-flight success rate. Winter is beautiful under snow but flights are cancelled more often, and July heat makes midday walking unpleasant.",
    },
    weather: [
      { months: "Apr – Jun", summary: "Mild days, cold dawns", temperature: "6 – 24°C" },
      { months: "Jul – Aug", summary: "Hot, dry, dusty", temperature: "15 – 33°C" },
      { months: "Sep – Oct", summary: "Warm, clear, best flying", temperature: "8 – 25°C" },
      { months: "Nov – Mar", summary: "Cold, occasional snow", temperature: "-4 – 10°C" },
    ],
    language: "Turkish (English in hotels and tour offices)",
    currency: "Turkish Lira (TRY)",
    timeZone: "GMT+3",
    recommendedDuration: "3 – 5 days",
    priceFrom: 940,
    rating: 4.8,
    reviewCount: 1108,
    coordinates: { lat: 38.6431, lng: 34.8289 },
    attractions: [
      {
        name: "Göreme Open Air Museum",
        description:
          "A monastic complex of rock-cut chapels with Byzantine frescoes, several still vividly pigmented.",
      },
      {
        name: "Derinkuyu underground city",
        description:
          "Eighteen levels cut into the rock, capable of sheltering 20,000 people and their livestock.",
      },
      {
        name: "Ihlara Valley",
        description:
          "A green river gorge below the plateau, 14km long, lined with churches cut into the walls.",
      },
      {
        name: "Uçhisar Castle",
        description:
          "The highest point in the region — a hollowed rock outcrop with the whole plateau visible from the top.",
      },
    ],
    thingsToDo: [
      {
        title: "Balloon flight at sunrise",
        description:
          "An hour aloft over Göreme and the surrounding valleys. Flights leave around 05:00 and depend entirely on the wind.",
        duration: "3 hours including transfers",
      },
      {
        title: "Walk the Red and Rose valleys",
        description:
          "A linked route through eroded canyons that turn deep pink in the last hour of light.",
        duration: "4 hours",
      },
      {
        title: "Pottery workshop in Avanos",
        description:
          "Throw a pot on a kick wheel with a family that has worked Kızılırmak river clay for generations.",
        duration: "2 hours",
      },
      {
        title: "Ride the valleys on horseback",
        description:
          "Cappadocia means 'land of beautiful horses'. A sunset ride is the quiet alternative to the balloons.",
        duration: "2 hours",
      },
    ],
    stays: [
      {
        name: "Cave hotels in Göreme",
        style: "Boutique · Central",
        description:
          "Rooms carved into the tuff, cool in summer and warm in winter, with terraces facing the balloon launch fields.",
        priceFrom: 130,
        image: {
          src: photo("1445019980597-93fa8acb246c", 900),
          alt: "A stone terrace with sun loungers overlooking an arid valley",
        },
      },
      {
        name: "Uçhisar boutique houses",
        style: "Luxury · Hilltop",
        description:
          "Restored village houses beneath the castle, quieter than Göreme with the better view.",
        priceFrom: 260,
        image: {
          src: photo("1571896349842-33c89424de2d", 900),
          alt: "A hotel pavilion and pool reflecting the sky at dusk",
        },
      },
    ],
    food: [
      {
        name: "Testi kebabı",
        description:
          "Meat and vegetables slow-cooked in a sealed clay pot, cracked open at the table.",
        whereToTry: "Göreme and Ürgüp restaurants",
      },
      {
        name: "Mantı",
        description:
          "Tiny lamb dumplings under garlic yoghurt and chilli butter, made by hand across Anatolia.",
        whereToTry: "Family-run lokantas in Avanos",
      },
      {
        name: "Cappadocian wine",
        description:
          "Emir and Öküzgözü grapes grown in volcanic soil — the region has made wine since the Hittites.",
        whereToTry: "Vineyards around Ürgüp",
      },
    ],
    travelTips: [
      "Book balloon flights for your first morning; if the wind cancels it, you still have days in hand to rebook.",
      "Kayseri and Nevşehir both have airports — Nevşehir is closer, Kayseri has more flights.",
      "Valley paths are unmarked in places. Download an offline map before you set off.",
      "Nights are cold even in spring; the plateau sits at 1,000m.",
    ],
    faqs: [
      {
        question: "How likely is a balloon flight to be cancelled?",
        answer:
          "Roughly one morning in five is unflyable, mostly for wind. Operators refund cancelled flights, but allow two or three mornings in your itinerary rather than relying on one.",
      },
      {
        question: "Is Cappadocia doable as a weekend from Istanbul?",
        answer:
          "Yes. It is a 90-minute flight, and three nights is enough for a balloon flight, two valley walks and an underground city.",
      },
      {
        question: "Are the underground cities suitable if I dislike enclosed spaces?",
        answer:
          "Some passages are low and narrow. Kaymaklı is roomier than Derinkuyu, and every guide can bring you back up early without fuss.",
      },
    ],
    relatedSlugs: ["santorini-greece", "kyoto-japan", "swiss-alps-switzerland"],
    featured: true,
    emphasis: "standard",
  },
  {
    slug: "zanzibar-tanzania",
    name: "Zanzibar",
    country: "Tanzania",
    region: "Indian Ocean archipelago",
    continent: "Africa",
    categories: ["beach", "culture"],
    tagline: "Spice farms, a coral-stone old town and reefs a short swim from the sand",
    shortDescription:
      "An archipelago off the Tanzanian coast, where Swahili, Omani and Indian histories meet on a white-sand shore.",
    overview: [
      "Zanzibar was the centre of the Indian Ocean trade for centuries — cloves, ivory and, for a long and terrible period, enslaved people. That history is written into Stone Town's coral-stone alleys, carved doors and mixed architecture.",
      "The coast is what most people come for. The east is long white beach with dramatic tides, the north-east has the reliable swimming, and the north is where the sunsets and the dhows are.",
      "It pairs naturally with a mainland safari. Two hours from the Serengeti's airstrips you can be swimming, which is why so many Tanzania itineraries end here.",
    ],
    heroImage: {
      src: photo("1590523741831-ab7e8b8f9c7f", 2400),
      alt: "Palm trees leaning over a white sand beach beside turquoise water on the Indian Ocean coast",
    },
    cardImage: {
      src: photo("1589979481223-deb893043163", 1200),
      alt: "A shaded beach club deck with white umbrellas looking out over turquoise sea",
    },
    gallery: [
      {
        src: photo("1590523741831-ab7e8b8f9c7f", 1600),
        alt: "Coconut palms leaning across white sand towards a turquoise sea",
        caption: "The east coast at low tide",
      },
      {
        src: photo("1589979481223-deb893043163", 1600),
        alt: "Beach club loungers and umbrellas on a timber deck above clear water",
        caption: "Afternoons on the deck",
      },
      {
        src: photo("1544551763-46a013bb70d5", 1600),
        alt: "A scuba diver beside a dense school of yellow-striped fish on a coral reef",
        caption: "Reef diving off Mnemba",
      },
      {
        src: photo("1566073771259-6a8506099945", 1600),
        alt: "A thatched beach resort with a pool and loungers facing the ocean",
        caption: "Thatched beach lodges",
      },
      {
        src: photo("1516426122078-c23e76319801", 1600),
        alt: "A safari vehicle crossing golden grassland as the sun sets",
        caption: "Mainland safari, an easy add-on",
      },
      {
        src: photo("1509233725247-49e657c54213", 1600),
        alt: "Palm trunks framing a view of calm turquoise water and pale sand",
        caption: "Shade and shallow water",
      },
    ],
    bestTimeToVisit: {
      window: "June – October, and December – February",
      detail:
        "Two dry seasons. June to October is cooler and reliably clear; December to February is hotter with the best underwater visibility. The long rains fall in April and May.",
    },
    weather: [
      { months: "Jun – Oct", summary: "Dry, breezy, cooler nights", temperature: "23 – 30°C" },
      { months: "Nov", summary: "Short rains, brief showers", temperature: "24 – 31°C" },
      { months: "Dec – Feb", summary: "Hot, humid, calm seas", temperature: "26 – 33°C" },
      { months: "Mar – May", summary: "Long rains, many lodges close", temperature: "24 – 31°C" },
    ],
    language: "Swahili and English",
    currency: "Tanzanian Shilling (TZS); USD widely accepted",
    timeZone: "GMT+3 (EAT)",
    recommendedDuration: "6 – 9 days",
    priceFrom: 1540,
    rating: 4.7,
    reviewCount: 872,
    coordinates: { lat: -6.1659, lng: 39.2026 },
    attractions: [
      {
        name: "Stone Town",
        description:
          "A UNESCO-listed maze of coral-stone houses, carved doors, the old fort and the Forodhani night market.",
      },
      {
        name: "Mnemba Atoll",
        description:
          "A protected reef off the north-east coast with the archipelago's best snorkelling and diving.",
      },
      {
        name: "Jozani Forest",
        description:
          "The last significant stand of native forest, and the only place to see the endemic red colobus monkey.",
      },
      {
        name: "Spice farms",
        description:
          "Working smallholdings growing clove, nutmeg, cinnamon and vanilla — the crops that built the island's wealth.",
      },
    ],
    thingsToDo: [
      {
        title: "Sail a traditional dhow at sunset",
        description:
          "A wooden dhow out of Nungwi or Kendwa, usually with a swim stop on a sandbank on the way back.",
        duration: "3 hours",
      },
      {
        title: "Snorkel Mnemba Atoll",
        description:
          "An early boat to reach the reef before the wind gets up, with turtles common on the north side.",
        duration: "Half day",
      },
      {
        title: "Walk Stone Town with a historian",
        description:
          "The doors, the former slave market and the Omani and Indian influences, explained by someone who grew up there.",
        duration: "3 hours",
      },
      {
        title: "Cook Swahili food at a spice farm",
        description:
          "Pick the spices, then cook pilau, coconut fish curry and chapati over charcoal.",
        duration: "4 hours",
      },
    ],
    stays: [
      {
        name: "Beachfront bandas",
        style: "Boutique · East coast",
        description:
          "Thatched rooms opening straight onto sand, run by small owner-operated lodges.",
        priceFrom: 180,
        image: {
          src: photo("1566073771259-6a8506099945", 900),
          alt: "A thatched beach lodge with a pool and loungers beside the sea",
        },
      },
      {
        name: "Stone Town riads",
        style: "Heritage · Stone Town",
        description:
          "Restored merchant houses around a courtyard, with rooftop terraces over the harbour.",
        priceFrom: 120,
        image: {
          src: photo("1582719508461-905c673771fd", 900),
          alt: "Loungers on a timber deck beneath palms looking out to sea at sunset",
        },
      },
    ],
    food: [
      {
        name: "Zanzibar pizza",
        description:
          "A thin dough parcel folded around whatever you choose and fried on a griddle — a night-market institution.",
        whereToTry: "Forodhani Gardens after dark",
      },
      {
        name: "Urojo",
        description:
          "A tangy mango-and-turmeric soup with bhajia, potato and crisps stirred through it.",
        whereToTry: "Stone Town street stalls",
      },
      {
        name: "Coconut fish curry",
        description:
          "Reef fish simmered in coconut milk with tamarind and the island's own spices, served with rice.",
        whereToTry: "Village restaurants on the east coast",
      },
    ],
    travelTips: [
      "Tides on the east coast are dramatic — check a tide table when choosing where to stay if swimming matters.",
      "Dress modestly away from the beach: shoulders and knees covered in Stone Town and villages.",
      "Take cash. Card acceptance is patchy outside larger hotels and ATMs run out at weekends.",
      "Ramadan changes opening hours island-wide; check dates before booking.",
    ],
    faqs: [
      {
        question: "Can I combine Zanzibar with a safari?",
        answer:
          "Easily, and most travellers do. Direct flights link Zanzibar with the Serengeti and Arusha in under two hours, so a week of safari followed by four or five nights on the coast is a very common shape.",
      },
      {
        question: "Is malaria a concern?",
        answer:
          "Zanzibar is a malaria-risk area. Speak to a travel clinic about prophylaxis at least six weeks before travel and plan on repellent and long sleeves at dusk.",
      },
      {
        question: "Which coast should I choose?",
        answer:
          "North (Nungwi, Kendwa) for swimming at any tide and sunsets. East (Paje, Jambiani) for wide beaches, kitesurfing and quieter villages. North-east (Matemwe) for reef access.",
      },
    ],
    relatedSlugs: ["bali-indonesia", "santorini-greece", "sacred-valley-peru"],
    featured: true,
    emphasis: "standard",
  },
  {
    slug: "cinque-terre-italy",
    name: "Cinque Terre",
    country: "Italy",
    region: "Liguria",
    continent: "Europe",
    categories: ["beach", "culture", "adventure"],
    tagline: "Five villages stitched to a cliff by footpaths and a single railway line",
    shortDescription:
      "Five Ligurian fishing villages on a protected stretch of coast, linked by trails and a coastal train.",
    overview: [
      "Monterosso, Vernazza, Corniglia, Manarola and Riomaggiore sit along eleven kilometres of near-vertical coast. Until the railway arrived they were reachable only by boat or mule track, which is why they look the way they do.",
      "The terraces behind them are held up by dry-stone walls — around 7,000km of them — built over centuries to grow vines and olives on ground that would otherwise slide into the sea.",
      "It is a national park and a World Heritage site, and it is small. Staying overnight, when the day-trippers have gone, is the difference between enjoying it and enduring it.",
    ],
    heroImage: {
      src: photo("1499678329028-101435549a4e", 2400),
      alt: "The village of Vernazza lit at dusk on a headland above the Ligurian Sea",
    },
    cardImage: {
      src: photo("1516483638261-f4dbaf036963", 1200),
      alt: "The pastel houses of Manarola stacked on a cliff above the sea in Cinque Terre",
    },
    gallery: [
      {
        src: photo("1516483638261-f4dbaf036963", 1600),
        alt: "Pastel houses stacked above the rocks at Manarola in Cinque Terre",
        caption: "Manarola from the coast path",
      },
      {
        src: photo("1499678329028-101435549a4e", 1600),
        alt: "Vernazza harbour and church glowing at dusk on the Ligurian coast",
        caption: "Vernazza after sunset",
      },
      {
        src: photo("1500375592092-40eb2168fd21", 1600),
        alt: "A small wave breaking in clear blue water close to shore",
        caption: "Swimming below the villages",
      },
      {
        src: photo("1517248135467-4c7edcad34c4", 1600),
        alt: "A restaurant interior with timber screens and low warm lighting",
        caption: "Long lunches inland",
      },
    ],
    bestTimeToVisit: {
      window: "May – June, and September",
      detail:
        "Warm enough to swim, cool enough to walk, and without the August crush. Many restaurants close from November to March.",
    },
    weather: [
      { months: "Apr – Jun", summary: "Mild and green, ideal walking", temperature: "14 – 24°C" },
      { months: "Jul – Aug", summary: "Hot and very busy", temperature: "22 – 30°C" },
      { months: "Sep – Oct", summary: "Warm sea, harvest in the terraces", temperature: "16 – 25°C" },
      { months: "Nov – Mar", summary: "Wet, quiet, many closures", temperature: "7 – 15°C" },
    ],
    language: "Italian (English in restaurants and hotels)",
    currency: "Euro (EUR)",
    timeZone: "GMT+1 (CET)",
    recommendedDuration: "3 – 5 days",
    priceFrom: 1120,
    rating: 4.7,
    reviewCount: 964,
    coordinates: { lat: 44.1461, lng: 9.6439 },
    attractions: [
      {
        name: "Sentiero Azzurro",
        description:
          "The blue trail linking all five villages. Sections close after landslides — check status the morning you walk.",
      },
      {
        name: "Vernazza harbour",
        description:
          "The only natural harbour on the coast, with a castle tower above it worth the short climb.",
      },
      {
        name: "Manarola at blue hour",
        description:
          "The viewpoint on the Punta Bonfiglio path, twenty minutes before the village lights come on.",
      },
      {
        name: "Sanctuary paths",
        description:
          "Steep mule tracks climbing from each village to its hilltop sanctuary, almost always empty.",
      },
    ],
    thingsToDo: [
      {
        title: "Walk Monterosso to Vernazza",
        description:
          "The hardest and best section of the coastal path — 3.5km of steps with the sea below you the whole way.",
        duration: "2 hours",
      },
      {
        title: "Take the coastal boat",
        description:
          "The villages seen the way they were designed to be seen, from the water. Skips Corniglia, which has no harbour.",
        duration: "Half day",
      },
      {
        title: "Terrace winery visit",
        description:
          "A walk through the dry-stone terraces with a grower, tasting Sciacchetrà, the local dessert wine.",
        duration: "3 hours",
      },
      {
        title: "Kayak beneath the cliffs",
        description:
          "Sea kayaks from Riomaggiore to the coves that cannot be reached on foot.",
        duration: "3 hours",
      },
    ],
    stays: [
      {
        name: "Village apartments",
        style: "Self-catering · All five villages",
        description:
          "Rooms in the tall painted houses, often up several flights of stairs and worth every step for the view.",
        priceFrom: 150,
        image: {
          src: photo("1516483638261-f4dbaf036963", 900),
          alt: "Pastel houses stacked above the sea at Manarola",
        },
      },
      {
        name: "Monterosso hotels",
        style: "Mid-range · Monterosso al Mare",
        description:
          "The only village with a real beach and proper hotels, and the easiest base if you have luggage.",
        priceFrom: 195,
        image: {
          src: photo("1499678329028-101435549a4e", 900),
          alt: "Vernazza harbour lit at dusk on the Ligurian coast",
        },
      },
    ],
    food: [
      {
        name: "Trofie al pesto",
        description:
          "Short twisted pasta with Genoese basil pesto, green beans and potato — Liguria on a plate.",
        whereToTry: "Trattorias in Monterosso",
      },
      {
        name: "Anchovies from Monterosso",
        description:
          "Salted, marinated or fried — a protected local product and better than the word suggests.",
        whereToTry: "Any harbour-front restaurant",
      },
      {
        name: "Focaccia",
        description:
          "Ligurian focaccia, dimpled and salted, eaten standing up at eleven in the morning.",
        whereToTry: "Village bakeries, early",
      },
    ],
    travelTips: [
      "The Cinque Terre Card covers trains and trail access; buy it at any village station.",
      "Trail sections close frequently. Check the park website the evening before rather than assuming.",
      "Corniglia is the only village not at sea level — 382 steps up from its station, or take the shuttle bus.",
      "Trains are frequent but small. Avoid 10:00 – 12:00 in high season if you dislike standing.",
    ],
    faqs: [
      {
        question: "Can I walk all five villages in one day?",
        answer:
          "The full coastal route is about 11km with substantial ascent, so yes if you are a confident walker and sections are open. Most people split it over two days and use the train for the rest.",
      },
      {
        question: "Which village should I stay in?",
        answer:
          "Monterosso for a beach and hotels, Vernazza for the prettiest evening, Riomaggiore for nightlife and transport links. Corniglia is the quietest and the most work to reach.",
      },
      {
        question: "Is it manageable with limited mobility?",
        answer:
          "Partly. The villages involve many steps and the trails are steep, but the train, the boats and Monterosso's flat seafront make a rewarding visit possible.",
      },
    ],
    relatedSlugs: ["santorini-greece", "swiss-alps-switzerland", "kyoto-japan"],
    featured: false,
    emphasis: "standard",
  },
  {
    slug: "sacred-valley-peru",
    name: "Sacred Valley",
    country: "Peru",
    region: "Cusco & the Andes",
    continent: "South America",
    categories: ["mountains", "culture", "adventure"],
    tagline: "Inca terraces, high passes and a citadel that keeps its secrets",
    shortDescription:
      "The Urubamba valley between Cusco and Machu Picchu, lined with Inca sites and working Quechua villages.",
    overview: [
      "The Sacred Valley follows the Urubamba river at around 2,800m — lower and warmer than Cusco, which is why it is the sensible place to spend your first nights while you acclimatise.",
      "It was the agricultural heart of the Inca empire, and the engineering is still in use: terraces at Moray, salt pans at Maras worked since before the Spanish arrived, and irrigation channels that have not needed rebuilding in five hundred years.",
      "Machu Picchu sits at the end of the valley. Whether you walk the Inca Trail, take the Salkantay route or ride the train, arriving early enough to see it before the day trains is what makes the difference.",
    ],
    heroImage: {
      src: photo("1526392060635-9d6019884377", 2400),
      alt: "The stone terraces of Machu Picchu below Huayna Picchu with cloud drifting through the peaks",
    },
    cardImage: {
      src: photo("1551632811-561732d1e306", 1200),
      alt: "Two trekkers with backpacks following a mountain path towards jagged peaks",
    },
    gallery: [
      {
        src: photo("1526392060635-9d6019884377", 1600),
        alt: "Machu Picchu's terraces and stonework beneath cloud-wrapped Andean peaks",
        caption: "Machu Picchu before the day trains",
      },
      {
        src: photo("1551632811-561732d1e306", 1600),
        alt: "Trekkers walking a high mountain trail with snow peaks ahead",
        caption: "On the trail to the pass",
      },
      {
        src: photo("1464822759023-fed622ff2c3b", 1600),
        alt: "A forested mountain valley opening towards distant snow-covered ranges",
        caption: "Descending into the valley",
      },
      {
        src: photo("1504674900247-0877df9cc836", 1600),
        alt: "Several plated dishes with fresh herbs and chilli arranged on a wooden table",
        caption: "Andean cooking, Cusco",
      },
    ],
    bestTimeToVisit: {
      window: "May – September",
      detail:
        "The dry season gives clear mornings and firm trails. The Inca Trail closes each February for maintenance, and January to March is genuinely wet.",
    },
    weather: [
      { months: "May – Aug", summary: "Dry, sunny days, freezing nights", temperature: "-2 – 21°C" },
      { months: "Sep – Oct", summary: "Warming, occasional showers", temperature: "4 – 22°C" },
      { months: "Nov – Dec", summary: "Green, building rain", temperature: "6 – 21°C" },
      { months: "Jan – Apr", summary: "Wet season, cloud on the peaks", temperature: "7 – 20°C" },
    ],
    language: "Spanish and Quechua (English on tours)",
    currency: "Peruvian Sol (PEN)",
    timeZone: "GMT-5 (PET)",
    recommendedDuration: "7 – 10 days",
    priceFrom: 1780,
    rating: 4.8,
    reviewCount: 1129,
    coordinates: { lat: -13.3167, lng: -72.0833 },
    attractions: [
      {
        name: "Machu Picchu",
        description:
          "A fifteenth-century Inca estate on a ridge above the Urubamba, entered on timed tickets by circuit.",
      },
      {
        name: "Ollantaytambo",
        description:
          "A living Inca town with the original street plan intact, below a terraced fortress.",
      },
      {
        name: "Maras salt pans",
        description:
          "Thousands of shallow terraced pools fed by a saline spring, worked by families for generations.",
      },
      {
        name: "Moray",
        description:
          "Concentric agricultural terraces with a temperature gradient of up to 15°C between top and bottom.",
      },
    ],
    thingsToDo: [
      {
        title: "Walk the classic Inca Trail",
        description:
          "Four days over two high passes to the Sun Gate. Permits are capped and sell out six months ahead.",
        duration: "4 days",
      },
      {
        title: "Weaving cooperative visit",
        description:
          "Natural dyeing and backstrap weaving with a Quechua cooperative in Chinchero.",
        duration: "3 hours",
      },
      {
        title: "Ride the valley on horseback",
        description:
          "Peruvian Paso horses through terraces and eucalyptus above Urubamba, a gentle acclimatisation day.",
        duration: "Half day",
      },
      {
        title: "Rainbow Mountain day hike",
        description:
          "A demanding walk to 5,000m across striated mineral ridges. Only attempt after several days at altitude.",
        duration: "Full day",
      },
    ],
    stays: [
      {
        name: "Valley haciendas",
        style: "Boutique · Urubamba",
        description:
          "Adobe and stone lodges in the valley floor gardens, warmer and easier on arrival than Cusco.",
        priceFrom: 210,
        image: {
          src: photo("1445019980597-93fa8acb246c", 900),
          alt: "A stone terrace with loungers overlooking a dry mountain valley at sunrise",
        },
      },
      {
        name: "Aguas Calientes hotels",
        style: "Practical · Machu Picchu Pueblo",
        description:
          "The town at the foot of the mountain — noisy and functional, but it buys you the first bus up.",
        priceFrom: 140,
        image: {
          src: photo("1517248135467-4c7edcad34c4", 900),
          alt: "A warmly lit restaurant interior with timber detailing",
        },
      },
    ],
    food: [
      {
        name: "Ceviche",
        description:
          "In the highlands made with trout rather than sea fish, cured in lime with chilli and red onion.",
        whereToTry: "Markets in Urubamba and Pisac",
      },
      {
        name: "Pachamanca",
        description:
          "Meat, potatoes and broad beans cooked underground on hot stones — a celebration dish, ordered ahead.",
        whereToTry: "Village restaurants in the valley",
      },
      {
        name: "Causa",
        description:
          "Layered yellow potato terrine with chilli and lime, filled with chicken or avocado.",
        whereToTry: "Cusco's San Pedro market",
      },
    ],
    travelTips: [
      "Sleep in the valley (2,800m) before Cusco (3,400m). It makes a real difference to how you feel.",
      "Machu Picchu tickets are timed and by circuit. Buy the circuit you want before booking flights.",
      "Coca tea helps mildly; hydration and a slow first 48 hours help far more.",
      "Afternoon rain is common even in the dry season. Carry a shell in your day pack.",
    ],
    faqs: [
      {
        question: "How fit do I need to be for the Inca Trail?",
        answer:
          "It is four days of walking with two passes over 4,000m and long descents on stone steps. You do not need to be an athlete, but you should be comfortable walking six hours a day on hills and have spent time acclimatising.",
      },
      {
        question: "What if I cannot get an Inca Trail permit?",
        answer:
          "The Salkantay, Lares and Choquequirao routes are all excellent and need no permit. Several travellers who have done both prefer Salkantay for its scenery.",
      },
      {
        question: "How bad is altitude sickness?",
        answer:
          "Most people get a headache and shortness of breath for a day or two. Arriving into the valley rather than Cusco, resting on your first afternoon and drinking plenty of water is usually enough.",
      },
    ],
    relatedSlugs: ["swiss-alps-switzerland", "cappadocia-turkiye", "bali-indonesia"],
    featured: false,
    emphasis: "standard",
  },
];

export function getDestination(slug: string) {
  return destinations.find((destination) => destination.slug === slug);
}

export function getDestinationsByCategory(category: DestinationCategory | "all") {
  if (category === "all") return destinations;
  return destinations.filter((destination) =>
    destination.categories.includes(category),
  );
}

export function getRelatedDestinations(slug: string) {
  const destination = getDestination(slug);
  if (!destination) return [];
  return destination.relatedSlugs
    .map((related) => getDestination(related))
    .filter((related): related is Destination => Boolean(related));
}

export const featuredDestinations = destinations.filter(
  (destination) => destination.featured,
);
