// pnpm check:prompts — every copied prompt must contain its component file byte for byte.
// Runs under plain Node (type stripping), using the same buildPrompt the site uses.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CATEGORIES, META } from "../src/ascii/meta.ts";
import { buildPrompt, sourcePath } from "../src/lib/build-prompt.ts";
import { CONTROLS } from "../src/animations/controls.ts";
import { pieceFiles } from "../src/lib/animation-files.ts";
import { pieceSlugs } from "../src/lib/animation-meta.ts";
import { buildAnimationPrompt, parseUsage, usage } from "../src/lib/animation-prompt.ts";
import { ANIMATION_PAGES, COMPONENT_PAGES } from "../src/lib/categories.ts";
import { MOVED } from "../src/lib/moved.ts";
import { TEMPLATES } from "../src/lib/templates.ts";
import { TOOLS } from "../src/lib/tools.ts";
import { FONTS } from "../src/tools/fonts.ts";
import { templateFiles } from "../src/lib/template-files.ts";
import { buildTemplatePrompt, templateUsage } from "../src/lib/template-prompt.ts";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { headerFiles, headerProblems } from "./license-headers.ts";

const NOT_COMPONENTS = new Set(["registry.ts", "meta.ts"]);
const failures: string[] = [];

for (const meta of META) {
  const bytes = readFileSync(sourcePath(meta.slug));
  const prompt = Buffer.from(buildPrompt(meta), "utf8");
  const at = prompt.indexOf(bytes);
  if (at < 0) {
    failures.push(`${meta.slug}: prompt does not contain src/ascii/${meta.slug}.tsx byte for byte`);
    continue;
  }
  const open = Buffer.from("<source>\n");
  if (!prompt.subarray(at - open.length, at).equals(open)) failures.push(`${meta.slug}: source is not right after <source>`);
  if (!prompt.includes(`Create ${meta.slug}.tsx`) || !prompt.includes(`Use it like this: ${meta.usage}`)) {
    failures.push(`${meta.slug}: template fields missing`);
  }
  console.log(`ok  ${meta.slug.padEnd(20)} ${String(bytes.length).padStart(6)} bytes`);
}

// Every component file has a library entry, and no two entries share a slug.
const files = readdirSync(join(process.cwd(), "src", "ascii")).filter((f) => f.endsWith(".tsx") || (f.endsWith(".ts") && !NOT_COMPONENTS.has(f)));
const slugs = new Set(META.map((m) => m.slug));
for (const f of files) if (!slugs.has(f.replace(/\.tsx?$/, ""))) failures.push(`${f}: not listed in src/ascii/meta.ts`);
if (slugs.size !== META.length) failures.push("duplicate slugs in src/ascii/meta.ts");
// The category pages share their folders with components and pieces, so none may take the address of one.
for (const [folder, pages, taken] of [["components", COMPONENT_PAGES, [...slugs, ...Object.keys(MOVED)]], ["animations", ANIMATION_PAGES, pieceSlugs()]] as const)
  for (const { slug } of Object.values(pages)) if (taken.includes(slug)) failures.push(`src/lib/categories.ts: /${folder}/${slug}/ is already a page of its own`);

