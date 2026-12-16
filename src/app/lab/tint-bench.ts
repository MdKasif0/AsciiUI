/**
 * Tinting benchmark for AsciiStage. Draws the same 160×90 grid of coloured
 * glyphs three ways and reports the median JS time per frame and the frame
 * rate reached, each over 120 animated frames:
 *
 *  batch    – the spec's method: group cells by colour quantised to 32 levels a
 *             channel (and 8 alpha levels), draw each group white into a
 *             scratch layer, tint it with "source-in", composite it.
 *  imagedata – per-cell CPU blit of glyph masks into one ImageData, putImageData.
 *  colourmap – what AsciiStage ships: all glyphs white in one pass, then one
 *             "source-in" draw of a cols×rows colour map scaled up without
 *             smoothing, so every cell gets its exact colour.
 *
 * Three data sets: "rainbow" (every cell a different hue: worst case for batch),
 * "palette" (32 colours: best case for batch), both with ~90% of cells drawn,
 * and "sparse" (palette colours, ~30% of cells drawn, like a typical piece).
 */

export type BenchRow = { method: string; data: string; ms: number; fps: number; buckets?: number };

const COLS = 160, ROWS = 90, RAMP = " .:-=+*#%@";
type C2D = CanvasRenderingContext2D;

function setup(host: HTMLElement) {
  const canvas = document.createElement("canvas");
  const dpr = Math.min(2, devicePixelRatio || 1), cssW = host.clientWidth, pxCss = cssW / COLS;
  const W = Math.round(cssW * dpr), H = Math.round((ROWS * pxCss * dpr) / 0.55);
  Object.assign(canvas, { width: W, height: H });
  Object.assign(canvas.style, { width: `${cssW}px`, height: `${H / dpr}px`, display: "block", background: "#000" });
  host.replaceChildren(canvas);
  const px = W / COLS, py = H / ROWS, sw = Math.ceil(px), sh = Math.ceil(py);
  const family = getComputedStyle(host).getPropertyValue("--ascii-font").trim() || "monospace";
  const atlas = document.createElement("canvas");
  Object.assign(atlas, { width: RAMP.length * sw, height: sh });
  const a = atlas.getContext("2d", { willReadFrequently: true })!;
  const fontPx = px / 0.6;
  a.font = `${fontPx}px ${family}`; a.textAlign = "center"; a.textBaseline = "middle"; a.fillStyle = "#fff";
  [...RAMP].forEach((ch, i) => { a.save(); a.beginPath(); a.rect(i * sw, 0, sw, sh); a.clip(); a.fillText(ch, i * sw + sw / 2, sh / 2 + fontPx * 0.04); a.restore(); });
  const masks = a.getImageData(0, 0, atlas.width, sh).data;
  const xs = Int32Array.from({ length: COLS }, (_, x) => Math.round(x * px)), ys = Int32Array.from({ length: ROWS }, (_, y) => Math.round(y * py));
  return { canvas, ctx: canvas.getContext("2d")!, W, H, sw, sh, xs, ys, atlas, masks, atlasW: atlas.width };
}
type Setup = ReturnType<typeof setup>;

/** Per-cell glyph index and RGBA for frame f. */
type Data = "rainbow" | "palette" | "sparse";
function fill(f: number, data: Data, glyph: Int8Array, rgba: Uint8ClampedArray) {
  for (let y = 0, i = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++, i++) {
    const l = 0.5 + 0.5 * Math.sin(x * 0.11 + f * 0.07) * Math.cos(y * 0.13 - f * 0.05);
    glyph[i] = data === "sparse" && l < 0.62 ? -1 : Math.round(l * (RAMP.length - 1)) || -1;
    const hue = data === "rainbow" ? (x * 2.2 + y * 1.3 + f * 3) % 360 : Math.floor(l * 31) * (300 / 31);
    const k = (n: number) => (n + hue / 30) % 12, ch = (n: number) => 255 * (0.55 - 0.45 * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)));
    rgba.set([ch(0), ch(8), ch(4), data === "rainbow" ? 255 * (0.4 + 0.6 * l) : 255], i * 4);
  }
}

function colourmap(s: Setup, glyph: Int8Array, rgba: Uint8ClampedArray, cmap: { c: HTMLCanvasElement; x: C2D; img: ImageData }) {
  const { ctx } = s;
  ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, s.W, s.H);
  for (let y = 0, i = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++, i++) {
    if (glyph[i] < 0) { rgba[i * 4 + 3] = 0; continue; }
    ctx.drawImage(s.atlas, glyph[i] * s.sw, 0, s.sw, s.sh, s.xs[x], s.ys[y], s.sw, s.sh);
  }
  cmap.img.data.set(rgba); cmap.x.putImageData(cmap.img, 0, 0);
  ctx.globalCompositeOperation = "source-in"; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(cmap.c, 0, 0, COLS, ROWS, 0, 0, s.W, s.H);
  ctx.imageSmoothingEnabled = true; ctx.globalCompositeOperation = "source-over";
}

