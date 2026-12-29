// pnpm posters [slug…] [--og] [--light] [--small] [--site] [--base=http://localhost:3000] — run on your machine, never in CI or the hosted build.
//
// Starts the dev server (or uses --base), opens every animated piece with Playwright in the Chrome installed here, paused
// at its posterT, and screenshots the stage: 1200 wide at the piece's aspect (960 × 1200 for a 4 / 5 piece), WebP at
// quality 80, once in its default look, once per glyph style and once transparent on white. Writes public/posters/<slug>.webp,
// <slug>-<style>.webp and <slug>-light.webp (--light makes only the light ones), and from the default look <slug>-small.webp,
// 720 px wide for phones and cards, and <slug>-thumb.webp, 400 px for strips of little pictures (--small makes only those two, from
// the pictures already there, in seconds). It records a hash of each piece's source in public/posters/manifest.json, which
// `pnpm check:posters` (part of `pnpm build`) compares. Commit public/posters afterwards.
//
// Then a 1200 × 630 social card per piece (public/social/animations/<slug>.jpg) and, where motion is the point and ffmpeg
// is installed, a 4 s muted clip for og:video (<slug>.mp4). --og makes only those.
// --site makes only the site's own card, public/og.jpg. Raise its version in src/lib/site.ts afterwards: apps keep the old one.
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { PHONE, SMALL, THUMB, heroPiece, isPainted, manifestPath, phonePoster, pieceSlugs, postersDir, posterFiles, readManifest, root, smallPoster, sourceHash, thumbPoster, versionsPath, versionsText } from "./poster-files.ts";

const flags = process.argv.slice(2).filter((a) => a.startsWith("--")), only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const ogOnly = flags.includes("--og"), lightOnly = flags.includes("--light"), siteOnly = flags.includes("--site"), smallOnly = flags.includes("--small");
const slugs = pieceSlugs().filter((s) => !only.length || only.includes(s));
if (only.length && slugs.length !== only.length) throw new Error(`No piece called ${only.filter((s) => !slugs.includes(s)).join(", ")}`);
/** Pieces whose motion is the point get a clip for og:video. */
const CLIPS = ["fluid-hero", "medusa", "globe"];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// The dev server, unless one was given, or nothing has to be drawn.
let dev: ChildProcess | undefined;
let base = flags.find((f) => f.startsWith("--base="))?.slice(7).replace(/\/$/, "");
if (!base && !smallOnly) {
  const port = 3400 + Math.floor(Math.random() * 400);
  base = `http://localhost:${port}`;
  dev = spawn(join(root, "node_modules", ".bin", "next"), ["dev", "-p", String(port)], { stdio: ["ignore", "ignore", "inherit"], detached: true });
  process.on("exit", () => { try { process.kill(-dev!.pid!); } catch { /* already gone */ } });
  console.log(`Starting the dev server on ${base}…`);
  let up = false;
  for (let i = 0; i < 240 && !up; i++) { await sleep(500); try { up = (await fetch(`${base}/lab/poster/`)).ok; } catch { /* not up yet */ } }
  if (!up) throw new Error("The dev server did not start. Is another `next dev` running here? Pass --base=<its url> to use it.");
}

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" }).catch((e: Error) => {
  throw new Error(`Could not start Chrome (${e.message.split("\n")[0]}). Install Google Chrome, or set CHROME to a Chromium-based browser.`);
});
const page = await browser.newPage({ viewport: { width: 1280, height: 1300 }, deviceScaleFactor: 1 });
const cdp = await page.context().newCDPSession(page);
// The dev server's badge sits over the page's corner: keep it out of the pictures.
const hideDev = "nextjs-portal { display: none !important; }";

/** Opens a poster page and waits for its stage, the font and the first frames. Returns the stage's box. */
async function open(p: Page, url: string, settle = 1600) {
  await p.goto(url);
  await p.addStyleTag({ content: hideDev });
  const el = p.locator("[data-poster]");
  await el.waitFor({ timeout: 60_000 });
  await p.evaluate(() => document.fonts.ready.then(() => true));
  await sleep(settle); // media to load and decode, the glyph atlas, the sought frame
  const b = (await el.boundingBox())!;
  return { x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.width), height: Math.round(b.height) };
}

/** A screenshot of the box straight from Chrome, which encodes WebP and JPEG itself (no image packages). */
async function capture(box: { x: number; y: number; width: number; height: number }, format: "webp" | "jpeg", quality: number) {
  const { data } = await cdp.send("Page.captureScreenshot", { format, quality, clip: { ...box, scale: 1 } });
  return Buffer.from(data, "base64");
}

