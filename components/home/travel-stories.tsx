import { BlogCard } from "@/components/blog/blog-card";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { blogPosts } from "@/data/blog";

export function TravelStories() {
  const [feature, ...rest] = [
    blogPosts.find((post) => post.featured) ?? blogPosts[0],
    ...blogPosts.filter((post) => !post.featured).slice(0, 2),
  ];

  return (
    <section className="section-screen bg-ivory-dark/45">
      <div className="container-page flex min-h-0 w-full flex-1 flex-col">
        <SectionHeading
          eyebrow="Travel stories"
          title="Stories from the road"
          description="Field notes from our guides and specialists — what they saw, what they would do differently, and what is worth the early alarm."
          link={{ label: "Read the journal", href: "/blog" }}
          size="compact"
          className="mb-7"
        />

        <div className="section-fill grid gap-5 lg:grid-cols-[1.3fr_1fr] lg:grid-rows-1">
          <Reveal className="lg:min-h-0">
            <BlogCard
              post={feature}
              layout="feature"
              fillHeight
              priority
              className="h-full"
            />
          </Reveal>

          <div className="grid gap-5 sm:grid-cols-2 lg:min-h-0 lg:grid-cols-1 lg:grid-rows-2">
            {rest.map((post, index) => (
              <Reveal
                key={post.slug}
                delay={0.08 + index * 0.07}
                className="flex lg:min-h-0"
              >
                <BlogCard post={post} fillHeight className="w-full" />
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
