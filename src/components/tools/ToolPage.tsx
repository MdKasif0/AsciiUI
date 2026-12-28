import type { ReactNode } from "react";
import { Breadcrumb, Columns, PageBody, PageHead, PageSection, PictureCards, Rows } from "@/components/page/Page";
import { toolBySlug, TOOLS } from "@/lib/tools";

/** The page around a tool: its name, the tool at once, then three steps, the questions people ask and the other tools. */
export function ToolPage({ slug, title, lede, steps, faq, children }: {
  slug: string;
  title: ReactNode;
  lede: ReactNode;
  steps: readonly (readonly [string, string])[];
  /** The question, the answer, and the answer in plain text when it holds a link. */
  faq: readonly (readonly [string, ReactNode, string?])[];
  children: ReactNode;
}) {
  const tool = toolBySlug(slug);
  const jsonLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a, plain]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: plain ?? String(a) } })) };
  return (
    <PageBody>
      <Breadcrumb parent={["Tools", "/tools/"]} page={tool.name} />
      <PageHead title={title} lede={lede} />
      {children}
      <PageSection id="how" title="How it works" wide><Columns ordered items={steps} /></PageSection>
      <PageSection id="faq" title="Questions"><Rows rows={faq.map(([q, a]) => [q, a] as const)} /></PageSection>
      <PageSection id="more" title="More tools" wide>
        <PictureCards items={TOOLS.filter((t) => t.slug !== slug).map((t) => ({
          href: `/tools/${t.slug}/`, name: t.name, note: t.use,
          // eslint-disable-next-line @next/next/no-img-element -- static export: next/image has no optimiser here
          picture: <img src={`/media/tools/${t.slug}.webp`} alt="" loading="lazy" decoding="async" />,
        }))} />
      </PageSection>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </PageBody>
  );
}