// Animated pieces: every file each prompt carries is in it byte for byte, right after its <file> tag,
// and the usage carries the panel's settings: a value for every control, read back out, matches.
const SHARED = { preset: "amber", palette: "ice", color: "#FF0000", speed: 1.5, asciiStyle: "braille", glyphFont: "Courier New", cols: 120, letterSpacing: 1, glow: 0.4, scanlines: 0.2, grain: 0.1 };
const pieces = readdirSync(join(process.cwd(), "src", "animations", "pieces")).filter((f) => f.endsWith(".tsx")).map((f) => f.slice(0, -4));
for (const slug of pieces) {
  const { files, component } = pieceFiles(slug);
  const settings: Record<string, unknown> = { ...SHARED };
  for (const c of CONTROLS[slug] ?? []) {
    if (c.kind === "range") settings[c.key] = c.max;
    else if (c.kind === "text") settings[c.key] = `Say "hi" {x}`;
    else if (c.kind === "toggle") settings[c.key] = false;
    else if (c.kind === "select") settings[c.key] = c.options[c.options.length - 1];
    else if (c.kind === "colour") settings[c.key] = "#123456";
    else if (c.kind === "media") settings[c.key] = "/media/your-file.jpg";
  }
  if (!CONTROLS[slug]) failures.push(`${slug}: no controls in src/animations/controls.ts`);
  const input = { slug, name: slug, job: "Test", component, files, settings, defaults: {} };
  const prompt = Buffer.from(buildAnimationPrompt(input), "utf8");
  for (const f of files) {
    const open = Buffer.from(`<file path="${f.path}">\n`), at = prompt.indexOf(Buffer.concat([open, Buffer.from(f.source, "utf8")]));
    if (at < 0) failures.push(`${slug}: prompt does not carry ${f.path} byte for byte`);
  }
  const snippet = usage(input), back = parseUsage(snippet);
  if (!prompt.includes(Buffer.from(snippet))) failures.push(`${slug}: usage missing from the prompt`);
  if (JSON.stringify(back, Object.keys(settings).sort()) !== JSON.stringify(settings, Object.keys(settings).sort()) || Object.keys(back).length !== Object.keys(settings).length) {
    failures.push(`${slug}: usage does not match the settings\n      ${JSON.stringify(settings)}\n      ${JSON.stringify(back)}`);
  }
  console.log(`ok  ${slug.padEnd(20)} ${files.map((f) => f.path.split("/").pop()).join(" + ")}`);
}

// The catalog's style labels (the grid ships them without the runtime) match the runtime's STYLES.
const stylesIn = (file: string, re: RegExp, from: string) => [...readFileSync(join(process.cwd(), file), "utf8").split(from).pop()!.split("};")[0].matchAll(re)].map((m) => `${m[1]}=${m[2]}`).join(",");
const runtimeStyles = stylesIn("src/animations/runtime/core.ts", /^  (\w+): \{ label: "([^"]+)"/gm, "export const STYLES");
const catalogStyles = stylesIn("src/animations/catalog.ts", /(\w+): "([^"]+)"(?=[,\n])/g, "export const STYLE_LABELS");
if (!runtimeStyles || runtimeStyles !== catalogStyles) failures.push(`style labels differ: runtime ${runtimeStyles}, catalog ${catalogStyles}`);

// Moved pages: gone from the library, a piece where they point, a redirect page and a host redirect each.
const hostRedirects = readFileSync(join(process.cwd(), "public", "_redirects"), "utf8");
for (const [slug, to] of Object.entries(MOVED)) {
  if (META.some((m) => m.slug === slug)) failures.push(`${slug}: moved, but still in src/ascii/meta.ts`);
  const piece = /^\/animations\/([\w-]+)\/$/.exec(to)?.[1];
  if (piece && !pieces.includes(piece)) failures.push(`${slug}: moves to ${to}, but there is no piece ${piece}`);
  if (!existsSync(join(process.cwd(), "src", "app", "components", slug, "page.tsx"))) failures.push(`${slug}: no redirect page at src/app/components/${slug}/page.tsx`);
  if (!hostRedirects.split("\n").some((l) => l.split(/\s+/).slice(0, 2).join(" ") === `/components/${slug} ${to}`)) failures.push(`${slug}: no line for it in public/_redirects`);
  if (!hostRedirects.split("\n").some((l) => l.split(/\s+/).slice(0, 2).join(" ") === `/components/${slug}/ ${to}`)) failures.push(`${slug}: public/_redirects needs a line for /components/${slug}/ too, with its slash`);
}

