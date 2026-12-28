// pnpm embed — builds the script-tag channel into public/v1 with Vite library mode (prebuild runs it):
//   public/v1/asciiui.js          the <ascii-piece> loader (no engine, no piece code)
//   public/v1/pieces/<slug>.js    one ES module per piece (and per component, as <ascii-piece name="sparkline">): its own
//                                 source file, unchanged. A component whose slug an animation already has is <slug>-component.
//   public/v1/chunks/*.js         what pieces share: the engine (core.ts and its React wrapper) and preact/compat
//   public/v1/fonts/              JetBrains Mono and its licence, for pages that want the site's glyph font
// React is aliased to preact/compat, so the files the site previews and the registry installs run without React.
// Generated, not committed. Never a breaking change under /v1/.
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";
import { build, type InlineConfig } from "vite";
import { pieceSlugs, readPieceMeta } from "../src/lib/animation-meta.ts";
import { META } from "../src/ascii/meta.ts";
import { SITE, componentScriptName } from "../src/lib/install.ts";
import { licenseHeader } from "../src/lib/license.ts";

const root = process.cwd(), out = join(root, "public", "v1"), tmp = join(root, "node_modules", ".cache", "asciiui-embed");
const slugs = pieceSlugs();
// Components go in by their script-tag name: [name, source file].
const components = META.map((m) => [componentScriptName(m.slug, slugs), join(root, "src", "ascii", `${m.slug}.tsx`)] as const);
rmSync(out, { recursive: true, force: true });
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });

const shared: InlineConfig = {
  configFile: false, logLevel: "warn", publicDir: false,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  resolve: {
    alias: [
      { find: /^react$/, replacement: "preact/compat" },
      { find: /^react\/jsx-runtime$/, replacement: "preact/compat/jsx-runtime" },
      { find: /^react-dom\/client$/, replacement: "preact/compat/client" },
      { find: /^react-dom$/, replacement: "preact/compat" },
    ],
  },
};
// "use client" means nothing outside Next: drop the warning about it.
const quiet = (level: string, log: { code?: string }, next: (level: string, log: unknown) => void) => { if (log.code !== "MODULE_LEVEL_DIRECTIVE") next(level, log); };

// The licence header on every file the script tag serves (minifying drops the source's own comments). Shared chunks
// hold the engine and Preact (MIT, https://preactjs.com), which stands in for React.
const componentOf = (name: string) => META.find((m) => componentScriptName(m.slug, slugs) === name);
const banner = (chunk: { name: string; isEntry: boolean }) => {
  const c = chunk.isEntry ? componentOf(chunk.name) : undefined;
  return (chunk.isEntry && slugs.includes(chunk.name) ? licenseHeader(readPieceMeta(chunk.name).name, `${SITE}/animations/${chunk.name}`)
    : c ? licenseHeader(c.name, `${SITE}/components/${c.slug}`)
    : licenseHeader("Script tag runtime (includes Preact, MIT)", `${SITE}/install`)).trimEnd();
};

// One small entry per piece: the piece's file and its defaults, handed to the shared mount().
for (const slug of slugs) writeFileSync(join(tmp, `${slug}.ts`), [
  `import Piece, { defaults } from ${JSON.stringify(join(root, "src", "animations", "pieces", `${slug}.tsx`))};`,
  `import { mounter } from ${JSON.stringify(join(root, "src", "embed", "mount.ts"))};`,
  `export const mount = mounter(Piece as never, defaults as Record<string, unknown>);`,
].join("\n"));
for (const [name, file] of components) writeFileSync(join(tmp, `${name}.ts`), [
  `import Component from ${JSON.stringify(file)};`,
  `import { mounter } from ${JSON.stringify(join(root, "src", "embed", "mount.ts"))};`,
  `export const mount = mounter(Component as never, {});`,
].join("\n"));
const entries = [...slugs, ...components.map(([n]) => n)];

