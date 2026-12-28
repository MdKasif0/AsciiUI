import type { FieldContext } from "./core";
// asciiui-paint v1.0.0
// AsciiUI · AsciiUI painted field · https://asciiui.site/animations
// MIT licence. Free for personal and commercial use. No credit needed.

/**
 * paintedField: a whole scene painted with the browser's canvas brush, then turned into characters.
 *
 *   const draw = paintedField((s) => {
 *     s.put(s.layer("hill", (x) => { x.fillStyle = "#5A8F2E"; x.fillRect(0, 600, 1600, 300); })); // painted once, kept
 *     s.x.fillStyle = "#FFD34D"; s.x.fillRect(780 + 40 * Math.sin(s.t), 200, 40, 40);             // painted every frame
 *   });
 *   <AsciiStage field={(c) => draw(c, { ground: "#F4F0E6", wash: 0.5 }, {})} wash={0.5} />
 *
 * Everything is in the units of a 1600 × 900 artboard, y down. A screen of another shape shows more or less of it:
 * a tall one zooms out and shows what you painted above the artboard (y under 0), a wide one crops the top.
 * The canvas has one pixel per character, so shapes, gradients and thin lines all blend into the right cell.
 * Each cell then gets the character and the ink that, seen from a step back, add up to the painted colour.
 */
export type Brush = CanvasRenderingContext2D;
export type RGB = readonly [number, number, number];
export type Box = readonly [x0: number, y0: number, x1: number, y1: number];
/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };
/** Something painted once and kept: put, warp or mirror it every frame. */
export type Layer = { x: Brush; box: Box; sx: number; sy: number };

/** Heights to carve, in artboard units towards the viewer. Everything adds to what is there. */
export type Clay = {
  /** Adds fn(x, y, height so far) in a box. Return undefined to leave a spot empty. */
  each: (box: Box, fn: (px: number, py: number, z: number) => number | undefined) => void;
  /** A rounded lump, lift high in the middle. */
  dome: (cx: number, cy: number, rx: number, ry: number, lift: number, turn?: number) => void;
  /** A rope, fold, limb or moulding through [x, y, radius] points. Lift 1 is round, less is flatter. */
  rope: (pts: readonly (readonly [number, number, number])[], lift?: number) => void;
};
/** One cell of a carved surface: where it is, which way it faces (nz towards you), its height, and -1 in a crevice to 1 on a ridge. */
export type Spot = { x: number; y: number; nx: number; ny: number; nz: number; z: number; ridge: number };
export type Relief = { at: readonly [number, number, number, number]; cells: Float32Array };

export type Scene = {
  /** The brush for this frame, in artboard units. */
  x: Brush;
  /** Seconds, and seconds since the last frame. */
  t: number; dt: number;
  /** The part of the artboard on screen. */
  view: { x: number; y: number; w: number; h: number };
  /** The pointer on the artboard. */
  pointer: { x: number; y: number; inside: boolean; down: boolean };
  /** Where the pointer is from the middle, -1 to 1 each way, eased: for parallax, eyes and leaning. 0 when it leaves. */
  look: { x: number; y: number };
  /** 1 with the pointer on this spot, down to 0 at distance r. Fades in and out as the pointer comes and goes. */
  near: (x: number, y: number, r: number) => number;
  /** Eases a number towards its new value, so a changed prop fades in instead of jumping. */
  follow: (key: string, to: number) => number;
  /** How far something has gone at a speed that may change: speed × time while it doesn't, and no jump when it does. */
  run: (key: string, speed: number) => number;
  /** Paints once per size and keeps the picture. The box keeps a small thing small; without one it covers the screen and a margin. */
  layer: (key: string, paint: (x: Brush) => void, box?: Box) => Layer;
  /** Draws a layer, moved by dx, dy. */
  put: (l: Layer, dx?: number, dy?: number, alpha?: number) => void;
  /** Draws a layer row by row: each row y is moved by dx(y), and can be taken from another row (a reflection, a ripple). */
  warp: (l: Layer, dx: (y: number) => number, o?: { from?: (y: number) => number; y0?: number; y1?: number; alpha?: number }) => void;
  /** Colours a box cell by cell: write red, green, blue (0-255) and alpha (0-1) into o. */
  shade: (x: Brush, box: Box, fn: (px: number, py: number, o: Float32Array) => void) => void;
  /** Carves a surface once per size: stone, cloth, metal, sand. Light it every frame, from anywhere. */
  relief: (key: string, box: Box, carve: (clay: Clay) => void) => Relief;
  /** Colours a carved surface by the way each spot faces. */
  light: (r: Relief, fn: (spot: Spot, o: Float32Array) => void, dx?: number, dy?: number) => void;
  /** The engine's context: noise2, noise3, fbm, hash, hsl, seed, paper… */
  c: FieldContext;
};

export type Look = {
  /** The colour behind the characters, as the stage paints it. */
  ground: string;
  /** The wash the stage is drawn with (AsciiStage's wash), 0 to 1, so the characters add only what is missing. */
  wash?: number;
  safeArea?: SafeArea;
};
export type SceneOptions = {
  /** The part of the artboard a narrow screen keeps in the middle, 0 (left) to 1 (right). */
  focus?: number;
  /** How far a tall screen may zoom out. 1.6 shows 540 units above the artboard. */
  zoom?: number;
  /** Which edge a screen of another shape keeps: 1 the bottom, 0.5 the middle, 0 the top. */
  anchor?: number;
  /** How strong the ink is, 0 (the painted colour) to 1 (as vivid as it goes, with fewer strokes). */
  ink?: number;
};

