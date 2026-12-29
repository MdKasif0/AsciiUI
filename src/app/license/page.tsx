import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Snippet } from "@/components/Snippet";
import { LiveAnimation } from "@/components/home/LiveAnimation";
import { Columns, PageBody, PageHead, PageSection, Rows, TextLink } from "@/components/page/Page";
import { readPieceMeta } from "@/lib/animation-meta";
import { licenseHeader } from "@/lib/license";
import { pageMeta, site } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "MIT licence: free for commercial use",
  description: "AsciiUI's code is MIT: free for personal and commercial use, no credit needed. What that means in plain English, and the licences of its fonts.",
  path: "/license/",
});

// The root LICENSE file, read at build time, so this page always shows the exact words. Its line breaks inside a paragraph go,
// so the text fits any width.
const MIT = readFileSync(join(process.cwd(), "LICENSE"), "utf8").trim().replace(/(\S)\n(?=\S)/g, "$1 ");

const CAN = [
  ["Use it", "Personal sites, client work, products you sell, internal tools. No fee and no sign-up."],
  ["Change it", "Edit the code, restyle it, cut it down, mix it with your own."],
  ["Share it", "Pass the files on, in your own projects or as part of a template."],
  ["Skip the credit", "You don't need to mention AsciiUI on your site or in your app."],
] as const;

const THIRD: { name: string; what: string; licence: string; href: string }[] = [
  { name: "JetBrains Mono", what: "The font the ASCII art and code are drawn in, on this site and in the script tag's optional font file.", licence: "SIL Open Font License 1.1", href: "https://github.com/JetBrains/JetBrainsMono/blob/master/OFL.txt" },
  { name: "Instrument Sans", what: "The font for this site's interface text. It is not part of anything you copy or install.", licence: "SIL Open Font License 1.1", href: "https://github.com/Instrument/instrument-sans/blob/main/OFL.txt" },
  { name: "Geist Pixel", what: "The font for this site's headings, in its Square style. It is not part of anything you copy or install.", licence: "SIL Open Font License 1.1", href: "https://github.com/vercel/geist-font/blob/main/LICENSE.txt" },
  { name: "VT323", what: "One of the typefaces Text to ASCII can draw with. It is not part of anything you copy or install.", licence: "SIL Open Font License 1.1", href: "https://github.com/google/fonts/blob/main/ofl/vt323/OFL.txt" },
  { name: "Preact", what: "Bundled into the script tag (asciiui.site/v1) so pieces run without React. Not part of the React files.", licence: "MIT", href: "https://github.com/preactjs/preact/blob/main/LICENSE" },
  { name: "Pyodide", what: "Python for the browser. It runs Video to ASCII, on that page only, and is not part of anything you copy or save.", licence: "MPL 2.0", href: "https://github.com/pyodide/pyodide/blob/main/LICENSE" },
  { name: "NumPy", what: "The Python library Video to ASCII does its sums with, on that page only.", licence: "BSD 3-Clause", href: "https://github.com/numpy/numpy/blob/main/LICENSE.txt" },
  { name: "MCP SDK and Zod", what: "Dependencies of the asciiui-mcp package, installed by npm when you run it.", licence: "MIT", href: "https://github.com/modelcontextprotocol/typescript-sdk/blob/main/LICENSE" },
];

export default function LicensePage() {
  const logo = readPieceMeta("logo-3d");
  return (
    <PageBody>
      <PageHead
        title={<>Free for <span className="text-accent">anything</span>.</>}
        lede="Every component, animation and template on AsciiUI, and the engine they run on, is under the MIT licence. Personal or commercial, with no credit needed."
      />
      {/* The three letters that make it so. */}
      <LiveAnimation
        slug="logo-3d" name={logo.name} use={logo.use}
        settings={{ text: "MIT", ariaLabel: "MIT", depth: 0.5, reflection: false }}
        poster={false} stage="h-full" controls="right-2 bottom-1 sm:right-3"
        className="relative mt-6 h-[260px] overflow-hidden rounded-xl border border-line sm:h-[440px] lg:mt-7 lg:h-[560px]"
      />

      <PageSection id="can" wide title="What you can do">
        <Columns items={CAN} />
      </PageSection>

      <PageSection id="keep" title={<>The <span className="text-accent">one</span> thing to keep</>} lede="MIT asks that its notice stays with the code.">
        <Snippet title="At the top of every file you get" text={licenseHeader("Box card", "https://asciiui.site/components/box-card").trimEnd()} />
        <p className="mt-3 max-w-[64ch] text-[17px] leading-[1.7] text-pretty text-ink">
          Leave these two lines in the file and you are done. They never show on your page.
        </p>
      </PageSection>

      <PageSection id="third" title="Other people's work" lede="The fonts and libraries AsciiUI ships with, and their licences. The Open Font License lets you use, embed and share the fonts, but not sell the font files on their own.">
        <Rows rows={THIRD.map((t) => [t.name, <>{t.what} <span className="mt-[4px] block"><TextLink href={t.href}>{t.licence} ↗</TextLink></span></>])} />
      </PageSection>

      <PageSection id="text" title="The licence itself" lede="This page explains it in plain words. This text is what counts.">
        <pre tabIndex={0} className="overflow-auto rounded-xl border border-line p-2 font-mono text-[13px] leading-[1.75] whitespace-pre-wrap text-ink focus-visible:outline-offset-[-2px] sm:p-4 sm:text-[14px]">{MIT}</pre>
        <p className="mt-3 max-w-[64ch] text-[15px] leading-[1.7] text-ink-2 sm:text-[16px]">
          In short, the last part says the code comes as it is, with no warranty: if something breaks, AsciiUI isn&apos;t liable for it. Questions? <TextLink href={`${site.github}/issues`}>Ask on GitHub</TextLink>.
        </p>
      </PageSection>
    </PageBody>
  );
}