function batch(s: Setup, glyph: Int8Array, rgba: Uint8ClampedArray, scratch: C2D): number {
  const { ctx } = s, groups = new Map<number, number[]>();
  for (let i = 0; i < COLS * ROWS; i++) {
    if (glyph[i] < 0) continue;
    const o = i * 4, key = ((rgba[o] >> 3) << 13) | ((rgba[o + 1] >> 3) << 8) | ((rgba[o + 2] >> 3) << 3) | (rgba[o + 3] >> 5);
    let list = groups.get(key);
    if (!list) groups.set(key, (list = []));
    list.push(i);
  }
  ctx.clearRect(0, 0, s.W, s.H);
  for (const [key, cells] of groups) {
    let x0 = Infinity, y0 = Infinity, x1 = 0, y1 = 0;
    scratch.globalCompositeOperation = "source-over";
    for (const i of cells) {
      const x = s.xs[i % COLS], y = s.ys[(i / COLS) | 0];
      scratch.drawImage(s.atlas, glyph[i] * s.sw, 0, s.sw, s.sh, x, y, s.sw, s.sh);
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + s.sw); y1 = Math.max(y1, y + s.sh);
    }
    scratch.globalCompositeOperation = "source-in";
    scratch.fillStyle = `rgb(${(key >> 13) << 3},${((key >> 8) & 31) << 3},${((key >> 3) & 31) << 3})`;
    scratch.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.globalAlpha = ((key & 7) + 1) / 8;
    ctx.drawImage(scratch.canvas, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
    ctx.globalAlpha = 1;
    scratch.clearRect(x0, y0, x1 - x0, y1 - y0);
  }
  return groups.size;
}

function imagedata(s: Setup, glyph: Int8Array, rgba: Uint8ClampedArray, img: ImageData) {
  const out = new Uint32Array(img.data.buffer), W = s.W;
  out.fill(0);
  for (let y = 0, i = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++, i++) {
    const gi = glyph[i];
    if (gi < 0) continue;
    const o = i * 4, cr = rgba[o], cg = rgba[o + 1], cb = rgba[o + 2], ca = rgba[o + 3] / 255;
    const dx = s.xs[x], dy = s.ys[y], sx = gi * s.sw;
    for (let py = 0; py < s.sh && dy + py < s.H; py++) {
      let src = ((py * s.atlasW + sx) << 2) + 3, dst = (dy + py) * W + dx;
      for (let px = 0; px < s.sw && dx + px < W; px++, src += 4, dst++) {
        const m = s.masks[src];
        if (m) out[dst] = (((m * ca) & 255) << 24) | (cb << 16) | (cg << 8) | cr;
      }
    }
  }
  s.ctx.putImageData(img, 0, 0);
}

/** Times only the draw; the test data for each frame is made before the clock starts. */
const frames = (n: number, prep: (f: number) => void, step: (f: number) => void) =>
  new Promise<{ ms: number; fps: number }>((done) => {
    const times: number[] = [];
    let f = 0, first = 0;
    const loop = (now: number) => {
      if (!first) first = now;
      prep(f);
      const t0 = performance.now();
      step(f);
      times.push(performance.now() - t0);
      if (++f < n) requestAnimationFrame(loop);
      else done({ ms: times.sort((a, b) => a - b)[n >> 1], fps: Math.round(((n - 1) * 1000) / (now - first)) });
    };
    requestAnimationFrame(loop);
  });

export async function runTintBench(host: HTMLElement, onRow: (row: BenchRow) => void) {
  const s = setup(host), glyph = new Int8Array(COLS * ROWS), rgba = new Uint8ClampedArray(COLS * ROWS * 4);
  const c = document.createElement("canvas");
  Object.assign(c, { width: COLS, height: ROWS });
  const cmap = { c, x: c.getContext("2d")!, img: new ImageData(COLS, ROWS) };
  const sc = document.createElement("canvas");
  Object.assign(sc, { width: s.W, height: s.H });
  const scratch = sc.getContext("2d")!, img = s.ctx.createImageData(s.W, s.H);
  for (const data of ["palette", "rainbow", "sparse"] as const) {
    let buckets = 0;
    const runs: [string, (f: number) => void][] = [
      ["colourmap", () => colourmap(s, glyph, rgba, cmap)],
      ["batch", () => (buckets = Math.max(buckets, batch(s, glyph, rgba, scratch)))],
      ["imagedata", () => imagedata(s, glyph, rgba, img)],
    ];
    for (const [method, draw] of runs) {
      const prep = (f: number) => fill(f, data, glyph, rgba);
      await frames(10, prep, draw); // warm up
      const r = await frames(120, prep, draw);
      onRow({ method, data, ...r, buckets: method === "batch" ? buckets : undefined });
    }
  }
  return { width: s.W, height: s.H };
}
