import Link from "next/link";
import type { ReactNode } from "react";
import { Breadcrumb, Columns, PageBody, PageSection, Rows } from "@/components/page/Page";
import { toolBySlug, TOOLS } from "@/lib/tools";

/** The page around a tool: its name, the tool at once, then three steps, the questions people ask and the other tools. */
export function ToolPage({ slug, title, lede, steps, faq, children }: {
  slug: string;
  title: ReactNode;
  lede: ReactNode;
  steps: readonly (readonly [string, string])[];
  faq: readonly (readonly [string, string])[];
  children: ReactNode;
}) {
  const tool = toolBySlug(slug);
  const jsonLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  return (
    <PageBody>
      <Breadcrumb parent={["Tools", "/tools/"]} page={tool.name} />
      <div className="mt-3 flex flex-col gap-1 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
        <h1 className="heading text-[clamp(44px,5vw,72px)] leading-[0.95]">{title}</h1>
        <p className="max-w-[56ch] text-[16px] leading-[1.6] text-pretty text-ink-2 sm:text-[17px] lg:pb-[6px]">{lede}</p>
      </div>
      {children}
      <PageSection id="how" title="How it works" wide><Columns ordered items={steps} /></PageSection>
      <PageSection id="faq" title="Questions"><Rows rows={faq} /></PageSection>
      <PageSection id="more" title="More tools">
        <ul className="divide-y divide-line border-y border-line lg:-mt-1 lg:border-t-0">
          {TOOLS.filter((t) => t.slug !== slug).map((t) => (
            <li key={t.slug}>
              <Link href={`/tools/${t.slug}/`} className="group grid gap-x-4 gap-y-[4px] py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] sm:items-baseline">
                <span className="heading text-[30px] leading-[1] transition-colors duration-150 group-hover:text-accent">{t.name}</span>
                <span className="text-[16px] leading-[1.6] text-ink-2">{t.use}</span>
              </Link>
            </li>
          ))}
        </ul>
      </PageSection>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </PageBody>
  );
}
