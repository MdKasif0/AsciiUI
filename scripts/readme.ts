// pnpm readme [name…] [--base=http://localhost:3000] — run on your machine, never in CI or the hosted build.
//
// Draws the README's pictures from the site itself and writes them to .github/readme/ (not part of the website): the
// moving scenes, the charts (counted from the sources), and stills of the home page and two templates. The logo
// (logo.svg) and the banner (banner.webp, also the social image) are the owner's, and stay as they are. Run it
// after adding items or changing what they show, then commit the folder. Needs Google Chrome, ffmpeg and img2webp
// (macOS: brew install ffmpeg webp).
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { root } from "./poster-files.ts";

/** The scenes in the gallery: slug, the second each starts from, and props that suit a small picture (no labels; columns that fill 640px exactly). */
const SCENES: [string, number, object?][] = [["solar-eclipse", 3], ["campfire", 2], ["koi-pond", 4], ["ringed-planet", 6, { callouts: false }], ["desert-highway", 1, { cols: 128 }], ["lantern-bridge", 2]];
const TEMPLATES = ["ride-hero", "galleon-hero"];
const FPS = 12, FADE = 8; // frames that blend into the start, so a scene that never repeats still loops softly

const args = process.argv.slice(2), only = args.filter((a) => !a.startsWith("--")), want = (name: string) => !only.length || only.includes(name);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const out = join(root, ".github", "readme"), tmp = join(tmpdir(), `asciiui-readme-${process.pid}`);
mkdirSync(out, { recursive: true });

// The dev server, unless one was given (as in pnpm posters).
let dev: ChildProcess | undefined, base = args.find((a) => a.startsWith("--base="))?.slice(7).replace(/\/$/, "");
if (!base) {
  const port = 3400 + Math.floor(Math.random() * 400);
  base = `http://localhost:${port}`;
  dev = spawn(join(root, "node_modules", ".bin", "next"), ["dev", "-p", String(port)], { stdio: ["ignore", "ignore", "inherit"], detached: true });
  process.on("exit", () => { try { process.kill(-dev!.pid!); } catch { /* already gone */ } });
  console.log(`Starting the dev server on ${base}…`);
  let up = false;
  for (let i = 0; i < 240 && !up; i++) { await sleep(500); try { up = (await fetch(`${base}/lab/readme/`)).ok; } catch { /* not up yet */ } }
  if (!up) throw new Error("The dev server did not start. Is another `next dev` running here? Pass --base=<its url> to use it.");
}
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });

/** A page with nothing behind its content, so rounded corners stay clear on GitHub's light and dark themes. */
async function open(url: string, width: number, height: number, scale = 1) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  await page.goto(base + url);
  await page.addStyleTag({ content: "nextjs-portal, header.sticky { display: none !important } html, body, main { background: transparent !important }" });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  return page;
}
const round = (page: Page, selector: string, css: string) => page.addStyleTag({ content: `${selector} { border-radius: 20px !important; overflow: hidden !important; ${css} }` });
const shot = (page: Page, selector: string) => page.locator(selector).first().screenshot({ omitBackground: true });
const webp = (name: string, files: string[], quality: number, ms = 0) => {
  const file = join(out, `${name}.webp`);
  execFileSync("img2webp", [...(ms ? ["-loop", "0"] : []), "-lossy", "-q", String(quality), "-m", "6", ...(ms ? ["-d", String(ms)] : []), ...files, "-o", file], { stdio: "ignore" });
  console.log(`${`${name}.webp`.padEnd(28)} ${(statSync(file).size / 1024).toFixed(0).padStart(5)} KB`);
};
async function still(name: string, page: Page, selector: string) {
  const file = join(tmp, `${name}.png`);
  mkdirSync(tmp, { recursive: true });
  writeFileSync(file, await shot(page, selector));
  webp(name, [file], 86);
}
/** A loop: frames from window.__clip, the last few blended into the first; and its first frame, for reduced motion. */
async function loop(name: string, page: Page, selector: string, start: number, seconds: number, quality: number) {
  const dir = join(tmp, name), frames = seconds * FPS, file = (i: number, set = "") => join(dir, `${set}${String(i).padStart(4, "0")}.png`);
  mkdirSync(dir, { recursive: true });
  await page.waitForFunction(() => typeof window.__clip === "function");
  await sleep(1500); // the glyph atlas and the first frame
  for (let i = 0; i < frames + FADE; i++) {
    await page.evaluate((t) => window.__clip!(t, 0), start + i / FPS);
    writeFileSync(file(i), await shot(page, selector));
  }
  // Frame i of the opening is the frame after the end, fading into the real opening.
  for (let i = 0; i < FADE; i++) {
    const k = ((i + 1) / (FADE + 1)).toFixed(3);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file(frames + i), "-i", file(i), "-filter_complex", `[0]format=gbrap[a];[1]format=gbrap[b];[a][b]blend=all_expr='A*(1-${k})+B*${k}',format=rgba`, "-update", "1", "-frames:v", "1", file(i, "f")]);
  }
  webp(name, Array.from({ length: frames }, (_, i) => (i < FADE ? file(i, "f") : file(i))), quality, Math.round(1000 / FPS));
  webp(`${name}-still`, [file(FADE)], 80);
}

if (want("charts")) {
  const page = await open("/lab/readme/", 1400, 1600, 2);
  await round(page, "[data-shot]", "");
  await still("charts", page, "[data-shot=charts]");
  await page.close();
}
for (const [slug, start, props] of SCENES) {
  if (!want(slug)) continue;
  const page = await open(`/lab/poster/?p=${slug}&clip=1&w=640&h=400${props ? `&props=${encodeURIComponent(JSON.stringify(props))}` : ""}`, 800, 700);
  await page.locator("[data-poster]").waitFor({ timeout: 60_000 });
  await round(page, "[data-poster]", "");
  await loop(slug, page, "[data-poster]", start, 4, 55);
  await page.close();
}
if (want("how")) {
  const page = await open("/", 1440, 1000, 2);
  const list = "section[aria-labelledby=how-title] ol";
  await round(page, list, "background: #000; padding: 40px;");
  // A still has nothing to press: no hints or Pause button, and headings that fit the padded width.
  await page.addStyleTag({ content: `${list} h3 { font-size: 64px !important } ${list} li > div > p:last-child, ${list} button:not([aria-pressed]), ${list} .justify-between { display: none !important } ${list} .pb-5 { padding-bottom: 0 !important }` });
  await page.locator(list).scrollIntoViewIfNeeded();
  await sleep(4000);
  await still("how", page, list);
  await page.close();
}
if (want("components")) {
  const page = await open("/", 1440, 1200, 2);
  const grid = "section[aria-labelledby=featured-title] ul";
  await round(page, grid, "background: #000;");
  await page.locator(grid).scrollIntoViewIfNeeded();
  await sleep(4000);
  await still("components", page, grid);
  await page.close();
}
for (const slug of TEMPLATES) {
  if (!want(slug)) continue;
  const page = await open(`/templates/${slug}/preview/`, 1440, 810);
  await page.addStyleTag({ content: "button[aria-label*=ause], button[aria-label*=lay] { visibility: hidden !important }" });
  await sleep(4000);
  const data = (await page.screenshot()).toString("base64");
  await page.setContent(`<body style="margin:0;background:transparent"><img style="display:block;width:1440px;border-radius:24px" src="data:image/png;base64,${data}">`);
  await still(slug, page, "img");
  await page.close();
}
rmSync(tmp, { recursive: true, force: true });
await browser.close();
if (dev) { try { process.kill(-dev.pid!); } catch { /* already gone */ } }
process.exit();
