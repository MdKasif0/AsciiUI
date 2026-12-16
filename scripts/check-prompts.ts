// pnpm check:prompts — every copied prompt must contain its component file byte for byte.
// Runs under plain Node (type stripping), using the same buildPrompt the site uses.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { META } from "../src/ascii/meta.ts";
import { buildPrompt, sourcePath } from "../src/lib/build-prompt.ts";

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

if (failures.length) {
  console.error(`\n${failures.length} problem(s):\n${failures.map((f) => `  - ${f}`).join("\n")}`);
  process.exit(1);
}
console.log(`\nAll ${META.length} prompts contain their source file byte for byte.`);
