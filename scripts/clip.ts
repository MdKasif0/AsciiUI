// pnpm clip <slug> [--preset name] [--seconds 8] [--ratio 4:5|16:9|1:1] [--start 0] [--no-end-card] [--base=http://localhost:3000]
//
// A video of one animated piece for posting on X, made on your machine (never in CI or the hosted build). It opens the
// piece full bleed on /lab/poster with Playwright in the Chrome installed here, and draws it one frame at a time: the
// piece is paused and sought to t = start + i / 60, so the clip is perfectly smooth on any machine, however slow. Text
// effects has no seek, so for it the page's clock is stepped instead. Each frame is saved as a JPEG and ffmpeg encodes
// them (H.264, yuv420p, CRF 18, +faststart, no audio track). The last second fades to an end card: the wordmark and
// the piece's address.
//
// Writes clips/<slug>.mp4 (or <slug>-<preset>-<ratio>.mp4 when those aren't the defaults) and clips/<slug>.txt, a
// draft post under 280 characters as X counts them. clips/ is not committed.
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { readPieceMeta } from "../src/lib/animation-meta.ts";
import { installCommand, registryName, SITE } from "../src/lib/install.ts";
import { pieceSlugs, root } from "./poster-files.ts";

const FPS = 60;
const RATIOS = { "4:5": [1080, 1350], "16:9": [1920, 1080], "1:1": [1080, 1080] } as const;
type Ratio = keyof typeof RATIOS;

const args = process.argv.slice(2);
const option = (name: string) => {
  const i = args.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (i < 0) return undefined;
  return args[i].includes("=") ? args[i].split("=").slice(1).join("=") : args[i + 1];
};
const valued = new Set(["--preset", "--seconds", "--ratio", "--start"]);
const slug = args.find((a, i) => !a.startsWith("--") && !valued.has(args[i - 1] ?? ""));
const fail = (message: string): never => { console.error(message); process.exit(1); };

if (!slug) fail("Usage: pnpm clip <slug> [--preset name] [--seconds 8] [--ratio 4:5|16:9|1:1] [--no-end-card]");
if (!pieceSlugs().includes(slug!)) fail(`No piece called ${slug}. Pieces: ${pieceSlugs().join(", ")}`);
const meta = readPieceMeta(slug!);

// Presets by key (oldMonitor) or by name ("Old monitor"), read from the engine so the list can't drift.
const presets = [...readFileSync(join(root, "src/animations/runtime/core.ts"), "utf8").matchAll(/^ {2}(\w+): \{ name: "([^"]+)"/gm)].map((m) => ({ key: m[1], name: m[2] }));
const presetArg = option("preset");
const squash = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const preset = presetArg ? presets.find((p) => squash(p.key) === squash(presetArg) || squash(p.name) === squash(presetArg))?.key : undefined;
if (presetArg && !preset) fail(`No preset called ${presetArg}. Presets: ${presets.map((p) => p.key).join(", ")}`);
const ratio = (option("ratio") ?? "4:5") as Ratio;
if (!(ratio in RATIOS)) fail(`--ratio is one of ${Object.keys(RATIOS).join(", ")}`);
const seconds = Number(option("seconds") ?? 8), start = Number(option("start") ?? 0);
if (!(seconds >= 1 && seconds <= 60)) fail("--seconds is 1 to 60");
const endCard = !args.includes("--no-end-card");
const [w, h] = RATIOS[ratio];

let ffmpeg = true;
try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); } catch { ffmpeg = false; }
if (!ffmpeg) fail("pnpm clip needs ffmpeg (macOS: brew install ffmpeg).");

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// The dev server, unless one was given (as in pnpm posters).
let dev: ChildProcess | undefined;
let base = option("base")?.replace(/\/$/, "");
if (!base) {
  const port = 3400 + Math.floor(Math.random() * 400);
  base = `http://localhost:${port}`;
  dev = spawn(join(root, "node_modules", ".bin", "next"), ["dev", "-p", String(port)], { stdio: ["ignore", "ignore", "inherit"], detached: true });
  process.on("exit", () => { try { process.kill(-dev!.pid!); } catch { /* already gone */ } });
  console.log(`Starting the dev server on ${base}…`);
  let up = false;
  for (let i = 0; i < 240 && !up; i++) { await sleep(500); try { up = (await fetch(`${base}/lab/poster/`)).ok; } catch { /* not up yet */ } }
  if (!up) fail("The dev server did not start. Is another `next dev` running here? Pass --base=<its url> to use it.");
}

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" }).catch((e: Error) =>
  fail(`Could not start Chrome (${e.message.split("\n")[0]}). Install Google Chrome, or set CHROME to a Chromium-based browser.`));
