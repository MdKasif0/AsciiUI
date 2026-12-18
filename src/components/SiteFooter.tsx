import Link from "next/link";
import type { ReactNode } from "react";
import { CATEGORIES, META, type AsciiCategory } from "@/ascii/meta";
import { RIDGE } from "@/components/home/HowItWorks";
import { site } from "@/lib/site";
import { Masthead } from "./editorial/Masthead";

// The site footer, in the terminal frame: four bracketed columns (what it is, the library, the project,
// the colophon), the masthead in corner marks, then a bottom bar. Every link and count is real.

const link = "group inline-flex items-baseline gap-[14px] py-[3px] text-ink transition-colors duration-150 hover:text-ink-2";

function Item({ href, external, children }: { href: string; external?: boolean; children: ReactNode }) {
  const inner = (
    <>
      <span aria-hidden="true" className="text-accent transition-transform duration-150 group-hover:translate-x-[2px]">›</span>
      <span>
        {children}
        {external && <span aria-hidden="true"> ↗</span>}
      </span>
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
    <h2 className="flex items-center gap-[12px] text-[19px] font-semibold text-ink sm:text-[21px]">
      <span aria-hidden="true" className="font-normal">[</span>
      {children}
      <span aria-hidden="true" className="font-normal">]</span>
    </h2>
  );
}

const col = "min-w-0 lg:border-l lg:border-ink/40 lg:pl-4";

export function SiteFooter() {
  return (
    <footer className="hero-dots border-t border-line">
      <div className="mx-auto max-w-content bg-stage px-2 pt-8 font-mono sm:px-3 sm:pt-10">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.8fr)_minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-x-4">
          <div className="min-w-0 sm:col-span-2 lg:col-span-1 lg:pr-2">
            <Title>{site.name}</Title>
            <p className="mt-2 max-w-[46ch] text-[14px] leading-[1.75] text-ink-2 sm:text-[15px]">
              Original ASCII art components. Copy a prompt, paste it into your AI coding tool, ship the exact component.
            </p>
            <pre aria-hidden="true" className="ascii mt-4 hidden text-[12px] text-ink lg:block xl:text-[13px]">{RIDGE}</pre>
          </div>

          <nav aria-label="Library" className={col}>
            <Title>Library</Title>
            <ul className="mt-2 grid grid-cols-2 gap-x-2 text-[14px] sm:grid-cols-1 sm:text-[15px]">
              {(Object.entries(CATEGORIES) as [AsciiCategory, string][]).map(([id, label]) => (
                <Item key={id} href={`/components/?c=${id}`}>
                  {label}
                </Item>
              ))}
              <Item href="/templates/">Templates</Item>
            </ul>
          </nav>

          <nav aria-label="Project" className={col}>
            <Title>Project</Title>
            <ul className="mt-2 text-[14px] sm:text-[15px] [&_li]:py-[2px]">
              <Item href="/components/">All {META.length} components</Item>
              <Item href="/convert/">Image to ASCII converter</Item>
              <Item href={site.github} external>Source on GitHub</Item>
              <Item href="/changelog/">Changelog</Item>
              <Item href="/showcase/">Showcase</Item>
              <Item href={`${site.github}/blob/main/CONTRIBUTING.md`} external>Contribute</Item>
              <Item href="/license/">Licence</Item>
              <Item href="/privacy/">Privacy</Item>
            </ul>
          </nav>

          <div className={col}>
            <Title>Colophon</Title>
            <p className="mt-2 rounded-[6px] border border-dashed border-ink/70 px-2 py-[14px] text-[13px] leading-[1.85] text-ink sm:text-[14px]">
              Set in Instrument Sans and VT323, with the art in JetBrains Mono. A static site: no sign-up and no cookies. It counts page views and copies, nothing about you.
            </p>
            <p aria-hidden="true" className="mt-2 flex items-center gap-1 text-[16px] text-accent">
              └─&gt;<span className="cursor-blink" />
            </p>
          </div>
        </div>

        {/* The logotype in corner marks. */}
        <div className="relative mt-8 px-2 py-3 sm:px-4 sm:py-4">
          {(["tl", "tr", "bl", "br"] as const).map((at) => <span key={at} aria-hidden="true" data-at={at} className="hero-corner" />)}
          <Masthead max={64} className="text-ink" />
        </div>

        <div className="mt-6 flex flex-col gap-2 border-t border-ink/50 py-3 text-[14px] sm:text-[15px] lg:flex-row lg:items-center lg:gap-4">
          <p className="shrink-0 text-ink">© 2026 Md Kasif Uddin · MIT</p>
          <div aria-hidden="true" className="hidden flex-1 items-center gap-2 text-ink-2 lg:flex">
            <span className="h-px flex-1 bg-ink/50" />
            <span className="whitespace-nowrap">·:·· <span className="text-accent">&lt;/&gt;</span> ··:·</span>
            <span className="h-px flex-1 bg-ink/50" />
          </div>
          <p className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-ink">
            <Link href="/custom/" className="transition-colors duration-150 hover:text-ink-2">Custom work</Link>
            <span aria-hidden="true" className="text-ink-2">/</span>
            <Link href="/pro/" className="transition-colors duration-150 hover:text-ink-2">Pro</Link>
            <span aria-hidden="true" className="text-ink-2">/</span>
            <span>{site.domain}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
