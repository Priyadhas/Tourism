"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, MapPin, Search } from "lucide-react";

import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/field";
import { blogPosts } from "@/data/blog";

interface SearchResult {
  href: string;
  title: string;
  meta: string;
  group: "Destinations" | "Tours" | "Stories";
}

/**
 * Editorial posts are still a static, build-time collection, so they are
 * matched in the browser. Destinations and tours come from the database via
 * /api/search — shipping the whole catalogue to every visitor just to power a
 * search box stops working the moment the catalogue is real.
 */
const STORY_INDEX: SearchResult[] = blogPosts.map((post) => ({
  href: `/blog/${post.slug}`,
  title: post.title,
  meta: post.category,
  group: "Stories" as const,
}));

const SUGGESTIONS = ["Bali", "Santorini", "Walking", "Kyoto", "Balloons"];

interface SiteSearchProps {
  open: boolean;
  onClose: () => void;
}

export function SiteSearch({ open, onClose }: SiteSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  const term = query.trim();
  const active = term.length >= 2;

  useEffect(() => {
    if (!active) return;

    // Debounced, and aborted on the next keystroke so a slow response cannot
    // overwrite the results for a newer query.
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);

      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(term)}`,
          { signal: controller.signal },
        );

        if (response.ok) {
          const payload: {
            results: {
              type: "destination" | "tour";
              slug: string;
              title: string;
              subtitle: string;
            }[];
          } = await response.json();

          const catalogue: SearchResult[] = payload.results.map((item) => ({
            href:
              item.type === "destination"
                ? `/destinations/${item.slug}`
                : `/tours/${item.slug}`,
            title: item.title,
            meta: item.subtitle,
            group: item.type === "destination" ? "Destinations" : "Tours",
          }));

          const lower = term.toLowerCase();
          const stories = STORY_INDEX.filter(
            (entry) =>
              entry.title.toLowerCase().includes(lower) ||
              entry.meta.toLowerCase().includes(lower),
          );

          setResults([...catalogue, ...stories].slice(0, 8));
        }
      } catch {
        // An aborted request is the normal case while typing, not an error.
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [term, active]);

  // Below the minimum term length nothing is shown. Deriving the visible list
  // hides stale results from a previous query without clearing state in an
  // effect, which would cost an extra render pass.
  const visibleResults = active ? results : [];
  const showEmpty = active && visibleResults.length === 0 && !searching;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Search Wanderly"
      description="Find a destination, a tour or a story from the road."
      size="lg"
    >
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-olive"
        />
        <label htmlFor="site-search-input" className="sr-only">
          Search destinations, tours and stories
        </label>
        <Input
          id="site-search-input"
          data-autofocus
          type="search"
          value={query}
          autoComplete="off"
          placeholder="Try “Bali”, “walking” or “Kyoto”…"
          onChange={(event) => setQuery(event.target.value)}
          className="pl-11"
        />
      </div>

      {query.trim().length < 2 ? (
        <div className="mt-6">
          <p className="eyebrow text-olive">Popular searches</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => setQuery(suggestion)}
                className="min-h-9 rounded-full border border-border-subtle bg-white px-4 text-sm text-forest transition-colors hover:border-emerald hover:text-emerald"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {showEmpty ? (
        <p className="mt-8 rounded-md bg-white px-5 py-8 text-center text-sm text-muted-foreground">
          Nothing matched “{query.trim()}”. Try a country, a place name or a
          trip style — or{" "}
          <Link
            href="/contact"
            onClick={onClose}
            className="font-medium text-emerald underline underline-offset-4"
          >
            ask a travel expert
          </Link>
          .
        </p>
      ) : null}

      {visibleResults.length > 0 ? (
        <ul className="mt-6 divide-y divide-border-subtle overflow-hidden rounded-md border border-border-subtle bg-white">
          {visibleResults.map((result) => (
            <li key={result.href}>
              <Link
                href={result.href}
                onClick={onClose}
                className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-ivory"
              >
                <MapPin
                  aria-hidden="true"
                  className="size-4 shrink-0 text-emerald"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9375rem] font-medium text-forest">
                    {result.title}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {result.group} · {result.meta}
                  </span>
                </span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-olive transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald"
                />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </Dialog>
  );
}