/** Three ramps of matching weight. The field picks one per cell, so an even tone never lines up into rows of the same character. */
export const RAMPS = [" .:-=+*oO#%@", " ',;~+*xX#%&@", " `·!^<vzn0%B@"].map((chars) => ({ style: "classic" as const, chars }));

/** Type as fine as it goes for text; five whole pixels a cell for dots, tiles and bricks, so they show as what they are and fill the stage. */
export const fontOf = (style: unknown) => (/^(braille|dots|dither|tiles|bricks)$/.test(String(style)) ? 8.35 : 5.6);

/** The colour behind the characters: the piece's own, or the page's when it draws on the page. */
export const groundOf = (c: FieldContext, transparent: boolean | undefined, own: string) => (transparent ? (c.paper ? "#FFFFFF" : "#000000") : own);

const W = 1600, H = 900, PAD = 70;
/** Faint colours get ink further from the ground than strong ones, so a pale sky still shows its characters. */
const REACH = Float32Array.from({ length: 256 }, (_, i) => ((i + 0.5) / 255) ** -0.42);
export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** 0 before a, 1 after b, smooth between. */
export const smooth = (a: number, b: number, v: number) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const rgb = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)) as unknown as RGB; };
/** A hex colour at some opacity. */
export const rgba = (h: string, a: number) => `rgba(${rgb(h).join()},${a})`;
/** n colours along the stops, first to last. */
export function shades(stops: readonly string[], n = 64): RGB[] {
  const c = stops.map(rgb);
  return Array.from({ length: n }, (_, i) => { const p = (i / (n - 1)) * (c.length - 1), a = c[Math.floor(p)], b = c[Math.min(c.length - 1, Math.floor(p) + 1)]; return a.map((v, j) => lerp(v, b[j], p - Math.floor(p))) as unknown as RGB; });
}
/** The same as CSS colours, dark to light: pick one by how lit a stroke is. */
export const ramp = (stops: readonly string[], n = 24) => shades(stops, n).map((c) => `rgb(${c.map(Math.round).join()})`);
/** Seeded random numbers from 0 to 1: the same picture every time. */
export function random(seed: number) {
  let a = (seed * 2654435761) | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const LATTICE = Float32Array.from({ length: 65536 }, random(7));
/** Smooth noise, 0 to 1. */
export function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = (j & 255) << 8, q = ((j + 1) & 255) << 8, m = i & 255, n = (i + 1) & 255;
  return lerp(lerp(LATTICE[p | m], LATTICE[p | n], a), lerp(LATTICE[q | m], LATTICE[q | n], a), b);
}
/** Noise on noise, 0 to 1: clouds, rock, smoke, silk. */
export function fbm(x: number, y: number, octaves = 5) {
  let sum = 0, amp = 0.5, all = 0;
  for (let o = 0; o < octaves; o++) { sum += amp * noise(x, y); all += amp; amp *= 0.5; [x, y] = [1.6 * x + 1.2 * y + 13.7, -1.2 * x + 1.6 * y + 5.1]; }
  return sum / all;
}

const surface = (w: number, h: number): Brush => {
  const c = typeof OffscreenCanvas === "undefined" ? Object.assign(document.createElement("canvas"), { width: w, height: h }) : new OffscreenCanvas(w, h);
  return c.getContext("2d", { willReadFrequently: true }) as Brush;
};