// Taller than the clip: the poster page sits under the site's header, and the frame is cut from the piece's own box.
const page = await browser.newPage({ viewport: { width: w, height: h + 200 }, deviceScaleFactor: 1 });
const dom = meta.slug === "text-effect"; // the one piece drawn in the DOM, with no seek
if (dom) await page.clock.install();
await page.goto(`${base}/lab/poster/?p=${slug}&clip=1&w=${w}&h=${h}${preset ? `&preset=${preset}` : ""}`);
await page.locator("[data-poster]").waitFor({ timeout: 60_000 });
await page.evaluate(() => document.fonts.ready.then(() => true));
await page.waitForFunction(() => typeof window.__clip === "function");
await sleep(1500); // media, the glyph atlas and the first frame
if (dom) await page.clock.pauseAt(Date.now() + 60_000);
const box = (await page.locator("[data-poster]").boundingBox())!;
const clip = { x: Math.round(box.x), y: Math.round(box.y), width: w, height: h };

const frames = Math.round(seconds * FPS), tmp = join(tmpdir(), `asciiui-clip-${slug}-${process.pid}`);
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
const began = Date.now();
for (let i = 0; i < frames; i++) {
  const t = start + i / FPS;
  // The last second fades to the end card over a quarter of a second, then holds it.
  const intoEnd = endCard ? (i - (frames - FPS)) / (FPS * 0.25) : -1;
  const end = Math.max(0, Math.min(1, intoEnd));
  if (dom) {
    // The page's clock is paused: start the frame, then step the clock one frame, which runs its animation frames.
    await page.evaluate(([t, end]) => { void window.__clip!(t, end); }, [t, end] as const);
    await page.clock.runFor(1000 / FPS);
  } else await page.evaluate(([t, end]) => window.__clip!(t, end), [t, end] as const);
  writeFileSync(join(tmp, `${String(i).padStart(5, "0")}.jpg`), await page.screenshot({ type: "jpeg", quality: 92, clip }));
  if (i % FPS === FPS - 1) process.stdout.write(`\r${slug}: ${i + 1} of ${frames} frames`);
}
console.log(` in ${((Date.now() - began) / 1000).toFixed(0)} s`);
await browser.close();
if (dev) { try { process.kill(-dev.pid!); } catch { /* already gone */ } }

const clips = join(root, "clips");
mkdirSync(clips, { recursive: true });
const name = [slug, preset && preset !== meta.defaultPreset ? preset : "", ratio !== "4:5" ? ratio.replace(":", "x") : ""].filter(Boolean).join("-");
const file = join(clips, `${name}.mp4`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(tmp, "%05d.jpg"), "-an",
  "-vf", "scale=in_range=pc:out_range=tv,format=yuv420p", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-color_range", "tv", "-preset", "veryfast", "-crf", "18", "-movflags", "+faststart", file]);
rmSync(tmp, { recursive: true, force: true });

// The draft post: name, what it's for, the install command and the link. Nothing else, so nothing in it can be untrue.
const link = `${SITE}/animations/${slug}`;
const post = `${meta.name}: ${meta.use.charAt(0).toLowerCase()}${meta.use.slice(1)}. Made of text characters, free and MIT.\n\n${installCommand(registryName("animation", slug!))}\n\n${link}`;
// X counts every link as 23 characters, whatever its length.
const weighted = post.replace(/https?:\/\/\S+/g, "x".repeat(23)).length;
if (weighted > 280) fail(`The draft post is ${weighted} characters as X counts them; shorten meta.use for ${slug}.`);
writeFileSync(join(clips, `${slug}.txt`), post + "\n");
console.log(`clips/${name}.mp4  ${(statSync(file).size / 1024 / 1024).toFixed(1)} MB, ${w}×${h}, ${frames} frames at ${FPS} fps`);
console.log(`clips/${slug}.txt  ${weighted} of 280 characters`);
