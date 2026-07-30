import { Breadcrumbs, type Crumb } from "@/components/shared/breadcrumbs";

export interface LegalSection {
  id: string;
  heading: string;
  paragraphs: string[];
  list?: string[];
}

interface LegalPageProps {
  title: string;
  intro: string;
  updated: string;
  crumbs: Crumb[];
  sections: LegalSection[];
}

export function LegalPage({
  title,
  intro,
  updated,
  crumbs,
  sections,
}: LegalPageProps) {
  return (
    <>
      <section className="bg-forest pt-32 pb-14 text-white on-dark lg:pt-40 lg:pb-20">
        <div className="container-page">
          <Breadcrumbs items={crumbs} tone="light" className="mb-6" />
          <h1 className="text-[clamp(2rem,1.5rem+2.4vw,3.5rem)] leading-tight">
            {title}
          </h1>
          <p className="mt-5 max-w-2xl leading-relaxed text-white/78">{intro}</p>
          <p className="mt-6 text-sm text-sand">Last updated {updated}</p>
        </div>
      </section>

      <div className="section-y">
        <div className="container-page grid gap-12 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
          <nav
            aria-label="On this page"
            className="lg:sticky lg:top-28 lg:self-start"
          >
            <p className="eyebrow text-olive">Contents</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="text-muted-foreground transition-colors hover:text-emerald"
                  >
                    {section.heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0 max-w-3xl space-y-12">
            {sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-28"
              >
                <h2 className="font-display text-[clamp(1.375rem,1.15rem+0.9vw,1.875rem)] leading-tight text-forest">
                  {section.heading}
                </h2>
                <div className="mt-4 space-y-4">
                  {section.paragraphs.map((paragraph) => (
                    <p
                      key={paragraph.slice(0, 40)}
                      className="text-[1.0625rem] leading-[1.75] text-charcoal/85"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
                {section.list ? (
                  <ul className="mt-5 space-y-2.5">
                    {section.list.map((item) => (
                      <li
                        key={item}
                        className="flex gap-3 text-[0.9375rem] leading-relaxed text-muted-foreground"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 size-1.5 shrink-0 rounded-full bg-sand"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