export function paintedField<P>(paint: (s: Scene, props: P) => void, { focus = 0.5, zoom = 1.6, anchor = 1, ink = 0.72 }: SceneOptions = {}) {
  let x: Brush | null = null, patch: Brush | null = null, key = "", inside = 0;
  const layers = new Map<string, Layer>(), soft = new Map<string, number>(), veil = { key: "", a: new Float32Array(0) }, dust = { h: new Float32Array(0), pick: new Uint8Array(0) }, look = { x: 0, y: 0 }, out = new Float32Array(4);

  /** Runs fn for every pixel of the box on this brush and lays the result over what is there. */
  const shade: Scene["shade"] = (b, [x0, y0, x1, y1], fn) => {
    const m = b.getTransform(), cw = b.canvas.width, ch = b.canvas.height;
    const a0 = Math.max(0, Math.floor(m.a * x0 + m.e)), a1 = Math.min(cw, Math.ceil(m.a * x1 + m.e)), b0 = Math.max(0, Math.floor(m.d * y0 + m.f)), b1 = Math.min(ch, Math.ceil(m.d * y1 + m.f));
    const w = a1 - a0, h = b1 - b0;
    if (w < 1 || h < 1) return;
    if (!patch || patch.canvas.width < w || patch.canvas.height < h) patch = surface(Math.max(w, patch?.canvas.width ?? 0), Math.max(h, patch?.canvas.height ?? 0));
    const img = patch.createImageData(w, h), d = img.data;
    for (let j = 0, i = 0; j < h; j++) {
      const py = (b0 + j + 0.5 - m.f) / m.d;
      for (let k = 0; k < w; k++, i += 4) {
        out[3] = 0;
        fn((a0 + k + 0.5 - m.e) / m.a, py, out);
        if (out[3] <= 0) continue;
        d[i] = out[0]; d[i + 1] = out[1]; d[i + 2] = out[2]; d[i + 3] = out[3] * 255;
      }
    }
    patch.putImageData(img, 0, 0);
    b.save(); b.setTransform(1, 0, 0, 1, 0, 0); b.drawImage(patch.canvas, 0, 0, w, h, a0, b0, w, h); b.restore();
  };

  const reliefs = new Map<string, Relief>(), spot: Spot = { x: 0, y: 0, nx: 0, ny: 0, nz: 1, z: 0, ridge: 0 };
  const light: Scene["light"] = (rel, fn, dx = 0, dy = 0) => {
    const [i0, j0, w, h] = rel.at, m = x!.getTransform();
    if (!patch || patch.canvas.width < w || patch.canvas.height < h) patch = surface(Math.max(w, patch?.canvas.width ?? 0), Math.max(h, patch?.canvas.height ?? 0));
    const img = patch.createImageData(w, h), d = img.data, q = rel.cells;
    for (let j = 0, i = 0, k = 0; j < h; j++) {
      spot.y = (j0 + j + 0.5 - m.f) / m.d;
      for (let u = 0; u < w; u++, i += 4, k += 6) {
        if (!q[k + 5]) continue;
        spot.x = (i0 + u + 0.5 - m.e) / m.a; spot.nx = q[k]; spot.ny = q[k + 1]; spot.nz = q[k + 2]; spot.z = q[k + 3]; spot.ridge = q[k + 4];
        out[3] = 1; fn(spot, out);
        d[i] = out[0]; d[i + 1] = out[1]; d[i + 2] = out[2]; d[i + 3] = out[3] * q[k + 5] * 255;
      }
    }
    patch.putImageData(img, 0, 0);
    x!.save(); x!.setTransform(1, 0, 0, 1, dx * m.a, dy * m.d); x!.drawImage(patch.canvas, 0, 0, w, h, i0, j0, w, h); x!.restore();
  };

  return (c: FieldContext, o: Look, props: P) => {
    const { cols, rows, lum, r, g, b, alpha } = c, shape = (cols * c.aspect) / rows;
    // The part of the artboard on screen: all of its width on a 16:9 screen, more height on a taller one.
    const vh = Math.min(H * zoom, W / shape), vw = vh * shape, vx = clamp(W * focus - vw / 2, 0, W - vw), vy = (H - vh) * anchor;
    const kx = cols / vw, ky = rows / vh, now = `${cols}x${rows}|${c.seed}`;
    if (now !== key || !x) {
      key = now; layers.clear(); reliefs.clear(); x = surface(cols, rows);
      dust.h = Float32Array.from({ length: cols * rows }, (_, i) => (c.hash(i % cols, (i / cols) | 0) - 0.5) * 0.12);
      dust.pick = Uint8Array.from({ length: cols * rows }, (_, i) => c.hash((i / cols) | 0, i % cols, 5) * 3);
    }
    const brush = x;
    brush.setTransform(1, 0, 0, 1, 0, 0); brush.globalAlpha = 1; brush.globalCompositeOperation = "source-over"; brush.clearRect(0, 0, cols, rows);
    brush.setTransform(kx, 0, 0, ky, -vx * kx, -vy * ky);

    const p = c.pointer, ease = 1 - Math.exp(-c.dt * 5), pointer = { x: vx + (p.x + 0.5) / kx, y: vy + (p.y + 0.5) / ky, inside: p.inside, down: p.down };
    inside += ((p.inside ? 1 : 0) - inside) * ease;
    look.x += ((p.inside ? clamp(((p.x + 0.5) / cols) * 2 - 1, -1) : 0) - look.x) * ease;
    look.y += ((p.inside ? clamp(((p.y + 0.5) / rows) * 2 - 1, -1) : 0) - look.y) * ease;
    const fine = cols > 500 ? 1 : 2; // layers are kept at twice the grid, so moving ones stay sharp

    paint({
      x: brush, t: c.t, dt: c.dt, view: { x: vx, y: vy, w: vw, h: vh }, pointer, look, c, shade, light,
      relief: (name, [x0, y0, x1, y1], fn) => {
        let r = reliefs.get(name);
        if (!r) {
          const i0 = Math.max(-8, Math.floor((x0 - vx) * kx)), j0 = Math.max(-4, Math.floor((y0 - vy) * ky)), i1 = Math.min(cols + 8, Math.ceil((x1 - vx) * kx)), j1 = Math.min(rows + 4, Math.ceil((y1 - vy) * ky));
          reliefs.set(name, (r = { at: [i0, j0, Math.max(1, i1 - i0), Math.max(1, j1 - j0)], cells: carve(fn, vx + i0 / kx, vy + j0 / ky, kx, ky, Math.max(1, i1 - i0), Math.max(1, j1 - j0)) }));
        }
        return r;
      },
      near: (nx, ny, nr) => { const d = Math.hypot(pointer.x - nx, pointer.y - ny) / nr; return d < 1 && inside > 0.01 ? inside * (1 - d * d) ** 2 : 0; },
      follow: (name, to) => { const from = c.dt > 0 ? soft.get(name) ?? to : to, v = from + (to - from) * ease; soft.set(name, v); return v; },
      run: (name, speed) => { const at = `run ${name}`, v = c.dt > 0 ? (soft.get(at) ?? speed * (c.t - c.dt)) + speed * c.dt : speed * c.t; soft.set(at, v); return v; },
      layer: (name, fn, box) => {
        let l = layers.get(name);
        if (!l) {
          const at: Box = box ?? [vx - PAD, vy - PAD, vx + vw + PAD, vy + vh + PAD], sx = Math.min(1, kx * fine), sy = Math.min(1, ky * fine); // never finer than the artboard, however narrow the stage
          const lx = surface(Math.max(1, Math.ceil((at[2] - at[0]) * sx)), Math.max(1, Math.ceil((at[3] - at[1]) * sy)));
          lx.setTransform(sx, 0, 0, sy, -at[0] * sx, -at[1] * sy);
          lx.lineCap = lx.lineJoin = "round";
          fn(lx);
          layers.set(name, (l = trim({ x: lx, box: at, sx, sy })));
        }
        return l;
      },
      put: (l, dx = 0, dy = 0, a = 1) => {
        const cv = l.x.canvas;
        brush.save(); brush.globalAlpha *= a; brush.drawImage(cv, l.box[0] + dx, l.box[1] + dy, cv.width / l.sx, cv.height / l.sy); brush.restore();
      },
      warp: (l, dx, { from, y0 = l.box[1], y1 = l.box[3], alpha: a = 1 } = {}) => {
        const cv = l.x.canvas, w = cv.width / l.sx, h = 1 / ky;
        brush.save(); brush.globalAlpha *= a;
        for (let j = Math.max(0, Math.floor((y0 - vy) * ky)); j < Math.min(rows, Math.ceil((y1 - vy) * ky)); j++) {
          const y = vy + (j + 0.5) / ky, row = Math.floor(((from ? from(y) : y) - l.box[1]) * l.sy - fine / 2);
          if (row >= 0 && row + fine <= cv.height) brush.drawImage(cv, 0, row, cv.width, fine, l.box[0] + dx(y), vy + j / ky, w, h);
        }
        brush.restore();
      },
    }, props);

    // Painted colours to characters. The wash gives part of each colour; the character's ink, a more vivid version of it, gives the rest.
    const veilKey = `${now}|${JSON.stringify(o.safeArea ?? null)}`;
    if (veilKey !== veil.key) { veil.key = veilKey; veil.a = veilOf(o.safeArea, cols, rows, shape); }
    const px = brush.getImageData(0, 0, cols, rows).data, G = rgb(o.ground), wash = o.wash ?? 0, full = 1 / (wash + 0.44 * (1 - wash * 0.5));
    // How far the ink can go from the ground in each channel before it leaves the colours a screen has.
    const up = G.map((v) => 255 - v), k = lerp(0.62, 1.5, ink);
    c.trueColour = true;
    for (let i = 0, q = 0, n = cols * rows; i < n; i++, q += 4) {
      const a = px[q + 3] / 255, dr = (px[q] - G[0]) * a, dg = (px[q + 1] - G[1]) * a, db = (px[q + 2] - G[2]) * a;
      const far = Math.max(Math.abs(dr), Math.abs(dg), Math.abs(db)) / 255, v = veil.a[i];
      if (far < 0.008) { alpha[i] = 0; continue; }
      const room = Math.min(dr > 0 ? up[0] / dr : -G[0] / dr, dg > 0 ? up[1] / dg : -G[1] / dg, db > 0 ? up[2] / db : -G[2] / db);
      const s = Math.max(1, Math.min(k * REACH[(far * 255) | 0], room)); // how much further than the painted colour the ink goes
      r[i] = G[0] + dr * s; g[i] = G[1] + dg * s; b[i] = G[2] + db * s;
      lum[i] = clamp(full / s + dust.h[i]) * (1 - 0.6 * v); alpha[i] = 1 - 0.7 * v;
      c.layer[i] = dust.pick[i];
    }
  };
}

