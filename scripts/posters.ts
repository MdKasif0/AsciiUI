// pnpm posters [base-url] — a still poster for every animated piece, in its default look and in each style.
// Drives the Chrome on this machine over the DevTools protocol (no packages), with reduced motion on, so
// each stage draws its posterT frame. Writes public/posters/<slug>.webp and <slug>-<style>.webp; commit them.
// Run it with the dev server or `pnpm preview` up, after changing a piece's look.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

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
ws.addEventListener("message", (e) => { const m = JSON.parse(String(e.data)); if (m.id && waiting.has(m.id)) { waiting.get(m.id)!(m.result ?? {}); waiting.delete(m.id); } });
const send = (method: string, params = {}) => new Promise<Record<string, unknown>>((r) => { const i = ++id; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression: string) => ((await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result as { value?: unknown })?.value;

await send("Emulation.setDeviceMetricsOverride", { width: 800, height: 1100, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
mkdirSync(out, { recursive: true });
let total = 0;
for (const slug of slugs) {
  for (const style of domOnly.has(slug) ? [""] : ["", ...styles]) {
    await send("Page.navigate", { url: `${base}/lab/poster/?p=${slug}${style ? `&s=${style}` : ""}` });
    let box: number[] | undefined;
    for (let i = 0; i < 40 && !box; i++) { await sleep(150); box = (await ev(`(() => { const b = document.querySelector("[data-poster]")?.getBoundingClientRect(); return b ? [b.x, b.y, b.width, b.height] : undefined; })()`)) as number[] | undefined; }
    if (!box) throw new Error(`${slug}: the poster page did not render`);
    await ev("document.fonts.ready.then(() => true)");
    await sleep(1600); // media to load and decode, the font atlas, the first frame
    const shot = await send("Page.captureScreenshot", { format: "webp", quality: 72, clip: { x: box[0], y: box[1], width: box[2], height: box[3], scale: 1 } });
    const file = join(out, `${slug}${style ? `-${style}` : ""}.webp`), data = Buffer.from(String(shot.data), "base64");
    writeFileSync(file, data);
    total += data.length;
    console.log(`${(slug + (style ? ` ${style}` : "")).padEnd(30)} ${(data.length / 1024).toFixed(0).padStart(4)} KB`);
  }
}
console.log(`\n${(total / 1024 / 1024).toFixed(2)} MB in public/posters`);
ws.close(); chrome.kill(); await sleep(300);
rmSync(profile, { recursive: true, force: true });
