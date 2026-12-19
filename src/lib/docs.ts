// Build time only (plain Node: scripts/llms.ts, the check script). Reads every component and piece from its own source
// file, the same files the preview, the Copy prompt and the registry use, and writes it out as markdown: one page per
// item (/components/<slug>.md, /animations/<slug>.md), llms.txt and llms-full.txt. Nothing here is written by hand.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CATEGORIES, META } from "../ascii/meta.ts";
import { CHILDREN, usage as pieceUsage } from "./animation-prompt.ts";
import { pieceFiles } from "./animation-files.ts";
import { pieceSlugs, readPieceDefaults, readPieceMeta } from "./animation-meta.ts";
import { CHANNELS, FONT_NOTE, PACKAGE_MANAGERS, SCRIPT_ATTRS, SITE, componentScriptName, installCommand, itemUrl, registryName, scriptTag, usageProps } from "./install.ts";
import { TOOLS } from "./tools.ts";

export type Prop = { name: string; type: string; optional: boolean; doc?: string; default?: string };

export type ItemDoc = {
  kind: "component" | "animation";
  slug: string; name: string; description: string; tags: readonly string[];
  /** Components: the category. Animations: one of the four jobs. */
  job: string;
  /** One line on what it is for. */
  use: string;
  registry: string; page: string; md: string; preview?: string; aspect?: string;
  /** The default export's name. */
  component: string;
  /** Where the files land under the components folder, runtime first. */
  files: string[];
  usage: string; props: Prop[];
  /** Props it takes on top of its own: the shared animation props, or a <button>'s attributes. */
  inherits?: "PieceProps" | "button";
  notes: string[];
};

const root = process.cwd();
const read = (...p: string[]) => readFileSync(join(root, ...p), "utf8");

/** Splits at depth 0 on any of `seps`, skipping strings, comments and brackets. */
function split(text: string, seps: string): string[] {
  const out: string[] = [];
  let depth = 0, cur = "", i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === "/" && text[i + 1] === "*") { const end = text.indexOf("*/", i + 2) + 2; cur += text.slice(i, end); i = end; continue; }
    if (c === "/" && text[i + 1] === "/") { const end = text.indexOf("\n", i); i = end < 0 ? text.length : end; continue; }
    if (c === '"' || c === "'" || c === "`") { let j = i + 1; while (j < text.length && text[j] !== c) j += text[j] === "\\" ? 2 : 1; cur += text.slice(i, j + 1); i = j + 1; continue; }
    if ("{([<".includes(c)) depth++;
    else if ("})]".includes(c) || (c === ">" && text[i - 1] !== "=")) depth--;
    if (depth === 0 && seps.includes(c)) { if (cur.trim()) out.push(cur.trim()); cur = ""; i++; continue; }
    cur += c; i++;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** The body of `export type <Name> = … { … };` and what comes before the brace (`PieceProps & `). */
function typeBody(source: string, name: string) {
  const m = new RegExp(`export type ${name} = ([^{]*)\\{`).exec(source);
  if (!m) return undefined;
  let depth = 1, i = m.index + m[0].length;
  const start = i;
  for (; i < source.length && depth; i++) { if (source[i] === "{") depth++; else if (source[i] === "}") depth--; }
  return { prefix: m[1], body: source.slice(start, i - 1) };
}