/** Runs a sculptor at 2 × 3 samples a cell and keeps, per cell, the way it faces, its height, how much it stands out and how much of it is there. */
function carve(fn: (clay: Clay) => void, x0: number, y0: number, kx: number, ky: number, cols: number, rows: number) {
  const X = 2, Y = 3, w = cols * X, h = rows * Y, ux = 1 / (kx * X), uy = 1 / (ky * Y), z = new Float32Array(w * h), on = new Uint8Array(w * h);
  const each: Clay["each"] = ([a, b, c, d], f) => {
    for (let j = Math.max(0, Math.floor((b - y0) / uy)); j < Math.min(h, Math.ceil((d - y0) / uy)); j++) for (let k = Math.max(0, Math.floor((a - x0) / ux)), i = j * w + k; k < Math.min(w, Math.ceil((c - x0) / ux)); k++, i++) {
      const v = f(x0 + (k + 0.5) * ux, y0 + (j + 0.5) * uy, z[i]);
      if (v !== undefined) { z[i] += v; on[i] = 1; }
    }
  };
  fn({
    each,
    dome: (cx, cy, rx, ry, lift, turn = 0) => {
      const c = Math.cos(turn), s = Math.sin(turn), r = Math.max(rx, ry);
      each([cx - r, cy - r, cx + r, cy + r], (px, py) => { const u = ((px - cx) * c + (py - cy) * s) / rx, v = ((py - cy) * c - (px - cx) * s) / ry, d = 1 - u * u - v * v; return d > 0 ? lift * Math.sqrt(d) : undefined; });
    },
    rope: (pts, lift = 1) => {
      // Smooth the points, then for every sample near the line keep the nearest piece of it.
      const n = pts.length, line: number[][] = [];
      for (let i = 0; i < n - 1; i++) for (let q = 0; q < 6; q++) { const f = q / 6, [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(n - 1, i + 2)]]; line.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f))); }
      line.push([...pts[n - 1]]);
      const near = new Map<number, number>();
      for (let i = 0; i < line.length - 1; i++) {
        const [ax, ay, ar] = line[i], [bx, by, br] = line[i + 1], r = Math.max(ar, br, 0.5), ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey || 1e-6;
        for (let j = Math.max(0, Math.floor((Math.min(ay, by) - r - y0) / uy)); j < Math.min(h, Math.ceil((Math.max(ay, by) + r - y0) / uy)); j++) for (let k = Math.max(0, Math.floor((Math.min(ax, bx) - r - x0) / ux)); k < Math.min(w, Math.ceil((Math.max(ax, bx) + r - x0) / ux)); k++) {
          const px = x0 + (k + 0.5) * ux, py = y0 + (j + 0.5) * uy, t = clamp(((px - ax) * ex + (py - ay) * ey) / l), rr = Math.max(0.5, lerp(ar, br, t)), dx = px - ax - ex * t, dy = py - ay - ey * t, d = 1 - (dx * dx + dy * dy) / (rr * rr);
          if (d > 0) { const v = rr * Math.sqrt(d), at = j * w + k; if (v > (near.get(at) ?? 0)) near.set(at, v); }
        }
      }
      for (const [i, v] of near) { z[i] += v * lift; on[i] = 1; }
    },
  });
  // How much a spot stands out from the average height around it.
  const R = Math.max(1, Math.round(16 / ux)), Q = Math.max(1, Math.round(16 / uy)), mean = z.slice(), row = new Float32Array(w * h);
  for (let j = 0; j < h; j++) { let s = 0; for (let k = -R; k < w; k++) { if (k + R < w) s += mean[j * w + k + R]; if (k - R - 1 >= 0) s -= mean[j * w + k - R - 1]; if (k >= 0) row[j * w + k] = s / (Math.min(w, k + R + 1) - Math.max(0, k - R)); } }
  for (let k = 0; k < w; k++) { let s = 0; for (let j = -Q; j < h; j++) { if (j + Q < h) s += row[(j + Q) * w + k]; if (j - Q - 1 >= 0) s -= row[(j - Q - 1) * w + k]; if (j >= 0) mean[j * w + k] = s / (Math.min(h, j + Q + 1) - Math.max(0, j - Q)); } }
  const cells = new Float32Array(cols * rows * 6);
  for (let j = 0, o = 0; j < rows; j++) for (let k = 0; k < cols; k++, o += 6) {
    let nx = 0, ny = 0, nz = 0, zz = 0, r = 0, n = 0;
    for (let b = 0; b < Y; b++) for (let a = 0; a < X; a++) {
      const p = k * X + a, q = j * Y + b, i = q * w + p;
      if (!on[i]) continue;
      const gx = (z[i - (p > 0 ? 1 : 0)] - z[i + (p < w - 1 ? 1 : 0)]) / (2 * ux), gy = (z[i - (q > 0 ? w : 0)] - z[i + (q < h - 1 ? w : 0)]) / (2 * uy), l = 1 / Math.sqrt(gx * gx + gy * gy + 1);
      nx += gx * l; ny += gy * l; nz += l; zz += z[i]; r += (z[i] - mean[i]) / 10; n++;
    }
    if (!n) continue;
    const l = 1 / Math.max(1e-6, Math.hypot(nx, ny, nz));
    cells.set([nx * l, ny * l, nz * l, zz / n, clamp(r / n, -1, 1), n / (X * Y)], o);
  }
  return cells;
}

