import type { Metadata } from "next";
import Link from "next/link";
import { GridLines, SectionRail } from "@/components/editorial/Editorial";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Pro (planned)",
  description: "A possible AsciiUI Pro pack: premium pieces, 4K video export and priority requests. It's planned, not on sale. Everything on the site stays free.",
  path: "/pro/",
});

const PLANNED: [string, string][] = [
  ["Premium pieces", "Larger, more detailed scenes made for hero sections and launches, in the same one-file format as the free ones."],
  ["4K MP4 export", "Record any piece as a 4K MP4 for videos, decks and social posts, beyond the browser recording the site offers today."],
  ["Priority requests", "Ask for a piece or a change and have it made first."],
];

export default function ProPage() {
  return (
    <section className="relative overflow-hidden">
      <GridLines />
      <div className="relative mx-auto max-w-content px-2 pt-6 pb-10 sm:px-3 sm:pt-8 sm:pb-14">
        <div className="label flex items-center justify-between gap-2 border-b border-line pb-2 text-ink-2">
          <span>Pro</span>
          <span>Planned</span>
        </div>
        <div className="grid grid-cols-1 gap-4 pt-4 lg:grid-cols-12 lg:gap-3">
          <div className="lg:col-span-7">
            <h1 className="heading text-title text-balance">A <span className="text-accent">Pro</span> pack, maybe</h1>
            <p className="mt-2 max-w-[56ch] text-lede text-ink-2">
              We&apos;re thinking about a paid pack on top of the free library. It&apos;s planned, not built: there is nothing to buy and no date yet.
            </p>
          </div>
          <p className="text-small text-ink-2 lg:col-span-5 lg:pt-1">
            Everything on AsciiUI today stays free and MIT, and new free pieces keep coming. A Pro pack would only ever add to that.
          </p>
        </div>

        <div className="mt-6">
          <SectionRail index="01" title="What it might include" meta="Planned" />
          <dl className="mt-3 grid grid-cols-1 overflow-hidden rounded-lg border border-line sm:grid-cols-3">
            {PLANNED.map(([k, v]) => (
              <div key={k} className="border-b border-line p-2 last:border-b-0 sm:border-r sm:border-b-0 sm:last:border-r-0">
                <dt className="text-body text-ink">{k}</dt>
                <dd className="mt-1 text-small text-ink-2">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-6">
          <SectionRail index="02" title="Hear when it's ready" />
          <p className="mt-3 max-w-[64ch] text-body text-ink-2">
            Any news about Pro goes in the <Link href="/changelog/" className="text-ink underline underline-offset-2 hover:no-underline">changelog</Link>, which has an <a href="/changelog.xml" className="text-ink underline underline-offset-2 hover:no-underline">RSS feed</a>. Need something made for your brand now? That&apos;s <Link href="/custom/" className="text-ink underline underline-offset-2 hover:no-underline">custom work</Link>.
          </p>
        </div>
      </div>
    </section>
  );
}