await build({
  ...shared,
  build: {
    outDir: out, emptyOutDir: false, minify: true, target: "es2022", copyPublicDir: false,
    lib: { entry: Object.fromEntries(entries.map((s) => [s, join(tmp, `${s}.ts`)])), formats: ["es"], fileName: (_f, name) => `pieces/${name}.js` },
    rolldownOptions: { onLog: quiet as never, output: { chunkFileNames: "chunks/[name]-[hash].js", banner } },
  },
});

await build({
  ...shared,
  // Each name's aspect ratio, to hold the box's shape while it loads. Components size themselves: "".
  define: { ...shared.define, __ASCIIUI_PIECES__: JSON.stringify(Object.fromEntries([...slugs.map((s) => [s, String(readPieceMeta(s).aspect).replace(/\s/g, "")]), ...components.map(([n]) => [n, ""])])) },
  build: {
    outDir: out, emptyOutDir: false, minify: true, target: "es2022", copyPublicDir: false,
    lib: { entry: join(root, "src", "embed", "asciiui.ts"), formats: ["es"], fileName: () => "asciiui.js" },
    rolldownOptions: { output: { banner: licenseHeader("Script tag loader", `${SITE}/install`).trimEnd() } },
  },
});

mkdirSync(join(out, "fonts"), { recursive: true });
for (const f of ["JetBrainsMono-Variable.woff2", "OFL.txt"]) copyFileSync(join(root, "src", "fonts", "jetbrains-mono", f), join(out, "fonts", f));

// Sizes, gzipped: the loader, the shared chunks, and each piece on top of them.
const gz = (p: string) => gzipSync(readFileSync(p), { level: 9 }).length;
const kb = (n: number) => `${(n / 1024).toFixed(1)} KB`;
const chunks = readdirSync(join(out, "chunks")).map((f) => ({ f, size: gz(join(out, "chunks", f)) }));
const loader = gz(join(out, "asciiui.js")), engine = chunks.reduce((s, c) => s + c.size, 0);
const report = {
  loader, chunks: Object.fromEntries(chunks.map((c) => [c.f, c.size])),
  pieces: Object.fromEntries(entries.map((s) => [s, gz(join(out, "pieces", `${s}.js`))])),
};
writeFileSync(join(tmp, "sizes.json"), JSON.stringify(report, null, 2));
// The engine chunk is named for the wrapper (ascii-stage); preact/compat lands with mount.
const sized = (prefix: string) => chunks.filter((c) => c.f.startsWith(prefix)).reduce((s, c) => s + c.size, 0);
const core = loader + sized("ascii-stage");
console.log(`embed: public/v1, gzipped: core ${kb(core)} (loader asciiui.js ${kb(loader)} + engine ${kb(sized("ascii-stage"))}), React stand-in preact/compat ${kb(sized("mount"))}, media field ${kb(sized("media-field"))} (only for media pieces), painted field ${kb(sized("painted-field"))} (only for painted scenes); all shared chunks ${kb(engine)}`);
console.log(`embed: each piece on top: ${slugs.map((s) => `${s} ${kb(report.pieces[s])}`).join(", ")}`);
// The budget is for code: the licence header each file starts with (required, about 0.2 KB) is not counted, and nor is
// the loader's table of names (one short line per piece and component, so it grows with the library, not the engine).
// If the table can't be found, the whole loader counts.
const code = (p: string) => gzipSync(readFileSync(p, "utf8").replace(/^(\/\/[^\n]*\n)+/, ""), { level: 9 }).length;
const loaderCode = gzipSync(readFileSync(join(out, "asciiui.js"), "utf8").replace(/^(\/\/[^\n]*\n)+/, "").replace(/^(var \w+ = )\{[^{}]*\}/, "$1{}"), { level: 9 }).length;
const coreCode = loaderCode + chunks.filter((c) => c.f.startsWith("ascii-stage")).reduce((s, c) => s + code(join(out, "chunks", c.f)), 0);
if (coreCode > 15 * 1024) { console.error(`embed: the core's code is ${kb(coreCode)} gzipped (without the licence headers), over the 15 KB budget (licence headers and the table of names aside)`); process.exit(1); }
