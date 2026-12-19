import type { Metadata } from "next";
import Link from "next/link";
import { ReleaseArt } from "@/components/page/ReleaseArt";
import { PageBody, PageButton, PageHead, TextLink } from "@/components/page/Page";
import { longDate, readChangelog, type Inline, type Release } from "@/lib/changelog";
import { releaseArt } from "@/lib/release-art";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Changelog",
  description: "Every release of AsciiUI, newest first: new components and animations, and what changed on the site and in the runtime.",
  path: "/changelog/",
});

/** Items shown before the rest fold away: more for the latest day, fewer for older ones. */
const OPEN = [3, 1];

/** One changelog item: bold, code and links, as CHANGELOG.md writes them. A bold name with a page links to it. */
function Item({ parts, pageOf }: { parts: Inline[]; pageOf: (name: string) => string | undefined }) {
  return parts.map((p, i) => {
    const href = p.href ?? (p.kind === "bold" ? pageOf(p.text) : undefined);
    const body = p.kind === "bold" ? <strong className="font-medium text-ink">{p.text}</strong>
      : p.kind === "code" ? <code className="font-mono text-[0.88em] [font-variant-ligatures:none]">{p.text}</code>
      : p.text;
    return href ? <TextLink key={i} href={href}>{body}</TextLink> : <span key={i}>{body}</span>;
  });
}

function Items({ items, pageOf }: { items: Inline[][]; pageOf: (name: string) => string | undefined }) {
  return (
    <ul className="grid max-w-[72ch] gap-2 text-[15px] leading-[1.7] text-ink-2 sm:text-[16px]">
      {items.map((parts, i) => (
        <li key={i} className="grid grid-cols-[16px_1fr] gap-[4px]">
          <span aria-hidden="true">–</span>
          <span className="min-w-0 break-words"><Item parts={parts} pageOf={pageOf} /></span>
        </li>
      ))}
    </ul>
  );
}

export default function ChangelogPage() {
  const releases = readChangelog(), { pageOf, artOf } = releaseArt();
  const days = new Map<string, Release[]>();
  for (const r of releases) days.set(r.date, [...(days.get(r.date) ?? []), r]);
  return (
    <PageBody>
      <PageHead
        page="Changelog"
        title={<>What&apos;s <span className="text-accent">new</span>.</>}
        lede="New components and animations, and what changed on the site and in the files you copy. Newest first."
      >
        <PageButton href="/changelog.xml" quiet>RSS Feed</PageButton>
      </PageHead>

      {[...days].map(([date, list], n) => {
        const [day, ...rest] = date.length > 7 ? longDate(date).split(" ") : ["", longDate(date)];
        return (
          <section key={date} aria-label={longDate(date)} className="mt-8 grid gap-4 border-t border-line pt-4 lg:mt-[112px] lg:grid-cols-12 lg:gap-4 lg:pt-5">
            <div className="lg:col-span-3">
              <h2 className="lg:sticky lg:top-12">
                <time dateTime={date} className="flex items-baseline gap-1 lg:flex-col lg:gap-2">
                  {day && <span className="heading nums text-[clamp(56px,8vw,112px)] leading-[0.8]">{day}</span>}
                  <span className="text-[15px] text-ink-2 sm:text-[16px]">{rest.join(" ")}</span>
                </time>
              </h2>
            </div>
            <div className="min-w-0 lg:col-span-9">
              {list.map((r) => {
                // One item over the limit is shown too: a fold that hides a single line isn't worth a click.
                const open = OPEN[Math.min(n, 1)], cut = r.items.length > open + 1 ? open : r.items.length, more = r.items.length - cut;
                return (
                  <article key={r.id} id={r.id} className="scroll-mt-10 border-line not-first:mt-5 not-first:border-t not-first:pt-5 lg:not-first:mt-6 lg:not-first:pt-6">
                    <h3 className="heading text-[clamp(30px,3.1vw,44px)] leading-[1.05] text-balance">
                      <Link href={`#${r.id}`} className="transition-colors duration-150 hover:text-accent">{r.title}</Link>
                    </h3>
                    <ReleaseArt pieces={artOf(r)} />
                    <div className="mt-3"><Items items={r.items.slice(0, cut)} pageOf={pageOf} /></div>
                    {more > 0 && (
                      <details className="group mt-2">
                        <summary className="inline-flex h-5 cursor-pointer list-none items-center gap-1 rounded-sm border border-line px-2 font-mono text-[14px] text-ink transition-colors duration-150 hover:border-ink-2 [&::-webkit-details-marker]:hidden">
                          <span aria-hidden="true" className="text-accent group-open:hidden">+</span>
                          <span aria-hidden="true" className="hidden text-accent group-open:inline">−</span>
                          {more} more <span className="sr-only">changes in {r.title}</span>
                        </summary>
                        <div className="mt-3"><Items items={r.items.slice(cut)} pageOf={pageOf} /></div>
                      </details>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </PageBody>
  );
}
