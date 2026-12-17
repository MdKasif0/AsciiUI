// pnpm showcase:shots [id…] [--all] — screenshots for /showcase, taken on your machine and committed.
//
// For each entry in src/data/showcase.json with no public/showcase/<id>.webp yet (or the ids named, or --all), opens
// its page in the Chrome installed here at 1440 × 900, waits for it to settle, and saves the top of the page as WebP.
// Look at each one before committing: it is a picture of someone else's site.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

type Entry = { id: string; url: string };
const root = process.cwd(), dir = join(root, "public", "showcase");
const entries = JSON.parse(readFileSync(join(root, "src/data/showcase.json"), "utf8")) as Entry[];
const args = process.argv.slice(2), ids = args.filter((a) => !a.startsWith("--")), all = args.includes("--all");
const todo = entries.filter((e) => ids.length ? ids.includes(e.id) : all || !existsSync(join(dir, `${e.id}.webp`)));
if (!todo.length) { console.log(entries.length ? "Every showcase entry has a screenshot." : "src/data/showcase.json has no entries yet."); process.exit(0); }

mkdirSync(dir, { recursive: true });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
const cdp = await page.context().newCDPSession(page);
for (const e of todo) {
  await page.goto(e.url, { waitUntil: "load", timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.waitForTimeout(3000); // animations past their first frames
  const { data } = await cdp.send("Page.captureScreenshot", { format: "webp", quality: 80, clip: { x: 0, y: 0, width: 1440, height: 900, scale: 1 } });
  writeFileSync(join(dir, `${e.id}.webp`), Buffer.from(data, "base64"));
  console.log(`public/showcase/${e.id}.webp  ${e.url}`);
}
await browser.close();
