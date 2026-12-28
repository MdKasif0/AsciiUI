// node scripts/video-samples.ts [name…] --base=http://localhost:3000 — makes the sample clips of Video to ASCII
// (public/video/*.mp4), on your machine, once. Needs a running dev server, Google Chrome, ffmpeg, img2webp, and python3 with numpy and opencv-python.
// No footage: each clip is a scene AsciiUI paints for one of its animations, taken from the painter's canvas before
// it is turned into characters. The end blends into the start, so a clip loops.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

/** File name, piece, the second it starts at, how long it is, and the piece's settings. */
const CLIPS: [string, string, number, number, object?][] = [["pup", "grumpy-pup", 2, 8], ["koi", "lily-pond", 4, 8], ["ramen", "ramen-bowl", 3, 8]];
const FPS = 24, FADE = 16, W = 960, H = 540;

const args = process.argv.slice(2), only = args.filter((a) => !a.startsWith("--")), base = args.find((a) => a.startsWith("--base="))?.slice(7) ?? "http://localhost:3000";
const out = join(process.cwd(), "public", "video"), tmp = join(tmpdir(), `asciiui-clips-${process.pid}`);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });
await Promise.all(CLIPS.filter(([name]) => !only.length || only.includes(name)).map(async ([name, slug, start, seconds, props]) => {
  const dir = join(tmp, name), page = await browser.newPage({ viewport: { width: W, height: H } }), n = seconds * FPS;
  mkdirSync(dir, { recursive: true });
  // The painter reads its canvas once a frame: keep what it reads.
  await page.addInitScript(() => {
    for (const C of [OffscreenCanvasRenderingContext2D, CanvasRenderingContext2D]) {
      const read = C.prototype.getImageData;
      C.prototype.getImageData = function (this: OffscreenCanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
        const d = read.call(this, x, y, w, h);
        if (w > 1000 && w === this.canvas.width) (window as unknown as { __paint: ImageData }).__paint = d;
        return d;
      } as never;
    }
  });
  await page.goto(`${base}/lab/poster/?p=${slug}&clip=1&w=${W}&h=${H}&props=${encodeURIComponent(JSON.stringify({ cols: 1600, ...props }))}`);
  await page.waitForFunction(() => typeof window.__clip === "function" && "__paint" in window, undefined, { timeout: 60_000 });
  const file = (i: number, set = "") => join(dir, `${set}${String(i).padStart(4, "0")}.png`);
  for (let i = 0; i < n + FADE; i++) {
    await page.evaluate((t) => window.__clip!(t, 0), start + i / FPS);
    const png = await page.evaluate(([w, h]) => {
      const d = (window as unknown as { __paint: ImageData }).__paint, a = document.createElement("canvas"), b = document.createElement("canvas");
      a.width = d.width; a.height = d.height; a.getContext("2d")!.putImageData(d, 0, 0);
      b.width = w; b.height = h;
      const x = b.getContext("2d")!;
      x.imageSmoothingQuality = "high"; x.drawImage(a, 0, 0, w, h);
      return b.toDataURL("image/png").slice(22);
    }, [W, H]);
    writeFileSync(file(i), Buffer.from(png, "base64"));
  }
  for (let i = 0; i < FADE; i++) {
    const k = ((i + 1) / (FADE + 1)).toFixed(3);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file(n + i), "-i", file(i), "-filter_complex", `[0][1]blend=all_expr='A*(1-${k})+B*${k}'`, "-update", "1", "-frames:v", "1", file(i, "f")]);
    execFileSync("mv", [file(i, "f"), file(i)]);
  }
  const mp4 = join(out, `${name}.mp4`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(dir, "%04d.png"), "-frames:v", String(n), "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4]);
  execFileSync("img2webp", ["-lossy", "-q", "80", "-m", "6", file(n / 2), "-o", join(out, `${name}.webp`)], { stdio: "ignore" });
  console.log(`${name}.mp4 ${(statSync(mp4).size / 1024).toFixed(0)} KB`);
}));
// The clip the Tools page shows, converted by ascii_video.py itself in four looks, so that page need not start Python.
const PACK = `
import json, sys
import cv2
sys.path.insert(0, "public/python"); sys.dont_write_bytecode = True
from ascii_video import AsciiVideo, Recording
clip, look, target = sys.argv[1:]
video = cv2.VideoCapture(clip); r = Recording(AsciiVideo(200, look), 12); n = 0
while True:
    ok, frame = video.read()
    if not ok: break
    if n % 2 == 0: r.add(*r.art.convert(frame[..., ::-1]))
    n += 1
head = json.dumps(r.head()).encode()
open(target, "wb").write(len(head).to_bytes(4, "big") + head + r.pack())
`;
if (!only.length || only.includes("koi")) for (const look of ["sharp", "blocks", "braille", "outline"]) {
  const file = join(out, `koi-${look}.bin`);
  execFileSync("python3", ["-c", PACK, join(out, "koi.mp4"), look, file], { stdio: "inherit" });
  console.log(`koi-${look}.bin ${(statSync(file).size / 1024).toFixed(0)} KB`);
}
rmSync(tmp, { recursive: true, force: true });
await browser.close();
