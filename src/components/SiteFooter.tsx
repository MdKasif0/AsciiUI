import Link from "next/link";
import type { ReactNode } from "react";
import { META } from "@/ascii/meta";
import { pieceSlugs } from "@/lib/animation-meta";
import { site } from "@/lib/site";
import { TEMPLATES } from "@/lib/templates";
import { TOOLS } from "@/lib/tools";
import { BackToTop, HalftoneLogo } from "./HalftoneLogo";

// The site footer: the brand line and three plain link columns, a row with the copyright and Back to top,
// then the name printed in halftone dots across the full width, cropped by the bottom edge. Every link and count is real.

const link = "inline-block py-[4px] text-ink transition-colors duration-150 hover:text-accent";

function Item({ href, external, children }: { href: string; external?: boolean; children: ReactNode }) {
  const inner = (
    <>
      {children}
      {external && <span aria-hidden="true"> ↗</span>}
    </>
  );
  return (
    <li>
      {external ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={link}>
          {inner}
        </a>
      ) : (
        <Link href={href} className={link}>
          {inner}
        </Link>
      )}
    </li>
  );
}

function Title({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-[14px] text-ink-2 sm:text-[15px]">{children}</h2>
  );
}

const col = "min-w-0";

export function SiteFooter() {
  const animations = pieceSlugs().length;
  return (
    <footer className="relative overflow-hidden border-t border-line bg-stage">
      <div className="mx-auto max-w-content px-2 pt-8 font-mono sm:px-3 sm:pt-10">
        <div className="grid grid-cols-2 gap-x-2 gap-y-6 sm:grid-cols-3 lg:grid-cols-[minmax(0,1.35fr)_repeat(3,minmax(0,1fr))] lg:gap-x-4">
          <div className="col-span-2 min-w-0 sm:col-span-3 lg:col-span-1 lg:pr-4">
            <Title>{site.name}</Title>
            <p className="mt-2 max-w-[46ch] text-[14px] leading-[1.75] text-ink-2 sm:text-[15px]">
              Original ASCII art for the web. Free and open source.
            </p>
          </div>

          <nav aria-label="Library" className={col}>
            <Title>Library</Title>
            <ul className="mt-2 text-[14px] sm:text-[15px]">
              <Item href="/components/">Components ({META.length})</Item>
              <Item href="/animations/">Animations ({animations})</Item>
              <Item href="/templates/">Templates ({TEMPLATES.length})</Item>
              <Item href="/tools/">Tools ({TOOLS.length})</Item>
              <Item href="/install/">Install</Item>
            </ul>
          </nav>

          <nav aria-label="Project" className={col}>
            <Title>Project</Title>
            <ul className="mt-2 text-[14px] sm:text-[15px]">
              <Item href="/changelog/">Changelog</Item>
              <Item href="/showcase/">Showcase</Item>
              <Item href={site.github} external>GitHub</Item>
              <Item href={`${site.github}/blob/main/CONTRIBUTING.md`} external>Contribute</Item>
            </ul>
          </nav>

          <nav aria-label="More" className={col}>
            <Title>More</Title>
            <ul className="mt-2 text-[14px] sm:text-[15px]">
              <Item href="/about/">About</Item>
              <Item href="/custom/">Custom work</Item>
              <Item href="/pro/">Pro</Item>
              <Item href="/license/">Licence</Item>
              <Item href="/privacy/">Privacy</Item>
            </ul>
          </nav>
        </div>

        <div className="mt-6 flex flex-col gap-2 pt-3 text-[13px] sm:mt-8 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:text-[14px]">
          <p className="text-ink-2">© 2026 Md Kasif Uddin · MIT licence</p>
          <BackToTop className="self-start text-ink-2 transition-colors duration-150 hover:text-ink sm:self-auto" />
        </div>
      </div>

      {/* The logo printed in dots across the full width, cropped by the bottom edge. */}
      <HalftoneLogo className="mt-4 aspect-[1652/320] w-full sm:mt-6" />
    </footer>
  );
}
