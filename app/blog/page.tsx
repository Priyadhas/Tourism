import type { Metadata } from "next";

import { BlogCard } from "@/components/blog/blog-card";
import { JsonLd } from "@/components/shared/json-ld";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { blogPosts } from "@/data/blog";
import { absoluteUrl, breadcrumbSchema, buildMetadata } from "@/lib/seo";
import { photo } from "@/lib/utils";

export const metadata: Metadata = buildMetadata({
  title: "Stories from the road",
  description:
    "Field notes, destination guides and planning advice from the Wanderly team — written by the specialists and guides who run the trips.",
  path: "/blog",
  image: photo("1533158307587-828f0a76ef46", 1200),
  imageAlt: "A scattered pile of printed travel photographs",
});

const crumbs = [
  { name: "Home", href: "/" },
  { name: "Journal", href: "/blog" },
];

export default function BlogPage() {
  const featured = blogPosts.find((post) => post.featured) ?? blogPosts[0];
  const rest = blogPosts.filter((post) => post.slug !== featured.slug);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema(crumbs),
          {
            "@context": "https://schema.org",
            "@type": "Blog",
            name: "Wanderly Journal",
            url: absoluteUrl("/blog"),
            blogPost: blogPosts.map((post) => ({
              "@type": "BlogPosting",
              headline: post.title,
              url: absoluteUrl(`/blog/${post.slug}`),
              datePublished: post.publishedAt,
              author: { "@type": "Person", name: post.author.name },
            })),
          },
        ]}
      />

      <PageHero
        eyebrow="Wanderly journal"
        title="Stories from the road"
        description="What our guides and specialists actually saw, what they would do differently, and what is worth the early alarm."
        image={{
          src: photo("1533158307587-828f0a76ef46", 2200),
          alt: "A scattered pile of printed travel photographs on a table",
        }}
        crumbs={crumbs}
      />

      <section className="section-y">
        <div className="container-page">
          <Reveal>
            <BlogCard post={featured} layout="feature" priority />
          </Reveal>

          <SectionHeading
            eyebrow="More reading"
            title="From the journal"
            className="mt-16 mb-10"
          />

          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((post, index) => (
              <Reveal as="li" key={post.slug} delay={(index % 3) * 0.06}>
                <BlogCard post={post} className="h-full" />
              </Reveal>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
