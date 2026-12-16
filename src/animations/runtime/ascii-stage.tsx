"use client";

/**
 * AsciiStage: draws an ASCII field to a <canvas> on a grid of cells. React only.
 *
 * A piece is a `field(ctx)` function called once per frame. It fills one value
 * per cell: lum (0-1, picks the glyph and the palette colour), r/g/b (0-255,
 * multiplied with the palette), alpha (0-1) and layer (which character style).
 * The stage turns that into glyphs: each character is drawn once into an atlas,
 * every frame copies atlas cells as white masks, then one "source-in" pass with
 * a one-pixel-per-cell colour map tints them all at once.
 */
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";

export type Vec3 = [number, number, number];
export type Sdf = (x: number, y: number, z: number) => number;
export type Pointer = { x: number; y: number; down: boolean; inside: boolean };

export type FieldContext = {
  cols: number; rows: number;
  /** Cell width divided by cell height. */
  aspect: number;
  /** Seconds of animated time (scaled by speed), seconds since last frame, frame number. */
  t: number; dt: number; frame: number;
  seed: number;
  /** In cell units; inside is false when the pointer is off the stage. */
  pointer: Pointer;
  /** 0 when the stage's top enters the bottom of the viewport, 1 when its bottom leaves the top. */
  scrollProgress: number;
  lum: Float32Array; r: Uint8ClampedArray; g: Uint8ClampedArray; b: Uint8ClampedArray;
  alpha: Float32Array; layer: Uint8Array;
  /** Seeded random numbers (mulberry32), reseeded every frame from seed and frame. */
  rand: () => number;
} & typeof helpers & ReturnType<typeof makeNoise>;

export type StageStats = { fps: number; ms: number; cols: number; rows: number; level: number };

export type AsciiStageProps = {
  field: (ctx: FieldContext) => void;
  /** A preset name, any ramp of characters from empty to full, or a list of them picked by ctx.layer. */
  style?: StyleName | string | (StyleName | string)[];
  /** Hex colour stops mapped across lum. Leave out for white. */
  palette?: string[];
  cols?: "auto" | number;
  /** Used when cols is "auto": cell width = fontSize × 0.6 + letterSpacing. */
  fontSize?: number;
  cellAspect?: number; letterSpacing?: number;
  /** fps is a cap (default 30, at most 60); speed scales time. */
  fps?: number; speed?: number; paused?: boolean; seed?: number;
  /** The time drawn as a still frame for reduced motion. */
  posterT?: number;
  glow?: number; scanlines?: number; grain?: number; vignette?: number; chroma?: number;
  /** Show the stage's own Pause / Play button. Turn off only if the page gives its own. */
  controls?: boolean;
  className?: string;
  /** Describes the piece for screen readers. Leave out when it is decorative. */
  ariaLabel?: string;
  onStats?: (stats: StageStats) => void;
};

export const STYLES = {
  classic: " .:-=+*#%@",
  dense: " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  blocks: " ░▒▓█",
  dots: " ·:•●",
  binary: " 01",
  slashes: " .-/|\\X",
};
export type StyleName = keyof typeof STYLES;

/* ── Maths helpers (allocation free where it matters) ───────────────────── */

const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const smoothstep = (e0: number, e1: number, v: number) => { const k = clamp((v - e0) / (e1 - e0)); return k * k * (3 - 2 * k); };

function mulberry32(a: number) {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Stateless hash of up to three numbers to 0-1. */
const hash = (a: number, b = 0, c = 0) => {
  let h = Math.imul((a * 73856093) ^ (b * 19349663) ^ (c * 83492791), 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};

export const v3 = {
  add: (a: Vec3, b: Vec3, o: Vec3 = [0, 0, 0]): Vec3 => ((o[0] = a[0] + b[0]), (o[1] = a[1] + b[1]), (o[2] = a[2] + b[2]), o),
  sub: (a: Vec3, b: Vec3, o: Vec3 = [0, 0, 0]): Vec3 => ((o[0] = a[0] - b[0]), (o[1] = a[1] - b[1]), (o[2] = a[2] - b[2]), o),
  scale: (a: Vec3, s: number, o: Vec3 = [0, 0, 0]): Vec3 => ((o[0] = a[0] * s), (o[1] = a[1] * s), (o[2] = a[2] * s), o),
  dot: (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: (a: Vec3) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]),
  norm: (a: Vec3, o: Vec3 = [0, 0, 0]): Vec3 => v3.scale(a, 1 / (v3.len(a) || 1), o),
  cross: (a: Vec3, b: Vec3, o: Vec3 = [0, 0, 0]): Vec3 => {
    const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0];
    return ((o[0] = x), (o[1] = y), (o[2] = z), o);
  },
};

