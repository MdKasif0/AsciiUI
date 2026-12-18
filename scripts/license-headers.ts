// pnpm license:headers — puts the licence header in every file a user receives: components, pieces and the runtime.
// `--check` only reports files whose header is missing or out of date (check:prompts runs it).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { META } from "../src/ascii/meta.ts";
import { pieceSlugs, readPieceMeta } from "../src/lib/animation-meta.ts";
import { RUNTIME_ITEMS } from "../src/lib/install.ts";
import { SITE } from "../src/lib/install.ts";
import { licenseHeader, withHeader } from "../src/lib/license.ts";
import { TEMPLATES } from "../src/lib/templates.ts";

/** Every file a user can receive, with the header it should carry. */
export function headerFiles() {
  return [
    ...META.map((m) => ({ path: `src/ascii/${m.slug}.tsx`, header: licenseHeader(m.name, `${SITE}/components/${m.slug}`) })),
    ...pieceSlugs().map((s) => ({ path: `src/animations/pieces/${s}.tsx`, header: licenseHeader(readPieceMeta(s).name, `${SITE}/animations/${s}`) })),
    ...TEMPLATES.map((t) => ({ path: `src/animations/templates/${t.slug}.tsx`, header: licenseHeader(t.name, `${SITE}/templates/${t.slug}`) })),
    ...Object.entries(RUNTIME_ITEMS).map(([file, r]) => ({ path: `src/animations/runtime/${file}`, header: licenseHeader(r.title, `${SITE}/animations`) })),
  ];
}

/** Files whose header is missing or different. */
export const headerProblems = (root = process.cwd()) =>
  headerFiles().filter((f) => { const s = readFileSync(join(root, f.path), "utf8"); return withHeader(s, f.header) !== s; }).map((f) => `${f.path}: licence header missing or out of date (run pnpm license:headers)`);

if (import.meta.main) {
  if (process.argv.includes("--check")) {
    const p = headerProblems();
    if (p.length) { console.error(p.join("\n")); process.exit(1); }
    console.log(`All ${headerFiles().length} files users receive carry the licence header.`);
  } else {
    let n = 0;
    for (const f of headerFiles()) {
      const s = readFileSync(f.path, "utf8"), next = withHeader(s, f.header);
      if (next !== s) { writeFileSync(f.path, next); n++; }
    }
    console.log(`Licence header written to ${n} files (${headerFiles().length} in all).`);
  }
}
