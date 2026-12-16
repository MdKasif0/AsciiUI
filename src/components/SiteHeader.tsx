import Link from "next/link";
import { site } from "@/lib/site";
import { CommandMenu } from "./CommandMenu";
import { NavLink } from "./NavLink";

const navLink = "label text-muted transition-colors duration-150 hover:text-text active:text-text";

export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex h-8 max-w-content items-center justify-between gap-2 px-2 sm:px-3">
        <Link href="/" className="flex items-center gap-1 text-[15px] font-semibold tracking-tight">
          {site.name}
          <span aria-hidden className="cursor-blink" />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-2 sm:gap-3">
          <NavLink href="/components/" className={navLink}>
            Components
          </NavLink>
          <a href={site.github} target="_blank" rel="noopener noreferrer" className={navLink}>
            GitHub
          </a>
          <CommandMenu />
        </nav>
      </div>
    </header>
  );
}