// Math.sqrt, not Math.hypot: hypot is several times slower and these run millions of times a second.
const sdSphere = (x: number, y: number, z: number, r: number) => Math.sqrt(x * x + y * y + z * z) - r;
const sdBox = (x: number, y: number, z: number, bx: number, by: number, bz: number) => {
  const qx = Math.abs(x) - bx, qy = Math.abs(y) - by, qz = Math.abs(z) - bz;
  const mx = Math.max(qx, 0), my = Math.max(qy, 0), mz = Math.max(qz, 0);
  return Math.sqrt(mx * mx + my * my + mz * mz) + Math.min(Math.max(qx, qy, qz), 0);
};
const sdTorus = (x: number, y: number, z: number, major: number, minor: number) => { const q = Math.sqrt(x * x + z * z) - major; return Math.sqrt(q * q + y * y) - minor; };
const sdCapsule = (x: number, y: number, z: number, a: Vec3, b: Vec3, r: number) => {
  const px = x - a[0], py = y - a[1], pz = z - a[2], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  const dx = px - bx * h, dy = py - by * h, dz = pz - bz * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - r;
};
const opSmoothUnion = (d1: number, d2: number, k: number) => { const h = clamp(0.5 + (0.5 * (d2 - d1)) / k); return mix(d2, d1, h) - k * h * (1 - h); };
/** Distance along rd to the surface, or -1 on a miss. At most 48 steps. */
const raymarch = (ro: Vec3, rd: Vec3, sdf: Sdf, maxDist = 20) => {
  let t = 0;
  for (let i = 0; i < 48; i++) {
    const d = sdf(ro[0] + rd[0] * t, ro[1] + rd[1] * t, ro[2] + rd[2] * t);
    if (d < 0.001 * (1 + t)) return t;
    t += d;
    if (t > maxDist) break;
  }
  return -1;
};
/** Surface normal at a point, written into o. */
const normal = (sdf: Sdf, x: number, y: number, z: number, o: Vec3 = [0, 0, 0]): Vec3 => {
  const e = 0.001, a = sdf(x + e, y - e, z - e), b = sdf(x - e, y - e, z + e), c = sdf(x - e, y + e, z - e), d = sdf(x + e, y + e, z + e);
  o[0] = a - b - c + d; o[1] = -a - b + c + d; o[2] = -a + b - c + d;
  return v3.norm(o, o);
};
/** h in degrees, s and l 0-1; writes [r, g, b] 0-255 into o. */
const hsl = (h: number, s: number, l: number, o: Vec3 = [0, 0, 0]): Vec3 => {
  const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n: number) => 255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)));
  return ((o[0] = f(0)), (o[1] = f(8)), (o[2] = f(4)), o);
};

const helpers = { hash, clamp, mix, smoothstep, hsl, v3, sdSphere, sdBox, sdTorus, sdCapsule, opSmoothUnion, raymarch, normal };