/** Part of a poster at another width, as WebP. Chrome does the scaling. */
const cut = async (webp: Buffer, from: { x: number; width: number }, width: number, quality: number) => Buffer.from(await page.evaluate(async ({ data, from, width, quality }) => {
  const whole = await (await fetch(`data:image/webp;base64,${data}`)).blob(), { height, width: full } = await createImageBitmap(whole), part = Math.min(from.width, full);
  const picture = await createImageBitmap(whole, from.x, 0, part, height, { resizeWidth: width, resizeHeight: Math.round((height * width) / part), resizeQuality: "high" });
  const canvas = new OffscreenCanvas(picture.width, picture.height);
  canvas.getContext("2d")!.drawImage(picture, 0, 0);
  const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: "image/webp", quality })).arrayBuffer());
  let text = "";
  for (const b of bytes) text += String.fromCharCode(b);
  return btoa(text);
}, { data: webp.toString("base64"), from, width, quality }), "base64");
/** <slug>-small.webp and <slug>-thumb.webp, and for the home page's first world <slug>-phone.webp. */
async function makeSmall(slug: string) {
  const big = readFileSync(join(postersDir, `${slug}.webp`)), whole = { x: 0, width: Infinity }, small = await cut(big, whole, SMALL, 0.75), thumb = await cut(big, whole, THUMB, 0.7);
  writeFileSync(join(postersDir, smallPoster(slug)), small);
  writeFileSync(join(postersDir, thumbPoster(slug)), thumb);
  if (slug === heroPiece()) writeFileSync(join(postersDir, phonePoster(slug)), await cut(big, PHONE, PHONE.width, 0.6));
  return small.length + thumb.length;
}
if (smallOnly) {
  let total = 0;
  for (const slug of slugs) total += await makeSmall(slug);
  console.log(`${slugs.length} small posters and thumbnails, ${(total / 1024 / 1024).toFixed(2)} MB`);
  await browser.close();
  process.exit();
}

/**
 * Art on white has to stay readable at default settings: the glyphs' median contrast with white is at least 3:1 (WCAG's
 * figure for graphics), or at least what it is on black for a piece that is quiet by design there too. A painted scene
 * covers the page with its own pale sky or wall as well, so there it is the strongest tenth of the ink that has to reach it.
 */
const MIN_CONTRAST = 3;
const faint: string[] = [];
/** The contrast of the ink with its page, at a share of the way from faintest to strongest: every drawn pixel (alpha over half) as it lands on white, or on black. */
const inkOnWhite = (at: number, onBlack = false) => page.evaluate(({ at, onBlack }) => {
  const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const ratios: number[] = [];
  for (const c of document.querySelectorAll<HTMLCanvasElement>("[data-poster] canvas")) {
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    for (let i = 0; i < d.length; i += 4 * 7) {
      const a = d[i + 3] / 255;
      if (a < 0.5) continue;
      const [r, g, b] = [0, 1, 2].map((k) => d[i + k] * a + (onBlack ? 0 : 255 * (1 - a))), Y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      ratios.push(onBlack ? (Y + 0.05) / 0.05 : 1.05 / (Y + 0.05));
    }
  }
  // A piece drawn in the DOM (text effects): its text colour.
  if (!ratios.length) {
    const el = document.querySelector("[data-poster] .te-cell, [data-poster] span");
    const m = el ? /\d+(\.\d+)?/g[Symbol.match](getComputedStyle(el).color)?.map(Number) : null;
    if (m) { const Y = 0.2126 * lin(m[0]) + 0.7152 * lin(m[1]) + 0.0722 * lin(m[2]); ratios.push(onBlack ? (Y + 0.05) / 0.05 : 1.05 / (Y + 0.05)); }
  }
  ratios.sort((a, b) => a - b);
  return ratios[Math.floor(ratios.length * at)] ?? 0;
}, { at, onBlack });

// The site's own card, a little finer than the rest: it is the one most people see.
if (siteOnly) {
  await page.setViewportSize({ width: 1200, height: 760 });
  const data = await capture(await open(page, `${base}/lab/poster/?site=1`), "jpeg", 90);
  writeFileSync(join(root, "public", "og.jpg"), data);
  console.log(`og.jpg ${(data.length / 1024).toFixed(0)} KB`);
  await browser.close();
  if (dev) process.kill(-dev.pid!);
  process.exit();
}

