import type { Metadata } from "next";

import { EditorialIntro } from "@/components/home/editorial-intro";
import { ExperiencesSection } from "@/components/home/experiences-section";
import { FeaturedTour } from "@/components/home/featured-tour";
import { Hero } from "@/components/home/hero";
import { NewsletterSection } from "@/components/home/newsletter-section";
import { PopularDestinations } from "@/components/home/popular-destinations";
import { SeasonalSection } from "@/components/home/seasonal-section";
import { Testimonials } from "@/components/home/testimonials";
import { TravelGallery } from "@/components/home/travel-gallery";
import { TravelStories } from "@/components/home/travel-stories";
import { TripPlannerSection } from "@/components/home/trip-planner-section";
import { WhyTravelWithUs } from "@/components/home/why-travel-with-us";
import { JsonLd } from "@/components/shared/json-ld";
import { getDestinations, getFeaturedDestinations } from "@/lib/data/destinations";
import { getAllPackages, getFeaturedPackages } from "@/lib/data/packages";
import { buildMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import { generalFaqs } from "@/data/site-content";
import { faqSchema } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: `${siteConfig.name} — ${siteConfig.tagline}`,
  description: siteConfig.description,
  path: "/",
});

export const revalidate = 300;

export default async function HomePage() {
  const [destinations, allDestinations, allTours, featuredTours] =
    await Promise.all([
      getFeaturedDestinations(8),
      getDestinations(),
      getAllPackages(),
      getFeaturedPackages(1),
    ]);

  // The homepage leads on one trip. If nothing is flagged as featured yet the
  // section is simply omitted rather than rendering an empty frame.
  const leadTour = featuredTours[0] ?? null;

  return (
    <>
      <JsonLd data={faqSchema(generalFaqs)} />
      <Hero destinations={destinations} />
      <EditorialIntro />
      <PopularDestinations destinations={destinations} />
      <ExperiencesSection />
      {leadTour ? <FeaturedTour tour={leadTour} /> : null}
      <WhyTravelWithUs fitToScreen />
      <TripPlannerSection destinations={allDestinations} tours={allTours} />
      <SeasonalSection />
      <TravelStories />
      <Testimonials />
      <TravelGallery />
      <NewsletterSection />
    </>
  );
}
