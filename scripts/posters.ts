// pnpm posters [base-url] [slug] [--og] — a still poster for every animated piece, in its default look and in each style,
// then a 1200 × 630 social card per piece (public/social/animations/<slug>.jpg) and, where motion is the point and ffmpeg is
// installed, a 4 s muted clip for og:video (<slug>.mp4). --og makes only the cards and clips.
// Drives the Chrome on this machine over the DevTools protocol (no packages), with reduced motion on, so
// each stage draws its posterT frame. Writes public/posters/<slug>.webp and <slug>-<style>.webp; commit them.
// Run it with the dev server or `pnpm preview` up, after changing a piece's look.
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--")), ogOnly = process.argv.includes("--og");
const base = (args[0] ?? "http://localhost:3000").replace(/\/$/, "");
const only = args[1];
/** Pieces whose motion is the point get a clip for og:video. */
const CLIPS = ["fluid-hero", "medusa", "globe"];
const chromePath = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const root = process.cwd(), out = join(root, "public", "posters");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const slugs = readdirSync(join(root, "src/animations/pieces")).filter((f) => f.endsWith(".tsx")).map((f) => f.slice(0, -4)).filter((s) => !only || s === only);
const styles = [...(/export type StyleName = ([^;]+);/.exec(readFileSync(join(root, "src/animations/runtime/ascii-stage.tsx"), "utf8"))?.[1] ?? "").matchAll(/"(\w+)"/g)].map((m) => m[1]);
// Pieces drawn in the DOM have no glyph style: they get one poster.
const domOnly = new Set(slugs.filter((s) => !readFileSync(join(root, "src/animations/pieces", `${s}.tsx`), "utf8").includes("../runtime/ascii-stage")));

const port = 9300 + Math.floor(Math.random() * 500), profile = join(tmpdir(), `asciiui-posters-${port}`);
const chrome = spawn(chromePath, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
let list: { type: string; webSocketDebuggerUrl: string }[] | undefined;
for (let i = 0; i < 80 && !list; i++) { await sleep(250); try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch { /* not up yet */ } }
if (!list) throw new Error(`Chrome did not start (${chromePath}). Set CHROME to its path.`);
const ws = new WebSocket(list.find((t) => t.type === "page")!.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const waiting = new Map<number, (v: Record<string, unknown>) => void>();
const events: ((m: { method: string; params: Record<string, unknown> }) => void)[] = [];
ws.addEventListener("message", (e) => { const m = JSON.parse(String(e.data)); if (m.id && waiting.has(m.id)) { waiting.get(m.id)!(m.result ?? {}); waiting.delete(m.id); } else if (m.method) events.forEach((f) => f(m)); });
const send = (method: string, params = {}) => new Promise<Record<string, unknown>>((r) => { const i = ++id; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression: string) => ((await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result as { value?: unknown })?.value;

await send("Emulation.setDeviceMetricsOverride", { width: 800, height: 1100, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
mkdirSync(out, { recursive: true });
let total = 0;
const frame = async (url: string) => {
  await send("Page.navigate", { url });
  let box: number[] | undefined;
  for (let i = 0; i < 40 && !box; i++) { await sleep(150); box = (await ev(`(() => { const b = document.querySelector("[data-poster]")?.getBoundingClientRect(); return b ? [b.x, b.y, b.width, b.height] : undefined; })()`)) as number[] | undefined; }
  if (!box) throw new Error(`${url}: the poster page did not render`);
  await ev("document.fonts.ready.then(() => true)");
  return box;
};
for (const slug of ogOnly ? [] : slugs) {
  for (const style of domOnly.has(slug) ? [""] : ["", ...styles]) {
    const box = await frame(`${base}/lab/poster/?p=${slug}${style ? `&s=${style}` : ""}`);
    await sleep(1600); // media to load and decode, the font atlas, the first frame
    const shot = await send("Page.captureScreenshot", { format: "webp", quality: 72, clip: { x: box[0], y: box[1], width: box[2], height: box[3], scale: 1 } });
    const file = join(out, `${slug}${style ? `-${style}` : ""}.webp`), data = Buffer.from(String(shot.data), "base64");
    writeFileSync(file, data);
    total += data.length;
    console.log(`${(slug + (style ? ` ${style}` : "")).padEnd(30)} ${(data.length / 1024).toFixed(0).padStart(4)} KB`);
  }
}
if (!ogOnly) console.log(`\n${(total / 1024 / 1024).toFixed(2)} MB in public/posters`);

// Social cards: the posterT frame full bleed, with the piece's name.
const og = join(root, "public", "social", "animations");
mkdirSync(og, { recursive: true });
await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 700, deviceScaleFactor: 1, mobile: false });
for (const slug of slugs) {
  const box = await frame(`${base}/lab/poster/?p=${slug}&og=1`);
  await sleep(1600);
  const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 82, clip: { x: box[0], y: box[1], width: box[2], height: box[3], scale: 1 } });
  const data = Buffer.from(String(shot.data), "base64");
  writeFileSync(join(og, `${slug}.jpg`), data);
  console.log(`${`og ${slug}`.padEnd(30)} ${(data.length / 1024).toFixed(0).padStart(4)} KB`);
}

// Clips for og:video: 4 s of the running piece, muted (no audio track), where ffmpeg is installed.
let ffmpeg = true;
try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); } catch { ffmpeg = false; console.log("ffmpeg not found: no og:video clips"); }
if (ffmpeg) {
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  for (const slug of slugs.filter((s) => CLIPS.includes(s))) {
    const box = await frame(`${base}/lab/poster/?p=${slug}&og=1`);
    await sleep(2500); // past the first frames, so the loop starts in motion
    const tmp = join(tmpdir(), `asciiui-clip-${slug}-${port}`), stamps: number[] = [];
    rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
    const on = (m: { method: string; params: Record<string, unknown> }) => {
      if (m.method !== "Page.screencastFrame") return;
      stamps.push((m.params.metadata as { timestamp: number }).timestamp);
      writeFileSync(join(tmp, `${String(stamps.length).padStart(5, "0")}.jpg`), Buffer.from(String(m.params.data), "base64"));
      void send("Page.screencastFrameAck", { sessionId: m.params.sessionId });
    };
    events.push(on);
    await send("Page.startScreencast", { format: "jpeg", quality: 90, everyNthFrame: 1 });
    await sleep(4000);
    await send("Page.stopScreencast"); await sleep(300);
    events.splice(events.indexOf(on), 1);
    let list = "";
    for (let i = 0; i < stamps.length; i++) list += `file '${join(tmp, `${String(i + 1).padStart(5, "0")}.jpg`)}'\nduration ${Math.max(0.001, (stamps[i + 1] ?? stamps[i] + 1 / 30) - stamps[i]).toFixed(4)}\n`;
    writeFileSync(join(tmp, "list.txt"), list);
    const file = join(og, `${slug}.mp4`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(tmp, "list.txt"), "-an", "-vf",
      `crop=${box[2]}:${box[3]}:${box[0]}:${box[1]},fps=30,scale=960:-2:flags=lanczos`, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "31", "-preset", "slow", "-movflags", "+faststart", file]);
    rmSync(tmp, { recursive: true, force: true });
    console.log(`${`clip ${slug}`.padEnd(30)} ${(readFileSync(file).length / 1024).toFixed(0).padStart(4)} KB, ${stamps.length} frames`);
  }
}
ws.close(); chrome.kill(); await sleep(300);
rmSync(profile, { recursive: true, force: true });
