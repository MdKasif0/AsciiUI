// pnpm registry — writes registry.json (the shadcn registry) from the same sources as the site: src/ascii/meta.ts for
// components and each piece's file (via animation-meta and animation-files, as the Copy prompt reads them).
// Never edit registry.json by hand. `--check` fails if it is out of date (check:prompts runs it).
// Every item is validated with shadcn's own schema. `shadcn build` then writes public/r/<name>.json (prebuild).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { registryItemSchema, registrySchema } from "shadcn/schema";
import { CATEGORIES, META } from "../src/ascii/meta.ts";
import { pieceSlugs, readPieceMeta } from "../src/lib/animation-meta.ts";
import { pieceFiles } from "../src/lib/animation-files.ts";
import { FONT_NOTE, RUNTIME_ITEMS, SITE, itemUrl, registryName, targets } from "../src/lib/install.ts";

const root = process.cwd(), out = join(root, "registry.json");
const kebab = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const runtime = Object.entries(RUNTIME_ITEMS).map(([file, r]) => ({
  name: r.name,
  type: "registry:lib",
  title: r.title,
  description: r.description,
  categories: ["runtime"],
  // The wrapper, the media field and the painted field all import the engine.
  ...(file === "core.ts" ? {} : { registryDependencies: [itemUrl(RUNTIME_ITEMS["core.ts"].name)] }),
  files: [{ path: `src/animations/runtime/${file}`, type: "registry:lib", target: targets.runtime(file) }],
}));

const components = META.map((m) => ({
  name: registryName("component", m.slug),
  type: "registry:component",
  title: m.name,
  description: m.description,
  categories: ["component", kebab(CATEGORIES[m.category])],
  files: [{ path: `src/ascii/${m.slug}.tsx`, type: "registry:component", target: targets.component(m.slug) }],
  docs: `Use it like this: ${m.usage}\n${FONT_NOTE}`,
  meta: { kind: "component", slug: m.slug, category: CATEGORIES[m.category], tags: m.tags, usage: m.usage, page: `${SITE}/components/${m.slug}/` },
}));

const pieces = pieceSlugs().map((slug) => {
  const meta = readPieceMeta(slug), { files, component } = pieceFiles(slug);
  const deps = files.filter((f) => f.path.startsWith("ascii/runtime/")).map((f) => itemUrl(RUNTIME_ITEMS[f.path.split("/").pop() as keyof typeof RUNTIME_ITEMS].name));
  const src = /^\s*src: "(\/media\/[^"]+)"/m.exec(readFileSync(join(root, "src/animations/pieces", `${slug}.tsx`), "utf8"))?.[1];
  const media = src ? `\nIt shows ${src} by default, AsciiUI's demo file: download ${SITE}${src} to public${src}, or pass src for your own file.` : "";
  return {
    name: registryName("animation", slug),
    type: "registry:component",
    title: meta.name,
    description: meta.description,
    categories: ["animation", kebab(meta.job)],
    registryDependencies: deps,
    files: [{ path: `src/animations/pieces/${slug}.tsx`, type: "registry:component", target: targets.piece(slug) }],
    docs: `Import ${component} from your components folder (ascii/pieces/${slug}) and place <${component} />.${media}\n${FONT_NOTE}`,
    meta: { kind: "animation", slug, job: meta.job, use: meta.use, tags: meta.tags, aspect: meta.aspect, component, page: `${SITE}/animations/${slug}/`, poster: `${SITE}/posters/${slug}.webp` },
  };
});

const registry = { $schema: "https://ui.shadcn.com/schema/registry.json", name: "asciiui", homepage: SITE, items: [...runtime, ...components, ...pieces] };

const problems: string[] = [];
const top = registrySchema.safeParse(registry);
if (!top.success) problems.push(`registry.json: ${top.error.message}`);
for (const item of registry.items) {
  const r = registryItemSchema.safeParse(item);
  if (!r.success) problems.push(`${item.name}: ${r.error.message}`);
}
const names = registry.items.map((i) => i.name);
if (new Set(names).size !== names.length) problems.push("duplicate item names");
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }

// --built: after `shadcn build`, every public/r item is valid and carries its source file byte for byte.
if (process.argv.includes("--built")) {
  for (const item of registry.items) {
    const built = JSON.parse(readFileSync(join(root, "public", "r", `${item.name}.json`), "utf8"));
    const r = registryItemSchema.safeParse(built);
    if (!r.success) problems.push(`public/r/${item.name}.json: ${r.error.message}`);
    for (const f of built.files ?? []) if (f.content !== readFileSync(join(root, f.path), "utf8")) problems.push(`public/r/${item.name}.json: ${f.path} differs from the source`);
  }
  if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
  console.log(`public/r: ${registry.items.length} items valid, each carrying its source file byte for byte.`);
  process.exit(0);
}

const text = JSON.stringify(registry, null, 2) + "\n";
if (process.argv.includes("--check")) {
  let current = "";
  try { current = readFileSync(out, "utf8"); } catch { /* missing */ }
  if (current !== text) { console.error("registry.json is out of date. Run pnpm registry and commit it (never edit it by hand)."); process.exit(1); }
  console.log(`registry.json is current: ${registry.items.length} items, all valid against shadcn's schema.`);
} else {
  writeFileSync(out, text);
  console.log(`Wrote registry.json: ${runtime.length} runtime, ${components.length} components, ${pieces.length} animations, all valid.`);
}
