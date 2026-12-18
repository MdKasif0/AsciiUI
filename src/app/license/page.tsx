import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GridLines, SectionRail } from "@/components/editorial/Editorial";
import { LICENSE_SENTENCE } from "@/lib/license";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Licence",
  description: "AsciiUI's code is MIT: free for personal and commercial use, no credit needed. What that means in plain English, and the licences of the fonts and libraries it ships with.",
  path: "/license/",
});

// The root LICENSE file, read at build time, so this page always shows the exact text.
const MIT = readFileSync(join(process.cwd(), "LICENSE"), "utf8").trim();

const CAN: [string, string][] = [
  ["Use it anywhere", "Personal sites, client work, products you sell, internal tools. No fee and no sign-up."],
  ["Change it", "Edit the code, restyle it, cut it down, mix it with your own."],
  ["Share it", "Pass the files on, in your own projects or as part of a template."],
  ["Skip the credit", "You don't need to mention AsciiUI on your site or in your app."],
];

const THIRD: { name: string; what: string; licence: string; href: string }[] = [
  { name: "JetBrains Mono", what: "The font the ASCII art and code are drawn in, on this site and in the script tag's optional font file.", licence: "SIL Open Font License 1.1", href: "https://github.com/JetBrains/JetBrainsMono/blob/master/OFL.txt" },
  { name: "Instrument Sans", what: "The font for this site's interface text. It is not part of anything you copy or install.", licence: "SIL Open Font License 1.1", href: "https://github.com/Instrument/instrument-sans/blob/main/OFL.txt" },
  { name: "VT323", what: "The font for this site's headings. It is not part of anything you copy or install.", licence: "SIL Open Font License 1.1", href: "https://github.com/google/fonts/blob/main/ofl/vt323/OFL.txt" },
  { name: "Preact", what: "Bundled into the script tag (asciiui.site/v1) so pieces run without React. Not part of the React files.", licence: "MIT", href: "https://github.com/preactjs/preact/blob/main/LICENSE" },
  { name: "MCP SDK and Zod", what: "Dependencies of the asciiui-mcp package, installed by npm when you run it.", licence: "MIT", href: "https://github.com/modelcontextprotocol/typescript-sdk/blob/main/LICENSE" },
];

export default function LicensePage() {
  return (
    <section className="relative overflow-hidden">
      <GridLines />
      <div className="relative mx-auto max-w-content px-2 pt-6 pb-10 sm:px-3 sm:pt-8 sm:pb-14">
        <div className="label flex items-center justify-between gap-2 border-b border-line pb-2 text-ink-2">
          <span>Licence</span>
          <span>MIT</span>
        </div>
        <div className="grid grid-cols-1 gap-4 pt-4 lg:grid-cols-12 lg:gap-3">
          <div className="lg:col-span-7">
            <h1 className="heading text-title text-balance">{LICENSE_SENTENCE.split(/(Free)/).map((part, i) => (part === "Free" ? <span key={i} className="text-accent">{part}</span> : part))}</h1>
            <p className="mt-2 max-w-[56ch] text-lede text-ink-2">
              Every component and animation on AsciiUI, and the engine they run on, is under the MIT licence. Copy it, install it, change it and ship it.
            </p>
          </div>
          <p className="text-small text-ink-2 lg:col-span-5 lg:pt-1">
            All the art is original to AsciiUI, and so are the demo images and video the pieces show by default.
          </p>
        </div>

        <div className="mt-6">
          <SectionRail index="01" title="What you can do" />
          <dl className="mt-3 grid grid-cols-1 overflow-hidden rounded-lg border border-line sm:grid-cols-2 lg:grid-cols-4">
            {CAN.map(([k, v]) => (
              <div key={k} className="border-b border-line p-2 last:border-b-0 sm:[&:nth-child(odd)]:border-r lg:border-r lg:border-b-0 lg:last:border-r-0">
                <dt className="text-body text-ink">{k}</dt>
                <dd className="mt-1 text-small text-ink-2">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-6">
          <SectionRail index="02" title="The one thing to keep" />
          <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
            <p className="text-body lg:col-span-5">
              The MIT licence asks that its notice stays with the code. Each file you get from AsciiUI has a two-line comment at the top that names it and its licence: leave that comment in the file and you are done. It never shows on your page.
            </p>
            <pre className="overflow-auto rounded-md border border-line bg-stage p-2 font-mono text-[12px] leading-[1.6] whitespace-pre text-ink [font-variant-ligatures:none] lg:col-span-7">
              {"// AsciiUI · Box card · https://asciiui.site/components/box-card\n// MIT licence. Free for personal and commercial use. No credit needed."}
            </pre>
          </div>
          <p className="mt-3 max-w-[70ch] text-small text-ink-2">
            The code comes as it is, with no warranty: if something breaks, AsciiUI isn&apos;t liable for it. This page explains the licence in plain words; the licence text below is what counts.
          </p>
        </div>

        <div className="mt-6">
          <SectionRail index="03" title="Other people's work in AsciiUI" meta={`${THIRD.length} licences`} />
          <ul className="mt-3 overflow-hidden rounded-lg border border-line">
            {THIRD.map((t) => (
              <li key={t.name} className="grid grid-cols-1 gap-1 border-b border-line p-2 last:border-b-0 sm:grid-cols-12 sm:gap-3">
                <span className="text-body text-ink sm:col-span-3">{t.name}</span>
                <span className="text-small text-ink-2 sm:col-span-6">{t.what}</span>
                <a href={t.href} target="_blank" rel="noopener noreferrer" className="text-small text-ink underline underline-offset-2 hover:no-underline sm:col-span-3">
                  {t.licence} ↗
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 max-w-[70ch] text-small text-ink-2">
            The Open Font License lets you use, embed and share the fonts freely, including in commercial work. You can&apos;t sell the font files on their own.
          </p>
        </div>

        <div className="mt-6">
          <SectionRail index="04" title="The licence text" />
          <pre tabIndex={0} className="mt-3 overflow-auto rounded-md border border-line bg-stage p-2 font-mono text-[12px] leading-[1.6] whitespace-pre-wrap text-ink [font-variant-ligatures:none] focus-visible:outline-offset-[-2px]">
            {MIT}
          </pre>
        </div>
      </div>
    </section>
  );
}
