import type { MetadataRoute } from "next";

import { blogPosts } from "@/data/blog";
import { getDestinationSlugs } from "@/lib/data/destinations";
import { getPackageSlugs } from "@/lib/data/packages";
import { siteConfig } from "@/lib/site";

const STATIC_ROUTES: {
  path: string;
  priority: number;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
}[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/destinations", priority: 0.9, changeFrequency: "weekly" },
  { path: "/tours", priority: 0.9, changeFrequency: "weekly" },
  { path: "/experiences", priority: 0.8, changeFrequency: "monthly" },
  { path: "/trip-planner", priority: 0.8, changeFrequency: "monthly" },
  { path: "/travel-guide", priority: 0.7, changeFrequency: "monthly" },
  { path: "/blog", priority: 0.7, changeFrequency: "weekly" },
  { path: "/about", priority: 0.6, changeFrequency: "yearly" },
  { path: "/contact", priority: 0.6, changeFrequency: "yearly" },
  { path: "/privacy-policy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
];

/**
 * The sitemap is generated from the live catalogue, so publishing or archiving
 * a package in the dashboard changes what search engines are told without a
 * redeploy. Revalidated hourly.
 */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const [destinationSlugs, packageSlugs] = await Promise.all([
    getDestinationSlugs(),
    getPackageSlugs(),
  ]);

  return [
    ...STATIC_ROUTES.map((route) => ({
      url: `${siteConfig.url}${route.path}`,
      lastModified: now,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
    ...destinationSlugs.map((slug) => ({
      url: `${siteConfig.url}/destinations/${slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...packageSlugs.map((slug) => ({
      url: `${siteConfig.url}/tours/${slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...blogPosts.map((post) => ({
      url: `${siteConfig.url}/blog/${post.slug}`,
      lastModified: new Date(`${post.updatedAt ?? post.publishedAt}T00:00:00Z`),
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
  ];
}
