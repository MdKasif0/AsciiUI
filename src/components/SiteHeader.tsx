import Link from "next/link";
import { META } from "@/ascii/meta";
import { site } from "@/lib/site";
import { pieceSlugs, readPieceMeta } from "@/lib/animation-meta";
import { CommandMenu } from "./CommandMenu";
import { NavLink } from "./NavLink";

// Current design rules: Instrument Sans, sentence case, quiet until hovered.
const navLink = "inline-flex items-center gap-[6px] font-ui text-[14px] text-ink-2 transition-colors duration-150 hover:text-ink active:text-ink";

/** Sticky, translucent bar: wordmark with the block cursor, the components, the animations, GitHub and Cmd+K search. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-stage/85 backdrop-blur-md">
      <div className="mx-auto flex h-8 max-w-content items-center justify-between gap-2 px-2 sm:px-3">
        <Link href="/" className="flex items-center gap-1 text-[15px] font-semibold tracking-tight">
          {site.name}
          <span aria-hidden className="cursor-blink" />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-[12px] sm:gap-4">
          <NavLink href="/components/" className={navLink}>
            Components
            <span aria-hidden="true" className="hidden tabular-nums sm:inline">
              {META.length}
            </span>
          </NavLink>
          <NavLink href="/animations/" className={navLink}>
            Animations
            <span aria-hidden="true" className="hidden tabular-nums sm:inline">
              {pieceSlugs().length}
            </span>
          </NavLink>
          {/* On phones GitHub lives in the footer, to keep the bar to one line. */}
          <a href={site.github} target="_blank" rel="noopener noreferrer" className={`${navLink} max-sm:hidden`}>
            GitHub
          </a>
          <CommandMenu pieces={pieceSlugs().map(readPieceMeta).map((m) => ({ id: `a-${m.slug}`, label: m.name, hint: "Animation", href: `/animations/${m.slug}/`, keywords: [m.use, m.description, ...m.tags].join(" ") }))} />
        </nav>
      </div>
    </header>
  );
}
