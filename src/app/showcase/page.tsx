import type { Metadata } from "next";
import { poster } from "@/lib/poster";
import { META } from "@/ascii/meta";
import { ArtPreview } from "@/components/library/ArtPreview";
import { Columns, PageBody, PageButton, PageHead, PageSection, PictureCards, TextLink } from "@/components/page/Page";
import { Scene } from "@/components/page/Scene";
import { TemplateStill } from "@/components/templates/TemplateStill";
import { pieceSlugs, readCatalog, readPieceMeta } from "@/lib/animation-meta";
import { SHOWCASE, SUBMIT_URL, type ShowcaseEntry } from "@/lib/showcase";
import { pageMeta } from "@/lib/site";
import { TEMPLATES } from "@/lib/templates";

export const metadata: Metadata = pageMeta({
  title: "Made with AsciiUI: websites that use ASCII art",
  absoluteTitle: true,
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
  const curtain = readPieceMeta("stage-curtain"), empty = SHOWCASE.length === 0;
  const start = [
    { href: "/templates/", name: "Templates", note: `${TEMPLATES.length} whole heroes, words and scene in place.`, picture: <TemplateStill slug="coast-hero" sizes="(min-width: 640px) 33vw, 100vw" /> },
    // eslint-disable-next-line @next/next/no-img-element -- a static export: posters are plain WebP files
    { href: "/animations/", name: "Animations", note: `${pieceSlugs().length} living scenes and moving parts.`, picture: <img src={poster("bookshelf")} alt="" width={1200} height={675} loading="lazy" /> },
    { href: "/components/", name: "Components", note: `${META.length} single files, from buttons to charts.`, picture: <ArtPreview slug="treemap" maxFont={14} inert className="h-full p-2" /> },
  ];
  return (
    <PageBody>
      <PageHead
        title={<>Made with <span className="text-accent">AsciiUI</span>.</>}
        lede={empty ? "Real sites that use AsciiUI go here, each with its owner's permission. The first place is open." : "Real sites that use AsciiUI components and animations, each shown with its owner's permission."}
      >
        <PageButton href={SUBMIT_URL}>Submit Your Site</PageButton>
      </PageHead>

      {empty ? (
        <Scene slug="stage-curtain" name={curtain.name} use={curtain.use} settings={{ title: "Your site here", subtitle: "The first place is open", duration: 3.4 }} className="mt-6 aspect-[4/3] sm:aspect-video lg:mt-7" />
      ) : (
        <section aria-labelledby="sites" className="mt-6 lg:mt-7">
          <h2 id="sites" className="sr-only">Sites</h2>
          <ul className="grid gap-x-3 gap-y-5 sm:grid-cols-2">{SHOWCASE.map((e) => <Site key={e.id} e={e} />)}</ul>
        </section>
      )}

      <PageSection id="how" wide title="How to get listed" lede="It's free, and so is everything you would use.">
        <Columns items={STEPS} ordered />
      </PageSection>

      <PageSection id="start" wide title={<>Nothing to show <span className="text-accent">yet</span>?</>} lede="Start with a piece, or take a whole hero.">
        <PictureCards items={start} />
      </PageSection>
    </PageBody>
  );
}
