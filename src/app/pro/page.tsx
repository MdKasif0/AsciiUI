import type { Metadata } from "next";
import { META } from "@/ascii/meta";
import { LiveAnimation } from "@/components/home/LiveAnimation";
import { PageBody, PageSection, TextLink, wall } from "@/components/page/Page";
import { pieceSlugs, readPieceMeta } from "@/lib/animation-meta";
import { pageMeta } from "@/lib/site";
import { TEMPLATES } from "@/lib/templates";

export const metadata: Metadata = pageMeta({
  title: "AsciiUI Pro: a planned pack of premium pieces",
  absoluteTitle: true,
  description: "A possible AsciiUI Pro pack: premium pieces, 4K video export and priority requests. It's planned, not on sale. Everything on the site stays free.",
  path: "/pro/",
});

const PLANNED = [
  ["Premium pieces", "Larger, more detailed scenes made for hero sections and launches, in the same one-file format as the free ones."],
  ["4K MP4 export", "Record any piece as a 4K MP4 for videos, decks and social posts, beyond the browser recording the site offers today."],
  ["Priority requests", "Ask for a piece or a change and have it made first."],
] as const;

export default function ProPage() {
  const eclipse = readPieceMeta("solar-eclipse");
  const free = [
    [`${META.length} components`, "Static art and small moving parts, one React file each."],
    [`${pieceSlugs().length} animations`, "Every piece and glyph style, with PNG and WebM export in the browser."],
    [`${TEMPLATES.length} templates`, "Whole heroes, as a prompt or a zip."],
    ["MIT licence", "Personal and commercial use, with no sign-up and no credit needed."],
  ];
  return (
    <PageBody>
      {/* The headline sits in the dark disc of the eclipse: here, but not showing yet. */}
      <div className="relative grid h-[clamp(360px,58vw,720px)] place-items-center">
        <LiveAnimation eager slug="solar-eclipse" name={eclipse.name} use={eclipse.use} focus={0.5} settings={{ coronaColor: "#F6C21C" }} controls="right-0 bottom-0" className="absolute inset-0" />
        <div className="pointer-events-none relative text-center">
          <h1 className="heading text-[clamp(72px,12vw,160px)] leading-[0.8]">Pro</h1>
          <p className="mt-1 text-[14px] text-ink-2 sm:mt-2 sm:text-[17px]">Planned<span className="max-sm:hidden">, not on sale</span></p>
        </div>
      </div>
      <p className="mx-auto mt-4 max-w-[62ch] text-center font-mono text-[15px] leading-[1.8] text-balance text-ink-2 sm:text-[16px]">
        We&apos;re thinking about a paid pack on top of the free library. There is nothing to buy and no date yet. Everything here today <span className="text-ink">stays free</span>, and new free pieces keep coming.
      </p>

      <PageSection id="compare" wide title={<>Free now. Maybe <span className="text-accent">more</span> later.</>} lede="A Pro pack would only ever add to what is free.">
        <div className={`${wall} md:grid-cols-2`}>
          {([["Free", "Today", free], ["Pro", "Planned", PLANNED]] as const).map(([name, when, rows], i) => (
            <div key={name}>
              <h3 className={`flex items-baseline justify-between px-3 py-2 lg:px-4 ${i === 0 ? "bg-accent text-stage" : "border-b border-line bg-panel text-ink"}`}>
                <span className="heading text-[clamp(38px,3.6vw,52px)] leading-[1]">{name}</span>
                <span className={`text-[15px] ${i === 0 ? "" : "text-ink-2"}`}>{when}</span>
              </h3>
              <dl className="divide-y divide-line px-3 lg:px-4">
                {rows.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[16px_minmax(0,1fr)] gap-x-2 py-3">
                    <span aria-hidden="true" className={`mt-[10px] size-[10px] rounded-full ${i === 0 ? "bg-accent" : "border border-ink-2"}`} />
                    <dt className="heading text-[clamp(28px,2.6vw,36px)] leading-[1]">{k}</dt>
                    <dd className="col-start-2 mt-1 max-w-[52ch] text-[16px] leading-[1.65] text-pretty text-ink-2">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </PageSection>

      <PageSection id="news" title="Hear when it's ready">
        <p className="max-w-[58ch] text-[17px] leading-[1.7] text-pretty text-ink-2 sm:text-[19px]">
          Any news about Pro goes in the <TextLink href="/changelog/">changelog</TextLink>, which has an <TextLink href="/changelog.xml">RSS feed</TextLink>. Need something made for your brand now? That&apos;s <TextLink href="/custom/">custom work</TextLink>.
        </p>
      </PageSection>
    </PageBody>
  );
}