if (!ogOnly) {
  mkdirSync(postersDir, { recursive: true });
  const manifest = readManifest();
  let total = 0;
  for (const slug of slugs) {
    for (const file of posterFiles(slug)) {
      const style = file.slice(slug.length + 1, -".webp".length);
      if (lightOnly && style !== "light") continue;
      const box = await open(page, `${base}/lab/poster/?p=${slug}${style === "light" ? "&light=1" : style ? `&s=${style}` : ""}`);
      const data = await capture(box, "webp", 80);
      writeFileSync(join(postersDir, file), data);
      total += data.length;
      let note = "";
      if (style === "light") {
        const at = isPainted(slug) ? 0.9 : 0.5, ink = await inkOnWhite(at);
        await open(page, `${base}/lab/poster/?p=${slug}`);
        const black = await inkOnWhite(at, true);
        note = ink ? `  ink on white ${ink.toFixed(1)}:1 (on black ${black.toFixed(1)}:1)` : "  nothing drawn at posterT";
        if (ink && ink < Math.min(MIN_CONTRAST, black - 0.05)) faint.push(`${slug} (${ink.toFixed(1)}:1 on white, ${black.toFixed(1)}:1 on black)`);
      }
      console.log(`${(slug + (style ? ` ${style}` : "")).padEnd(30)} ${box.width}×${box.height} ${(data.length / 1024).toFixed(0).padStart(4)} KB${note}`);
    }
    if (!lightOnly) await makeSmall(slug);
    manifest.pieces[slug] = { source: sourceHash(slug), files: posterFiles(slug) };
    writeFileSync(manifestPath, JSON.stringify({ pieces: Object.fromEntries(Object.entries(manifest.pieces).sort(([a], [b]) => a.localeCompare(b))) }, null, 2) + "\n");
  }
  console.log(`\n${(total / 1024 / 1024).toFixed(2)} MB written to public/posters`);
  writeFileSync(versionsPath, versionsText());
  if (faint.length) { console.error(`Too faint on white at default settings: ${faint.join(", ")}`); process.exitCode = 1; }
}

// Social cards: the posterT frame full bleed, with the piece's name.
if (lightOnly) { await browser.close(); if (dev) process.kill(-dev.pid!); process.exit(); }
const og = join(root, "public", "social", "animations");
mkdirSync(og, { recursive: true });
await page.setViewportSize({ width: 1200, height: 700 });
for (const slug of slugs) {
  const data = await capture(await open(page, `${base}/lab/poster/?p=${slug}&og=1`), "jpeg", 82);
  writeFileSync(join(og, `${slug}.jpg`), data);
  console.log(`${`og ${slug}`.padEnd(30)} ${(data.length / 1024).toFixed(0).padStart(4)} KB`);
}

// Clips for og:video: 4 s of the running piece, muted (no audio track), where ffmpeg is installed.
let ffmpeg = true;
try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); } catch { ffmpeg = false; console.log("ffmpeg not found: no og:video clips"); }
for (const slug of ffmpeg ? slugs.filter((s) => CLIPS.includes(s)) : []) {
  const box = await open(page, `${base}/lab/poster/?p=${slug}&og=1&live=1`, 2500); // past the first frames, so the loop starts in motion
  const tmp = join(tmpdir(), `asciiui-clip-${slug}-${process.pid}`), stamps: number[] = [];
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
  const on = (m: { data: string; metadata: { timestamp?: number }; sessionId: number }) => {
    stamps.push(m.metadata.timestamp ?? 0);
    writeFileSync(join(tmp, `${String(stamps.length).padStart(5, "0")}.jpg`), Buffer.from(m.data, "base64"));
    void cdp.send("Page.screencastFrameAck", { sessionId: m.sessionId });
  };
  cdp.on("Page.screencastFrame", on);
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, everyNthFrame: 1 });
  await sleep(4000);
  await cdp.send("Page.stopScreencast"); await sleep(300);
  cdp.off("Page.screencastFrame", on);
  let list = "";
  for (let i = 0; i < stamps.length; i++) list += `file '${join(tmp, `${String(i + 1).padStart(5, "0")}.jpg`)}'\nduration ${Math.max(0.001, (stamps[i + 1] ?? stamps[i] + 1 / 30) - stamps[i]).toFixed(4)}\n`;
  writeFileSync(join(tmp, "list.txt"), list);
  const file = join(og, `${slug}.mp4`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(tmp, "list.txt"), "-an", "-vf",
    `crop=${box.width}:${box.height}:${box.x}:${box.y},fps=30,scale=960:-2:flags=lanczos`, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "31", "-preset", "slow", "-movflags", "+faststart", file]);
  rmSync(tmp, { recursive: true, force: true });
  console.log(`${`clip ${slug}`.padEnd(30)} ${(readFileSync(file).length / 1024).toFixed(0).padStart(4)} KB, ${stamps.length} frames`);
}

await browser.close();
if (dev) process.kill(-dev.pid!);
