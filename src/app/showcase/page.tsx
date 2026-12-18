import type { Metadata } from "next";
import Link from "next/link";
import { META } from "@/ascii/meta";
import { GridLines, SectionRail } from "@/components/editorial/Editorial";
import { buttonClasses } from "@/components/ui/Button";
import { readCatalog } from "@/lib/animation-meta";
import { SHOWCASE, SUBMIT_URL } from "@/lib/showcase";
import { pageMeta } from "@/lib/site";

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

export default function ShowcasePage() {
  return (
    <section className="relative overflow-hidden">
      <GridLines />
      <div className="relative mx-auto max-w-content px-2 pt-6 pb-10 sm:px-3 sm:pt-8 sm:pb-14">
        <div className="label flex items-center justify-between gap-2 border-b border-line pb-2 text-ink-2">
          <span>Showcase</span>
          <span className="nums">{SHOWCASE.length} {SHOWCASE.length === 1 ? "site" : "sites"}</span>
        </div>
        <div className="grid grid-cols-1 gap-4 pt-4 lg:grid-cols-12 lg:gap-3">
          <div className="lg:col-span-7">
            <h1 className="heading text-title text-balance">Made with <span className="text-accent">AsciiUI</span></h1>
            <p className="mt-2 max-w-[56ch] text-lede text-ink-2">
              Real sites that use AsciiUI components and animations, each shown with its owner&apos;s permission.
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 lg:col-span-5 lg:pt-1">
            <p className="text-small text-ink-2">
              Submitting opens a short form on GitHub: the page, the pieces it uses and your permission to show a screenshot.
            </p>
            <a href={SUBMIT_URL} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "primary" })}>Submit your site ↗</a>
          </div>
        </div>

        <div className="mt-6">
          <SectionRail index="01" title="Sites" />
          {SHOWCASE.length === 0 ? (
            <div className="mt-3 grid place-items-center gap-2 rounded-lg border border-line bg-stage px-2 py-8 text-center">
              <p className="text-lede text-ink">Using AsciiUI on your site? Submit it to be featured.</p>
              <a href={SUBMIT_URL} target="_blank" rel="noopener noreferrer" className={buttonClasses()}>Submit your site ↗</a>
            </div>
          ) : (
            <ul className="mt-3 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
              {SHOWCASE.map((e) => (
                <li key={e.id} className="flex flex-col bg-stage">
                  <a href={e.url} target="_blank" rel="nofollow ugc noopener noreferrer" className="block border-b border-line" tabIndex={-1} aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a static export: images aren't optimised at request time */}
                    <img src={`/showcase/${e.id}.webp`} alt="" width={1440} height={900} loading="lazy" className="block aspect-[16/10] h-auto w-full object-cover object-top" />
                  </a>
                  <div className="flex flex-1 flex-col gap-1 p-2">
                    <h2 className="text-[15px] leading-snug text-ink">
                      <a href={e.url} target="_blank" rel="nofollow ugc noopener noreferrer" className="hover:underline">{e.name} ↗</a>
                    </h2>
                    <p className="text-[13px] leading-snug text-ink-2">
                      Uses{" "}
                      {e.pieces.map(pieceLink).filter((p) => p !== undefined).map((p, i, all) => (
                        <span key={p.href}>
                          <Link href={p.href} className="text-ink underline underline-offset-2 hover:no-underline">{p.name}</Link>
                          {i < all.length - 2 ? ", " : i === all.length - 2 ? " and " : ""}
                        </span>
                      ))}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
