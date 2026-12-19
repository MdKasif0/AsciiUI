import Link from "next/link";
import type { ReactNode } from "react";
import { META } from "@/ascii/meta";
import { site } from "@/lib/site";
import { pieceSlugs, readPieceMeta } from "@/lib/animation-meta";
import { TEMPLATES } from "@/lib/templates";
import { TOOLS } from "@/lib/tools";
import { CommandMenu } from "./CommandMenu";
import { HeaderMenu } from "./HeaderMenu";
import { Logo } from "./Logo";
import { NavLink } from "./NavLink";

// A terminal menu: mono links in brackets, quiet until hovered. The brackets are decoration, so links read as their words.
const navLink = "inline-flex h-5 items-center gap-[6px] font-mono text-[14px] text-ink-2 transition-colors duration-150 hover:text-ink active:text-ink";

function Bracketed({ children }: { children: ReactNode }) {
  return (
    <>
      <span aria-hidden="true" className="hidden lg:inline">[</span>
      {children}
      <span aria-hidden="true" className="hidden lg:inline">]</span>
    </>
  );
}

/** Sticky, translucent bar: the logo and the name, the four libraries, About, GitHub and Cmd+K search. */
export function SiteHeader() {
  const pages: { href: string; label: string; count?: number }[] = [
    { href: "/components/", label: "Components", count: META.length },
    { href: "/animations/", label: "Animations", count: pieceSlugs().length },
    { href: "/templates/", label: "Templates", count: TEMPLATES.length },
    { href: "/tools/", label: "Tools", count: TOOLS.length },
    { href: "/about/", label: "About" },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-stage/85 backdrop-blur-md">
      <div className="mx-auto flex h-8 max-w-content items-center justify-between gap-[12px] px-[12px] max-[374px]:gap-1 max-[374px]:px-1 sm:gap-2 sm:px-3">
        <Link href="/" className="flex shrink-0 items-center gap-[10px] text-ink" aria-label={`${site.name} home`}>
          <Logo compact className="h-[26px] w-auto sm:h-[30px]" />
          <span aria-hidden="true" className="heading relative -top-px text-[24px] leading-none sm:text-[26px]">{site.name}</span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 md:gap-2 lg:gap-4">
          {pages.map(({ href, label, count }) => (
            <NavLink key={href} href={href} className={`${navLink} max-md:hidden`}>
              <Bracketed>
                {label}
                {count !== undefined && <span aria-hidden="true" className="hidden tabular-nums min-[1240px]:inline">({count})</span>}
              </Bracketed>
            </NavLink>
          ))}
          {/* The bar stays on one line at every width: a Menu button below 768px, brackets from 1024px, counts and GitHub (also in the footer) from 1240px. */}
          <a href={site.github} target="_blank" rel="noopener noreferrer" className={`${navLink} max-[1239px]:hidden`}>
            <Bracketed>GitHub</Bracketed>
          </a>
          <HeaderMenu items={[...pages, { href: "/install/", label: "Install" }, { href: site.github, label: "GitHub" }]} />
          <CommandMenu pieces={pieceSlugs().map(readPieceMeta).map((m) => ({ id: `a-${m.slug}`, label: m.name, hint: "Animation", href: `/animations/${m.slug}/`, keywords: [m.use, m.description, ...m.tags].join(" ") })).concat(
            TEMPLATES.map((t) => ({ id: `t-${t.slug}`, label: t.name, hint: "Template", href: `/templates/${t.slug}/`, keywords: [t.use, t.description, ...t.tags].join(" ") })))} />
        </nav>
      </div>
    </header>
  );
}
