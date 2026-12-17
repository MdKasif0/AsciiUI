// pnpm llms — writes the markdown channel from the sources (src/lib/docs.ts): public/llms.txt, public/llms-full.txt
// and one .md per detail page (public/components/<slug>.md, public/animations/<slug>.md). Generated, not committed:
// prebuild and predev run it.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { allDocs, llmsFull, llmsTxt, markdown } from "../src/lib/docs.ts";

const pub = join(process.cwd(), "public"), docs = allDocs();
const thin = docs.filter((d) => !d.props.length || !d.usage.includes(`<${d.component}`));
if (thin.length) { console.error(`llms: no props or usage read for ${thin.map((d) => d.slug).join(", ")}`); process.exit(1); }
for (const dir of ["components", "animations"]) { rmSync(join(pub, dir), { recursive: true, force: true }); mkdirSync(join(pub, dir)); }
for (const d of docs) writeFileSync(join(pub, d.kind === "component" ? "components" : "animations", `${d.slug}.md`), markdown(d));
writeFileSync(join(pub, "llms.txt"), llmsTxt(docs));
writeFileSync(join(pub, "llms-full.txt"), llmsFull(docs));
console.log(`llms: wrote llms.txt, llms-full.txt and ${docs.length} .md pages.`);
