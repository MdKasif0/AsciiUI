import type { ReactNode } from "react";
import { ListJsonLd } from "@/components/JsonLd";
import { Columns, PageBody, PageHead } from "@/components/page/Page";
import { ImageShow } from "@/components/tools/ImageShow";
import { TextShow } from "@/components/tools/TextShow";
import { VideoShow } from "@/components/tools/VideoShow";
import { ActionLink } from "@/components/ui/ActionLink";
import { cn } from "@/lib/cn";
import { pageMeta, site } from "@/lib/site";
import { TOOLS } from "@/lib/tools";

const TITLE = "Free ASCII art converters: video, image and text";
const DESCRIPTION = "Turn your own videos, pictures and words into ASCII art, free and in your browser. Save a video, a web page, a PNG or an SVG, or copy it as text or code.";

export const metadata = pageMeta({ title: TITLE, description: DESCRIPTION, path: "/tools/" });

/** Each tool working on this page, and what you can take from it (the rows of `TAKE`). A tool without an entry still gets its words and button. */
const SHOW: Record<string, { stage: ReactNode; wide?: boolean; gives: readonly string[] }> = {
  "video-to-ascii": {
    wide: true,
    stage: <VideoShow name="koi" alt="Koi swimming between lily pads and lotus flowers in dark green water" />,
    gives: ["Video", "PNG", "Plain text", "Web page", "Python"],
  },
  "image-to-ascii": {
    stage: <ImageShow src="/media/kind-creatures.webp" width={1280} height={1175} alt="A website's opening screen: the words Smarter minds, a kinder tomorrow over four furry creatures peeking out from a sunlit stone wall" />,
    gives: ["Video", "PNG", "Plain text", "React"],
  },
  "text-to-ascii": { stage: <TextShow />, gives: ["PNG", "SVG", "Plain text", "Web page", "React", "Terminal colours"] },
};

const TAKE = [
  ["Video", "WebM or MP4"], ["PNG", "one sharp picture"], ["SVG", "at any size"], ["Plain text", "to paste anywhere"],
  ["Web page", "one HTML file"], ["React", "code for your site"], ["Python", "for your terminal"], ["Terminal colours", "an ANSI file"],
] as const;

const PROMISES = [
  ["Private", "Everything runs in this browser tab. Your videos, pictures and words are never uploaded."],
  ["Free", "No account, no limit on how often, and no watermark on what you save."],
  ["Yours", "Use what you make anywhere, commercial work included."],
] as const;

export default function ToolsPage() {
  return (
    <PageBody>
      <ListJsonLd trail={[["Tools", "/tools/"]]} name={TITLE} description={DESCRIPTION} items={TOOLS.map((t) => [t.name, `/tools/${t.slug}/`])} />
      <PageHead title={<>Make your <span className="text-accent">own</span>.</>} lede="Your videos, pictures and words, in characters. Free, and nothing leaves your browser.">
        <ActionLink href={`/tools/${TOOLS[0].slug}/`} arrow>Try {TOOLS[0].name}</ActionLink>
      </PageHead>

      <div className="mt-7 grid gap-x-4 gap-y-9 lg:mt-9 lg:grid-cols-2 lg:gap-y-[128px]">
        {TOOLS.map((t) => {
          const show = SHOW[t.slug];
          return (
            <section key={t.slug} aria-labelledby={t.slug} className={cn("flex min-w-0 flex-col", show?.wide && "lg:col-span-2")}>
              <div className={cn("mb-3 flex flex-col gap-2 sm:mb-4", show?.wide ? "sm:flex-row sm:items-end sm:justify-between" : "sm:flex-row sm:items-end sm:justify-between lg:min-h-[112px]")}>
                <div>
                  <h2 id={t.slug} className={cn("heading leading-[0.95]", show?.wide ? "text-[clamp(44px,5.4vw,80px)]" : "text-[clamp(44px,4.2vw,60px)]")}>{t.name}</h2>
                  <p className="mt-1 text-[16px] leading-[1.6] text-pretty text-ink-2 sm:text-[17px]">{t.use}</p>
                </div>
                <ActionLink href={`/tools/${t.slug}/`} aria-label={`Open ${t.name}`} look="quiet" arrow className="shrink-0 self-start sm:self-end">Open</ActionLink>
              </div>
              {show?.stage}
            </section>
          );
        })}
      </div>

      <section aria-labelledby="take" className="mt-10 lg:mt-[144px]">
        <h2 id="take" className="heading text-[clamp(42px,5vw,72px)] leading-[0.95]">Take it <span className="text-accent">anywhere</span>.</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-line sm:mt-4">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-line">
                <td className="p-2 sm:px-3" />
                {TOOLS.map((t) => <th key={t.slug} scope="col" className="relative w-[20%] border-l border-line px-[4px] py-2 text-center text-[14px] font-medium text-ink sm:w-[21%] sm:text-[16px]">{t.name.split(" ")[0]}<span className="max-md:sr-only"> to ASCII</span></th>)}
              </tr>
            </thead>
            <tbody>
              {TAKE.map(([kind, what]) => (
                <tr key={kind} className="border-b border-line transition-colors duration-150 last:border-0 hover:bg-panel">
                  <th scope="row" className="px-2 py-[14px] font-normal sm:px-3"><span className="text-[16px] font-medium text-ink sm:text-[17px]">{kind}</span><span className="ml-[10px] text-[14px] text-ink-2 max-sm:ml-0 max-sm:block sm:text-[15px]">{what}</span></th>
                  {TOOLS.map((t) => {
                    const yes = SHOW[t.slug]?.gives.includes(kind);
                    return (
                      <td key={t.slug} className="relative border-l border-line text-center">
                        <span className="sr-only">{yes ? "Yes" : "No"}</span>
                        {yes ? <svg aria-hidden="true" viewBox="0 0 24 24" className="mx-auto size-3 text-accent" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg> : <span aria-hidden="true" className="mx-auto block h-px w-[12px] bg-line" />}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="promises" className="mt-10 lg:mt-[144px]">
        <h2 id="promises" className="sr-only">Good to know</h2>
        <Columns items={PROMISES} />
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "ItemList", itemListElement: TOOLS.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, url: `${site.url}/tools/${t.slug}/` })) }).replace(/</g, "\\u003c") }} />
    </PageBody>
  );
}
