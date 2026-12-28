// The install channels' names, URLs and commands, in one place: the shadcn registry (scripts/registry.ts),
// the Install tab on every detail page, llms.txt and the MCP server all read them from here.
// Pure and React-free, so plain Node (the build scripts) and the browser can both import it.
import { META } from "../ascii/meta.ts";
import { changed } from "./animation-prompt.ts";

export const SITE = "https://asciiui.site";
export const REGISTRY_URL = `${SITE}/r`;

/** The runtime files pieces share, as registry items: installed once, the first time a piece needs them. */
export const RUNTIME_ITEMS = {
  "core.ts": { name: "ascii-core", title: "AsciiUI engine", description: "The canvas engine every AsciiUI animation draws through, with no framework: glyph atlas, styles, palettes, presets, the loop, pauses and reduced motion (createStage)." },
  "ascii-stage.tsx": { name: "ascii-stage", title: "AsciiStage runtime", description: "AsciiStage, the React wrapper around the AsciiUI engine (core.ts). React only." },
  "media-field.ts": { name: "ascii-media", title: "AsciiUI media field", description: "Turns your own image or video into a field for AsciiStage, read in the browser and never uploaded." },
  "painted-field.ts": { name: "ascii-paint", title: "AsciiUI painted field", description: "Paints a whole scene with the browser's canvas brush and turns it into a field for AsciiStage: layers are painted once and kept, moving parts every frame." },
} as const;

const componentSlugs = new Set(META.map((m) => m.slug));

/** A component's registry name is its slug. A piece's is too, unless a component has that slug (Scramble reveal is both). */
export const registryName = (kind: "component" | "animation", slug: string) =>
  kind === "animation" && componentSlugs.has(slug) ? `${slug}-animation` : slug;

export const itemUrl = (name: string) => `${REGISTRY_URL}/${name}.json`;

/** Where each kind of file lands in the user's project, under their components folder (components.json). */
export const targets = {
  component: (slug: string) => `@components/ascii/${slug}.tsx`,
  piece: (slug: string) => `@components/ascii/pieces/${slug}.tsx`,
  runtime: (file: string) => `@components/ascii/runtime/${file}`,
};

export const PACKAGE_MANAGERS = [
  { id: "npm", run: "npx" },
  { id: "pnpm", run: "pnpm dlx" },
  { id: "yarn", run: "yarn dlx" },
  { id: "bun", run: "bunx --bun" },
] as const;
export type PackageManager = (typeof PACKAGE_MANAGERS)[number]["id"];

/** The shadcn command that installs an item, for one package manager. */
export const installCommand = (name: string, pm: PackageManager = "npm") =>
  `${PACKAGE_MANAGERS.find((p) => p.id === pm)!.run} shadcn@latest add ${itemUrl(name)}`;

/** Shown by the CLI after installing anything (and in llms-full.txt): how to point the art at a font. */
export const FONT_NOTE =
  'Set a monospace font for the art with a CSS variable, for example :root { --ascii-font: "JetBrains Mono", ui-monospace, monospace; } (load the font yourself). Without it the art uses the system monospace font.';

/** The channels that are live. llms.txt and the detail pages only mention a channel once it ships. */
export const CHANNELS = { registry: true, prompt: true, scriptTag: true, mcp: false };

/** The versioned script-tag build (public/v1). Never a breaking change under v1. */
export const SCRIPT_URL = `${SITE}/v1/asciiui.js`;
/** The props <ascii-piece> reads from attributes; every other prop goes in props='{…}' as JSON (and transparent and fill style the element). Kept in step with src/embed/asciiui.ts. */
export const SCRIPT_ATTRS = ["preset", "palette", "color", "speed", "cols", "glow", "paused", "src", "text"] as const;

/** JSON in a single-quoted attribute. */
const quoted = (v: unknown) => JSON.stringify(v).replace(/&/g, "&amp;").replace(/'/g, "&#39;");
const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/**
 * The HTML that places a piece on any website, with the settings that differ from the defaults (as the Usage tab does).
 * children: what goes inside, for pieces that wrap your content (JSX comments become HTML comments).
 */
export function scriptTag(slug: string, settings: Record<string, unknown> = {}, defaults: Record<string, unknown> = {}, children?: string) {
  const attrs: string[] = [], own: Record<string, unknown> = {};
  for (const [k, v] of changed(settings, defaults)) {
    if (k === "transparent" || k === "fill") { if (v) attrs.push(k); }
    else if (!(SCRIPT_ATTRS as readonly string[]).includes(k)) own[k] = v;
    else if (v === true) attrs.push(k);
    else if (typeof v === "string" || typeof v === "number") attrs.push(`${k}="${esc(String(v))}"`);
    else if (v !== false) attrs.push(`${k}='${quoted(v)}'`);
  }
  if (Object.keys(own).length) attrs.push(`props='${quoted(own)}'`);
  const open = `<ascii-piece name="${slug}"${attrs.map((a) => ` ${a}`).join("")}>`;
  const inner = children?.replace(/^\{\/\*\s*(.*?)\s*\*\/\}$/, "<!-- $1 -->");
  return `<script type="module" src="${SCRIPT_URL}"></script>\n${inner ? `${open}\n  ${inner}\n</ascii-piece>` : `${open}</ascii-piece>`}`;
}

/** The name a component goes by in <ascii-piece>: its slug, or <slug>-component where an animation already has that name under /v1/. */
export const componentScriptName = (slug: string, pieceSlugs: readonly string[]) => (pieceSlugs.includes(slug) ? `${slug}-component` : slug);

/**
 * A component's usage line (`<BarChart title="Visits" data={[{ label: "A", value: 1 }]} />`) read back into props:
 * strings, numbers, booleans and literal arrays and objects. Anything else (a function, a variable) is left out.
 */
export function usageProps(usage: string): Record<string, unknown> {
  const out: Record<string, unknown> = {}, src = usage.trim().replace(/^<\w+/, ""); // reading stops at the tag's own > on its own; a > inside a string is text
  let i = 0;
  while (i < src.length) {
    const m = /^\s*([A-Za-z_]\w*)/.exec(src.slice(i));
    if (!m) break;
    const name = m[1];
    i += m[0].length;
    if (src[i] !== "=") { out[name] = true; continue; }
    i++;
    if (src[i] === '"') { const end = src.indexOf('"', i + 1); out[name] = src.slice(i + 1, end); i = end + 1; continue; }
    if (src[i] !== "{") break;
    let depth = 0, j = i;
    for (; j < src.length; j++) {
      const c = src[j];
      if (c === '"') { j = src.indexOf('"', j + 1); if (j < 0) return out; continue; }
      if (c === "{" || c === "[") depth++;
      else if ((c === "}" || c === "]") && --depth === 0) break;
    }
    const expr = src.slice(i + 1, j).trim();
    i = j + 1;
    try { out[name] = JSON.parse(expr.replace(/([{,]\s*)([A-Za-z_]\w*|\d+)\s*:/g, '$1"$2":').replace(/,(\s*[\]}])/g, "$1")); } catch { /* not a literal: leave it out */ }
  }
  return out;
}
