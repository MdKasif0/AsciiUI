import type { Metadata } from "next";
import { GridLines, SectionRail } from "@/components/editorial/Editorial";
import { buttonClasses } from "@/components/ui/Button";
import { CUSTOM_URL } from "@/lib/showcase";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Custom ASCII hero for your brand",
  description: "An original ASCII hero made for your brand: your logo, product or scene drawn live in text characters, ready for React or any site.",
  path: "/custom/",
});

const GET: [string, string][] = [
  ["Made for you", "An original piece built around your logo, product or idea, drawn live in text characters. Not a recoloured library piece."],
  ["Your look", "Glyph style, palette and motion tuned to your brand, with presets for light and dark pages."],
  ["Ready to ship", "One React file on the same runtime as the library, plus a script-tag version for Webflow, Framer or WordPress."],
  ["The details done", "A poster frame, reduced-motion support, a pause control and a check on phones."],
];

const STEPS: [string, string][] = [
  ["Brief", "You open a request and we talk it through there: what it shows, where it runs, when you need it."],
  ["First look", "A still frame of the direction, usually within a few days, before any motion."],
  ["Motion", "The piece running on your page or a preview, then a round or two of changes."],
  ["Handover", "The files, the usage and a short note on its props. It's yours, under the MIT licence."],
];

export default function CustomPage() {
  return (
    <section className="relative overflow-hidden">
      <GridLines />
      <div className="relative mx-auto max-w-content px-2 pt-6 pb-10 sm:px-3 sm:pt-8 sm:pb-14">
        <div className="label flex items-center justify-between gap-2 border-b border-line pb-2 text-ink-2">
          <span>Custom work</span>
          <span>By request</span>
        </div>
        <div className="grid grid-cols-1 gap-4 pt-4 lg:grid-cols-12 lg:gap-3">
          <div className="lg:col-span-7">
            <h1 className="heading text-title text-balance">Custom ASCII hero for your <span className="text-accent">brand</span></h1>
            <p className="mt-2 max-w-[56ch] text-lede text-ink-2">
              The library is free. When you want something no one else has, we can make a hero just for you.
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 lg:col-span-5 lg:pt-1">
            <p className="text-small text-ink-2">
              Requests go through a short form on GitHub. It&apos;s public, so leave out anything confidential; we&apos;ll reply there.
            </p>
            <a href={CUSTOM_URL} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "primary" })}>Request a custom hero ↗</a>
          </div>
        </div>

        <div className="mt-6">
          <SectionRail index="01" title="What you get" />
          <dl className="mt-3 grid grid-cols-1 overflow-hidden rounded-lg border border-line sm:grid-cols-2 lg:grid-cols-4">
            {GET.map(([k, v]) => (
              <div key={k} className="border-b border-line p-2 last:border-b-0 sm:[&:nth-child(odd)]:border-r lg:border-r lg:border-b-0 lg:last:border-r-0">
                <dt className="text-body text-ink">{k}</dt>
                <dd className="mt-1 text-small text-ink-2">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-6">
          <SectionRail index="02" title="Rough timeline" meta="Most take one to two weeks" />
          <ol className="mt-3 overflow-hidden rounded-lg border border-line">
            {STEPS.map(([k, v], i) => (
              <li key={k} className="grid grid-cols-1 gap-1 border-b border-line p-2 last:border-b-0 sm:grid-cols-12 sm:gap-3">
                <span className="text-body text-ink sm:col-span-3"><span className="nums text-ink-2">{String(i + 1).padStart(2, "0")}</span> {k}</span>
                <span className="text-small text-ink-2 sm:col-span-9">{v}</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 max-w-[70ch] text-small text-ink-2">
            Price depends on the piece and is agreed before any work starts.
          </p>
        </div>
      </div>
    </section>
  );
}