/** Simplex noise (after Stefan Gustavson), seeded. Both return roughly -1 to 1. */
function makeNoise(seed: number) {
  const rand = mulberry32(seed), p = new Uint8Array(512), base = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [base[i], base[j]] = [base[j], base[i]]; }
  for (let i = 0; i < 512; i++) p[i] = base[i & 255];
  const G = [1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1];
  const corner = (x: number, y: number, z: number, gi: number, r: number) => {
    let t = r - x * x - y * y - z * z;
    if (t < 0) return 0;
    const g = (gi % 12) * 3; t *= t;
    return t * t * (G[g] * x + G[g + 1] * y + G[g + 2] * z);
  };
  const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
  const noise2 = (x: number, y: number) => {
    const s = (x + y) * F2, i = Math.floor(x + s), j = Math.floor(y + s), t = (i + j) * G2;
    const x0 = x - i + t, y0 = y - j + t, i1 = x0 > y0 ? 1 : 0, j1 = 1 - i1, ii = i & 255, jj = j & 255;
    return 70 * (corner(x0, y0, 0, p[ii + p[jj]], 0.5) + corner(x0 - i1 + G2, y0 - j1 + G2, 0, p[ii + i1 + p[jj + j1]], 0.5) + corner(x0 - 1 + 2 * G2, y0 - 1 + 2 * G2, 0, p[ii + 1 + p[jj + 1]], 0.5));
  };
  const noise3 = (x: number, y: number, z: number) => {
    const s = (x + y + z) / 3, i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s), t = (i + j + k) / 6;
    const x0 = x - i + t, y0 = y - j + t, z0 = z - k + t;
    // Which of the six tetrahedra the point is in: the order of x0, y0, z0.
    const [i1, j1, k1, i2, j2, k2] =
      x0 >= y0 ? (y0 >= z0 ? [1, 0, 0, 1, 1, 0] : x0 >= z0 ? [1, 0, 0, 1, 0, 1] : [0, 0, 1, 1, 0, 1]) : y0 < z0 ? [0, 0, 1, 0, 1, 1] : x0 < z0 ? [0, 1, 0, 0, 1, 1] : [0, 1, 0, 1, 1, 0];
    const ii = i & 255, jj = j & 255, kk = k & 255;
    return 32 * (corner(x0, y0, z0, p[ii + p[jj + p[kk]]], 0.6) +
      corner(x0 - i1 + 1 / 6, y0 - j1 + 1 / 6, z0 - k1 + 1 / 6, p[ii + i1 + p[jj + j1 + p[kk + k1]]], 0.6) +
      corner(x0 - i2 + 1 / 3, y0 - j2 + 1 / 3, z0 - k2 + 1 / 3, p[ii + i2 + p[jj + j2 + p[kk + k2]]], 0.6) +
      corner(x0 - 0.5, y0 - 0.5, z0 - 0.5, p[ii + 1 + p[jj + 1 + p[kk + 1]]], 0.6));
  };
  const fbm = (x: number, y: number, z = 0, octaves = 4) => {
    let sum = 0, amp = 0.5, norm = 0;
    for (let o = 0; o < octaves; o++) { sum += amp * noise3(x, y, z); norm += amp; x *= 2; y *= 2; z *= 2; amp *= 0.5; }
    return sum / norm;
  };
  return { noise2, noise3, fbm };
}

/* ── Canvas plumbing ─────────────────────────────────────────────────────── */

type Surface = OffscreenCanvas | HTMLCanvasElement;
type Ctx2D = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
const surface = (w: number, h: number): [Surface, Ctx2D] => {
  const c: Surface = typeof OffscreenCanvas === "undefined" ? Object.assign(document.createElement("canvas"), { width: w, height: h }) : new OffscreenCanvas(w, h);
  return [c, c.getContext("2d") as Ctx2D];
};
const hexToRgb = (hex: string): Vec3 => {
  const h = hex.replace("#", ""), f = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0) as Vec3;
};

/** 256 colours across the palette stops: index = lum × 255. */
function buildLut(palette?: string[]) {
  const lut = new Uint8Array(768).fill(255), stops = (palette ?? []).map(hexToRgb);
  if (!stops.length) return lut;
  for (let i = 0; i < 256; i++) {
    const p = (i / 255) * (stops.length - 1), a = stops[Math.floor(p)], b = stops[Math.min(stops.length - 1, Math.floor(p) + 1)];
    for (let c = 0; c < 3; c++) lut[i * 3 + c] = mix(a[c], b[c], p - Math.floor(p));
  }
  return lut;
}

