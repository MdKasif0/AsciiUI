// After `next build`: takes the pages that public/_redirects sends elsewhere out of out/. Some hosts (Netlify) serve a file
// that exists before they look at a redirect, so with the page still there search engines get a 200 and a "noindex" page
// instead of the 301. The pages stay in src/app for `pnpm dev`, which knows nothing of _redirects; `pnpm preview` applies it.
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { redirects } from "../src/lib/redirects.ts";

const out = join(process.cwd(), "out");
const gone = new Set<string>();
for (const [from] of redirects(readFileSync(join(out, "_redirects"), "utf8"))) {
  const page = join(out, from, "index.html");
  // Only the page itself: other files in the folder (the converter's sample pictures) keep their addresses.
  if (existsSync(page)) { rmSync(page); gone.add(from.replace(/\/$/, "")); }
}
console.log(`host-redirects: ${gone.size} old pages now answer with a 301 (${[...gone].join(", ")}).`);