/** Cuts a layer down to what was painted on it, so putting it costs no more than it shows. */
function trim(l: Layer): Layer {
  const { width: w, height: h } = l.x.canvas, d = l.x.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let j = 0, i = 3; j < h; j++) for (let k = 0; k < w; k++, i += 4) if (d[i]) { if (k < x0) x0 = k; if (k >= x1) x1 = k + 1; if (j < y0) y0 = j; y1 = j + 1; }
  if (x1 <= x0 || (x1 - x0) * (y1 - y0) > w * h * 0.8) return l;
  x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(w, x1 + 2); y1 = Math.min(h, y1 + 2);
  const x = surface(x1 - x0, y1 - y0);
  x.drawImage(l.x.canvas, -x0, -y0);
  return { x, box: [l.box[0] + x0 / l.sx, l.box[1] + y0 / l.sy, l.box[0] + x1 / l.sx, l.box[1] + y1 / l.sy], sx: l.sx, sy: l.sy };
}

/** The quiet area: 1 inside it, easing out all around with round corners, so its edge never shows. */
function veilOf(sa: SafeArea | undefined, cols: number, rows: number, shape: number) {
  const a = new Float32Array(cols * rows);
  if (!sa) return a;
  const hw = (sa.w / 200) * shape, hh = sa.h / 200, cx = (sa.x / 100) * shape + hw, cy = sa.y / 100 + hh, r = Math.min(hw, hh) * 0.9;
  for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
    const dx = Math.abs(((x + 0.5) / cols) * shape - cx) - hw + r, dy = Math.abs((y + 0.5) / rows - cy) - hh + r;
    a[i] = smooth(0.16, -0.16, Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - r);
  }
  return a;
}

