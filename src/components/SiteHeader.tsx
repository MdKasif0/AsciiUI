import Link from "next/link";
import type { ReactNode } from "react";
import { META } from "@/ascii/meta";
import { site } from "@/lib/site";
import { pieceSlugs, readPieceMeta } from "@/lib/animation-meta";
import { TEMPLATES } from "@/lib/templates";
import { CommandMenu } from "./CommandMenu";
import { Logo } from "./Logo";
import { NavLink } from "./NavLink";

// A terminal menu: mono links in brackets, quiet until hovered. The brackets are decoration, so links read as their words.
const navLink = "inline-flex h-5 items-center gap-[6px] font-mono text-[11px] text-ink-2 transition-colors duration-150 hover:text-ink active:text-ink sm:text-[14px]";

function Bracketed({ children }: { children: ReactNode }) {
  return (
    <>
      <span aria-hidden="true" className="hidden sm:inline">[</span>
      {children}
      <span aria-hidden="true" className="hidden sm:inline">]</span>
    </>
  );
}

/** Sticky, translucent bar: the logo (its A holds a prompt with a blinking cursor), the components, the animations, GitHub and Cmd+K search. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-stage/85 backdrop-blur-md">
      <div className="mx-auto flex h-8 max-w-content items-center justify-between gap-[12px] px-[12px] sm:gap-2 sm:px-3">
        <Link href="/" className="flex shrink-0 items-center text-ink" aria-label={`${site.name} home`}>
          <Logo className="h-[17px] w-auto sm:h-[28px]" />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-[6px] sm:gap-3 lg:gap-4">
          <NavLink href="/components/" className={navLink}>
            <Bracketed>
              Components
              <span aria-hidden="true" className="hidden tabular-nums sm:inline">({META.length})</span>
            </Bracketed>
          </NavLink>
          <NavLink href="/animations/" className={navLink}>
            <Bracketed>
              Animations
              <span aria-hidden="true" className="hidden tabular-nums sm:inline">({pieceSlugs().length})</span>
            </Bracketed>
          </NavLink>
          <NavLink href="/templates/" className={navLink}>
            <Bracketed>
              Templates
              <span aria-hidden="true" className="hidden tabular-nums sm:inline">({TEMPLATES.length})</span>
            </Bracketed>
          </NavLink>
          {/* On phones GitHub lives in the footer, to keep the bar to one line. */}
          <a href={site.github} target="_blank" rel="noopener noreferrer" className={`${navLink} max-md:hidden`}>
            <Bracketed>GitHub</Bracketed>
          </a>
          <CommandMenu pieces={pieceSlugs().map(readPieceMeta).map((m) => ({ id: `a-${m.slug}`, label: m.name, hint: "Animation", href: `/animations/${m.slug}/`, keywords: [m.use, m.description, ...m.tags].join(" ") })).concat(
            TEMPLATES.map((t) => ({ id: `t-${t.slug}`, label: t.name, hint: "Template", href: `/templates/${t.slug}/`, keywords: [t.use, t.description, ...t.tags].join(" ") })))} />
        </nav>
      </div>
    </header>
  );
}
