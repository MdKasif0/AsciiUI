"use client";
// AsciiUI · Panda lake · https://asciiui.site/animations/panda-lake
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "panda-lake",
  name: "Panda lake",
  job: "Hero backgrounds",
  use: "A panda fishing from a boat on a calm lotus lake",
  description: "A sunlit lake in fine, colourful glyphs on cream paper. A panda in a straw hat fishes from a wooden boat with a bunny and a copper kettle; the boat bobs, its reflection wobbles in the water, rings spread from the line and from your pointer, and blossoms fall from the branch above. The left side stays calm for your headline.",
  tags: ["lake", "panda", "boat", "water", "reflection", "calm", "colourful", "light", "characters", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type PandaLakeProps = PieceProps & {
  /** How much the reeds, leaves and branches move, 0 to 2. */
  wind?: number;
  /** How many blossom petals fall, 0 to 2. */
  petals?: number;
  /** The paper behind the scene. Pass transparent to draw on your own page instead. */
  paperColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { wind: 1, petals: 1, paperColor: "#F8EEDD" };

type Live = PandaLakeProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const R0 = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const ell = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
/** Distance from (x, y) to the segment a–b, and where along it (0 to 1). */
function seg(x: number, y: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, k = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  SEG.k = k; return Math.hypot(x - ax - dx * k, y - ay - dy * k);
}
const SEG = { k: 0 };

// The scene is drawn in a 16:9 frame (height 1). H is the far shore, WL the boat's waterline.
const SW = 16 / 9, H = 0.69, WL = 0.7, FOCUS = 1.17;
/** Under its own preset the scene uses small symbols, no letters: they read as texture, not text. */
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  ink: hex("#231D1A"), fur: hex("#E8E0D4"), straw: hex("#DCA548"), brim: hex("#E3B158"), cape: hex("#D8892B"), knot: hex("#6B3D1C"),
  bamboo: hex("#C99643"), wood: [hex("#C27B36"), hex("#A9662A"), hex("#D08C47")], rim: hex("#6B4222"), copper: hex("#B8652E"),
  bunny: hex("#E8C08A"), line: hex("#8E6A45"), cloak: hex("#6F914B"), pink: hex("#EF9C9C"), cream: hex("#E8CDA4"), sky: hex("#8EBFD7"), cloud: hex("#AEBFD0"),
  far: hex("#9DBFCB"), mid: hex("#7BA9AE"), near: hex("#5E9163"), tree: hex("#467A45"), pale: hex("#9FCBD8"), water: hex("#3F98C4"), deep: hex("#2B78A6"),
  sun: hex("#F2D8B1"), pad: hex("#79A646"), padDark: hex("#557F31"), petal: hex("#F1E4E8"), petalEdge: hex("#D6A8B6"), petalTip: hex("#EE97B2"),
  gold: hex("#F1B83A"), blossom: [hex("#F7B39A"), hex("#F39570"), hex("#F9CDBB")], bark: hex("#6B4A33"), leaf: [hex("#E39A3E"), hex("#B8B449"), hex("#D6762E")],
  green: [hex("#7EA03A"), hex("#5E8A2C"), hex("#A3B743")], reed: [hex("#8FAE4E"), hex("#6E9140"), hex("#A9BE5E")], white: hex("#FFFFFF"), red: hex("#D9473A"),
};
const HIT = { a: 0, s: 0, c: C.ink as RGB };
const hit = (a: number, s: number, c: RGB) => { HIT.a = a; HIT.s = s; HIT.c = c; return true; };

/** The boat and everyone in it, at rest; the caller moves the point into the boat's frame. Front to back. */
function figure(x: number, y: number, t: number, sway: number): boolean {
  if (x < 0.83 || x > 1.6 || y < 0.17 || y > 0.74) return false;
  // Hull: a raised bow on the left, planks, a dark rim.
  const bow = Math.max(0, (0.93 - x) / 0.08), top = 0.645 - 0.13 * bow ** 1.5 - 0.03 * Math.max(0, (x - 1.5) / 0.07) ** 2;
  const bot = 0.724 - 0.06 * ((x - 1.2) / 0.37) ** 4, xl = 0.85 + ((y - 0.515) / 0.185) * 0.07, xr = 1.575 - (y - 0.6) * 0.3;
  if (y >= top && y <= bot && x >= xl && x <= xr) {
    const d = y - top;
    if (d < 0.011) return hit(1, d < 0.003 ? 0.25 : 0.55, C.rim);
    const k = Math.floor((d - 0.011) / 0.017), f = (d - 0.011) / 0.017 - k;
    if (f < 0.13 || x - xl < 0.006 || xr - x < 0.005) return hit(1, 0.92, C.rim);
    return hit(1, 0.3 + 0.3 * (d / (bot - top)) + 0.12 * Math.sin(x * 160 + k * 7) * Math.sin(x * 37 + k), C.wood[k % 3]);
  }
  // A copper kettle and a little crate at the stern.
  if (ell(x, y, 1.46, 0.6, 0.045, 0.04) < 1) return hit(1, 0.25 + 0.5 * sst(-0.03, 0.04, x - 1.46 + (y - 0.6) * 0.5) - (ell(x, y, 1.445, 0.588, 0.012, 0.01) < 1 ? 0.3 : 0), C.copper);
  if (ell(x, y, 1.46, 0.557, 0.026, 0.012) < 1 || ell(x, y, 1.46, 0.543, 0.007, 0.007) < 1) return hit(1, 0.7, C.copper);
  if (seg(x, y, 1.423, 0.598, 1.398, 0.574) < 0.008) return hit(1, 0.5, C.copper);
  if (y < 0.565 && Math.abs(Math.hypot(x - 1.46, (y - 0.57) * 1.15) - 0.042) < 0.004) return hit(1, 0.85, C.ink);
  if (x > 1.505 && x < 1.56 && y > 0.588 && y < 0.645) return hit(1, (Math.abs(x - 1.53) < 0.003 || Math.abs(y - 0.615) < 0.003) ? 0.9 : 0.45, C.wood[2]);
  // The bunny: long ears, happy closed eyes, blush, a green cloak.
  const by = y - 0.003 * Math.sin(t * 1.7);
  const e1 = seg(x, by, 1.322, 0.505, 1.298, 0.452 + 0.003 * sway), e2 = seg(x, by, 1.354, 0.503, 1.39, 0.458 + 0.004 * sway), ed = Math.min(e1, e2);
  if (ed < 0.012) return ed > 0.0085 ? hit(1, 0.75, C.line) : ed < 0.005 ? hit(1, 0.3, C.pink) : hit(1, 0.3, C.bunny);
  const bh = ell(x, by, 1.338, 0.528, 0.041, 0.034);
  if (bh < 1) {
    for (const e of [1.323, 1.353]) if (by < 0.531 && Math.abs(Math.hypot(x - e, by - 0.534) - 0.007) < 0.0024) return hit(1, 1, C.ink);
    if (ell(x, by, 1.338, 0.538, 0.004, 0.003) < 1) return hit(1, 0.5, C.pink);
    if (ell(x, by, 1.316, 0.541, 0.008, 0.005) < 1 || ell(x, by, 1.36, 0.541, 0.008, 0.005) < 1) return hit(1, 0.15, C.pink);
    return bh > 0.78 ? hit(1, 0.75, C.line) : hit(1, 0.15 + 0.35 * sst(-0.04, 0.04, x - 1.338), C.bunny);
  }
  const ck = Math.min(ell(x, by, 1.338, 0.592, 0.052, 0.05), ell(x, by, 1.338, 0.534, 0.05, 0.043));
  if (ck < 1) return hit(1, ck > 0.82 ? 0.8 : 0.25 + 0.35 * (Math.sin(x * 220 + by * 90) > 0.6 ? 1 : 0) + 0.2 * sst(-0.04, 0.05, x - 1.338), C.cloak);
  // The panda's paws and arms, the bamboo rod between them.
  for (const [hx, hy] of [[1.05, 0.505], [1.09, 0.552]]) if (ell(x, y, hx, hy, 0.024, 0.022) < 1) return hit(1, 0.88, C.ink);
  const tx = 0.9 + sway * 0.006, ty = 0.19;
  if (x < 1.13 && y < 0.64) {
    let best = 1, at = 0, ax = 1.11, ay = 0.63;
    for (let q = 1; q <= 12; q++) {
      const s = q / 12, bx = 1.11 + (tx - 1.11) * s - 0.016 * Math.sin(Math.PI * s), by = 0.63 + (ty - 0.63) * s, d = seg(x, y, ax, ay, bx, by);
      if (d < best) { best = d; at = (q - 1 + SEG.k) / 12; }
      ax = bx; ay = by;
    }
    if (best < 0.0062 - 0.0035 * at) return hit(1, (at * 14) % 1 < 0.09 ? 0.85 : 0.3 + (x - (1.11 + (tx - 1.11) * at) > 0 ? 0.25 : 0), C.bamboo);
  }
  // The straw hat: a brim with rings, a woven cone, a knob.
  const br = ell(x, y, 1.14, 0.402, 0.158, 0.03);
  if (br < 1) return hit(1, br > 0.82 ? 0.72 : 0.18 + (Math.sin(Math.sqrt(br) * 42) > 0.7 ? 0.2 : 0) + (y > 0.404 ? 0.25 : 0) + 0.2 * sst(0, 0.15, x - 1.14), C.brim);
  const hw = ((y - 0.305) / 0.095) * 0.122;
  if (y > 0.305 && y < 0.402 && Math.abs(x - 1.14) < hw) {
    const u = (x - 1.14) / (hw || 1);
    return hit(1, 0.22 + 0.3 * u + (Math.sin(u * 14) > 0.75 ? 0.18 : 0) + (Math.sin((y - 0.305) * 330) > 0.85 ? 0.14 : 0), C.straw);
  }
  if (ell(x, y, 1.14, 0.3, 0.008, 0.008) < 1) return hit(1, 0.7, C.straw);
  // The head: ears under the brim, eye patches with bright eyes, a nose and a smile.
  for (const sx of [-1, 1]) if (ell(x, y, 1.135 + sx * 0.076, 0.432, 0.021, 0.02) < 1) return hit(1, 0.9, C.ink);
  const hd = ell(x, y, 1.135, 0.456, 0.08, 0.063);
  if (hd < 1) {
    for (const sx of [-1, 1]) {
      const px = 1.135 + sx * 0.033, u = x - px, v = y - 0.452, cs = Math.cos(sx * 0.5), sn = Math.sin(sx * 0.5);
      if (((u * cs + v * sn) / 0.021) ** 2 + ((-u * sn + v * cs) / 0.015) ** 2 < 1) {
        if (ell(x, y, px - 0.003 + sx * 0.002, 0.449, 0.003, 0.003) < 1) return hit(0, 0, C.white);
        return hit(1, ell(x, y, px + sx * 0.002, 0.451, 0.009, 0.009) < 1 ? 1 : 0.82, C.ink);
      }
    }
    if (ell(x, y, 1.135, 0.474, 0.011, 0.007) < 1) return hit(1, 1, C.ink);
    if (y > 0.48 && Math.abs(Math.hypot(x - 1.135, y - 0.47) - 0.015) < 0.0026) return hit(1, 1, C.ink);
    if (ell(x, y, 1.084, 0.476, 0.011, 0.006) < 1 || ell(x, y, 1.186, 0.476, 0.011, 0.006) < 1) return hit(0.6, 0.1, C.pink);
    return hit(hd > 0.8 ? 1 : 0.35, hd > 0.8 ? 0.62 : 0.08 + 0.4 * sst(-0.05, 0.09, (x - 1.135) * 0.6 + (y - 0.456)), C.fur);
  }
  // The body: an orange straw cape with a fringe, a white belly, black fur.
  // The cape hangs from the shoulders, open in front in a V; its fringe stirs.
  const body = ell(x, y, 1.13, 0.58, 0.152, 0.105), cape = 0.585 + 0.02 * Math.cos((x - 1.13) * 12) + 0.006 * Math.sin(x * 260 + t * 1.5), open = Math.abs(x - 1.13) < 0.012 + (y - 0.505) * 0.75;
  if (ell(x, y, 1.13, 0.522, 0.168, 0.05) < 1 || (y < cape && body < 1.08 && !open)) {
    if (ell(x, y, 1.13, 0.508, 0.011, 0.009) < 1) return hit(1, 0.85, C.knot);
    const edge = y > cape - 0.008 || body > 0.92 || Math.abs(Math.abs(x - 1.13) - (0.012 + (y - 0.505) * 0.75)) < 0.004;
    return hit(1, edge ? 0.75 : 0.15 + (Math.sin(x * 420 + y * 40) > 0.4 ? 0.2 : 0) + 0.3 * sst(-0.05, 0.15, x - 1.13), C.cape);
  }
  // Forearms under the cape, reaching for the rod across the belly.
  if (seg(x, y, 1.015, 0.56, 1.05, 0.51) < 0.022 || seg(x, y, 1.2, 0.59, 1.095, 0.558) < 0.022) return hit(1, 0.92, C.ink);
  if (body < 1) {
    const belly = ell(x, y, 1.13, 0.6, 0.09, 0.075);
    if (belly < 1) return hit(belly > 0.8 ? 0.7 : 0.38, belly > 0.8 ? 0.5 : 0.1 + 0.3 * sst(-0.08, 0.08, x - 1.13), C.fur);
    return hit(1, 0.86 + 0.1 * Math.sin(x * 300 + y * 200), C.ink);
  }
  return false;
}

// Branches: the blossom bough at the top left and leaves at the top right, as segments with flowers and leaves on them.
type Bough = { pts: number[][]; buds: { x: number; y: number; r: number; k: number; leaf: boolean; a: number }[] };
function bough(pts: number[][], n: number, seed: number, leafy: boolean): Bough {
  const buds: Bough["buds"] = [];
  for (let i = 0; i < n; i++) {
    const j = Math.floor(R0(seed + i) * (pts.length - 1)), f = R0(seed + i * 3.1), [ax, ay] = pts[j], [bx, by] = pts[j + 1];
    buds.push({ x: ax + (bx - ax) * f + (R0(seed + i * 5.3) - 0.5) * 0.05, y: ay + (by - ay) * f + (R0(seed + i * 7.7) - 0.5) * 0.05, r: 0.014 + 0.012 * R0(seed + i * 2.2), k: Math.floor(R0(seed + i * 9.1) * 3), leaf: leafy || R0(seed + i * 4.4) > 0.62, a: R0(seed + i * 6.6) * 6.28 });
  }
  return { pts, buds };
}
const BOUGHS = [
  bough([[-0.03, 0.12], [0.12, 0.14], [0.25, 0.13], [0.37, 0.135]], 42, 1, false), bough([[0.12, 0.14], [0.08, 0.22], [0.04, 0.3]], 9, 40, false),
  bough([[0.04, 0.13], [0.08, 0.06], [0.11, -0.01]], 7, 60, false), bough([[0.25, 0.13], [0.3, 0.07]], 5, 80, false),
  bough([[SW + 0.02, 0.02], [1.7, 0.1], [1.6, 0.22]], 16, 100, true), bough([[SW + 0.02, 0.16], [1.72, 0.24], [1.66, 0.31]], 10, 130, true),
];
const REEDS = Array.from({ length: 34 }, (_, i) => { const right = i >= 18, q = R0(i + 300); return { x: right ? 1.58 + 0.2 * q : 0.15 * q, top: (right ? 0.5 : 0.47) + 0.25 * R0(i + 310), lean: (right ? -1 : 1) * (0.02 + 0.06 * R0(i + 320)), k: i % 3, flower: right && i % 5 === 0 }; });
const PADS = [[0.2, 0.8, 0.05], [0.33, 0.845, 0.066], [0.52, 0.865, 0.058], [0.26, 0.93, 0.085], [0.62, 0.79, 0.035], [1.5, 0.875, 0.06], [1.67, 0.8, 0.034], [0.1, 0.865, 0.04], [0.45, 0.955, 0.07], [1.37, 0.95, 0.05]] as const;
const LOTUS = [[0.425, 0.832, 0.07], [0.29, 0.775, 0.038], [0.6, 0.93, 0.05]] as const;
const FRONT = Array.from({ length: 9 }, (_, i) => ({ x: -0.03 + 0.04 * i, a: -1.15 + 0.12 * i + 0.2 * R0(i + 500), len: 0.14 + 0.07 * R0(i + 510), k: i % 3 }));

function veilOf(sa: SafeArea | undefined, cols: number, rows: number, out: Float32Array) {
  out.fill(0);
  if (!sa) return;
  const x0 = sa.x / 100, x1 = (sa.x + sa.w) / 100, y0 = sa.y / 100, y1 = (sa.y + sa.h) / 100, e = 0.06;
  for (let y = 0, i = 0; y < rows; y++) {
    const ny = (y + 0.5) / rows, vy = Math.min(Math.max(0, (ny - y0 + e) / e), Math.max(0, (y1 + e - ny) / e), 1);
    for (let x = 0; x < cols; x++, i++) {
      const nx = (x + 0.5) / cols;
      out[i] = vy * Math.min(Math.max(0, (nx - x0 + e) / e), Math.max(0, (x1 + e - nx) / e), 1);
    }
  }
}

function createField() {
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0), m1 = new Float32Array(0), m2 = new Float32Array(0), m3 = new Float32Array(0);

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), vw = w * k, wind = c.clamp(o.wind, 0, 2), sway = wind * Math.sin(t * 1.1);
    // A narrow stage keeps the boat in view: the camera slides towards it without leaving the scene.
    const mid = vw < SW ? Math.min(Math.max(FOCUS, vw / 2), SW - vw / 2) : SW / 2;
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); m1 = new Float32Array(cols); m2 = new Float32Array(cols); m3 = new Float32Array(cols); }
    for (let x = 0; x < cols; x++) {
      const sx = (cx[x] = mid + (((x + 0.5) / cols) * w - w / 2) * k);
      m1[x] = 0.66 - 0.36 * Math.exp(-(((sx - 1.52) / 0.42) ** 2)) - 0.05 * Math.exp(-(((sx - 0.95) / 0.18) ** 2)) + 0.012 * c.noise2(sx * 7, 1);
      m2[x] = 0.675 - 0.2 * Math.exp(-(((sx - 1.33) / 0.2) ** 2)) - 0.03 * Math.exp(-(((sx - 0.7) / 0.15) ** 2)) + 0.01 * c.noise2(sx * 11, 2);
      m3[x] = 0.69 - 0.42 * sst(1.22, 1.82, sx) - 0.035 * Math.abs(c.noise2(sx * 26, 3)) * sst(1.2, 1.3, sx);
    }
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const X = (sx: number) => (((sx - mid) / k + w / 2) / w) * cols - 0.5, Y = (sy: number) => (1 - (1 - sy) / k) * rows - 0.5, ch = k / rows;
    const put = (i: number, a: number, s: number, col: RGB, d = 0.5) => {
      const m = 0.86 - 0.4 * c.clamp(s);
      lum[i] = c.clamp(paper ? a * (0.6 + 0.4 * s) : a * (0.95 - 0.5 * s));
      r[i] = col[0] * m; g[i] = col[1] * m; b[i] = col[2] * m; depth[i] = d; layer[i] = 0;
    };
    const box = (x0: number, y0: number, x1: number, y1: number, fn: (i: number, sx: number, sy: number) => void) => {
      const a0 = Math.max(0, Math.floor(X(x0))), a1 = Math.min(cols - 1, Math.ceil(X(x1))), b0 = Math.max(0, Math.floor(Y(y0))), b1 = Math.min(rows - 1, Math.ceil(Y(y1)));
      for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) fn(y * cols + x, cx[x], cy[y]);
    };
    const leaf = (bx: number, by: number, ang: number, L: number, W: number, col: RGB, a = 1) => {
      const ux = Math.cos(ang), uy = Math.sin(ang);
      box(bx - L, by - L, bx + L, by + L, (i, sx, sy) => {
        const dx = sx - bx, dy = sy - by, u = dx * ux + dy * uy, v = -dx * uy + dy * ux;
        if (u < 0 || u > L) return;
        const half = L * W * Math.sin((Math.PI * u) / L) ** 0.8;
        if (Math.abs(v) <= half) put(i, a, (v > 0 ? 0.5 : 0.15) + (Math.abs(v) < half * 0.15 ? 0.25 : 0), col, 0.3);
      });
    };
    const stroke = (ax: number, ay: number, bx: number, by: number, w0: number, w1: number, col: RGB, s = 0.6) => {
      box(Math.min(ax, bx) - w0, Math.min(ay, by) - w0, Math.max(ax, bx) + w0, Math.max(ay, by) + w0, (i, sx, sy) => {
        const d = seg(sx, sy, ax, ay, bx, by);
        if (d < Math.max(ch * 0.55, w0 + (w1 - w0) * SEG.k)) put(i, 1, s, col, 0.3);
      });
    };
    const ptr = pointer.inside, px = mid + (((pointer.x + 0.5) / cols) * w - w / 2) * k, py = 1 - (1 - (pointer.y + 0.5) / rows) * k;
    // The boat bobs and rocks; the figure is sampled in its resting frame.
    const bob = 0.004 * Math.sin(t * 1.1), tilt = 0.012 * Math.sin(t * 0.8), ct = Math.cos(tilt), st = Math.sin(tilt);
    const inBoat = (sx: number, sy: number) => { const u = sx - 1.2, v = sy - 0.66 - bob; return figure(1.2 + u * ct + v * st, 0.66 - u * st + v * ct, t, sway); };
    const land = (x: number, sy: number) => {
      if (sy > H) return false;
      if (sy > m3[x]) { const tree = c.noise2(cx[x] * 30, sy * 30); return hit(0.72, 0.25 + 0.35 * (tree > 0.2 ? 1 : 0) + 0.2 * sst(m3[x], m3[x] + 0.1, sy), tree > 0.2 ? C.tree : C.near); }
      if (sy > m2[x]) return hit(0.48, 0.2 + 0.2 * c.noise2(cx[x] * 18, sy * 22), C.mid);
      if (sy > m1[x]) return hit(0.34, 0.12 + 0.15 * c.noise2(cx[x] * 12, sy * 16), C.far);
      return false;
    };
    const ring = (sx: number, sy: number, ox: number, oy: number, rr: number) => Math.abs(Math.hypot(sx - ox, (sy - oy) / 0.26) - rr);
    const lineX = 0.877 + 0.003 * Math.sin(t * 0.9);

    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        if (sy < WL && inBoat(sx, sy + 0.0015 * Math.sin(sx * 90 + t * 2) * (sy > H ? 1 : 0))) { put(i, HIT.a, HIT.s, HIT.c, 0.4); continue; }
        if (sy < H) {
          // Sky: warm by the sun on the left, blue to the right, clouds as paper with shaded undersides; hills in the haze.
          if (land(x, sy)) {
            const mist = c.clamp(sst(0.57, H, sy) * (0.65 + 0.35 * c.noise2(sx * 3 - t * 0.04, sy * 9)));
            put(i, HIT.a * (1 - 0.75 * mist), HIT.s * (1 - mist), mixc(HIT.c, C.pale, mist * 0.6), 0.8);
            continue;
          }
          const blue = sst(0.95, 1.6, sx) * (1 - sst(0.42, 0.66, sy)), cd = sst(1.1, 1.35, sx) * Math.exp(-(((sy - 0.23) / 0.085) ** 2)) * (0.7 + 0.5 * c.noise2(sx * 5 - t * 0.012, sy * 9)) + 0.25 * c.noise2(sx * 13 - t * 0.02, sy * 20);
          if (cd > 0.42) { put(i, 0.03, 0, C.cream, 0.95); continue; }
          if (cd > 0.28) { put(i, 0.28 + 0.4 * sst(0.2, 0.3, sy), 0.25, C.cloud, 0.95); continue; }
          const sun = Math.exp(-Math.hypot(sx - 0.2, sy - 0.05) * 2.2), dust = 0.5 + 0.5 * c.noise2(sx * 9, sy * 9 + t * 0.05);
          put(i, 0.025 + 0.05 * dust * dust + blue * 0.3, 0.1, mixc(mixc(C.cream, C.sky, blue), C.sun, sun * 0.5), 0.95);
          continue;
        }
        // Water: perspective ripples, glints, the hills and the boat mirrored with a wobble, rings from the line and the pointer.
        const d = sy - H, dt = sst(0, 0.3, d), zz = 1 / (d + 0.04), band = c.noise2(sx * zz * 0.35 + t * 0.05, zz * 2.2 - t * 0.6);
        let a = 0.78 + 0.22 * dt, s = 0.3 + 0.3 * dt, col = mixc(mixc(C.pale, C.water, dt ** 0.7), C.deep, sst(0.15, 0.31, d));
        col = mixc(col, C.sun, (1 - sst(0, 0.9, sx)) * Math.exp(-d * 14) * 0.7);
        const wob = 0.006 * Math.sin(sy * 170 - t * 2.2) + 0.004 * band;
        if (land(x, 2 * H - sy + wob * 0.5)) { const f = Math.exp(-d * 6) * 0.4; col = mixc(col, HIT.c, f); s += 0.1 * f; }
        if (inBoat(sx + wob, 2 * WL - sy)) { const f = 0.55 * Math.exp(-(sy - WL) * 2.5); col = mixc(col, mixc(HIT.c, C.water, 0.25), f); s = s * (1 - f) + (HIT.s + 0.15) * f; a = a * (1 - f) + Math.max(HIT.a, 0.45) * f; }
        if (band > 0.42) { a *= 0.3; col = mixc(col, C.white, 0.4); } else if (band < -0.45) s += 0.22;
        for (let q = 0; q < 3; q++) {
          const ph = (t * 0.33 + q / 3) % 1, rr = ph * 0.075, dd = ring(sx, sy, lineX, H + 0.002, rr);
          if (dd < 0.0035 * (1 + ph)) { a *= 0.25 + 0.75 * ph; s *= 0.5; } else if (dd < 0.008 * (1 + ph)) s += 0.25 * (1 - ph);
          if (ptr && py > H) { const pp = (t * 0.55 + q / 3) % 1, pd = ring(sx, sy, px, py, pp * 0.06); if (pd < 0.003 * (1 + pp)) { a *= 0.2 + 0.8 * pp; s *= 0.4; } else if (pd < 0.007) s += 0.3 * (1 - pp); }
        }
        put(i, a, s, col, 0.9);
      }
    }

    // The fishing line from the rod's tip to a red float.
    const tx = 0.9 + sway * 0.006, fx = lineX, fy = H - 0.002 + 0.002 * Math.sin(t * 2.3);
    for (let q = 0, n = Math.ceil((fy - 0.19) / (ch * 0.5)); q <= n; q++) {
      const s = q / n, lx = tx + (fx - tx) * s - 0.012 * Math.sin(Math.PI * s), ly = 0.19 + (fy - 0.19) * s, gx = Math.round(X(lx)), gy = Math.round(Y(ly));
      if (gx >= 0 && gy >= 0 && gx < cols && gy < rows) put(gy * cols + gx, 0.75, 0.6, C.rim, 0.3);
    }
    box(fx - 0.008, fy - 0.008, fx + 0.008, fy + 0.008, (i, sx, sy) => { if (ell(sx, sy, fx, fy, 0.006, 0.007) < 1) put(i, 1, sy < fy ? 0.2 : 0, sy < fy ? C.red : C.cream, 0.2); });

    // Lily pads with a notch and veins, then lotus flowers: white petals drawn as paper, pink tips, a gold heart.
    PADS.forEach(([x0, y0, rx], n) => {
      const yy = y0 + 0.002 * Math.sin(t * 0.8 + n), ry = rx * 0.33, notch = R0(n + 700) * 6.28;
      box(x0 - rx, yy - ry, x0 + rx, yy + ry, (i, sx, sy) => {
        const e = ell(sx, sy, x0, yy, rx, ry), ang = Math.atan2((sy - yy) / ry, (sx - x0) / rx), dn = Math.abs(((ang - notch + 9.42) % 6.28) - 3.14);
        if (e < 1 && dn > 0.22) put(i, 1, e > 0.78 ? 0.75 : 0.25 + (Math.sin(ang * 11) > 0.85 ? 0.3 : 0) + 0.2 * ((sx - x0) / rx), e > 0.78 ? C.padDark : C.pad, 0.3);
      });
    });
    LOTUS.forEach(([fx0, fy0, R], n) => {
      const fyy = fy0 + 0.002 * Math.sin(t * 0.8 + n * 2);
      box(fx0 - R * 1.1, fyy - R * 1.1, fx0 + R * 1.1, fyy + R * 0.4, (i, sx, sy) => {
        if (ell(sx, sy, fx0, fyy - R * 0.08, R * 0.17, R * 0.13) < 1) return put(i, 1, 0.3, C.gold, 0.2);
        for (let p = 0; p < 9; p++) {
          const ang = p < 7 ? -Math.PI / 2 + (p - 3) * 0.42 : p === 7 ? Math.PI - 0.15 : 0.15, L = R * (p < 7 ? 0.95 - Math.abs(p - 3) * 0.06 : 0.85);
          const ux = Math.cos(ang), uy = Math.sin(ang) * 0.9, dx = sx - fx0, dy = sy - fyy, u = dx * ux + dy * uy, v = -dx * uy + dy * ux;
          if (u < 0 || u > L) continue;
          const half = L * 0.24 * Math.sin((Math.PI * u) / L) ** 0.7;
          if (Math.abs(v) > half) continue;
          const edge = Math.abs(v) > half * 0.72, tip = u > L * 0.72;
          return put(i, tip ? 1 : edge ? 1 : 0.05, tip ? 0.35 : edge ? 0.45 + 0.08 * Math.abs(p - 3) : 0, tip ? C.petalTip : edge ? C.petalEdge : C.petal, 0.2);
        }
      });
    });

    // Reeds at both edges, swaying from their roots, white flowers on a few on the right.
    REEDS.forEach((rd, n) => {
      const ph = Math.sin(t * 1.2 + n * 0.7) * wind * 0.025 * (ptr && Math.abs(px - rd.x) < 0.1 ? 2 : 1);
      let ox = rd.x, oy = 1.02;
      for (let q = 1; q <= 10; q++) {
        const s = q / 10, nx = rd.x + (rd.lean + ph) * s * s, ny = 1.02 - (1.02 - rd.top) * s;
        stroke(ox, oy, nx, ny, 0.004 * (1 - s) + 0.001, 0.001, C.reed[rd.k], 0.35 + 0.25 * s);
        ox = nx; oy = ny;
      }
      if (rd.flower) box(ox - 0.014, oy - 0.014, ox + 0.014, oy + 0.014, (i, sx, sy) => {
        const dd = Math.hypot(sx - ox, sy - oy), th = Math.atan2(sy - oy, sx - ox);
        if (dd < 0.004) put(i, 1, 0.3, C.gold); else if (dd < 0.012 * (0.7 + 0.3 * Math.abs(Math.cos(3 * th)))) put(i, dd > 0.009 ? 0.6 : 0.04, 0.3, dd > 0.009 ? C.petalEdge : C.petal);
      });
    });

    // The boughs: bark, then five-petal blossoms and small leaves, the whole bough moving a little in the wind.
    BOUGHS.forEach((bg, n) => {
      const [rx0, ry0] = bg.pts[0], rot = wind * 0.012 * Math.sin(t * 0.9 + n), cr = Math.cos(rot), sr = Math.sin(rot);
      const mv = (x0: number, y0: number) => [rx0 + (x0 - rx0) * cr - (y0 - ry0) * sr, ry0 + (x0 - rx0) * sr + (y0 - ry0) * cr];
      for (let j = 1; j < bg.pts.length; j++) { const [ax, ay] = mv(bg.pts[j - 1][0], bg.pts[j - 1][1]), [bx, by] = mv(bg.pts[j][0], bg.pts[j][1]); stroke(ax, ay, bx, by, 0.008 / j, 0.005 / j, C.bark, 0.75); }
      for (const bd of bg.buds) {
        const [bx, by] = mv(bd.x, bd.y), flick = wind * 0.2 * Math.sin(t * 2.3 + bd.a);
        if (bd.leaf) { leaf(bx, by, bd.a + flick, bd.r * (n >= 4 ? 3.4 : 1.9), 0.3, n >= 4 ? C.green[bd.k] : C.leaf[bd.k]); continue; }
        box(bx - bd.r, by - bd.r, bx + bd.r, by + bd.r, (i, sx, sy) => {
          const dd = Math.hypot(sx - bx, sy - by), th = Math.atan2(sy - by, sx - bx) + bd.a;
          if (dd < bd.r * 0.25) put(i, 1, 0.75, C.leaf[2]); else if (dd < bd.r * (0.6 + 0.4 * Math.abs(Math.cos(2.5 * th)))) put(i, 1, dd > bd.r * 0.75 ? 0.35 : 0.1, C.blossom[bd.k]);
        });
      }
    });

    // Big soft leaves at the bottom left and grass at the bottom right, in front of everything.
    FRONT.forEach((fl, n) => leaf(fl.x, 1.03, fl.a + wind * 0.04 * Math.sin(t * 0.9 + n), fl.len, 0.26, C.green[fl.k], 0.9));
    for (let q = 0; q < 16; q++) {
      const gx = 1.5 + 0.3 * R0(q + 800), top = 0.8 + 0.12 * R0(q + 810), lean = -0.04 - 0.04 * R0(q + 820) + wind * 0.015 * Math.sin(t * 1.3 + q);
      stroke(gx, 1.02, gx + lean, top, 0.004, 0.001, C.reed[q % 3], 0.45);
    }

    // Petals drifting down from the blossom bough, landing on the water.
    for (let p = 0, n = Math.round(30 * c.clamp(o.petals, 0, 2)); p < n; p++) {
      const sp = 0.5 + 0.5 * c.hash(p, 3), ph = (t * 0.045 * sp + c.hash(p, 4)) % 1, sx = 0.05 + 0.3 * c.hash(p, 1) + ph * 0.75 + 0.03 * Math.sin(t * 1.4 * sp + p), sy = 0.12 + 0.15 * c.hash(p, 2) + ph * 0.62;
      const gx = Math.round(X(sx)), gy = Math.round(Y(sy));
      if (gx >= 0 && gy >= 0 && gx < cols && gy < rows) put(gy * cols + gx, 0.9 * (1 - ph * 0.5), 0.15, C.blossom[p % 3], 0.2);
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function PandaLake(props: PandaLakeProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.paperColor }}>
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A panda in a straw hat fishes from a wooden boat with a bunny on a calm lake with lotus flowers, drawn in coloured text characters"} />
    </div>
  );
}
