// pnpm check:posters — runs before every build. Fails when a piece has no poster or its source changed since its
// posters were made, and the same for the pictures of the templates (pnpm stills). Posters are never rendered in the hosted build: run `pnpm posters` on your machine and commit them.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { stillProblems } from "./still-files.ts";
import { madeFrom, pieceSlugs, postersDir, posterFiles, readManifest, sourceHash, versionsPath, versionsText } from "./poster-files.ts";

const { pieces } = readManifest();
const problems: string[] = [];
for (const slug of pieceSlugs()) {
  const entry = pieces[slug];
  const missing = [...posterFiles(slug), ...madeFrom(slug)].filter((f) => !existsSync(join(postersDir, f)));
  if (!entry || missing.length) problems.push(`Poster for ${slug} is missing${missing.length ? ` (${missing.slice(0, 3).join(", ")}${missing.length > 3 ? ", …" : ""})` : ""}. Run pnpm posters on your machine and commit public/posters.`);
  else if (entry.source !== sourceHash(slug)) problems.push(`Poster for ${slug} is out of date. Run pnpm posters on your machine and commit public/posters.`);
}
// `--write-versions` (pnpm posters runs it) records the posters' hashes for their URLs; otherwise they must be current.
if (!problems.length) {
  if (process.argv.includes("--write-versions")) writeFileSync(versionsPath, versionsText());
  else if (!existsSync(versionsPath) || readFileSync(versionsPath, "utf8") !== versionsText()) problems.push("src/animations/poster-versions.json is out of date. Run pnpm posters:versions and commit it.");
}
problems.push(...stillProblems());
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`Posters are up to date for all ${pieceSlugs().length} pieces, and the pictures of the templates.`);
