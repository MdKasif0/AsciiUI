// node scripts/convert-samples.ts — draws the sample images of Image to ASCII (public/convert/), on your machine, once.
// Every pixel is drawn here with canvas code: no photos, no stock, nothing traced. Chrome (via Playwright, a dev
// dependency that downloads no browsers) encodes them, one per format the page accepts: JPEG, PNG and WebP.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const out = join(process.cwd(), "public", "convert");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();

const draw = (name: string, type: string) => page.evaluate(([name, type]) => {
  const W = 1600, H = 1000, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d")!;
  // A seeded random, so the pictures are the same on every run.
  let seed = 7;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

  if (name === "peaks") {
    // Dusk over ridges: a low sun, haze between the layers, the nearest ridge darkest.
    const sky = x.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#1D2440"); sky.addColorStop(0.55, "#B85C48"); sky.addColorStop(0.8, "#F2B66D"); sky.addColorStop(1, "#F7D9A0");
    x.fillStyle = sky; x.fillRect(0, 0, W, H);
    const sun = x.createRadialGradient(W * 0.62, H * 0.6, 0, W * 0.62, H * 0.6, 260);
    sun.addColorStop(0, "rgba(255,240,200,1)"); sun.addColorStop(0.25, "rgba(255,220,160,0.9)"); sun.addColorStop(1, "rgba(255,200,140,0)");
    x.fillStyle = sun; x.fillRect(0, 0, W, H);
    const layers = ["#8A4B4E", "#5E3546", "#3B2539", "#20172A", "#0E0B14"];
    layers.forEach((col, k) => {
      const base = H * (0.52 + k * 0.1), amp = 60 + k * 35;
      x.beginPath(); x.moveTo(0, H);
      // A ridge line from waves of falling size and random phase: broad shoulders, finer crags.
      const waves = Array.from({ length: 6 }, (_, i) => ({ f: (0.0016 + rnd() * 0.001) * 2 ** i, p: rnd() * 6.28, a: 0.55 ** i }));
      for (let px = 0; px <= W; px += 4) x.lineTo(px, base - amp * waves.reduce((sum, w) => sum + w.a * Math.sin(px * w.f + w.p), 0));
      x.lineTo(W, H); x.closePath(); x.fillStyle = col; x.fill();
    });
  } else if (name === "spheres") {
    // Three spheres on a floor, lit from the upper left, with soft contact shadows.
    const floor = x.createLinearGradient(0, 0, 0, H);
    floor.addColorStop(0, "#2A2C31"); floor.addColorStop(0.6, "#6B6E75"); floor.addColorStop(1, "#C9CBCF");
    x.fillStyle = floor; x.fillRect(0, 0, W, H);
    const balls = [[480, 640, 210, [228, 120, 92]], [900, 560, 150, [96, 160, 210]], [1210, 700, 250, [232, 222, 205]]] as const;
    for (const [bx, by, r] of balls) {
      const sh = x.createRadialGradient(bx + r * 0.35, by + r * 0.95, 0, bx + r * 0.35, by + r * 0.95, r * 1.2);
      sh.addColorStop(0, "rgba(0,0,0,0.55)"); sh.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = sh; x.beginPath(); x.ellipse(bx + r * 0.35, by + r * 0.95, r * 1.2, r * 0.32, 0, 0, Math.PI * 2); x.fill();
    }
    for (const [bx, by, r, [cr, cg, cb]] of balls) {
      const g = x.createRadialGradient(bx - r * 0.4, by - r * 0.45, r * 0.05, bx, by, r);
      g.addColorStop(0, `rgb(${Math.min(255, cr + 60)},${Math.min(255, cg + 60)},${Math.min(255, cb + 60)})`);
      g.addColorStop(0.5, `rgb(${cr},${cg},${cb})`);
      g.addColorStop(1, `rgb(${cr * 0.18},${cg * 0.18},${cb * 0.18})`);
      x.fillStyle = g; x.beginPath(); x.arc(bx, by, r, 0, Math.PI * 2); x.fill();
    }
  } else {
    // A fern grown from four affine maps (Barnsley's iterated function system), on a soft green ground.
    const bg = x.createRadialGradient(W * 0.5, H * 0.45, 50, W * 0.5, H * 0.5, W * 0.7);
    bg.addColorStop(0, "#E9EEDC"); bg.addColorStop(1, "#7E9071");
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    const img = x.getImageData(0, 0, W, H), d = img.data;
    let px = 0, py = 0;
    for (let i = 0; i < 2_400_000; i++) {
      const r = rnd();
      [px, py] = r < 0.01 ? [0, 0.16 * py] : r < 0.86 ? [0.85 * px + 0.04 * py, -0.04 * px + 0.85 * py + 1.6] : r < 0.93 ? [0.2 * px - 0.26 * py, 0.23 * px + 0.22 * py + 1.6] : [-0.15 * px + 0.28 * py, 0.26 * px + 0.24 * py + 0.44];
      // Turned on its side and leaning, so it fills the wide frame.
      const sx = Math.round(W * 0.1 + py * 132 + px * 30), sy = Math.round(H * 0.62 - px * 120 + py * -22);
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
      const o = (sy * W + sx) * 4, k = 0.82;
      d[o] *= k; d[o + 1] = d[o + 1] * k + 4; d[o + 2] *= k * 0.92;
    }
    x.putImageData(img, 0, 0);
  }
  return c.toDataURL(type, 0.86);
}, [name, type]);

for (const [name, type, ext] of [["peaks", "image/jpeg", "jpg"], ["spheres", "image/png", "png"], ["fern", "image/webp", "webp"]]) {
  const data = Buffer.from((await draw(name, type)).split(",")[1], "base64");
  writeFileSync(join(out, `${name}.${ext}`), data);
  console.log(`public/convert/${name}.${ext} ${(data.length / 1024).toFixed(0)} KB`);
}
await browser.close();
