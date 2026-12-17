import Link from "next/link";
import { CATEGORIES, META, type AsciiCategory } from "@/ascii/meta";
import { site } from "@/lib/site";
import { Masthead } from "./editorial/Masthead";

const link = "text-ink-2 transition-colors duration-150 hover:text-ink";

/** Colophon footer: what the site is, where things live, how it is made, then the masthead. */
export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-content px-2 pt-8 sm:px-3 sm:pt-10">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-12 lg:gap-3">
          <div className="lg:col-span-4">
            <p className="text-[15px] font-semibold tracking-tight">{site.name}</p>
            <p className="mt-1 max-w-[42ch] text-ink-2">
              Original ASCII art components. Copy a prompt, paste it into your AI coding tool, ship the exact component.
            </p>
          </div>

          <nav aria-label="Library" className="lg:col-span-3 lg:col-start-6">
            <h2 className="label mb-1 text-ink">Library</h2>
            <ul className="grid grid-cols-2 gap-x-2 text-small lg:grid-cols-1">
              {(Object.entries(CATEGORIES) as [AsciiCategory, string][]).map(([id, label]) => (
                <li key={id}>
                  <Link href={`/components/?c=${id}`} className={`${link} inline-block py-[4px]`}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Project" className="lg:col-span-2">
            <h2 className="label mb-1 text-ink">Project</h2>
            <ul className="text-small">
              <li>
                <Link href="/components/" className={`${link} inline-block py-[4px]`}>
                  All {META.length} components
                </Link>
              </li>
              <li>
                <Link href="/convert/" className={`${link} inline-block py-[4px]`}>
                  Image to ASCII converter
                </Link>
              </li>
              <li>
                <a href={site.github} target="_blank" rel="noopener noreferrer" className={`${link} inline-block py-[4px]`}>
                  Source on GitHub ↗
                </a>
              </li>
              <li>
                <Link href="/changelog/" className={`${link} inline-block py-[4px]`}>
                  Changelog
                </Link>
              </li>
              <li>
                <Link href="/showcase/" className={`${link} inline-block py-[4px]`}>
                  Showcase
                </Link>
              </li>
              <li>
                <a href={`${site.github}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noopener noreferrer" className={`${link} inline-block py-[4px]`}>
                  Contribute ↗
                </a>
              </li>
              <li>
                <Link href="/license/" className={`${link} inline-block py-[4px]`}>
                  Licence
                </Link>
              </li>
              <li>
                <Link href="/privacy/" className={`${link} inline-block py-[4px]`}>
                  Privacy
                </Link>
              </li>
            </ul>
          </nav>

          <div className="lg:col-span-2">
            <h2 className="label mb-1 text-ink">Colophon</h2>
            <p className="text-small text-ink-2">
              Set in Instrument Sans, with the art in JetBrains Mono. A static site: no sign-up and no cookies. It counts page views and copies, nothing about you.
            </p>
          </div>
        </div>

        <Masthead className="mt-8 text-line" backdrop={false} max={64} />
      </div>
      <div className="border-t border-line">
        <div className="label mx-auto flex max-w-content flex-wrap items-center justify-between gap-1 px-2 py-2 text-ink-2 sm:px-3">
          <p>© 2026 Md Kasif Uddin · MIT</p>
          <p className="flex flex-wrap items-center gap-2">
            <Link href="/custom/" className="transition-colors duration-150 hover:text-ink">Custom work</Link>
            <Link href="/pro/" className="transition-colors duration-150 hover:text-ink">Pro</Link>
            <span>{site.domain}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
