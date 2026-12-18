import type { Metadata } from "next";
import Link from "next/link";
import { GridLines, SectionRail } from "@/components/editorial/Editorial";
import { Snippet } from "@/components/Snippet";
import { CHILDREN } from "@/lib/animation-prompt";
import { SCRIPT_URL, SITE, scriptTag } from "@/lib/install";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Script tag for any website",
  description: "Put an AsciiUI animation on Webflow, Framer, WordPress or plain HTML with one script tag: no build step, no React.",
  path: "/install/",
});

const ATTRIBUTES: [string, string][] = [
  ["name", "Which piece: the last part of its address, as in medusa for /animations/medusa/. Required."],
  ["preset", "The look: signal, mono, oldMonitor, amber, digitalRain, printedPage, halftone, trueColour, brickMosaic or specimen."],
  ["palette", 'A palette name (source, mono, amber, phosphor, ice, bloom) or colour stops as JSON: palette=\'["#3B6CFF","#9EE7FF"]\'.'],
  ["color", "One brand colour for every glyph, as #RRGGBB."],
  ["speed", "1 is normal, 0.5 half speed."],
  ["cols", "Cells across, or auto (the default) to fit the width."],
  ["glow", "0 to 2: the soft light around bright glyphs."],
  ["paused", "Starts still, at the piece's poster frame."],
  ["src", "Your own image or video, for pieces that show one. It is read in the browser and never uploaded."],
  ["text", "The words, for pieces that draw text (Logo 3D, Wordmark assemble, Text effects)."],
  ["transparent", "No black behind the piece, so your page shows through."],
  ["fill", "Fill the box you give the element (a height in CSS, or the embed's size) instead of keeping the piece's own shape."],
  ["props", "Any other setting the piece has, as JSON: props='{\"tentacles\":16}'. Each piece's settings are on its page, under Usage."],
];

const HTML = `<!doctype html>
<html lang="en">
  <body style="margin:0;background:#000">
    ${scriptTag("medusa", { preset: "amber" }, {}).replace("\n", "\n    ")}
  </body>
</html>`;

const FONT = `<style>
  @font-face {
    font-family: "JetBrains Mono";
    src: url("${SITE}/v1/fonts/JetBrainsMono-Variable.woff2") format("woff2");
    font-weight: 100 800;
    font-display: swap;
  }
  :root { --ascii-font: "JetBrains Mono", ui-monospace, monospace; }
</style>`;

const GUIDES: { id: string; name: string; steps: string[]; snippet: string; note: string }[] = [
  {
    id: "webflow", name: "Webflow",
    steps: [
      "In the Designer, open the Add panel and drag a Code Embed element where the piece goes.",
      "Paste the snippet and save. Give the embed's parent a width; the piece keeps its own shape inside it.",
      "Publish, or open the preview: Webflow runs embedded scripts on the published site, not on the Designer canvas.",
    ],
    snippet: scriptTag("orbit-loader"),
    note: "On several pages? Put the script line once in Site settings, Custom code, Footer, and use only the <ascii-piece> line in each embed.",
  },
  {
    id: "framer", name: "Framer",
    steps: [
      "Insert an Embed component on the canvas, and set it to HTML.",
      "Paste the snippet. It uses fill, so the piece takes the Embed's size: set the width and height in the properties panel.",
      "Preview or publish to see it move.",
    ],
    snippet: scriptTag("starfield", { fill: true }),
    note: "For a full-screen hero, set the Embed to fill its stack, and add transparent if the section has its own background.",
  },
  {
    id: "wordpress", name: "WordPress",
    steps: [
      "In the block editor, add a Custom HTML block where the piece goes.",
      "Paste the snippet, then switch the block to Preview to check it.",
      "Update the page. In the classic editor, paste it in the Text tab instead.",
    ],
    snippet: scriptTag("ripple-field"),
    note: "Only users who can post unfiltered HTML (administrators, and editors on a single site) can save a script. On WordPress.com, that needs a plan that allows custom code.",
  },
];

