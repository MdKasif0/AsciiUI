// pnpm posters [base-url] — a still poster for every animated piece, in its default look and in each style.
// Drives the Chrome on this machine over the DevTools protocol (no packages), with reduced motion on, so
// each stage draws its posterT frame. Writes public/posters/<slug>.webp and <slug>-<style>.webp; commit them.
// Run it with the dev server or `pnpm preview` up, after changing a piece's look.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { manifestPath, pieceSlugs, postersDir, posterFiles, readManifest, root, sourceHash } from "./poster-files.ts";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const only = process.argv[3];
const chromeCandidates = [
  process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].filter((p): p is string => Boolean(p));
const chromePath = chromeCandidates.find((p) => existsSync(p)) ?? chromeCandidates[0];
const root = process.cwd(), out = join(root, "public", "posters");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// The dev server, unless one was given.
let dev: ChildProcess | undefined;
let base = flags.find((f) => f.startsWith("--base="))?.slice(7).replace(/\/$/, "");
if (!base) {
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

if (!ogOnly) {
  mkdirSync(postersDir, { recursive: true });
  const manifest = readManifest();
  let total = 0;
  for (const slug of slugs) {
    for (const file of posterFiles(slug)) {
      const style = file.slice(slug.length + 1, -".webp".length);
      const box = await open(page, `${base}/lab/poster/?p=${slug}${style ? `&s=${style}` : ""}`);
      const data = await capture(box, "webp", 80);
      writeFileSync(join(postersDir, file), data);
      total += data.length;
      console.log(`${(slug + (style ? ` ${style}` : "")).padEnd(30)} ${box.width}×${box.height} ${(data.length / 1024).toFixed(0).padStart(4)} KB`);
    }
    manifest.pieces[slug] = { source: sourceHash(slug), files: posterFiles(slug) };
    writeFileSync(manifestPath, JSON.stringify({ pieces: Object.fromEntries(Object.entries(manifest.pieces).sort(([a], [b]) => a.localeCompare(b))) }, null, 2) + "\n");
  }
  console.log(`\n${(total / 1024 / 1024).toFixed(2)} MB written to public/posters`);
}

// Social cards: the posterT frame full bleed, with the piece's name.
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