/* ── Brushes ─────────────────────────────────────────────────────────────── */

/** A soft round light (or shadow), fading to nothing at r. */
export function glow(x: Brush, cx: number, cy: number, r: number, colour: string, a = 1, squash = 1) {
  x.save(); x.translate(cx, cy); x.scale(1, squash);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [at, k] of [[0, 1], [0.25, 0.72], [0.5, 0.36], [0.75, 0.1], [1, 0]]) g.addColorStop(at, rgba(colour, a * k));
  x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r); x.restore();
}

/** A vertical (or any straight) gradient from [position, colour] stops. */
export function blend(x: Brush, x0: number, y0: number, x1: number, y1: number, stops: readonly (readonly [number, string])[]) {
  const g = x.createLinearGradient(x0, y0, x1, y1);
  for (const [k, c] of stops) g.addColorStop(k, c);
  return g;
}

/** A smooth closed (or open) line through points. */
export function trace(x: Brush, pts: readonly (readonly [number, number])[], closed = true) {
  const n = pts.length, at = (i: number) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    x.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) x.closePath();
}

/** A smooth line through points as a function: the height of a ridge or a shore at any x. */
export function curve(pts: readonly (readonly [number, number])[]) {
  return (x: number) => {
    const n = pts.length, i = clamp(pts.findIndex((p) => p[0] > x) - 1, 0, n - 2);
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    const at = (k: number) => pts[clamp(k, 0, n - 1)], slope = (k: number) => (at(k + 1)[1] - at(k - 1)[1]) / (at(k + 1)[0] - at(k - 1)[0] || 1);
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], w = x1 - x0, f = clamp((x - x0) / w), g = f * f, h = g * f;
    return (2 * h - 3 * g + 1) * y0 + (h - 2 * g + f) * w * slope(i) + (3 * g - 2 * h) * y1 + (h - g) * w * slope(i + 1);
  };
}

/** The current path, filled down to a line: ground under a ridge. */
export function under(x: Brush, top: (x: number) => number, x0: number, x1: number, bottom: number, step = 8) {
  x.beginPath(); x.moveTo(x0, bottom);
  for (let q = x0; q <= x1 + step; q += step) x.lineTo(q, top(q));
  x.lineTo(x1 + step, bottom); x.closePath();
}

/** Fills the current path with rough rock, lit from one side. Inks run from shadow to light. */
export function rock(s: Scene, x: Brush, box: Box, inks: string[], { grain = 60, stretch = 1.4, light = [-0.7, -0.7] as readonly [number, number], seed = 0, contrast = 1, base = 0.45 } = {}) {
  const tones = shades(inks), last = tones.length - 1, crag = (px: number, py: number) => { const u = px / grain + seed * 13.1, v = (py * stretch) / grain + seed * 7.7, a = fbm(u, v, 5); return 1 - Math.abs(2 * a - 1) * 1.6 + 0.5 * fbm(u * 2.3 + 9, v * 2.3, 3); };
  x.save(); x.clip();
  s.shade(x, box, (px, py, o) => {
    const d = crag(px, py), k = tones[Math.round(clamp(base + (d - crag(px + light[0] * grain * 0.14, py + light[1] * grain * 0.14)) * 2.2 * contrast + (d - 0.9) * 0.35 * contrast) * last)];
    o[0] = k[0]; o[1] = k[1]; o[2] = k[2]; o[3] = 1;
  });
  x.restore();
}

/** A flower seen from its side of the meadow: n petals round a heart, squashed by the angle. */
export function flower(x: Brush, px: number, py: number, r: number, petal: string, shade: string, heart: string, { n = 5, turn = 0, squash = 0.75, wide = 0.42 } = {}) {
  x.save(); x.translate(px, py); x.scale(1, squash); x.rotate(turn);
  for (let i = 0; i < n; i++) { x.rotate(6.2832 / n); x.fillStyle = i % 2 ? petal : shade; x.beginPath(); x.ellipse(r * 0.56, 0, r * 0.5, r * wide, 0, 0, 6.2832); x.fill(); }
  x.fillStyle = heart; x.beginPath(); x.arc(0, 0, r * 0.3, 0, 6.2832); x.fill(); x.restore();
}

/** A limb that tapers from w0 to w1 and bends sideways by `bend`. */
export function limb(x: Brush, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, bend = 0) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, mx = (x0 + x1) / 2 + nx * bend, my = (y0 + y1) / 2 + ny * bend, wm = (w0 + w1) / 2;
  x.beginPath(); x.moveTo(x0 + (nx * w0) / 2, y0 + (ny * w0) / 2);
  x.quadraticCurveTo(mx + (nx * wm) / 2, my + (ny * wm) / 2, x1 + (nx * w1) / 2, y1 + (ny * w1) / 2);
  x.lineTo(x1 - (nx * w1) / 2, y1 - (ny * w1) / 2);
  x.quadraticCurveTo(mx - (nx * wm) / 2, my - (ny * wm) / 2, x0 - (nx * w0) / 2, y0 - (ny * w0) / 2);
  x.closePath(); x.fill();
}

