// pnpm clip:new [--since <ref>] [any pnpm clip option…]
//
// Runs `pnpm clip` for every animated piece added since the last git tag (or since --since <ref>): pieces whose file
// is new in a commit after it, or not committed yet. Other options (--preset, --seconds, --ratio…) go to each clip.
import { execFileSync, spawnSync } from "node:child_process";
import { pieceSlugs, root } from "./poster-files.ts";

const args = process.argv.slice(2);
const at = args.findIndex((a) => a === "--since" || a.startsWith("--since="));
let since = at < 0 ? undefined : args[at].includes("=") ? args[at].split("=")[1] : args[at + 1];
const rest = args.filter((_, i) => at < 0 || (i !== at && (args[at].includes("=") || i !== at + 1)));
const git = (...a: string[]) => execFileSync("git", a, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

if (!since) {
  try { since = git("describe", "--tags", "--abbrev=0"); } catch {
    console.error("There is no git tag yet, so nothing marks the last release. Tag one (git tag v1.0.0 && git push --tags),\nor pass --since <commit or branch>, e.g. pnpm clip:new --since origin/main");
    process.exit(1);
  }
}

const dir = "src/animations/pieces/";
const added = new Set([
  ...git("diff", "--name-only", "--diff-filter=A", since!, "--", dir).split("\n"), // committed since, and staged
  ...git("ls-files", "--others", "--exclude-standard", "--", dir).split("\n"), // not added to git yet
].filter((f) => f.endsWith(".tsx")).map((f) => f.slice(dir.length, -".tsx".length)));
const slugs = pieceSlugs().filter((s) => added.has(s));

if (!slugs.length) { console.log(`No pieces added since ${since}.`); process.exit(0); }
console.log(`Pieces added since ${since}: ${slugs.join(", ")}\n`);
for (const slug of slugs) {
  const r = spawnSync("node", ["scripts/clip.ts", slug, ...rest], { cwd: root, stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
