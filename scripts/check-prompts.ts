// pnpm check:prompts — every copied prompt must contain its component file byte for byte.
// Runs under plain Node (type stripping), using the same buildPrompt the site uses.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { META } from "../src/ascii/meta.ts";
import { buildPrompt, sourcePath } from "../src/lib/build-prompt.ts";
import { CONTROLS } from "../src/animations/controls.ts";
import { pieceFiles } from "../src/lib/animation-files.ts";
import { buildAnimationPrompt, parseUsage, usage } from "../src/lib/animation-prompt.ts";
import { MOVED } from "../src/lib/moved.ts";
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