/** Clumps for a rounded crown, [cx, cy, rx, ry] each, back to front. */
export function crown(rnd: () => number, cx: number, cy: number, w: number, h: number, n: number, size = 0.2) {
  return Array.from({ length: n }, (_, i) => {
    const a = i * 2.39996, d = Math.sqrt((i + 0.5) / n) * 0.8, s = size * (0.75 + 0.6 * rnd());
    return [cx + Math.cos(a) * d * w * 0.5 * (0.9 + 0.2 * rnd()), cy + Math.sin(a) * d * h * 0.5 * (0.9 + 0.2 * rnd()), w * s, h * s * 0.92] as const;
  }).sort((p, q) => p[1] - q[1]);
}

/** Leaves in clumps, each lit from one side and dark underneath: a crown, a bush, a hedge. Inks run from shadow to light. */
export function foliage(x: Brush, rnd: () => number, clumps: readonly (readonly [number, number, number, number])[], inks: string[], { leaf = 9, density = 1, light = [-0.5, -0.8] as readonly [number, number], jitter = 0.36, base = 0.3 } = {}) {
  const tones = ramp(inks), top = tones.length - 1, xs = clumps.map((k) => k[0]), ys = clumps.map((k) => k[1]);
  const mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2, hw = Math.max(...xs) - mx || 1e9, hh = Math.max(...ys) - my || 1e9;
  for (const [cx, cy, rx, ry] of clumps) {
    const side = 0.2 * (((cx - mx) / hw) * light[0] + ((cy - my) / hh) * light[1]); // clumps on the far side of the crown sit in its shade
    for (let i = 0, n = Math.round(((rx * ry) / (leaf * leaf)) * 2.6 * density); i < n; i++) {
      const a = rnd() * 6.2832, d = Math.sqrt(rnd()) * (0.86 + 0.3 * rnd()), u = Math.cos(a) * d, v = Math.sin(a) * d, s = leaf * (0.55 + 0.75 * rnd());
      x.fillStyle = tones[Math.round(clamp(base + side + 0.4 * (u * light[0] + v * light[1]) + 0.22 * (i / n) + (rnd() - 0.5) * jitter) * top)];
      x.beginPath(); x.ellipse(cx + u * rx, cy + v * ry, s, s * 0.58, rnd() * 3.1416, 0, 6.2832); x.fill();
    }
  }
}

/** A broadleaf tree standing at (cx, foot), w wide and h high in all: trunk, limbs, then a crown of n clumps. */
export function tree(x: Brush, rnd: () => number, cx: number, foot: number, w: number, h: number, inks: string[], { n = 14, leaf = 8, light = [-0.5, -0.8] as readonly [number, number], bark = "#3A2C1B", trunk = 0.3, thick = 0.07, density = 1 } = {}) {
  const top = foot - h, fork = foot - h * trunk;
  x.fillStyle = bark; limb(x, cx, foot + 3, cx + w * 0.02, fork - h * 0.12, w * thick, w * thick * 0.62, w * 0.02);
  for (const [u, v] of [[-0.3, 0.42], [0.3, 0.38], [-0.13, 0.24], [0.15, 0.2], [-0.36, 0.6], [0.36, 0.58]]) limb(x, cx + w * 0.01, fork + h * 0.03, cx + u * w, top + v * h, w * thick * 0.5, w * 0.012, u * w * 0.1);
  foliage(x, rnd, crown(rnd, cx, top + h * (1 - trunk) * 0.52, w, h * (1 - trunk * 0.72), n, 0.23), inks, { leaf, light, density });
}

/** A cypress: a dark flame of foliage h high, lit down one side. */
export function cypress(x: Brush, rnd: () => number, cx: number, base: number, h: number, w: number, inks: string[], light: readonly [number, number] = [-0.8, -0.4]) {
  const n = Math.round(h / 13);
  foliage(x, rnd, Array.from({ length: n }, (_, i) => { const f = (i + 0.5) / n, r = (w / 2) * Math.sin(Math.min(1, f * 1.25 + 0.06) * 1.9) ** 0.8 * (0.86 + 0.28 * rnd()); return [cx + (rnd() - 0.5) * w * 0.1, base - h + f * h, Math.max(4, r), h / n * 1.25] as const; }), inks, { leaf: Math.max(5, w * 0.09), light, density: 1.5 });
}

/** One pointed leaf from its stalk, its two halves in two tones. */
export function leaf(x: Brush, px: number, py: number, angle: number, length: number, width: number, light: string, dark: string) {
  x.save(); x.translate(px, py); x.rotate(angle);
  for (const [side, ink] of [[-1, light], [1, dark]] as const) { x.fillStyle = ink; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(length * 0.25, side * width, length * 0.7, side * width * 0.8, length, 0); x.closePath(); x.fill(); }
  x.restore();
}

