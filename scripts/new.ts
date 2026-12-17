// pnpm new:piece <slug> [--name "Name"] [--job "Hero backgrounds"] [--author <github-handle>]
// pnpm new:component <slug> [--name "Name"] [--category loaders] [--author <github-handle>]
//
// Creates the file from templates/ (with its licence header) and registers it everywhere the site looks, so the new
// item builds, shows on the site and passes check:prompts straight away. Then you replace the template's art with
// your own. A piece goes in src/animations/pieces/ and in catalog.ts (LOADERS), registry.ts, controls.ts and ORDER in
// animation-meta.ts; a component in src/ascii/, meta.ts and registry.ts. Both get today's date in
// src/data/added.json (for the "New" tag) and, with --author, a credit in src/data/credits.json.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { licenseHeader, withHeader } from "../src/lib/license.ts";
import { SITE } from "../src/lib/install.ts";

const root = process.cwd();
const [kindArg, ...args] = process.argv.slice(2);
const kind = kindArg === "piece" ? "piece" : kindArg === "component" ? "component" : undefined;
const option = (name: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? undefined : args[i + 1]; };
const slug = args.find((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
const fail = (m: string): never => { console.error(m); process.exit(1); };

if (!kind || !slug) fail(`Usage: pnpm new:piece <slug> [--name "Name"] [--job "Hero backgrounds"] [--author <handle>]\n       pnpm new:component <slug> [--name "Name"] [--category loaders] [--author <handle>]`);
if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(slug!)) fail(`"${slug}" isn't a slug: lower case letters, numbers and single hyphens, like "tide-lines".`);

const name = option("name") ?? slug!.charAt(0).toUpperCase() + slug!.slice(1).replace(/-/g, " ");
const pascal = slug!.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("");
const camel = pascal.charAt(0).toLowerCase() + pascal.slice(1);
const author = option("author")?.replace(/^@/, "");
if (author !== undefined && !/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(author)) fail(`"${author}" isn't a GitHub handle.`);
const today = new Date().toISOString().slice(0, 10);

/** Every file to write, all checked before any is written, so a failure leaves the tree as it was. */
const writes = new Map<string, string>();
const read = (p: string) => writes.get(p) ?? readFileSync(join(root, p), "utf8");
/** Inserts text before the first `marker` after `anchor` (or the last `marker` in the file when anchor is "$"). */
function insert(path: string, anchor: string, marker: string, text: string) {
  const s = read(path);
  const from = anchor === "$" ? s.lastIndexOf(marker) : s.indexOf(marker, s.indexOf(anchor));
  if (anchor !== "$" && s.indexOf(anchor) < 0 || from < 0) fail(`Couldn't find where to register it in ${path} (looked for ${JSON.stringify(anchor)}). Add it by hand.`);
  writes.set(path, s.slice(0, from) + text + s.slice(from));
}
function addJson(path: string, key: string, value: string) {
  const data = JSON.parse(read(path)) as Record<string, string>;
  data[key] = value;
  writes.set(path, JSON.stringify(Object.fromEntries(Object.entries(data).sort(([a], [b]) => a.localeCompare(b))), null, 2) + "\n");
}

if (kind === "piece") {
  const file = `src/animations/pieces/${slug}.tsx`;
  if (existsSync(join(root, file))) fail(`${file} already exists.`);
  const jobs = [...read("src/animations/catalog.ts").match(/export const JOBS = \[([^\]]+)\]/)![1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const job = option("job") ?? jobs[0];
  if (!jobs.includes(job)) fail(`--job is one of: ${jobs.join(", ")}`);
  const src = readFileSync(join(root, "templates/piece.tsx.txt"), "utf8")
    .replaceAll("__SLUG__", slug!).replaceAll("__NAME__", name).replaceAll("__JOB__", job).replaceAll("__PASCAL__", pascal);
  writes.set(file, withHeader(src, licenseHeader(name, `${SITE}/animations/${slug}`)));
  insert("src/animations/catalog.ts", "export const LOADERS", "\n};", `\n  "${slug}": lazy(() => import("./pieces/${slug}")),`);
  const reg = read("src/animations/registry.ts"), lastImport = reg.lastIndexOf("\nimport ");
  const importEnd = reg.indexOf("\n", lastImport + 1);
  writes.set("src/animations/registry.ts", reg.slice(0, importEnd) + `\nimport ${pascal}, { defaults as ${camel}Defaults, meta as ${camel}Meta } from "./pieces/${slug}";` + reg.slice(importEnd));
  insert("src/animations/registry.ts", "export const PIECES", "\n];", `\n  piece(${camel}Meta, ${pascal}, ${camel}Defaults),`);
  insert("src/animations/controls.ts", "$", "\n};", `\n  "${slug}": [\n    { key: "bands", kind: "range", min: 1, max: 8, step: 1, label: "Bands" },\n    { key: "ink", kind: "colour", label: "Ink" },\n  ],`);
  const meta = read("src/lib/animation-meta.ts");
  if (!/export const ORDER = \[[^\]]*\];/.test(meta)) fail("Couldn't find ORDER in src/lib/animation-meta.ts. Add the slug by hand.");
  writes.set("src/lib/animation-meta.ts", meta.replace(/(export const ORDER = \[[^\]]*)\];/, `$1, "${slug}"];`));
  addJson("src/data/added.json", `animation:${slug}`, today);
  if (author) addJson("src/data/credits.json", `animation:${slug}`, author);
} else {
  const file = `src/ascii/${slug}.tsx`;
  if (existsSync(join(root, file))) fail(`${file} already exists.`);
  const metaTs = read("src/ascii/meta.ts");
  const categories = [...metaTs.match(/export const CATEGORIES = \{([\s\S]*?)\}/)![1].matchAll(/^\s+(\w+):/gm)].map((m) => m[1]);
  const category = option("category") ?? "cards";
  if (!categories.includes(category)) fail(`--category is one of: ${categories.join(", ")}`);
  const src = readFileSync(join(root, "templates/component.tsx.txt"), "utf8").replaceAll("__NAME__", name).replaceAll("__PASCAL__", pascal);
  writes.set(file, withHeader(src, licenseHeader(name, `${SITE}/components/${slug}`)));
  insert("src/ascii/meta.ts", "const ENTRIES", "\n];", `\n  {
    slug: "${slug}",
    name: ${JSON.stringify(name)},
    category: "${category}",
    description: "A label in a box-drawn frame.",
    tags: ["frame", "label"],
    cols: 9,
    rows: 3,
    animated: false,
    usage: \`<${pascal} label="Hello" />\`,
  },`);
  const reg = read("src/ascii/registry.ts"), lastImport = reg.lastIndexOf('\nimport ', reg.indexOf('from "./meta"'));
  writes.set("src/ascii/registry.ts", reg.slice(0, lastImport) + `\nimport ${pascal} from "./${slug}";` + reg.slice(lastImport));
  insert("src/ascii/registry.ts", "const COMPONENTS", "\n};", `\n  "${slug}": ${pascal},`);
  addJson("src/data/added.json", `component:${slug}`, today);
  if (author) addJson("src/data/credits.json", `component:${slug}`, author);
}

for (const [p, s] of writes) writeFileSync(join(root, p), s);
console.log(`Made ${[...writes.keys()].join("\n     ")}\n`);
const page = kind === "piece" ? `/lab/pieces/?p=${slug}` : `/components/${slug}/`;
console.log(`Next:
  1. Replace the template's art in ${kind === "piece" ? `src/animations/pieces/${slug}.tsx` : `src/ascii/${slug}.tsx`} with your own${kind === "piece" ? `, its meta and defaults, and its controls in src/animations/controls.ts` : `, and its entry in src/ascii/meta.ts`}.
  2. pnpm dev, then open ${page}.${kind === "piece" ? `\n  3. pnpm posters ${slug}` : ""}
  ${kind === "piece" ? 4 : 3}. pnpm check:prompts && pnpm lint && pnpm test:visual --update
  ${kind === "piece" ? 5 : 4}. Open a pull request: the template in .github/PULL_REQUEST_TEMPLATE.md lists what to check.${author ? "" : "\n\nCredit: pass --author <your GitHub handle> to be credited on the page, or add yourself to src/data/credits.json."}`);