// The licence header: in every source file users receive, and so in every copied prompt, every registry item and every
// script-tag file. The built channels (public/r, public/v1) are checked when they exist: prebuild runs this check last.
const headerOf = new Map(headerFiles().map((f) => [f.path, f.header]));
failures.push(...headerProblems());
for (const meta of META) if (!buildPrompt(meta).includes(headerOf.get(`src/ascii/${meta.slug}.tsx`)!)) failures.push(`${meta.slug}: prompt has no licence header`);
for (const slug of pieces) {
  const prompt = buildAnimationPrompt({ slug, name: slug, job: "Test", component: "X", files: pieceFiles(slug).files, settings: {}, defaults: {} });
  for (const f of pieceFiles(slug).files) {
    const header = headerOf.get(f.path.replace(/^ascii\/pieces\//, "src/animations/pieces/").replace(/^ascii\/runtime\//, "src/animations/runtime/"));
    if (!header || !prompt.includes(header)) failures.push(`${slug}: prompt's ${f.path} has no licence header`);
  }
}
// Templates: the prompt carries every file byte for byte (the runtime, the piece, the template), each with its licence
// header, plus the usage; the piece is a real one and the template file has the name it claims.
for (const t of TEMPLATES) {
  if (!pieces.includes(t.piece)) { failures.push(`template ${t.slug}: no piece ${t.piece}`); continue; }
  const files = templateFiles(t), prompt = Buffer.from(buildTemplatePrompt(t, files), "utf8");
  for (const f of files) {
    if (prompt.indexOf(Buffer.concat([Buffer.from(`<file path="${f.path}">\n`), Buffer.from(f.source, "utf8")])) < 0) failures.push(`template ${t.slug}: prompt does not carry ${f.path} byte for byte`);
    const header = headerOf.get(f.path.replace(/^ascii\/(pieces|runtime|templates)\//, "src/animations/$1/"));
    if (!header || !f.source.includes(header)) failures.push(`template ${t.slug}: ${f.path} has no licence header`);
  }
  if (!prompt.includes(Buffer.from(templateUsage(t)))) failures.push(`template ${t.slug}: usage missing from the prompt`);
  if (!files[files.length - 1].source.includes(`export default function ${t.component}(`)) failures.push(`template ${t.slug}: default export is not ${t.component}`);
  console.log(`ok  template ${t.slug.padEnd(11)} ${files.map((f) => f.path.split("/").pop()).join(" + ")}`);
}

const built: string[] = [];
const registry = JSON.parse(readFileSync(join(process.cwd(), "registry.json"), "utf8")) as { items: { name: string; files: { path: string }[] }[] };
if (existsSync(join(process.cwd(), "public", "r"))) {
  for (const item of registry.items) {
    const json = JSON.parse(readFileSync(join(process.cwd(), "public", "r", `${item.name}.json`), "utf8")) as { files: { path: string; content: string }[] };
    for (const f of json.files) if (!f.content.includes(headerOf.get(f.path) ?? "\0")) failures.push(`public/r/${item.name}.json: ${f.path} has no licence header`);
  }
  built.push(`${registry.items.length} registry items`);
}
const v1 = join(process.cwd(), "public", "v1");
if (existsSync(v1)) {
  for (const slug of pieces) {
    const js = readFileSync(join(v1, "pieces", `${slug}.js`), "utf8");
    if (!js.startsWith(headerOf.get(`src/animations/pieces/${slug}.tsx`)!)) failures.push(`public/v1/pieces/${slug}.js: does not start with its licence header`);
  }
  for (const f of ["asciiui.js", ...readdirSync(join(v1, "chunks")).map((c) => `chunks/${c}`)]) if (!readFileSync(join(v1, f), "utf8").split("\n")[1]?.startsWith("// MIT licence.")) failures.push(`public/v1/${f}: no licence header`);
  built.push(`${pieces.length} script-tag pieces`);
}

// Site data: every item has the date it was added ("New" tag), credits name real items and appear in the README,
// showcase entries are complete, use real items and have their screenshot.
const items = new Set([...META.map((m) => `component:${m.slug}`), ...pieces.map((p) => `animation:${p}`)]);
const json = <T,>(p: string) => JSON.parse(readFileSync(join(process.cwd(), p), "utf8")) as T;
const dated = new Set([...items, ...TEMPLATES.map((t) => `template:${t.slug}`)]);
const added = json<Record<string, string>>("src/data/added.json");
for (const i of dated) if (!/^\d{4}-\d{2}-\d{2}$/.test(added[i] ?? "")) failures.push(`src/data/added.json: no date for ${i} (YYYY-MM-DD)`);
for (const k of Object.keys(added)) if (!dated.has(k)) failures.push(`src/data/added.json: ${k} isn't a component, piece or template`);
const credits = json<Record<string, string>>("src/data/credits.json"), readme = readFileSync(join(process.cwd(), "README.md"), "utf8");
for (const k of Object.keys(credits)) if (!items.has(k)) failures.push(`src/data/credits.json: ${k} isn't a component or piece`);
for (const handle of new Set(Object.values(credits))) {
  if (!readme.includes(`[@${handle}](https://github.com/${handle})`)) failures.push(`README.md: add [@${handle}](https://github.com/${handle}) to Contributors`);
}
// The README's numbers, in its table and in the chart's description (the chart itself: pnpm readme charts how).
const groups = (keys: string[]) => Object.entries(keys.reduce<Record<string, number>>((n, k) => ({ ...n, [k]: (n[k] ?? 0) + 1 }), {})).map(([k, n]) => `${k} ${n}`);
for (const claim of [
  `[**${META.length} components**]`, `[**${pieces.length} animations**]`, `[**${TEMPLATES.length} templates**]`, `[**${TOOLS.length} tools**]`,
  `alt="${META.length} components:`, ` ${pieces.length} animations:`, `${TEMPLATES.length} page templates`, `${FONTS.length} text styles`,
  ...groups(META.map((m) => CATEGORIES[m.category])), ...groups(pieces.map((p) => /^ {2}job: "([^"]+)"/m.exec(readFileSync(join(process.cwd(), "src/animations/pieces", `${p}.tsx`), "utf8"))![1])),
]) if (!readme.includes(claim)) failures.push(`README.md: should say "${claim}". Correct it, then run pnpm readme charts how`);
const showcase = json<{ id: string; name: string; url: string; pieces: string[]; issue: number; added: string }[]>("src/data/showcase.json");
for (const e of showcase) {
  const where = `src/data/showcase.json: ${e.id ?? "an entry"}`;
  if (!/^[a-z0-9-]+$/.test(e.id ?? "") || showcase.filter((x) => x.id === e.id).length > 1) failures.push(`${where}: id must be unique, lower case and hyphens`);
  if (!e.name || !/^https:\/\//.test(e.url ?? "")) failures.push(`${where}: needs a name and an https url`);
  if (!Number.isInteger(e.issue) || !/^\d{4}-\d{2}-\d{2}$/.test(e.added ?? "")) failures.push(`${where}: needs the issue number it came from (the owner's permission) and the date added`);
  if (!e.pieces?.length || e.pieces.some((p) => !items.has(p))) failures.push(`${where}: pieces must be "component:<slug>" or "animation:<slug>" of real items`);
  if (!existsSync(join(process.cwd(), "public", "showcase", `${e.id}.webp`))) failures.push(`${where}: no screenshot; run pnpm showcase:shots ${e.id}`);
}

// registry.json is generated from the same sources: it must be current (and valid against shadcn's schema).
try { execFileSync(process.execPath, [join(process.cwd(), "scripts", "registry.ts"), "--check"], { stdio: "pipe" }); }
catch (e) { failures.push(String((e as { stderr?: Buffer }).stderr ?? e).trim()); }

if (failures.length) {
  console.error(`\n${failures.length} problem(s):\n${failures.map((f) => `  - ${f}`).join("\n")}`);
  process.exit(1);
}
console.log(`\nAll ${META.length} component prompts contain their source file byte for byte.`);
console.log(`All ${pieces.length} animation prompts carry their files byte for byte, and their usage matches the settings. The grid's style labels match the runtime. ${Object.keys(MOVED).length} moved pages redirect.`);
console.log(`Licence header in all ${headerFiles().length} source files and their prompts${built.length ? `, ${built.join(" and ")}` : " (build to check the registry and script-tag files too)"}.`);
