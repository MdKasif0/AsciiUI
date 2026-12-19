import type { Metadata } from "next";
import { InstallWays, type Way } from "@/components/page/InstallWays";
import { PageBody, PageButton, PageHead, PageSection, Rows, TextLink } from "@/components/page/Page";
import { Snippet } from "@/components/Snippet";
import { pieceFiles } from "@/lib/animation-files";
import { readPieceDefaults, readPieceMeta } from "@/lib/animation-meta";
import { buildAnimationPrompt, CHILDREN } from "@/lib/animation-prompt";
import { installCommand, PACKAGE_MANAGERS, registryName, SCRIPT_URL, SITE, scriptTag } from "@/lib/install";
import { pageMeta, site } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Install: prompt, shadcn or script tag",
  description: "Three ways to put AsciiUI on your site: a prompt for your AI coding tool, the shadcn command for React, or one script tag for Webflow, Framer, WordPress and plain HTML.",
  path: "/install/",
});

/** The animation the three ways install, and its one changed setting (no labels): each way gives exactly what is on screen. */
const PIECE = "ringed-planet";
const SETTINGS = { callouts: false };

const ATTRIBUTES = [
  ["name", "Which piece: the last part of its address, as in medusa for /animations/medusa/. Required."],
  ["preset", "The look: signal, mono, oldMonitor, amber, digitalRain, printedPage, halftone, trueColour, brickMosaic or specimen."],
  ["palette", 'A palette name (source, mono, amber, phosphor, ice, bloom) or colour stops as JSON: palette=\'["#3B6CFF","#9EE7FF"]\'.'],
  ["color", "One brand colour for every glyph, as #RRGGBB."],
  ["speed", "1 is normal, 0.5 half speed."],
  ["cols", "Cells across, or auto (the default) to fit the width."],
  ["glow", "0 to 2: the soft light around bright glyphs."],
  ["paused", "Starts still, at the piece's poster frame."],
  ["src", "Your own image or video, for pieces that show one. It is read in the browser and never uploaded."],
  ["text", "The words, for pieces that draw text (3D logo, Wordmark assemble, Text effects)."],
  ["transparent", "No black behind the piece, so your page shows through."],
  ["fill", "Fill the box you give the element (a height in CSS, or the embed's size) instead of keeping the piece's own shape."],
  ["props", "Any other setting the piece has, as JSON: props='{\"tentacles\":16}'. Each piece's settings are on its page, under Usage."],
] as const;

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

const KNOW = [
  ["It rests when unseen", "Every piece pauses off screen and in hidden tabs, and shows a still frame with a Play button when the visitor asks for reduced motion."],
  ["It loads what it needs", <>The <a key="s" href={SCRIPT_URL} className="text-ink underline decoration-ink-2 underline-offset-[3px] hover:decoration-ink">script</a> is a small loader. It fetches nothing more until a piece appears, then the engine and that piece only.</>],
  ["It updates in place", "Change an attribute from your own script and the piece follows."],
  ["It won't break your page", "The address is versioned. Nothing under /v1/ will change in a way that breaks your page."],
  ["It doesn't track anyone", "No cookies and no tracking. If your site sets a Content Security Policy, allow scripts and fonts from asciiui.site."],
] as const;

