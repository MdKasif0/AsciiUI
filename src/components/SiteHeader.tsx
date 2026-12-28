import Link from "next/link";
import { META } from "@/ascii/meta";
import { site } from "@/lib/site";
import { pieceSlugs, readPieceMeta } from "@/lib/animation-meta";
import { poster } from "@/lib/poster";
import STILLS from "@/data/template-stills.json";
import { TEMPLATES } from "@/lib/templates";
import { TOOLS } from "@/lib/tools";
import { CommandMenu, type Item } from "./CommandMenu";
import { HeaderMenu } from "./HeaderMenu";
import { Logo } from "./Logo";
import { NavLink } from "./NavLink";

/** Everything search can find besides the components, each with its picture. */
function searchItems(): Item[] {
  const page = (label: string, href: string, note: string, keywords: string, piece: string): Item => ({ id: `p-${href}`, kind: "Pages", label, hint: "Page", note, href, keywords, art: poster(piece) });
  return [
    ...TEMPLATES.map((t): Item => ({ id: `t-${t.slug}`, kind: "Templates", label: t.name, hint: "Template", note: t.use, href: `/templates/${t.slug}/`, keywords: [t.description, ...t.tags].join(" "), art: `/posters/templates/${t.slug}.webp?v=${(STILLS as Record<string, { v: string }>)[t.slug]?.v ?? "0"}` })),
    ...pieceSlugs().map(readPieceMeta).map((m): Item => ({ id: `a-${m.slug}`, kind: "Animations", label: m.name, hint: m.job, note: m.use, href: `/animations/${m.slug}/`, keywords: [m.description, ...m.tags].join(" "), art: poster(m.slug) })),
    ...TOOLS.map((t): Item => ({ id: `tool-${t.slug}`, kind: "Tools", label: t.name, hint: "Tool", note: t.use, href: `/tools/${t.slug}/`, keywords: [t.description, ...t.tags].join(" "), art: poster(t.slug === "text-to-ascii" ? "logo-3d" : "ascii-video") })),
    page("All templates", "/templates/", "Whole hero sections, words and scene in place.", "hero sections landing page zip", "quiet-coast"),
    page("All animations", "/animations/", "Living scenes and moving parts, with a studio for each.", "animated pieces studio backgrounds", "koi-pond"),
    page("All components", "/components/", "Single files, from buttons to charts.", "library browse", "bookshelf"),
    page("All tools", "/tools/", "Turn your own pictures, clips and words into ASCII.", "free generator converter text image video", "ascii-video"),
    page("Install", "/install/", "A prompt, a command or a script tag.", "shadcn webflow framer wordpress setup html", "ringed-planet"),
    page("Changelog", "/changelog/", "Every release, newest first.", "new updates releases rss", "record-player"),
    page("Showcase", "/showcase/", "Sites made with AsciiUI, and how to add yours.", "examples submit", "stage-curtain"),
    page("About", "/about/", "The two people who make AsciiUI.", "people team founder contributor kasif sarthak contact", "aurora-range"),
    page("Licence", "/license/", "MIT: free for anything, no credit needed.", "license commercial legal", "logo-3d"),
    page("Privacy", "/privacy/", "What the site counts, and how to turn it off.", "cookies analytics tracking", "solar-eclipse"),
    page("Home", "/", "Back to the start.", "start", "tokyo-fireworks"),
  ];
}

// Plain words, quiet until hovered. The page you are on is in full ink, with a yellow line on the bar's edge.
const navLink = "relative inline-flex h-8 items-center gap-[6px] text-[15px] font-medium text-ink-2 transition-colors duration-150 hover:text-ink aria-[current=page]:text-ink aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:-bottom-px aria-[current=page]:after:h-[2px] aria-[current=page]:after:bg-accent";

/** Sticky, translucent bar (see-through over the home page's hero, in globals.css): the logo and the name, the four libraries, Cmd+K search and GitHub. About is in the footer. */
export function SiteHeader() {
  const pages: { href: string; label: string; count: number }[] = [
    { href: "/templates/", label: "Templates", count: TEMPLATES.length },
    { href: "/animations/", label: "Animations", count: pieceSlugs().length },
    { href: "/components/", label: "Components", count: META.length },
    { href: "/tools/", label: "Tools", count: TOOLS.length },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-stage/85 backdrop-blur-md transition-colors duration-150">
      <div className="mx-auto flex h-8 max-w-content items-center justify-between gap-2 px-2 sm:px-3">
        <div className="flex items-center gap-3 lg:gap-5">
          <Link href="/" className="flex shrink-0 items-center gap-[10px] text-ink" aria-label={`${site.name} home`}>
            <Logo className="h-[22px] w-auto sm:h-[26px]" />
            <span aria-hidden="true" className="heading relative -top-px text-[24px] leading-none sm:text-[26px]">{site.name}</span>
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-3 md:flex lg:gap-4">
            {pages.map(({ href, label, count }) => (
              <NavLink key={href} href={href} className={navLink}>
                {label}
                <span aria-hidden="true" className="hidden text-[13px] font-normal text-ink-2 tabular-nums lg:inline">{count}</span>
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="-mr-[10px] flex shrink-0 items-center gap-[4px] sm:gap-1">
          <CommandMenu items={searchItems()} />
          <a href={site.github} target="_blank" rel="noopener noreferrer" aria-label={`${site.name} on GitHub`} className="inline-flex size-5 items-center justify-center rounded-sm text-ink-2 transition-colors duration-150 hover:bg-panel hover:text-ink">
            <GitHubMark />
          </a>
          <HeaderMenu items={[...pages, { href: "/install/", label: "Install" }]} />
        </div>
      </div>
    </header>
  );
}

function GitHubMark() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}
