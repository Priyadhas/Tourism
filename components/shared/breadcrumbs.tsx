import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

export interface Crumb {
  name: string;
  href: string;
}

interface BreadcrumbsProps {
  items: Crumb[];
  tone?: "dark" | "light";
  className?: string;
}

export function Breadcrumbs({
  items,
  tone = "dark",
  className,
}: BreadcrumbsProps) {
  const light = tone === "light";

  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[0.8125rem]">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li key={item.href} className="flex items-center gap-1.5">
              {isLast ? (
                <span
                  aria-current="page"
                  className={cn(
                    "font-medium",
                    light ? "text-white" : "text-forest",
                  )}
                >
                  {item.name}
                </span>
              ) : (
                <>
                  <Link
                    href={item.href}
                    className={cn(
                      "transition-colors",
                      light
                        ? "text-white/75 hover:text-white"
                        : "text-muted-foreground hover:text-forest",
                    )}
                  >
                    {item.name}
                  </Link>
                  <ChevronRight
                    aria-hidden="true"
                    className={cn(
                      "size-3.5",
                      light ? "text-white/45" : "text-olive",
                    )}
                  />
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
