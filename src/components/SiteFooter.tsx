import Link from "next/link";
import type { ReactNode } from "react";
import { META } from "@/ascii/meta";
import { pieceSlugs } from "@/lib/animation-meta";
import { animationJobPath, componentCategoryPath } from "@/lib/categories";
import { site } from "@/lib/site";
import { TEMPLATES } from "@/lib/templates";
import { TOOLS } from "@/lib/tools";
import { BackToTop, HalftoneLogo } from "./HalftoneLogo";

// The site footer: a band with the four libraries and their real counts, large, on shared hairlines; the brand line in the
// heading face beside four plain link columns; a row with the copyright and Back to top; then the name printed in
// halftone dots across the full width, cropped by the bottom edge.

/** The categories people look for most, each on a page of its own. */
const BROWSE = [
  ["Hero backgrounds", animationJobPath("Hero backgrounds")], ["Loaders", componentCategoryPath("loaders")], ["Text effects", componentCategoryPath("text")], ["Buttons", componentCategoryPath("buttons")], ["Charts", componentCategoryPath("data")],
] as const;

function Item({ href, external, children }: { href: string; external?: boolean; children: ReactNode }) {
  const className = "inline-block py-[5px] text-ink transition-colors duration-150 hover:text-accent";
  return (
    <li>
      {external ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
          {children}
          <span aria-hidden="true"> ↗</span>
        </a>
      ) : (
        <Link href={href} className={className}>
          {children}
        </Link>
      )}
    </li>
  );
}

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <nav aria-label={title} className="min-w-0">
      <h2 className="text-[14px] text-ink-2">{title}</h2>
      <ul className="mt-2 text-[15px]">{children}</ul>
    </nav>
  );
}

export function SiteFooter() {
  const libraries = [
    { href: "/templates/", name: "Templates", count: TEMPLATES.length },
    { href: "/animations/", name: "Animations", count: pieceSlugs().length },
    { href: "/components/", name: "Components", count: META.length },
    { href: "/tools/", name: "Tools", count: TOOLS.length },
  ];
  return (
    <footer className="relative overflow-hidden border-t border-line bg-stage font-mono">
      <nav aria-label="Library" className="border-b border-line">
        <ul className="mx-auto grid max-w-content grid-cols-2 gap-px bg-line lg:grid-cols-4 xl:border-x xl:border-line">
          {libraries.map((l) => (
            <li key={l.href} className="bg-stage">
              <Link
                href={l.href}
                className="group flex h-full flex-col justify-between gap-3 px-2 pt-2 pb-1 transition-colors duration-150 hover:bg-accent hover:text-stage focus-visible:outline-offset-[-3px] sm:gap-5 sm:px-3 sm:pt-3 sm:pb-2"
              >
                <span className="flex items-center justify-between gap-1 text-[15px] sm:text-[16px]">
                  {l.name}
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0 fill-none stroke-current stroke-2 text-ink-2 transition-[color,translate] duration-150 group-hover:translate-x-[4px] group-hover:text-stage">
                    <path d="M4 12h16M13 5l7 7-7 7" />
                  </svg>
                </span>
                <span className="heading nums text-[clamp(64px,9vw,128px)] leading-[0.8]">{l.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mx-auto max-w-content px-2 pt-6 sm:px-3 sm:pt-8">
        <div className="grid grid-cols-2 gap-x-2 gap-y-6 sm:grid-cols-4 xl:grid-cols-[minmax(0,1fr)_repeat(4,auto)] xl:gap-x-7">
          <p className="heading col-span-full text-[clamp(34px,4vw,56px)] leading-[1.02] xl:col-span-1">
            Original ASCII art <br />for the web. <br /><span className="text-ink-2">Free and open source.</span>
          </p>
          <Column title="Browse">
            {BROWSE.map(([name, href]) => <Item key={href} href={href}>{name}</Item>)}
          </Column>
          <Column title="Tools">
            {TOOLS.map((t) => <Item key={t.slug} href={`/tools/${t.slug}/`}>{t.name}</Item>)}
          </Column>
          <Column title="Project">
            <Item href="/install/">Install</Item>
            <Item href="/changelog/">Changelog</Item>
            <Item href="/showcase/">Showcase</Item>
            <Item href={site.github} external>GitHub</Item>
            <Item href={`${site.github}/blob/main/CONTRIBUTING.md`} external>Contribute</Item>
          </Column>
          <Column title="More">
            <Item href="/about/">About</Item>
            <Item href="/custom/">Custom work</Item>
            <Item href="/pro/">Pro</Item>
            <Item href="/license/">Licence</Item>
            <Item href="/privacy/">Privacy</Item>
          </Column>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line pt-2 text-[13px] sm:mt-8 sm:text-[14px]">
          <p className="text-ink-2">© 2026 Md Kasif Uddin · MIT licence</p>
          <BackToTop className="py-[5px] text-ink transition-colors duration-150 hover:text-accent" />
        </div>
      </div>

      {/* The logo printed in dots across the full width, cropped by the bottom edge. */}
      <HalftoneLogo className="mt-4 aspect-[1652/320] w-full sm:mt-6" />
    </footer>
  );
}