export default function InstallPage() {
  return (
    <section className="relative overflow-hidden">
      <GridLines />
      <div className="relative mx-auto max-w-content px-2 pt-6 pb-10 sm:px-3 sm:pt-8 sm:pb-14">
        <div className="label flex items-center justify-between gap-2 border-b border-line pb-2 text-ink-2">
          <span>Install</span>
          <span>Script tag · v1</span>
        </div>
        <div className="grid grid-cols-1 gap-4 pt-4 lg:grid-cols-12 lg:gap-3">
          <div className="lg:col-span-7">
            <h1 className="heading text-title text-balance">Any website, one <span className="text-accent">script tag</span>.</h1>
            <p className="mt-2 max-w-[56ch] text-lede text-ink-2">
              For sites with no React and no build step. The tag runs the same piece files as the site&apos;s previews and the shadcn registry, so it looks the same everywhere.
            </p>
          </div>
          <p className="text-small text-ink-2 lg:col-span-5 lg:pt-1">
            On a React project, use the Install tab on a piece&apos;s page instead: the files go into your components folder. Every piece&apos;s HTML tab gives this tag with your settings.
          </p>
        </div>

        <div className="mt-6">
          <SectionRail index="01" title="The tag" meta="Plain HTML" />
          <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Snippet title="index.html" text={HTML} />
              <p className="mt-2 text-small text-ink-2">
                The script is a small loader. It fetches nothing more until a piece appears, then the engine and that piece only: <code className="font-mono text-[12px] text-ink">{SCRIPT_URL}</code>
              </p>
            </div>
            <dl className="overflow-hidden rounded-lg border border-line lg:col-span-5">
              {ATTRIBUTES.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[96px_1fr] gap-2 border-b border-line px-2 py-1 last:border-b-0">
                  <dt className="font-mono text-[12px] leading-[1.6] text-ink">{k}</dt>
                  <dd className="text-small text-ink-2">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {GUIDES.map((g, i) => (
          <div key={g.id} className="mt-6">
            <SectionRail index={String(i + 2).padStart(2, "0")} id={g.id} title={g.name} meta={`${g.steps.length} steps`} />
            <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
              <ol className="flex flex-col gap-1 lg:col-span-5">
                {g.steps.map((s, k) => (
                  <li key={k} className="grid grid-cols-[24px_1fr] gap-1 text-body">
                    <span aria-hidden="true" className="label nums pt-[3px] text-ink-2">{k + 1}</span>
                    <span>{s}</span>
                  </li>
                ))}
                <li className="mt-1 list-none text-small text-ink-2">{g.note}</li>
              </ol>
              <Snippet className="lg:col-span-7" title={`${g.name} snippet`} text={g.snippet} />
            </div>
          </div>
        ))}

        <div className="mt-6">
          <SectionRail index="05" title="Your content inside" meta="Fluid hero, Signal lost" />
          <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
            <p className="text-body lg:col-span-5">
              Pieces that wrap your content take it between the tags: a headline and buttons over Fluid hero, a link under Signal lost. It stays your HTML, styled by your page.
            </p>
            <Snippet className="lg:col-span-7" title="Fluid hero with a headline" text={scriptTag("fluid-hero", {}, {}, CHILDREN["fluid-hero"]).replace("<!-- your headline, text and buttons -->", "<h1>Ship the thing people remember.</h1>\n  <a href=\"/start\">Get started</a>")} />
          </div>
        </div>

        <div className="mt-6">
          <SectionRail index="06" title="The glyph font" meta="Optional" />
          <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
            <p className="text-body lg:col-span-5">
              Pieces draw with the font in your page&apos;s <code className="font-mono text-[13px]">--ascii-font</code>, or the system monospace font without it. For the look on this site, load JetBrains Mono (OFL licence) from AsciiUI, or from your own server.
            </p>
            <Snippet className="lg:col-span-7" title="In your page's head" text={FONT} />
          </div>
        </div>

        <div className="mt-6">
          <SectionRail index="07" title="Good to know" />
          <ul className="mt-3 grid grid-cols-1 gap-2 text-small text-ink-2 sm:grid-cols-2 lg:grid-cols-4">
            <li>Every piece pauses off screen and in hidden tabs, and shows a still frame with a Play button when the visitor asks for reduced motion.</li>
            <li>Change an attribute from your own script and the piece updates in place.</li>
            <li>The address is versioned. Nothing under /v1/ will change in a way that breaks your page.</li>
            <li>No cookies and no tracking. If your site sets a Content Security Policy, allow scripts and fonts from asciiui.site.</li>
          </ul>
          <p className="mt-3 text-small text-ink-2">
            Want your AI coding tool to do it? <Link href="/animations/" className="text-ink underline underline-offset-2">Pick a piece</Link> and use Copy prompt: it says to use this tag when your project is not React.
          </p>
        </div>
      </div>
    </section>
  );
}
