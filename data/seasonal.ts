import type { SeasonalRecommendation } from "@/types";
import { photo } from "@/lib/utils";

/**
 * Recommendations are keyed by season so the homepage can surface the
 * right three cards for the month a visitor arrives in.
 */
export const seasonalRecommendations: SeasonalRecommendation[] = [
  {
    id: "s-summer-1",
    destinationSlug: "swiss-alps-switzerland",
    destinationName: "Swiss Alps",
    country: "Switzerland",
    season: "summer",
    months: "July – September",
    weather: "Clear mornings, afternoon storms above 2,000m",
    temperature: "8 – 25°C",
    whyNow:
      "High trails are clear of snow and every lift is running, so the ridge walks that are inaccessible for eight months of the year open up.",
    suggestedDuration: "7 – 9 days",
    image: {
      src: photo("1527668752968-14dc70a27c95", 1400),
      alt: "Alpine meadows and chalets beside a lake below snow-covered peaks",
    },
  },
  {
    id: "s-summer-2",
    destinationSlug: "cinque-terre-italy",
    destinationName: "Cinque Terre",
    country: "Italy",
    season: "summer",
    months: "June – September",
    weather: "Hot and dry, sea warm enough to swim daily",
    temperature: "22 – 30°C",
    whyNow:
      "The sea is at its warmest and the coastal boats run their full timetable. Walk before nine, swim at midday, and let the day-trippers have the middle hours.",
    suggestedDuration: "4 – 5 days",
    image: {
      src: photo("1516483638261-f4dbaf036963", 1400),
      alt: "The pastel houses of Manarola above the sea in Cinque Terre",
    },
  },
  {
    id: "s-summer-3",
    destinationSlug: "zanzibar-tanzania",
    destinationName: "Zanzibar",
    country: "Tanzania",
    season: "summer",
    months: "June – October",
    weather: "Dry, breezy, cooler evenings",
    temperature: "23 – 30°C",
    whyNow:
      "The long dry season, and the same window as the Serengeti migration river crossings — which is why so many people pair the two.",
    suggestedDuration: "6 – 9 days",
    image: {
      src: photo("1590523741831-ab7e8b8f9c7f", 1400),
      alt: "Palms leaning over white sand beside turquoise water",
    },
  },
  {
    id: "s-autumn-1",
    destinationSlug: "kyoto-japan",
    destinationName: "Kyoto",
    country: "Japan",
    season: "autumn",
    months: "Late October – November",
    weather: "Clear, dry, cold mornings",
    temperature: "10 – 22°C",
    whyNow:
      "Maple colour peaks in the eastern hills in the third week of November, and the temples open at night for it.",
    suggestedDuration: "5 – 7 days",
    image: {
      src: photo("1545569341-9eb8b30979d9", 1400),
      alt: "A pagoda above autumn foliage with Kyoto beyond at sunset",
    },
  },
  {
    id: "s-autumn-2",
    destinationSlug: "cappadocia-turkiye",
    destinationName: "Cappadocia",
    country: "Türkiye",
    season: "autumn",
    months: "September – October",
    weather: "Warm days, cold dawns, highest flying rate",
    temperature: "8 – 25°C",
    whyNow:
      "The most reliable balloon weather of the year, and cool enough that the valley walks are a pleasure rather than an endurance.",
    suggestedDuration: "3 – 5 days",
    image: {
      src: photo("1641128324972-af3212f0f6bd", 1400),
      alt: "Hot air balloons over the rock valleys of Cappadocia at sunrise",
    },
  },
  {
    id: "s-autumn-3",
    destinationSlug: "santorini-greece",
    destinationName: "Santorini",
    country: "Greece",
    season: "autumn",
    months: "September – mid October",
    weather: "Warm sea, softer light, fewer ships",
    temperature: "20 – 27°C",
    whyNow:
      "The sea holds August's heat while the crowds thin out and caldera hotels drop their rates.",
    suggestedDuration: "4 – 6 days",
    image: {
      src: photo("1613395877344-13d4a8e0d49e", 1400),
      alt: "Blue-domed churches above the sea in Oia, Santorini",
    },
  },
  {
    id: "s-winter-1",
    destinationSlug: "bali-indonesia",
    destinationName: "Bali",
    country: "Indonesia",
    season: "winter",
    months: "December – February",
    weather: "Wet season, heavy afternoon rain, very green",
    temperature: "24 – 31°C",
    whyNow:
      "Rain arrives in short heavy bursts and mornings are usually clear. The east coast surf is at its best and rates are at their lowest.",
    suggestedDuration: "8 – 12 days",
    image: {
      src: photo("1546484475-7f7bd55792da", 1400),
      alt: "Woven lanterns above a Bali beach at sunset",
    },
  },
  {
    id: "s-winter-2",
    destinationSlug: "zanzibar-tanzania",
    destinationName: "Zanzibar",
    country: "Tanzania",
    season: "winter",
    months: "December – February",
    weather: "Hot and humid, calm seas",
    temperature: "26 – 33°C",
    whyNow:
      "The calmest water of the year and the best underwater visibility on Mnemba Atoll.",
    suggestedDuration: "6 – 9 days",
    image: {
      src: photo("1544551763-46a013bb70d5", 1400),
      alt: "A diver beside a school of yellow-striped fish on a coral reef",
    },
  },
  {
    id: "s-winter-3",
    destinationSlug: "swiss-alps-switzerland",
    destinationName: "Swiss Alps",
    country: "Switzerland",
    season: "winter",
    months: "December – March",
    weather: "Snow above 1,200m, short bright days",
    temperature: "-8 – 5°C",
    whyNow:
      "Snowshoe and winter-walking routes open, the villages are at their best, and the cloud inversions are extraordinary.",
    suggestedDuration: "5 – 7 days",
    image: {
      src: photo("1519681393784-d120267933ba", 1400),
      alt: "The Milky Way above snow-covered mountain peaks at night",
    },
  },
  {
    id: "s-spring-1",
    destinationSlug: "kyoto-japan",
    destinationName: "Kyoto",
    country: "Japan",
    season: "spring",
    months: "Late March – April",
    weather: "Mild, bright, occasional showers",
    temperature: "8 – 22°C",
    whyNow:
      "Cherry blossom peaks in the first week of April, and the canals are lit for it after dark.",
    suggestedDuration: "5 – 7 days",
    image: {
      src: photo("1524413840807-0c3cb6fa808d", 1400),
      alt: "Cherry blossom lit at night above a canal in Japan",
    },
  },
  {
    id: "s-spring-2",
    destinationSlug: "sacred-valley-peru",
    destinationName: "Sacred Valley",
    country: "Peru",
    season: "spring",
    months: "May – June",
    weather: "Dry, clear days, freezing nights",
    temperature: "-2 – 21°C",
    whyNow:
      "The rains have just ended, the valley is still green, and the Inca Trail has reopened after its February closure.",
    suggestedDuration: "8 – 10 days",
    image: {
      src: photo("1526392060635-9d6019884377", 1400),
      alt: "Machu Picchu's terraces below cloud-wrapped Andean peaks",
    },
  },
  {
    id: "s-spring-3",
    destinationSlug: "cappadocia-turkiye",
    destinationName: "Cappadocia",
    country: "Türkiye",
    season: "spring",
    months: "April – June",
    weather: "Mild days, cold dawns, wildflowers in the valleys",
    temperature: "6 – 24°C",
    whyNow:
      "The valleys are briefly green and the walking is at its best before the summer heat arrives.",
    suggestedDuration: "3 – 5 days",
    image: {
      src: photo("1445019980597-93fa8acb246c", 1400),
      alt: "A stone terrace with loungers overlooking an arid valley at first light",
    },
  },
];

const SEASON_BY_MONTH = [
  "winter",
  "winter",
  "spring",
  "spring",
  "spring",
  "summer",
  "summer",
  "summer",
  "autumn",
  "autumn",
  "autumn",
  "winter",
] as const;

export function getCurrentSeason(date = new Date()) {
  return SEASON_BY_MONTH[date.getMonth()];
}

export function getSeasonalPicks(season = getCurrentSeason()) {
  return seasonalRecommendations
    .filter((recommendation) => recommendation.season === season)
    .slice(0, 3);
}
