// pnpm test:visual — builds the site, then runs the Playwright tests in tests/ against out/.
//   pnpm test:visual --update     refresh the screenshot baselines (after you've looked at the change and approved it)
//   pnpm test:visual --no-build   test the out/ you already built
// Anything else is passed to Playwright, e.g. pnpm test:visual -g medusa
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const own = new Set(["--update", "--no-build"]);
const run = (cmd: string, a: string[]) => { const r = spawnSync(cmd, a, { stdio: "inherit" }); if (r.status !== 0) process.exit(r.status ?? 1); };

if (!args.includes("--no-build")) run("pnpm", ["build"]);
run("pnpm", ["exec", "playwright", "test", ...(args.includes("--update") ? ["--update-snapshots=all"] : []), ...args.filter((a) => !own.has(a))]);
