// pnpm llms — writes the text files made from the sources. For AI tools (src/lib/docs.ts): public/llms.txt,
// public/llms-full.txt and one .md per detail page (public/components/<slug>.md, public/animations/<slug>.md). For the
// site's own pages, which read them only when someone reaches for them: the prompt a card's button copies
// (public/prompts/<slug>.txt) and the search list (public/search.json). Generated, not committed: prebuild and predev run it.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { META } from "../src/ascii/meta.ts";
import { buildPrompt } from "../src/lib/build-prompt.ts";
import { allDocs, llmsFull, llmsTxt, markdown } from "../src/lib/docs.ts";
import { homePrompt } from "../src/lib/home-prompt.ts";
import { searchItems } from "../src/lib/search-items.ts";

const pub = join(process.cwd(), "public"), docs = allDocs();
const thin = docs.filter((d) => !d.props.length || !d.usage.includes(`<${d.component}`));
if (thin.length) { console.error(`llms: no props or usage read for ${thin.map((d) => d.slug).join(", ")}`); process.exit(1); }
for (const dir of ["components", "animations", "prompts"]) { rmSync(join(pub, dir), { recursive: true, force: true }); mkdirSync(join(pub, dir)); }
for (const d of docs) writeFileSync(join(pub, d.kind === "component" ? "components" : "animations", `${d.slug}.md`), markdown(d));
writeFileSync(join(pub, "llms.txt"), llmsTxt(docs));
writeFileSync(join(pub, "llms-full.txt"), llmsFull(docs));
for (const m of META) writeFileSync(join(pub, "prompts", `${m.slug}.txt`), buildPrompt(m));
writeFileSync(join(pub, "prompts", "home.txt"), homePrompt());
writeFileSync(join(pub, "search.json"), JSON.stringify(searchItems()));
console.log(`llms: wrote llms.txt, llms-full.txt, ${docs.length} .md pages, ${META.length + 1} prompts and search.json.`);
