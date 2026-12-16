import Link from "next/link";
import { META } from "@/ascii/meta";
import { site } from "@/lib/site";
import { CommandMenu } from "./CommandMenu";
import { NavLink } from "./NavLink";

const navLink = "label inline-flex items-center gap-[6px] text-muted transition-colors duration-150 hover:text-text active:text-text";

/** Sticky, translucent bar: wordmark with the amber cursor, the library, GitHub and Cmd+K search. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-8 max-w-content items-center justify-between gap-2 px-2 sm:px-3">
        <Link href="/" className="flex items-center gap-1 text-[15px] font-semibold tracking-tight">
          {site.name}
          <span aria-hidden className="cursor-blink" />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-2 sm:gap-4">
          <NavLink href="/components/" className={navLink}>
            Components
            <span aria-hidden="true" className="nums hidden text-muted sm:inline">
              {META.length}
            </span>
          </NavLink>
          {/* On phones GitHub lives in the footer, to keep the bar to one line. */}
          <a href={site.github} target="_blank" rel="noopener noreferrer" className={`${navLink} hidden sm:inline-flex`}>
            GitHub
            <span aria-hidden="true">↗</span>
          </a>
          <CommandMenu />
        </nav>
      </div>
    </header>
  );
}
