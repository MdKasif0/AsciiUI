import type { Metadata } from "next";
import Link from "next/link";
import { ReleaseArt } from "@/components/page/ReleaseArt";
import { PageBody, PageButton, PageHead, TextLink } from "@/components/page/Page";
import { cn } from "@/lib/cn";
import { longDate, readChangelog, type Inline, type Release } from "@/lib/changelog";
import { releaseArt } from "@/lib/release-art";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Changelog: new ASCII components and animations",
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
          <span aria-hidden="true" className="text-accent">–</span>
          <span className="min-w-0 break-words"><Item parts={parts} pageOf={pageOf} /></span>
        </li>
      ))}
    </ul>
  );
}

/** One release: what it is and its changes on the left, its art on the right; the latest has its art above, across the page. */
function Entry({ r, open, art, pageOf, lead }: { r: Release; open: number; art: { slug: string; name: string }[]; pageOf: (name: string) => string | undefined; lead: boolean }) {
  // One item over the limit is shown too: a fold that hides a single line isn't worth a click.
  const cut = r.items.length > open + 1 ? open : r.items.length, more = r.items.length - cut;
  return (
    <article id={r.id} className={cn("scroll-mt-10", !lead && art.length > 0 && "grid gap-x-4 gap-y-3 xl:grid-cols-[minmax(0,1fr)_352px]")}>
      {lead && <ReleaseArt pieces={art} lead />}
      <div className={cn("min-w-0", lead && "mt-4")}>
        <h3 className={cn("heading leading-[1] text-balance", lead ? "text-[clamp(38px,4.4vw,62px)]" : "text-[clamp(30px,2.9vw,42px)]")}>
          <Link href={`#${r.id}`} className="transition-colors duration-150 hover:text-accent">{r.title}</Link>
        </h3>
        <div className="mt-3"><Items items={r.items.slice(0, cut)} pageOf={pageOf} /></div>
        {more > 0 && (
          <details className="group mt-2">
            <summary className="inline-flex h-5 cursor-pointer list-none items-center gap-1 rounded-sm border border-line bg-panel px-2 text-[14px] font-medium text-ink transition-colors duration-150 hover:border-ink-2 [&::-webkit-details-marker]:hidden">
              <span aria-hidden="true" className="w-[1ch] font-mono text-accent group-open:hidden">+</span>
              <span aria-hidden="true" className="hidden w-[1ch] font-mono text-accent group-open:inline">−</span>
              {more} more <span className="sr-only">changes in {r.title}</span>
            </summary>
            <div className="mt-3"><Items items={r.items.slice(cut)} pageOf={pageOf} /></div>
          </details>
        )}
      </div>
      {!lead && <ReleaseArt pieces={art} />}
    </article>
  );
}

export default function ChangelogPage() {
  const releases = readChangelog(), { pageOf, artOf } = releaseArt();
  const days = new Map<string, Release[]>();
  for (const r of releases) days.set(r.date, [...(days.get(r.date) ?? []), r]);
  return (
    <PageBody>
      <PageHead title={<>What&apos;s <span className="text-accent">new</span>.</>} lede="New components and animations, and what changed on the site and in the files you copy. Newest first.">
        <PageButton href="/changelog.xml" quiet>RSS Feed</PageButton>
      </PageHead>

      <div className="mt-7 lg:mt-9">
        {[...days].map(([date, list], n) => {
          const [day, ...rest] = date.length > 7 ? longDate(date).split(" ") : ["", longDate(date)];
          return (
            <section key={date} aria-label={longDate(date)} className="grid gap-x-4 gap-y-3 border-line not-first:mt-6 not-first:border-t not-first:pt-6 lg:grid-cols-12 lg:not-first:mt-9 lg:not-first:pt-9">
              <div className="lg:col-span-2">
                <h2 className="lg:sticky lg:top-12">
                  <time dateTime={date} className="flex items-baseline gap-1 lg:flex-col lg:gap-[12px]">
                    {day && <span className={cn("heading nums text-[clamp(56px,7vw,96px)] leading-[0.75]", n === 0 && "text-accent")}>{day}</span>}
                    <span className="text-[15px] text-ink-2">{rest.join(" ")}</span>
                  </time>
                </h2>
              </div>
              <div className="grid min-w-0 gap-6 lg:col-span-10 lg:gap-8">
                {list.map((r, i) => <Entry key={r.id} r={r} art={artOf(r)} open={OPEN[Math.min(n, 1)]} pageOf={pageOf} lead={n === 0 && i === 0} />)}
              </div>
            </section>
          );
        })}
      </div>
    </PageBody>
  );
}
