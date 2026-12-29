// pnpm stills [slug…] [--base=http://localhost:3000] — run on your machine, never in CI or the hosted build.
//
// A picture of every template (public/posters/templates/<slug>.webp, 960 × 600, <slug>-lg.webp, 1600 × 1000, and <slug>-thumb.webp, 400 × 250): its own
// preview page at 1440 × 900 with the scene held still. The site's cards show only the picture, and a live preview shows
// it until its scene has drawn, so nobody waits for a page to load inside a page. src/data/template-stills.json records a hash
// of the source each was made from (`pnpm check:posters`, part of `pnpm build`, compares it) and of the images, for their
// URLs. Commit both afterwards.
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { TEMPLATES } from "../src/lib/templates.ts";
import { imageHash, readStills, root, STILL_SIZES, stillFile, stillsDir, stillsPath, templateHash } from "./still-files.ts";

const args = process.argv.slice(2), only = args.filter((a) => !a.startsWith("--"));
const todo = TEMPLATES.filter((t) => !only.length || only.includes(t.slug));
if (only.length && todo.length !== only.length) throw new Error(`No template called ${only.filter((s) => !todo.some((t) => t.slug === s)).join(", ")}`);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let dev: ChildProcess | undefined, base = args.find((a) => a.startsWith("--base="))?.slice(7).replace(/\/$/, "");
if (!base) {
  const port = 3400 + Math.floor(Math.random() * 400);
  base = `http://localhost:${port}`;
  dev = spawn(join(root, "node_modules", ".bin", "next"), ["dev", "-p", String(port)], { stdio: ["ignore", "ignore", "inherit"], detached: true });
  process.on("exit", () => { try { process.kill(-dev!.pid!); } catch { /* already gone */ } });
  console.log(`Starting the dev server on ${base}…`);
  let up = false;
  for (let i = 0; i < 240 && !up; i++) { await sleep(500); try { up = (await fetch(`${base}/templates/${todo[0].slug}/preview/`)).ok; } catch { /* not up yet */ } }
  if (!up) throw new Error("The dev server did not start. Is another `next dev` running here? Pass --base=<its url> to use it.");
}

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });
mkdirSync(stillsDir, { recursive: true });
const stills = readStills(), queue = [...todo];
let total = 0;
await Promise.all([0, 1, 2].map(async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }), cdp = await page.context().newCDPSession(page);
  for (let t; (t = queue.shift());) {
    await page.goto(`${base}/templates/${t.slug}/preview/?still=1&embed=1`);
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.locator("[data-drawn]").waitFor({ timeout: 60_000 });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await sleep(1200); // the real font in the glyph atlas, and the sought frame
    const sizes: string[] = [];
    for (const [size, width] of Object.entries(STILL_SIZES)) {
      const { data } = await cdp.send("Page.captureScreenshot", { format: "webp", quality: 78, clip: { x: 0, y: 0, width: 1440, height: 900, scale: width / 2880 } });
      const image = Buffer.from(data, "base64");
      writeFileSync(join(stillsDir, stillFile(t.slug, size)), image);
      total += image.length;
      sizes.push(`${width} px ${(image.length / 1024).toFixed(0)} KB`);
    }
    stills[t.slug] = { source: templateHash(t), v: imageHash(t.slug) };
    console.log(`${t.slug.padEnd(16)} ${sizes.join(", ")}`);
  }
}));
writeFileSync(stillsPath, JSON.stringify(Object.fromEntries(TEMPLATES.filter((t) => stills[t.slug]).map((t) => [t.slug, stills[t.slug]])), null, 2) + "\n");
console.log(`\n${(total / 1024 / 1024).toFixed(2)} MB written to public/posters/templates`);
await browser.close();
if (dev) process.kill(-dev.pid!);