/** A twig with leaves on both sides, hanging or reaching from (x0, y0) to (x1, y1). */
export function twig(x: Brush, rnd: () => number, x0: number, y0: number, x1: number, y1: number, n: number, size: number, inks: string[], { bark = "#4A3A22", bend = 14, thick = 5 } = {}) {
  const tones = ramp(inks), top = tones.length - 1, dir = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(dir), ny = Math.cos(dir);
  x.fillStyle = bark; limb(x, x0, y0, x1, y1, thick, 1.5, bend);
  for (let i = 0; i <= n; i++) {
    const f = (i + 0.4 * rnd()) / n, side = i === n ? 0 : i % 2 ? 1 : -1, sag = 4 * f * (1 - f) * bend * 0.5, tone = 0.2 + 0.6 * rnd();
    leaf(x, x0 + (x1 - x0) * f + nx * sag, y0 + (y1 - y0) * f + ny * sag, dir + side * (0.6 + 0.5 * rnd()), size * (0.8 + 0.4 * rnd()), size * (0.24 + 0.08 * rnd()), tones[Math.round(clamp(tone + 0.2) * top)], tones[Math.round(clamp(tone - 0.2) * top)]);
  }
}

/** A conifer: drooping tiers of needles on a trunk that stands at (cx, base). */
export function pine(x: Brush, rnd: () => number, cx: number, base: number, h: number, w: number, inks: string[], light = -1) {
  const tones = ramp(inks), top = tones.length - 1, tiers = Math.max(4, Math.round(h / 34)), rows = Math.round(h / 5), s = Math.max(3, h * 0.026);
  x.fillStyle = inks[0]; x.fillRect(cx - w * 0.025, base - h * 0.16, w * 0.05, h * 0.16);
  for (let i = 0; i < rows; i++) {
    const f = i / rows, tier = (f * tiers) % 1, half = (w / 2) * f ** 0.85 * (0.62 + 0.38 * tier);
    for (let k = 0, n = 2 + Math.round(half / s); k < n; k++) {
      const u = rnd() * 2 - 1;
      x.fillStyle = tones[Math.round(clamp(0.42 + 0.34 * u * light - 0.28 * tier + (rnd() - 0.5) * 0.5) * top)];
      x.beginPath(); x.ellipse(cx + u * half, base - h + f * h * 0.93 + Math.abs(u) * half * 0.32, s * (0.8 + 0.7 * rnd()), s * 0.36, u * 0.5, 0, 6.2832); x.fill();
    }
  }
}

/** Clouds with volume: round masses, [cx, cy, rx, ry] each, torn by noise and lit from one side. Inks: shadow, body, light. */
export function clouds(s: Scene, x: Brush, masses: readonly (readonly [number, number, number, number])[], inks: readonly [string, string, string], { seed = 0, light = [-0.45, -0.8] as readonly [number, number], grain = 110, soft = 0.3, ragged = 1.1, alpha = 1 } = {}) {
  const [S, B, L] = inks.map(rgb), step = grain * 0.22;
  const mass = (px: number, py: number) => {
    let m = 0;
    for (const [cx, cy, rx, ry] of masses) { const u = (px - cx) / rx, v = (py - cy) / (py > cy ? ry * 0.55 : ry), d = u * u + v * v; if (d < 1) m += (1 - d) * (1 - m); }
    return m;
  };
  const thick = (px: number, py: number, m: number) => m * 1.3 - 0.42 + (fbm(px / grain + seed * 17.3, (py * 1.25) / grain + seed * 5.7) - 0.5) * ragged * 2;
  const box: Box = [Math.min(...masses.map((m) => m[0] - m[2])), Math.min(...masses.map((m) => m[1] - m[3])), Math.max(...masses.map((m) => m[0] + m[2])), Math.max(...masses.map((m) => m[1] + m[3] * 0.55))];
  s.shade(x, box, (px, py, o) => {
    const m = mass(px, py);
    if (m <= 0) return;
    const d = thick(px, py, m), a = smooth(0, soft, d) * smooth(0, 0.06, m);
    if (a <= 0) return;
    const qx = px + light[0] * step, qy = py + light[1] * step, l = clamp(0.52 + (d - thick(qx, qy, mass(qx, qy))) * 1.5 - d * 0.1), [p, q, k] = l < 0.5 ? [S, B, l * 2] : [B, L, l * 2 - 1];
    o[0] = lerp(p[0], q[0], k); o[1] = lerp(p[1], q[1], k); o[2] = lerp(p[2], q[2], k); o[3] = a * alpha;
  });
}

/** Blades of grass (or reeds): n short strokes between top(x) and bottom (a line, or another curve), longer towards the viewer. */
export function grass(x: Brush, rnd: () => number, n: number, [x0, x1]: readonly [number, number], top: (x: number) => number, bottom: number | ((x: number) => number), inks: string[], size = 12, lit: (x: number, y: number) => number = () => 0.5) {
  const tones = ramp(inks), last = tones.length - 1;
  for (let i = 0; i < n; i++) {
    const px = lerp(x0, x1, rnd()), t0 = top(px), f = rnd() ** 0.8, py = lerp(t0, typeof bottom === "number" ? bottom : bottom(px), f), s = size * (0.35 + f), lean = (rnd() - 0.4) * s * 0.7;
    x.strokeStyle = tones[Math.round(clamp(lit(px, py) + (rnd() - 0.5) * 0.45) * last)]; x.lineWidth = s * 0.16;
    x.beginPath(); x.moveTo(px, py + s * 0.4); x.quadraticCurveTo(px, py - s * 0.3, px + lean, py - s * (0.6 + 0.5 * rnd())); x.stroke();
  }
}