export default function InstallPage() {
  const meta = readPieceMeta(PIECE), files = pieceFiles(PIECE);
  const ways: Way[] = [
    {
      id: "prompt", name: "Prompt", who: "For AI coding tools", copy: "Copy prompt", event: "copy_prompt",
      hint: "Paste it into your AI coding tool. It carries the full source, so the files arrive exactly as they are here.",
      text: buildAnimationPrompt({ slug: PIECE, name: meta.name, job: meta.job, ...files, settings: SETTINGS, defaults: { ...readPieceDefaults(PIECE), preset: meta.defaultPreset } }),
    },
    {
      id: "shadcn", name: "shadcn", who: "For React projects", copy: "Copy command", event: "copy_install",
      hint: "Run it in your project. The files land in your components folder, yours to change.",
      text: installCommand(registryName("animation", PIECE)),
      variants: PACKAGE_MANAGERS.map((p) => ({ id: p.id, text: installCommand(registryName("animation", PIECE), p.id) })),
      after: `import RingedPlanet from "@/components/ascii/pieces/${PIECE}";\n\n<RingedPlanet callouts={false} />`,
    },
    {
      id: "script", name: "Script tag", who: "For any other website", copy: "Copy HTML", event: "copy_html",
      hint: "Paste it into your page where the art goes. No React and no build step.",
      text: scriptTag(PIECE, SETTINGS),
    },
  ];
  return (
    <PageBody>
      <PageHead
        page="Install"
        title={<>Three ways <span className="text-accent">in</span>.</>}
        lede="Use a prompt, a command or a script tag. All three carry the same source files, so you get what you see here."
      >
        <PageButton href="/animations/" quiet>Pick a Piece</PageButton>
      </PageHead>

      <div className="mt-5 lg:mt-7"><InstallWays ways={ways} piece={{ slug: PIECE, name: meta.name, use: meta.use }} settings={SETTINGS} /></div>
      <p className="mt-2 max-w-[70ch] text-[15px] leading-[1.7] text-ink-2">
        Every component and animation page has these same choices. On an animation, your settings are already filled in.
      </p>

      <PageSection id="builders" wide title={<>On your site <span className="text-accent">builder</span></>} lede="The script tag, step by step.">
        <div className="grid border-y border-line max-lg:divide-y max-lg:divide-line lg:grid-cols-3 lg:divide-x lg:divide-line">
          {GUIDES.map((g) => (
            <article key={g.id} aria-labelledby={g.id} className="flex min-w-0 flex-col gap-3 py-4 lg:px-3 lg:first:pl-0 lg:last:pr-0">
              <h3 id={g.id} className="heading scroll-mt-12 text-[clamp(30px,2.9vw,40px)] leading-[1]">{g.name}</h3>
              <ol className="flex flex-col gap-[12px]">
                {g.steps.map((s, k) => (
                  <li key={k} className="grid grid-cols-[16px_1fr] gap-1 text-[15px] leading-[1.65] text-ink">
                    <span aria-hidden="true" className="font-mono text-[14px] leading-[1.75] text-accent">{k + 1}</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
              <Snippet wrap className="mt-auto" title={`${g.name} snippet`} text={g.snippet} />
              <p className="text-[14px] leading-[1.65] text-ink-2 lg:min-h-[96px]">{g.note}</p>
            </article>
          ))}
        </div>
      </PageSection>

      <PageSection id="attributes" title="Settings" lede={<>Attributes for the <code className="font-mono text-[0.9em] text-ink">&lt;ascii-piece&gt;</code> tag. Only the name is required.</>}>
        <Rows rows={ATTRIBUTES} mono />
      </PageSection>

      <PageSection id="content" title="Your content inside" lede="Pieces that wrap your content take it between the tags: a headline and buttons over Fluid hero, a link under Signal lost. It stays your HTML, styled by your page.">
        <Snippet title="Fluid hero with a headline" text={scriptTag("fluid-hero", {}, {}, CHILDREN["fluid-hero"]).replace("<!-- your headline, text and buttons -->", "<h1>Ship the thing people remember.</h1>\n  <a href=\"/start\">Get started</a>")} />
      </PageSection>

      <PageSection id="font" title="The glyph font" lede={<>Optional. Pieces draw with the font in your page&apos;s <code className="font-mono text-[0.9em] whitespace-nowrap text-ink">--ascii-font</code>, or the system monospace font without it. For the look on this site, load JetBrains Mono (OFL licence) from AsciiUI or your own server.</>}>
        <Snippet title="In your page's head" text={FONT} />
      </PageSection>

      <PageSection id="know" title="Good to know" lede={<>Something not working? <TextLink href={`${site.github}/issues`}>Open an issue</TextLink> on GitHub.</>}>
        <Rows rows={KNOW} />
      </PageSection>
    </PageBody>
  );
}
