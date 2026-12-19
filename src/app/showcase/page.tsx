import type { Metadata } from "next";
import Link from "next/link";
import { META } from "@/ascii/meta";
import { LiveAnimation } from "@/components/home/LiveAnimation";
import { Columns, PageBody, PageButton, PageHead, PageSection, TextLink } from "@/components/page/Page";
import { pieceSlugs, readCatalog, readPieceMeta } from "@/lib/animation-meta";
import { SHOWCASE, SUBMIT_URL, type ShowcaseEntry } from "@/lib/showcase";
import { pageMeta } from "@/lib/site";
import { TEMPLATES } from "@/lib/templates";

export const metadata: Metadata = pageMeta({
  title: "Made with AsciiUI",
  description: "Real sites that use AsciiUI components and animations. Using AsciiUI on your site? Submit it to be featured.",
  path: "/showcase/",
});

/** "animation:medusa" → its name and page, for the pieces a site uses. */
function pieceLink(ref: string) {
  const [kind, slug] = ref.split(":");
  if (kind === "component") {
    const m = META.find((x) => x.slug === slug);
    return m && { name: m.name, href: `/components/${slug}/` };
  }
  const m = readCatalog().find((x) => x.meta.slug === slug);
  return m && { name: m.meta.name, href: `/animations/${slug}/` };
}

const STEPS = [
  ["Send it", "A short form on GitHub asks for the page, the pieces it uses and your permission to show a screenshot."],
  ["We check it", "The page has to be live, public and using an AsciiUI component or animation."],
  ["It's up", "Your site appears here with a screenshot, a link to it and the pieces it uses. Ask any time to be taken off."],
] as const;

function Site({ e }: { e: ShowcaseEntry }) {
  const pieces = e.pieces.map(pieceLink).filter((p) => p !== undefined);
  return (
    <li className="min-w-0 first:sm:col-span-2">
      <a href={e.url} target="_blank" rel="nofollow ugc noopener noreferrer" tabIndex={-1} aria-hidden="true" className="block">
        {/* eslint-disable-next-line @next/next/no-img-element -- a static export: images aren't optimised at request time */}
        <img src={`/showcase/${e.id}.webp`} alt="" width={1440} height={900} loading="lazy" className="block aspect-[16/10] h-auto w-full rounded-lg border border-line object-cover object-top transition-colors duration-150 hover:border-ink-2" />
      </a>
      <h3 className="heading mt-2 text-[clamp(28px,2.6vw,36px)] leading-[1]">
        <a href={e.url} target="_blank" rel="nofollow ugc noopener noreferrer" className="transition-colors duration-150 hover:text-accent">{e.name} <span aria-hidden="true">↗</span></a>
      </h3>
      <p className="mt-1 text-[15px] leading-[1.7] text-ink-2">
        Uses{" "}
        {pieces.map((p, i, all) => (
          <span key={p.href}>
            <TextLink href={p.href}>{p.name}</TextLink>
            {i < all.length - 2 ? ", " : i === all.length - 2 ? " and " : ""}
          </span>
        ))}
      </p>
    </li>
  );
}

export default function ShowcasePage() {
  const wordmark = readPieceMeta("wordmark-assemble"), empty = SHOWCASE.length === 0;
  const start: [string, string, number][] = [
    ["Components", "/components/", META.length],
    ["Animations", "/animations/", pieceSlugs().length],
    ["Templates", "/templates/", TEMPLATES.length],
  ];
  return (
    <PageBody>
      <PageHead
        page="Showcase"
        title={<>Made with <span className="text-accent">AsciiUI</span>.</>}
        lede={empty ? "Real sites that use AsciiUI go here, each with its owner's permission. The first place is open." : "Real sites that use AsciiUI components and animations, each shown with its owner's permission."}
      >
        <PageButton href={SUBMIT_URL}>Submit Your Site</PageButton>
      </PageHead>

      {empty ? (
        <LiveAnimation
          slug="wordmark-assemble" name={wordmark.name} use={wordmark.use}
          settings={{ text: "Your site", ariaLabel: "Your site" }}
          stage="h-full bg-none!" controls="right-2 bottom-1 sm:right-3"
          className="relative mt-5 h-[260px] overflow-hidden rounded-xl border border-dashed border-ink-2/60 sm:h-[440px] lg:mt-7 lg:h-[600px]"
        />
      ) : (
        <section aria-labelledby="sites" className="mt-5 lg:mt-7">
          <h2 id="sites" className="sr-only">Sites</h2>
          <ul className="grid gap-x-3 gap-y-5 sm:grid-cols-2">{SHOWCASE.map((e) => <Site key={e.id} e={e} />)}</ul>
        </section>
      )}

      <PageSection id="how" wide title="How to get listed" lede="It's free, and so is everything you would use.">
        <Columns items={STEPS} ordered />
      </PageSection>

      <PageSection id="start" title={<>Nothing to show <span className="text-accent">yet</span>?</>} lede="Start with a piece, or take a whole hero.">
        <ul className="divide-y divide-line border-b border-line lg:-mt-2">
          {start.map(([name, href, n]) => (
            <li key={href}>
              <Link href={href} className="group flex items-baseline justify-between gap-2 py-2 transition-colors duration-150 hover:text-accent sm:py-3">
                <span className="heading text-[clamp(34px,4.2vw,60px)] leading-[1]">{name}</span>
                <span className="nums font-mono text-[15px] text-ink-2">{n}</span>
              </Link>
            </li>
          ))}
        </ul>
      </PageSection>
    </PageBody>
  );
}