const QUALITY_MS = 14;
const MOTION = "(prefers-reduced-motion: reduce)";
const onMotionChange = (cb: () => void) => { const m = matchMedia(MOTION); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
const btn: CSSProperties = { position: "absolute", right: 8, bottom: 8, padding: "4px 10px", font: "inherit", fontSize: 12, lineHeight: 1.4, color: "#E8E5DE", background: "rgba(0,0,0,0.72)", border: "1px solid #26262A", borderRadius: 0, cursor: "pointer" };

export function AsciiStage(props: AsciiStageProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  const api = useRef<{ sync: (running: boolean) => void } | null>(null);
  const reduced = useSyncExternalStore(onMotionChange, () => matchMedia(MOTION).matches, () => false);
  const [userPaused, setUserPaused] = useState(false);
  const [played, setPlayed] = useState(false);
  const running = !props.paused && !userPaused && (!reduced || played);

  useEffect(() => {
    const el = wrap.current, canvas = canvasRef.current;
    if (!el || !canvas) return;
    const main = canvas.getContext("2d")!;
    const motion = matchMedia(MOTION);
    let alive = true, raf = 0, last = 0, t = 0, frame = 0, inView = true, wantRun = false, fontReady = false;
    let dpr = 1, W = 0, H = 0, cssW = 0, cols = 0, rows = 0, px = 1, py = 1, sw = 1, sh = 1, level = 0;
    let xs = new Int32Array(0), ys = new Int32Array(0), layoutKey = "", atlasKey = "", lutKey = "\u0000", seedKey = NaN;
    let atlas: Surface | null = null, maps: Int16Array[] = [], lut = buildLut();
    const colour = surface(1, 1), glowMap = surface(1, 1), glow = surface(1, 1);
    let colourImg = new ImageData(1, 1), glowImg = new ImageData(1, 1);
    // Full-size layers are made only when their effect is on: at 2880 × 2945 each one is 34 MB.
    let scratch: [Surface, Ctx2D] | null = null, vignette: Surface | null = null;
    let scanPattern: CanvasPattern | null = null, grainPattern: CanvasPattern | null = null;
    const times: number[] = [];
    let statsAt = 0, statsFrames = 0;
    const pointer: Pointer = { x: -1, y: -1, down: false, inside: false };
    const ctx = { pointer, ...helpers } as FieldContext; // the rest is filled in by layout() and draw()

    /** Fit the grid to the canvas: whole cells that fill it exactly, glyphs on whole device pixels. */
    function layout() {
      const p = latest.current, ls = p.letterSpacing ?? 0, aspect = p.cellAspect ?? 0.55;
      const styles = (Array.isArray(p.style) ? p.style : [p.style ?? "classic"]).map((s) => (s in STYLES ? STYLES[s as StyleName] : s) || " ");
      const base = p.cols === undefined || p.cols === "auto" ? Math.floor(cssW / ((p.fontSize ?? 14) * 0.6 + ls)) : p.cols;
      cols = Math.max(4, Math.round(base * 0.85 ** Math.max(0, level - 1)));
      px = W / cols;
      rows = Math.max(1, Math.round(H / (px / aspect)));
      py = H / rows;
      sw = Math.ceil(px); sh = Math.ceil(py);
      xs = Int32Array.from({ length: cols }, (_, x) => Math.round(x * px));
      ys = Int32Array.from({ length: rows }, (_, y) => Math.round(y * py));
      const n = cols * rows;
      if (ctx.lum?.length !== n) Object.assign(ctx, { lum: new Float32Array(n), r: new Uint8ClampedArray(n), g: new Uint8ClampedArray(n), b: new Uint8ClampedArray(n), alpha: new Float32Array(n), layer: new Uint8Array(n) });
      Object.assign(ctx, { cols, rows, aspect: px / py });
      [colour[0].width, colour[0].height] = [glowMap[0].width, glowMap[0].height] = [cols, rows];
      colourImg = new ImageData(cols, rows);
      glowImg = new ImageData(cols, rows);
      [glow[0].width, glow[0].height] = [Math.ceil(W / 4), Math.ceil(H / 4)];
      scratch = vignette = null;
      // Atlas: every character of the active styles once, white on transparent.
      const chars = [...new Set(styles.join(""))].filter((c) => c !== " ");
      const family = getComputedStyle(el!).getPropertyValue("--ascii-font").trim() || "ui-monospace, Menlo, Consolas, monospace";
      const fontPx = Math.max(4, (px - ls * dpr) / 0.6);
      const key = `${sw}x${sh}|${fontPx}|${family}|${chars.join("")}`;
      if (key !== atlasKey && fontReady) {
        atlasKey = key;
        const [a, actx] = surface(Math.max(1, chars.length) * sw, sh);
        actx.font = `${fontPx}px ${family}`;
        actx.textAlign = "center"; actx.textBaseline = "middle"; actx.fillStyle = "#fff";
        chars.forEach((c, i) => { actx.save(); actx.beginPath(); actx.rect(i * sw, 0, sw, sh); actx.clip(); actx.fillText(c, i * sw + sw / 2, sh / 2 + fontPx * 0.04); actx.restore(); });
        atlas = a; // each glyph clipped to its own slot, so overhangs never bleed into a neighbour
      }
      maps = styles.map((s) => Int16Array.from([...s], (c) => (c === " " ? -1 : chars.indexOf(c))));
      scanPattern = grainPattern = null;
    }

    function finishing(p: AsciiStageProps) {
      const unit = Math.max(1, Math.round(dpr));
      if (p.chroma) {
        const [s, x] = (scratch ??= surface(W, H));
        for (const [tint, dx] of [["#f00", -unit], ["#00f", unit]] as const) {
          x.globalCompositeOperation = "source-over"; x.fillStyle = tint; x.fillRect(0, 0, W, H);
          x.globalCompositeOperation = "multiply"; x.drawImage(canvas!, 0, 0);
          x.globalCompositeOperation = "destination-in"; x.drawImage(canvas!, 0, 0);
          main.globalCompositeOperation = "lighter"; main.globalAlpha = clamp(p.chroma); main.drawImage(s, dx, 0);
        }
      }
      if (p.glow && level < 1) {
        // Blur the per-cell light (colour × lum), not the drawn frame: reading the
        // frame back would stall the GPU, and this source is only cols × rows pixels.
        const [gc, gx] = glow;
        glowMap[1].putImageData(glowImg, 0, 0);
        gx.clearRect(0, 0, gc.width, gc.height);
        gx.filter = `blur(${Math.max(1, px / 5)}px)`;
        gx.drawImage(glowMap[0], 0, 0, gc.width, gc.height);
        gx.filter = "none";
        main.globalCompositeOperation = "lighter";
        for (let k = p.glow; k > 0; k -= 1) { main.globalAlpha = Math.min(1, k); main.drawImage(gc, 0, 0, W, H); }
      }
      main.globalAlpha = 1;
      if (p.scanlines) {
        if (!scanPattern) { const [s, x] = surface(1, 2 * unit); x.fillStyle = "#000"; x.fillRect(0, unit, 1, unit); scanPattern = main.createPattern(s, "repeat"); }
        main.globalCompositeOperation = "source-atop"; main.globalAlpha = clamp(p.scanlines); main.fillStyle = scanPattern!; main.fillRect(0, 0, W, H);
      }
      if (p.grain) {
        if (!grainPattern) {
          const [s, x] = surface(128, 128), img = x.createImageData(128, 128), rnd = mulberry32(7);
          for (let i = 0; i < img.data.length; i += 4) { img.data.fill(rnd() ** 3 * 255, i, i + 3); img.data[i + 3] = 255; }
          x.putImageData(img, 0, 0); grainPattern = main.createPattern(s, "repeat");
        }
        main.globalCompositeOperation = "lighter"; main.globalAlpha = clamp(p.grain) * 0.5;
        const ox = (hash(frame, 1) * 128) | 0, oy = (hash(frame, 2) * 128) | 0;
        main.translate(-ox, -oy); main.fillStyle = grainPattern!; main.fillRect(ox, oy, W, H); main.setTransform(1, 0, 0, 1, 0, 0);
      }
      if (p.vignette) {
        if (!vignette) {
          const [v, x] = surface(W, H), g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) / 2);
          g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "#000"); x.fillStyle = g; x.fillRect(0, 0, W, H); vignette = v;
        }
        main.globalCompositeOperation = "destination-out"; main.globalAlpha = clamp(p.vignette); main.drawImage(vignette, 0, 0);
      }
      main.globalCompositeOperation = "source-over"; main.globalAlpha = 1;
    }

    /** Run the field for the current time and draw it. */
    function draw(dt: number) {
      const p = latest.current, start = performance.now();
      const key = `${String(p.style)}|${p.cols}|${p.fontSize}|${p.cellAspect}|${p.letterSpacing}|${level}`;
      if (key !== layoutKey) { layoutKey = key; layout(); }
      if (!atlas || !rows) return;
      const pal = (p.palette ?? []).join();
      if (pal !== lutKey) { lutKey = pal; lut = buildLut(p.palette); }
      const seed = p.seed ?? 1;
      if (seed !== seedKey) { seedKey = seed; Object.assign(ctx, makeNoise(seed)); }
      const rect = el!.getBoundingClientRect(), vh = innerHeight || 1;
      Object.assign(ctx, { t, dt, frame, seed, rand: mulberry32((seed * 7919) ^ (frame * 104729)), scrollProgress: clamp((vh - rect.top) / (vh + rect.height)) });
      const { lum, r, g, b, alpha, layer } = ctx;
      lum.fill(0); alpha.fill(1); r.fill(255); g.fill(255); b.fill(255); layer.fill(0);
      p.field(ctx);

      main.globalCompositeOperation = "source-over";
      main.clearRect(0, 0, W, H);
      const c = colourImg.data, gl = glowImg.data;
      for (let y = 0, i = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++, i++) {
          const o = i * 4, a = alpha[i], l = clamp(lum[i]), map = maps[layer[i]] ?? maps[0];
          const gi = a > 0.004 ? map[(l * (map.length - 1) + 0.5) | 0] : -1;
          if (gi < 0) { c[o + 3] = gl[o + 3] = 0; continue; }
          main.drawImage(atlas, gi * sw, 0, sw, sh, xs[x], ys[y], sw, sh);
          const li = ((l * 255) | 0) * 3;
          c[o] = gl[o] = (lut[li] * r[i]) / 255; c[o + 1] = gl[o + 1] = (lut[li + 1] * g[i]) / 255; c[o + 2] = gl[o + 2] = (lut[li + 2] * b[i]) / 255;
          c[o + 3] = a * 255; gl[o + 3] = a * l * 255;
        }
      }
      // Tint every glyph at once: the colour map, one pixel per cell, stretched over the grid.
      colour[1].putImageData(colourImg, 0, 0);
      main.globalCompositeOperation = "source-in";
      main.imageSmoothingEnabled = false;
      main.drawImage(colour[0], 0, 0, cols, rows, 0, 0, W, H);
      main.imageSmoothingEnabled = true;
      finishing(p);
      report(performance.now() - start);
    }

    /** Stats, and adaptive quality: a slow median drops glow, then 15% of the columns, twice at most. */
    function report(ms: number) {
      const p = latest.current;
      times.push(ms);
      statsFrames++;
      if (times.length >= 30) {
        const median = [...times].sort((a, b) => a - b)[15];
        times.length = 0;
        if (median > QUALITY_MS && level < 3 && wantRun) level++;
      }
      const now = performance.now();
      if (now - statsAt >= 500) {
        p.onStats?.({ fps: statsAt ? Math.round((statsFrames * 1000) / (now - statsAt)) : 0, ms: Math.round(ms * 100) / 100, cols, rows, level });
        statsAt = now; statsFrames = 0;
      }
    }

    function tick(now: number) {
      raf = requestAnimationFrame(tick);
      const p = latest.current, interval = 1000 / clamp(p.fps ?? 30, 1, 60);
      if (last && now - last < interval - 1.5) return;
      const dt = ((last ? Math.min(now - last, 100) : 0) / 1000) * (p.speed ?? 1); // capped, so a hidden tab never jumps
      last = now; t += dt; frame++;
      draw(dt);
    }

    /** Start or stop the loop; a stopped stage still shows a frame (the poster under reduced motion). */
    function sync(run = wantRun) {
      wantRun = run;
      const go = alive && fontReady && run && inView && document.visibilityState === "visible";
      if (go && !raf) { last = 0; raf = requestAnimationFrame(tick); }
      if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
      if (!go && fontReady) {
        if (motion.matches && frame === 0) t = latest.current.posterT ?? 0;
        draw(0);
      }
    }

    function resize(entry?: ResizeObserverEntry) {
      dpr = Math.min(2, devicePixelRatio || 1);
      cssW = el!.clientWidth;
      // Exact device pixels when the observer has them and they agree with CSS size × DPR.
      const box = entry?.devicePixelContentBoxSize?.[0], w0 = Math.round(cssW * dpr), h0 = Math.round(el!.clientHeight * dpr);
      const exact = box && Math.abs(box.inlineSize - w0) <= 1 && Math.abs(box.blockSize - h0) <= 1;
      const [w, h] = exact ? [box.inlineSize, box.blockSize] : [w0, h0];
      if (w === W && h === H) return;
      [W, H] = [w, h];
      [canvas!.width, canvas!.height] = [Math.max(1, W), Math.max(1, H)];
      layoutKey = "";
      if (fontReady) draw(0); // redraw at once: resizing clears the canvas, so waiting would flicker
    }

    const ro = new ResizeObserver(([e]) => resize(e));
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); });
    const listeners = new AbortController(), on = { signal: listeners.signal, passive: true }; // one abort() removes them all
    const watchDpr = () => matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener("change", () => { W = 0; resize(); watchDpr(); }, { ...on, once: true });
    const toCells = (e: PointerEvent) => { const b = el.getBoundingClientRect(); pointer.x = ((e.clientX - b.left) * dpr) / px; pointer.y = ((e.clientY - b.top) * dpr) / py; };
    document.addEventListener("visibilitychange", () => sync(), on);
    el.addEventListener("pointermove", (e) => { toCells(e); pointer.inside = true; }, on);
    el.addEventListener("pointerdown", (e) => { toCells(e); pointer.down = true; }, on);
    el.addEventListener("pointerleave", () => { pointer.inside = false; }, on);
    addEventListener("pointerup", () => { pointer.down = false; }, on);
    watchDpr();
    ro.observe(el);
    io.observe(el);
    resize();
    api.current = { sync };
    const family = getComputedStyle(el).getPropertyValue("--ascii-font").trim() || "monospace";
    document.fonts.load(`16px ${family}`).catch(() => undefined).then(() => { if (!alive) return; fontReady = true; layoutKey = ""; sync(); });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      listeners.abort();
      api.current = null;
      atlas = scratch = vignette = null;
    };
  }, []);

  // Hand the newest props to the loop after every render, without restarting it.
  // (Declared after the setup effect so the loop exists when this first runs.)
  useEffect(() => {
    latest.current = props;
    api.current?.sync(running);
  });

  const label = running ? "Pause" : "Play";
  const showButton = props.controls !== false && !props.paused;
  const onButton = () => (running ? setUserPaused(true) : (setUserPaused(false), setPlayed(true)));
  return (
    <div ref={wrap} className={props.className} style={{ position: "relative", width: "100%", height: "100%", touchAction: "pan-y" }}>
      <canvas ref={canvasRef} role={props.ariaLabel ? "img" : undefined} aria-label={props.ariaLabel} aria-hidden={props.ariaLabel ? undefined : true} style={{ display: "block", width: "100%", height: "100%" }} />
      {showButton && (
        <button type="button" onClick={onButton} aria-label={`${label} animation`} style={btn}>
          {label}
        </button>
      )}
    </div>
  );
}
