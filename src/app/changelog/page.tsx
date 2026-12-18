import type { Metadata } from "next";
import Link from "next/link";
import { GridLines, SectionRail } from "@/components/editorial/Editorial";
import { longDate, readChangelog, type Inline } from "@/lib/changelog";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Changelog",
  description: "Every release of AsciiUI, newest first: new components and animations, and what changed on the site and in the runtime.",
  path: "/changelog/",
});

/** One changelog item: bold, code and links, as CHANGELOG.md writes them. */
function Item({ parts }: { parts: Inline[] }) {
  return parts.map((p, i) => {
    const body = p.kind === "bold" ? <strong className="font-semibold text-ink">{p.text}</strong>
      : p.kind === "code" ? <code className="font-mono text-[0.88em] [font-variant-ligatures:none]">{p.text}</code>
      : p.text;
    if (!p.href) return <span key={i}>{body}</span>;
    const cls = "text-ink underline underline-offset-2 hover:no-underline";
    return p.href.startsWith("/") ? <Link key={i} href={p.href} className={cls}>{body}</Link>
      : <a key={i} href={p.href} target="_blank" rel="noopener noreferrer" className={cls}>{body}</a>;
  });
}

export default function ChangelogPage() {
  const releases = readChangelog();
  return (
    <section className="relative overflow-hidden">
      <GridLines />
      <div className="relative mx-auto max-w-content px-2 pt-6 pb-10 sm:px-3 sm:pt-8 sm:pb-14">
        <div className="label flex items-center justify-between gap-2 border-b border-line pb-2 text-ink-2">
          <span>Changelog</span>
          <a href="/changelog.xml" className="hover:text-ink">RSS feed</a>
        </div>
        <div className="grid grid-cols-1 gap-4 pt-4 lg:grid-cols-12 lg:gap-3">
          <div className="lg:col-span-7">
            <h1 className="heading text-title text-balance">What&apos;s <span className="text-accent">new</span> in AsciiUI</h1>
            <p className="mt-2 max-w-[56ch] text-lede text-ink-2">
              New components and animations, and what changed on the site and in the runtime, newest first.
            </p>
          </div>
          <p className="text-small text-ink-2 lg:col-span-5 lg:pt-1">
            Follow along with the <a href="/changelog.xml" className="text-ink underline underline-offset-2 hover:no-underline">RSS feed</a>. Runtime versions are on the second line of the files you copy.
          </p>
        </div>

        {releases.map((r, n) => (
          <article key={r.id} id={r.id} className="mt-6 scroll-mt-10">
            <SectionRail index={String(releases.length - n).padStart(2, "0")} title={r.title} meta={<time dateTime={r.date}>{longDate(r.date)}</time>} />
            <ul className="mt-3 grid max-w-[80ch] gap-2 text-body text-ink-2">
              {r.items.map((parts, i) => (
                <li key={i} className="grid grid-cols-[16px_1fr] gap-1">
                  <span aria-hidden="true" className="text-ink-2">–</span>
                  <span><Item parts={parts} /></span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
