import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight, Clock } from "lucide-react";

import { BlogCard } from "@/components/blog/blog-card";
import { JsonLd } from "@/components/shared/json-ld";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";
import { blogPosts, getBlogPost, getRelatedPosts } from "@/data/blog";
import { getDestinationBySlug } from "@/lib/data/destinations";
import { absoluteUrl, breadcrumbSchema, buildMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/utils";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);

  if (!post) {
    return buildMetadata({
      title: "Story not found",
      description: "This story could not be found.",
      path: `/blog/${slug}`,
      noIndex: true,
    });
  }

  return buildMetadata({
    title: post.title,
    description: post.excerpt,
    path: `/blog/${post.slug}`,
    image: post.image.src,
    imageAlt: post.image.alt,
    type: "article",
    publishedTime: post.publishedAt,
    modifiedTime: post.updatedAt ?? post.publishedAt,
    tags: post.tags,
  });
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = getBlogPost(slug);

  if (!post) notFound();

  const related = getRelatedPosts(post.slug);
  const destination = post.destinationSlug
    ? await getDestinationBySlug(post.destinationSlug)
    : null;

  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Journal", href: "/blog" },
    { name: post.title, href: `/blog/${post.slug}` },
  ];

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema(crumbs),
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: post.title,
            description: post.excerpt,
            image: post.image.src,
            url: absoluteUrl(`/blog/${post.slug}`),
            datePublished: post.publishedAt,
            dateModified: post.updatedAt ?? post.publishedAt,
            articleSection: post.category,
            keywords: post.tags.join(", "),
            wordCount: post.sections.reduce(
              (total, section) =>
                total +
                section.paragraphs.reduce(
                  (count, paragraph) => count + paragraph.split(/\s+/).length,
                  0,
                ),
              0,
            ),
            author: {
              "@type": "Person",
              name: post.author.name,
              jobTitle: post.author.role,
            },
            publisher: { "@id": `${absoluteUrl("/")}#organisation` },
            mainEntityOfPage: absoluteUrl(`/blog/${post.slug}`),
          },
        ]}
      />

      <PageHero
        eyebrow={post.category}
        title={post.title}
        description={post.excerpt}
        image={post.image}
        crumbs={crumbs}
        size="tall"
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-white/80">
          <span className="inline-flex items-center gap-3">
            <span className="relative size-10 overflow-hidden rounded-full">
              <Image
                src={post.author.avatar.src}
                alt={post.author.avatar.alt}
                fill
                sizes="40px"
                className="object-cover"
              />
            </span>
            <span>
              <span className="block text-white">{post.author.name}</span>
              <span className="block text-xs text-white/65">
                {post.author.role}
              </span>
            </span>
          </span>
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5" aria-hidden="true" />
            {post.readingTimeMinutes} min read
          </span>
        </div>
      </PageHero>

      <article className="section-y">
        <div className="container-page">
          <div className="mx-auto max-w-3xl">
            {post.sections.map((section, index) => (
              <Reveal
                key={section.heading ?? `section-${index}`}
                className={index > 0 ? "mt-12" : ""}
              >
                {section.heading ? (
                  <h2 className="font-display text-[clamp(1.5rem,1.2rem+1.1vw,2.125rem)] leading-tight text-forest">
                    {section.heading}
                  </h2>
                ) : null}

                <div className={section.heading ? "mt-5 space-y-5" : "space-y-5"}>
                  {section.paragraphs.map((paragraph) => (
                    <p
                      key={paragraph.slice(0, 40)}
                      className="text-[1.0625rem] leading-[1.75] text-charcoal/85"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>

                {section.quote ? (
                  <blockquote className="mt-8 border-l-2 border-coral pl-6 font-display text-[1.375rem] leading-snug text-forest">
                    {section.quote}
                  </blockquote>
                ) : null}

                {section.image ? (
                  <figure className="mt-8">
                    <div className="relative aspect-16/10 overflow-hidden rounded-xl">
                      <Image
                        src={section.image.src}
                        alt={section.image.alt}
                        fill
                        sizes="(max-width: 1024px) 100vw, 768px"
                        className="object-cover"
                      />
                    </div>
                    {section.image.caption ? (
                      <figcaption className="mt-3 text-sm text-muted-foreground">
                        {section.image.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                ) : null}
              </Reveal>
            ))}

            <div className="mt-12 flex flex-wrap gap-2 border-t border-border-subtle pt-8">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-ivory-dark px-4 py-1.5 text-[0.8125rem] text-charcoal"
                >
                  {tag}
                </span>
              ))}
            </div>

            {destination ? (
              <div className="mt-10 flex flex-col gap-4 rounded-xl bg-forest p-7 text-white sm:flex-row sm:items-center sm:justify-between on-dark">
                <div>
                  <p className="eyebrow text-sand">Mentioned in this story</p>
                  <p className="mt-2 font-display text-xl">
                    {destination.name}, {destination.country}
                  </p>
                </div>
                <Link
                  href={`/destinations/${destination.slug}`}
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-coral px-6 text-[0.9375rem] font-medium text-charcoal transition-colors hover:bg-coral-600 hover:text-white"
                >
                  Read the destination guide
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </article>

      {related.length > 0 ? (
        <section className="section-y bg-ivory-dark/45">
          <div className="container-page">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="eyebrow text-emerald">Keep reading</p>
                <h2 className="mt-3 font-display text-[clamp(1.5rem,1.2rem+1.2vw,2.25rem)] text-forest">
                  Related stories
                </h2>
              </div>
              <Link
                href="/blog"
                className="text-[0.9375rem] font-medium text-forest transition-colors hover:text-emerald"
              >
                All stories
              </Link>
            </div>
            <ul className="grid gap-6 sm:grid-cols-2">
              {related.map((item) => (
                <li key={item.slug}>
                  <BlogCard post={item} className="h-full" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </>
  );
}
