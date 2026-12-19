import Link from "next/link";
import type { ReactNode } from "react";
import { Columns, PageBody, PageHead } from "@/components/page/Page";
import { ImageShow } from "@/components/tools/ImageShow";
import { TextShow } from "@/components/tools/TextShow";
import { cn } from "@/lib/cn";
import { pageMeta, site } from "@/lib/site";
import { TOOLS } from "@/lib/tools";

export const metadata = pageMeta({
  title: "Free ASCII art tools",
  description: "Turn your own words, pictures and videos into ASCII art, free and in your browser. Copy the result as text or code, or save it as PNG, SVG, HTML or a terminal file.",
  path: "/tools/",
});

/** Each tool working on this page, and what goes in and comes out. A tool without an entry still gets its words and button. */
const SHOW: Record<string, { stage: ReactNode; takes: string; gives: string }> = {
  "image-to-ascii": {
    stage: <ImageShow src="/media/kind-creatures.webp" width={1280} height={1175} alt="A website's opening screen: the words Smarter minds, a kinder tomorrow over four furry creatures peeking out from a sunlit stone wall" />,
    takes: "JPG, PNG, WebP, MP4 and MOV",
    gives: "PNG, WebM, text and code for your site",
  },
  "text-to-ascii": { stage: <TextShow />, takes: "Any words, up to 300 characters", gives: "Text, comments, code, HTML, PNG, SVG and ANSI" },
};

const PROMISES = [
  ["Private", "Everything runs in this browser tab. Your words and files are never uploaded."],
  ["Free", "No account, no limit on how often, and no watermark on what you save."],
  ["Yours", "Use what you make anywhere, commercial work included."],
] as const;

export default function ToolsPage() {
  return (
    <PageBody>
      <PageHead page="Tools" title={<>Make your <span className="text-accent">own</span>.</>} lede="Free tools that turn your pictures, clips and words into ASCII art, and let you take the result anywhere." />
      {TOOLS.map((t, i) => {
        const show = SHOW[t.slug], flip = i % 2 === 1;
        return (
          // On phones: the words, the tool working, then what goes in and out. On wide screens the tool takes one side.
          <section key={t.slug} aria-labelledby={t.slug} className={cn("grid gap-x-6 gap-y-4 border-t border-line pt-5 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:pt-6", i ? "mt-8 lg:mt-[112px]" : "mt-6 lg:mt-8")}>
            <div className={cn("min-w-0 lg:col-span-5 lg:row-start-1", flip && "lg:col-start-8")}>
              <h2 id={t.slug} className="heading text-[clamp(44px,4.6vw,66px)] leading-[0.95]">{t.name}</h2>
              <p className="mt-2 max-w-[36ch] text-[17px] leading-[1.6] text-pretty text-ink-2 lg:text-[18px]">{t.use}</p>
              <Link href={`/tools/${t.slug}/`} aria-label={`Open the tool: ${t.name}`} className="hero-btn mt-3 border border-ink text-ink hover:bg-panel lg:mt-4"><span aria-hidden="true">[</span> Open the tool <span aria-hidden="true">]</span></Link>
            </div>
            {show && (
              <>
                <div className={cn("min-w-0 lg:col-span-7 lg:row-span-2 lg:row-start-1", flip ? "lg:col-start-1" : "lg:col-start-6")}>{show.stage}</div>
                <dl className={cn("divide-y divide-line border-y border-line text-[15px] leading-[1.6] lg:col-span-5 lg:row-start-2 lg:self-end", flip && "lg:col-start-8")}>
                  {[["Takes", show.takes], ["Gives", show.gives]].map(([k, v]) => <div key={k} className="grid grid-cols-[72px_minmax(0,1fr)] gap-2 py-[14px]"><dt className="text-ink-2">{k}</dt><dd className="text-ink">{v}</dd></div>)}
                </dl>
              </>
            )}
          </section>
        );
      })}
      <section aria-labelledby="promises" className="mt-8 lg:mt-[112px]">
        <h2 id="promises" className="sr-only">Good to know</h2>
        <Columns items={PROMISES} />
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "ItemList", itemListElement: TOOLS.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, url: `${site.url}/tools/${t.slug}/` })) }).replace(/</g, "\\u003c") }} />
    </PageBody>
  );
}