/** The props of a type, with their doc comments, from the source. */
export function readProps(source: string, name: string): { props: Prop[]; prefix: string } {
  const t = typeBody(source, name);
  if (!t) return { props: [], prefix: "" };
  const props: Prop[] = [];
  let doc: string | undefined;
  for (const line of t.body.split("\n")) {
    const comment = /\/\*\*\s*([\s\S]*?)\s*\*\//.exec(line);
    const rest = line.replace(/\/\*\*[\s\S]*?\*\//, "").trim();
    if (comment && !rest) { doc = comment[1]; continue; }
    for (const member of split(rest, ";")) {
      const m = /^(\w+)(\?)?:\s*([\s\S]+)$/.exec(member);
      if (m) props.push({ name: m[1], optional: !!m[2], type: m[3].trim(), doc });
    }
    if (rest) doc = undefined;
  }
  return { props, prefix: t.prefix };
}

/** Defaults written in a component's signature: `function X({ title = "Field notes", cols = 42 }: XProps)`. */
function signatureDefaults(source: string): Record<string, string> {
  const m = /export default function \w+\(\{([\s\S]*?)\}\s*:\s*\w+\)/.exec(source);
  const out: Record<string, string> = {};
  for (const part of m ? split(m[1], ",") : []) {
    const d = /^(\w+)\s*=\s*([\s\S]+)$/.exec(part);
    if (d) out[d[1]] = d[2].trim();
  }
  return out;
}

const firstSentence = (s: string) => /^.*?[.!?](?=\s|$)/.exec(s)?.[0] ?? s;
const json = (v: unknown) => JSON.stringify(v);

export function componentDoc(slug: string): ItemDoc {
  const m = META.find((x) => x.slug === slug);
  if (!m) throw new Error(`No component ${slug}`);
  const source = read("src", "ascii", `${slug}.tsx`);
  const component = /export default function (\w+)/.exec(source)![1];
  const { props, prefix } = readProps(source, `${component}Props`);
  const defaults = signatureDefaults(source);
  const name = registryName("component", slug);
  return {
    kind: "component", slug, name: m.name, description: m.description, tags: m.tags,
    job: CATEGORIES[m.category], use: firstSentence(m.description),
    registry: itemUrl(name), page: `${SITE}/components/${slug}/`, md: `${SITE}/components/${slug}.md`,
    component, files: [`ascii/${slug}.tsx`],
    usage: `import ${component} from "@/components/ascii/${slug}";\n\n${m.usage}`,
    props: props.map((p) => ({ ...p, default: defaults[p.name] })),
    inherits: prefix.includes("ButtonHTMLAttributes") ? "button" : undefined,
    notes: [
      ...(m.animated ? ["Animated: it also takes speed and paused, and holds still when the visitor asks for reduced motion."] : []),
      FONT_NOTE,
    ],
  };
}

export function pieceDoc(slug: string): ItemDoc {
  const meta = readPieceMeta(slug), defaults = readPieceDefaults(slug), { files, component } = pieceFiles(slug);
  const source = read("src", "animations", "pieces", `${slug}.tsx`);
  const { props, prefix } = readProps(source, `${component}Props`);
  const name = registryName("animation", slug);
  const media = typeof defaults.src === "string" && defaults.src.startsWith("/media/") ? defaults.src : undefined;
  return {
    kind: "animation", slug, name: meta.name, description: meta.description, tags: meta.tags,
    job: meta.job, use: meta.use,
    registry: itemUrl(name), page: `${SITE}/animations/${slug}/`, md: `${SITE}/animations/${slug}.md`,
    preview: `${SITE}/posters/${slug}.webp`, aspect: meta.aspect,
    component, files: files.map((f) => f.path),
    usage: pieceUsage({ slug, component, settings: {}, defaults: { ...defaults, preset: meta.defaultPreset }, children: CHILDREN[slug] }),
    props: props.map((p) => ({ ...p, default: p.name in defaults ? json(defaults[p.name]) : undefined })),
    inherits: prefix.includes("PieceProps") ? "PieceProps" : undefined,
    notes: [
      ...(prefix.includes("PieceProps") ? [`Default preset: "${meta.defaultPreset}". It keeps a ${meta.aspect} aspect ratio unless className sizes it.`] : []),
      ...(media ? [`It shows ${media} by default, AsciiUI's demo file: download ${SITE}${media} to public${media}, or pass src for your own file (read in the browser, never uploaded).`] : []),
      "It pauses off screen and in hidden tabs, and shows a still frame with a Play button when the visitor asks for reduced motion.",
      FONT_NOTE,
    ],
  };
}

/** The shared props every canvas piece takes, from the runtime's PieceProps. */
export function sharedPieceProps(): Prop[] {
  const src = read("src", "animations", "runtime", "core.ts");
  const keys = (start: string, re: RegExp) => { const body = src.slice(src.indexOf(start), src.indexOf("\n}", src.indexOf(start))); return [...body.matchAll(re)].map((m) => `"${m[1]}"`).join(" | "); };
  // Name the presets, palettes and styles, so the table reads without the runtime open.
  const names: Record<string, string> = {
    PresetName: keys("export const PRESETS", /^  (\w+): \{ name:/gm),
    PaletteName: keys("export const PALETTES", /^  (\w+): \[/gm),
    StyleName: /export type StyleName = ([^;]+);/.exec(src)![1],
  };
  const expand = (t: string) => t.replace(/\bPaletteSpec\b/, /^export type PaletteSpec = (.+);$/m.exec(src)![1]).replace(/\bStyleSpec\b/, /^export type StyleSpec = (.+);$/m.exec(src)![1])
    .replace(/\b(PresetName|PaletteName|StyleName)\b/g, (n) => names[n]);
  return readProps(src, "PieceProps").props.map((p) => ({ ...p, type: expand(p.type) }));
}

export const allDocs = (): ItemDoc[] => [...META.map((m) => componentDoc(m.slug)), ...pieceSlugs().map(pieceDoc)];

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n\s*/g, " ");
function propTable(props: Prop[]) {
  return ["| Prop | Type | Default | Description |", "| --- | --- | --- | --- |",
    ...props.map((p) => `| ${p.name}${p.optional ? "" : " (required)"} | \`${cell(p.type)}\` | ${p.default ? `\`${cell(p.default)}\`` : ""} | ${cell(p.doc ?? "")} |`)].join("\n");
}

/** One item as markdown: the .md page, and its section of llms-full.txt (with `level` 2). */
export function markdown(d: ItemDoc, level = 1): string {
  const h = (n: number) => "#".repeat(level + n - 1);
  const fence = (lang: string, text: string) => "```" + lang + "\n" + text + "\n```";
  const install = [
    `${h(2)} Install`,
    "",
    "With the shadcn CLI, into your components folder (run `npx shadcn@latest init` first if the project has no components.json):",
    "",
    fence("bash", PACKAGE_MANAGERS.map((p) => installCommand(registryName(d.kind, d.slug), p.id)).join("\n")),
    ...(d.kind === "component" && CHANNELS.scriptTag
      ? ["", `On any website (Webflow, Framer, WordPress, plain HTML), with no build step (guides: ${SITE}/install/). Props go in props as JSON; color, text, speed and paused can be attributes:`, "",
        fence("html", scriptTag(componentScriptName(d.slug, pieceSlugs()), usageProps(META.find((m) => m.slug === d.slug)!.usage)))] : []),
    ...(d.kind === "animation" && CHANNELS.scriptTag
      ? ["", `On any website (Webflow, Framer, WordPress, plain HTML), with no build step (guides: ${SITE}/install/):`, "", fence("html", scriptTag(d.slug, {}, {}, CHILDREN[d.slug])), "",
        `Settings go in attributes: ${SCRIPT_ATTRS.join(", ")}, plus transparent (no black behind it) and fill (fill a box you size). Any other prop goes in props as JSON, for example props='{"${d.props.find((p) => !(SCRIPT_ATTRS as readonly string[]).includes(p.name))?.name ?? "caption"}": …}'.`] : []),
    "",
    `Or open ${d.page} and use Copy prompt: paste it into your AI coding tool and it adds the same file${d.files.length > 1 ? "s" : ""}.`,
  ];
  return [
    `${h(1)} ${d.name}`,
    "",
    `> ${d.description}`,
    "",
    `- Kind: ${d.kind}`,
    `- ${d.kind === "animation" ? "Job" : "Category"}: ${d.job}`,
    `- Use: ${d.use}`,
    `- Tags: ${d.tags.join(", ")}`,
    ...(d.aspect ? [`- Aspect: ${d.aspect}`] : []),
    `- Page: ${d.page}`,
    ...(d.preview ? [`- Preview: ${d.preview}`] : []),
    `- Registry item: ${d.registry}`,
    `- Files: ${d.files.join(", ")} (under your components folder)`,
    `- Export: default, ${d.component}`,
    "",
    ...install,
    "",
    `${h(2)} Usage`,
    "",
    fence("tsx", d.usage),
    "",
    `${h(2)} Props`,
    "",
    propTable(d.props),
    ...(d.inherits === "PieceProps" ? ["", `It also takes the shared animation props: ${sharedPieceProps().map((p) => p.name).join(", ")} (see ${SITE}/llms-full.txt#shared-animation-props).`] : []),
    ...(d.inherits === "button" ? ["", "It also takes the usual <button> attributes (onClick, type, disabled, aria-*)."] : []),
    "",
    `${h(2)} Notes`,
    "",
    ...d.notes.map((n) => `- ${n}`),
    "",
  ].join("\n");
}

const INTRO = [
  "# AsciiUI",
  "",
  "> AsciiUI (asciiui.site) is a free library of original ASCII art UI components and canvas animations for websites. Each item is one self-contained React file (no other dependencies); every animation also shares one runtime file, AsciiStage, installed once. Code is MIT.",
  "",
  "Components are text: loaders, buttons, cards, dividers and empty states drawn in characters. Animations are canvas scenes for four jobs: hero backgrounds, brand and content, transitions and loaders, interaction and states.",
  "",
];

function installSection() {
  const ways = [
    `shadcn registry, for React projects (Next.js, Vite, Remix) with a components.json: \`npx shadcn@latest add ${itemUrl("<name>")}\` (or pnpm dlx, yarn dlx, bunx --bun). An animation brings its runtime with it the first time. Each line below gives the exact command.`,
    ...(CHANNELS.scriptTag ? [`Script tag, for any website with no build step (Webflow, Framer, WordPress, plain HTML): \`${scriptTag("<slug>").replace(/\n/g, " ")}\`. Animations by slug; components too, with props as JSON (a component whose slug an animation has is <slug>-component). Guides: ${SITE}/install/`] : []),
    "Copy prompt: every page has a Copy prompt button. Paste it into an AI coding tool and it adds the exact file to the project.",
    ...(CHANNELS.mcp ? [`MCP server, so your AI coding tool can search, read and install pieces itself: \`npx -y asciiui-mcp\`. Setup: ${SITE}/mcp/`] : []),
  ];
  return ["## Install", "", ...ways.map((w, i) => `${i + 1}. ${w}`), "",
    `Every page is also markdown: add .md to its address, as in ${SITE}/components/box-card.md. ${SITE}/llms-full.txt has every item with its usage and props.`, ""];
}

const line = (d: ItemDoc) => `- [${d.name}](${d.md}): ${d.job}. ${d.use.replace(/\.?$/, ".")} Install: \`${installCommand(registryName(d.kind, d.slug))}\``;

export function llmsTxt(docs = allDocs()): string {
  return [
    ...INTRO,
    ...installSection(),
    "## Components",
    "",
    ...docs.filter((d) => d.kind === "component").map(line),
    "",
    "## Animations",
    "",
    ...docs.filter((d) => d.kind === "animation").map(line),
    "",
    "## Tools",
    "",
    "Free pages that run in the browser. Nothing a visitor types or drops is uploaded.",
    "",
    ...TOOLS.map((t) => `- [${t.name}](${SITE}/tools/${t.slug}/): ${t.description}`),
    "",
  ].join("\n");
}

export function llmsFull(docs = allDocs()): string {
  return [
    ...INTRO,
    ...installSection(),
    "## Shared animation props",
    "",
    "Every canvas animation takes these on top of its own props (Text effects is drawn in the DOM and takes only its own).",
    "",
    propTable(sharedPieceProps()),
    "",
    ...docs.map((d) => markdown(d, 2)),
  ].join("\n");
}
