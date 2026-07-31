import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";

import { cn, formatDate } from "@/lib/utils";
import type { BlogPost } from "@/types";

interface BlogCardProps {
  post: BlogPost;
  layout?: "feature" | "standard" | "row";
  /** Let the image absorb the leftover height inside a fixed-height cell. */
  fillHeight?: boolean;
  priority?: boolean;
  className?: string;
}

export function BlogCard({
  post,
  layout = "standard",
  fillHeight = false,
  priority = false,
  className,
}: BlogCardProps) {
  const feature = layout === "feature";
  const row = layout === "row";

  return (
    <article
      className={cn(
        "group relative isolate flex overflow-hidden rounded-xl bg-white shadow-soft transition-shadow duration-500 hover:shadow-lifted",
        row ? "flex-row items-stretch" : "h-full flex-col",
        className,
      )}
    >
      {/*
        The `row` variant is a side thumbnail, so it grows horizontally; the
        stacked variants grow vertically. `fillHeight` cards sit in a 100svh
        section where `flex-1` alone left the image with only the space the
        text did not take — hence the floor.
      */}
      <div
        className={cn(
          "relative overflow-hidden",
          row ? "w-40 shrink-0 sm:w-56" : feature ? "aspect-4/3" : "aspect-3/2",
          fillHeight && !row && "lg:aspect-auto lg:min-h-64 lg:flex-1",
        )}
      >
        <Image
          src={post.image.src}
          alt={post.image.alt}
          fill
          priority={priority}
          sizes={
            feature
              ? "(max-width: 1024px) 100vw, 55vw"
              : "(max-width: 640px) 100vw, 30vw"
          }
          className="object-cover transition-transform duration-[900ms] ease-[var(--ease-out-soft)] group-hover:scale-[1.05]"
        />
      </div>

      <div
        className={cn(
          "flex flex-col",
          fillHeight ? "shrink-0" : "flex-1",
          row ? "p-5" : fillHeight ? "p-5 lg:p-5" : "p-6 sm:p-7",
        )}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.6875rem] font-semibold tracking-[0.14em] text-emerald uppercase">
          <span>{post.category}</span>
          <span aria-hidden="true" className="text-olive/60">
            ·
          </span>
          <span className="inline-flex items-center gap-1 text-olive">
            <Clock className="size-3" aria-hidden="true" />
            {post.readingTimeMinutes} min read
          </span>
        </div>

        <h3
          className={cn(
            "mt-3 font-display leading-snug text-forest",
            feature ? "text-[1.75rem] sm:text-[2.125rem]" : row ? "text-lg" : "text-xl",
          )}
        >
          <Link
            href={`/blog/${post.slug}`}
            className="transition-colors before:absolute before:inset-0 before:content-[''] group-hover:text-emerald"
          >
            {post.title}
          </Link>
        </h3>

        {!row ? (
          <p
            className={cn(
              "mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground",
              feature ? "line-clamp-3 max-w-xl" : "line-clamp-2",
              // In a fixed-height cell the excerpt is the first thing to go,
              // so the image keeps a usable share of the card.
              fillHeight && !feature && "lg:hidden",
            )}
          >
            {post.excerpt}
          </p>
        ) : null}

        <div className={cn("flex items-center justify-between gap-4", fillHeight ? "mt-4" : "mt-auto pt-5")}>
          <time
            dateTime={post.publishedAt}
            className="text-[0.8125rem] text-muted-foreground"
          >
            {formatDate(post.publishedAt)}
          </time>
          <span className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-forest transition-colors group-hover:text-emerald">
            Read story
            <ArrowRight
              className="size-3.5 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </article>
  );
}
