"use client";
// AsciiUI · Cabin sunset · https://asciiui.site/animations/cabin-sunset
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "cabin-sunset",
  name: "Cabin sunset",
  job: "Hero backgrounds",
  use: "A cabin by a lake as the sun sets behind the mountains",
  description: "Mountains, pines and a log cabin drawn in pale line glyphs, with a striped gold sun setting into the valley between the peaks. Clouds of dots drift, smoke curls from the chimney, the windows flicker with firelight, birds cross the sun and its reflection shimmers on the lake. Your pointer sends ripples across the water and the smoke leans towards it. Warm and calm, for travel, outdoor and cosy product pages.",
  tags: ["landscape", "sunset", "mountains", "cabin", "lake", "pines", "line art", "calm", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 8.5,
  loopSeconds: 24,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type CabinSunsetProps = PieceProps & {
  /** How much cloud drifts across the sky, 0 (clear) to 2. */
  clouds?: number;
  /** Smoke curling up from the chimney. */
  smoke?: boolean;
  /** A small flock that crosses the sun. */
  birds?: boolean;
  /** The sun, its reflection and the lit windows. */
  sunColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there fade so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { clouds: 1, smoke: true, birds: true, sunColor: "#F6C21C" };

type Live = CabinSunsetProps & typeof defaults & { own?: boolean };
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "F6C21C"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const dim = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];

/** Every glyph the scene draws with. Under the default look each cell picks one by index, in four brightness bands. */
const G = ".:-_=+*#/\\|^v~'Y", BANDS = 4, TOP = G.length * BANDS;
const RAMP = { style: "classic", chars: " " + G.repeat(BANDS) } as const;
const [DOT, COLON, DASH, , EQ, PLUS, , HASH, SLASH, BACK, , , , TILDE] = [...G].map((_, i) => i);
const INK: RGB = [232, 229, 222], DIM: RGB = [150, 146, 138], FAINT: RGB = [88, 85, 80], CLOUD: RGB = [196, 192, 184];
const LAKE: RGB = [92, 100, 116], SMOKE: RGB = [178, 174, 166], ROOF: RGB = [140, 131, 118], STAR: RGB = [200, 206, 222];
/** Depth by kind: sky, mountain, ground, lake, cabin, window, tree, grass. */
const DEPTH = [1, 0.6, 0.3, 0.35, 0.2, 0.2, 0.25, 0.15];

// The scene is drawn in a 16:9 frame of height 1. Sun, shore and lake.
const TAU = Math.PI * 2, LOOP = 24, SW = 16 / 9, SX = SW / 2, SY = 0.285, SR = 0.19, SHORE = 0.815;
const lakeHalf = (y: number) => 0.26 - 0.1 * ((y - SHORE) / (1 - SHORE));
// Ridges as x, y pairs, back to front: [points, line colour, line brightness, gaps, textured, inner lines].
const MOUNTAINS: [number[], RGB, number, number, boolean, number[][]][] = [
  [[-1, 0.33, 0.05, 0.3, 0.13, 0.32, 0.2, 0.29, 0.3, 0.335], FAINT, 0.45, 0.45, false, []],
  [[1.4, 0.28, 1.48, 0.25, 1.56, 0.27, 1.64, 0.245, 1.72, 0.27, 3, 0.27], FAINT, 0.45, 0.45, false, []],
  [[-1, 0.62, -0.05, 0.45, 0.06, 0.39, 0.16, 0.31, 0.24, 0.245, 0.29, 0.215, 0.34, 0.25, 0.39, 0.29, 0.45, 0.315, 0.5, 0.285, 0.555, 0.26, 0.62, 0.3, 0.7, 0.35, 0.78, 0.385, SX, 0.4],
    INK, 1, 0.08, true, [[0.29, 0.235, 0.4, 0.34], [0.285, 0.24, 0.2, 0.32], [0.555, 0.28, 0.63, 0.34], [0.3, 0.27, 0.35, 0.37]]],
  [[SX, 0.4, 0.98, 0.38, 1.06, 0.345, 1.14, 0.3, 1.22, 0.255, 1.3, 0.22, 1.355, 0.245, 1.41, 0.285, 1.47, 0.31, 1.53, 0.295, 1.6, 0.32, 1.7, 0.36, 3, 0.42],
    INK, 1, 0.08, true, [[1.3, 0.24, 1.21, 0.32], [1.305, 0.24, 1.4, 0.32], [1.21, 0.28, 1.13, 0.36]]],
  [[0.22, 0.56, 0.32, 0.49, 0.42, 0.445, 0.5, 0.47, 0.6, 0.53, 0.7, 0.6, 0.8, 0.67], DIM, 0.8, 0.15, true, []],
  [[0.98, 0.67, 1.06, 0.6, 1.14, 0.53, 1.22, 0.48, 1.3, 0.49, 1.4, 0.53, 1.52, 0.56, 1.66, 0.58], DIM, 0.8, 0.15, true, []],
];
const PEAKS = [[0.29, 0.215], [0.555, 0.26], [1.3, 0.22]];
const GROUND = [-1, 0.745, 0.1, 0.75, 0.25, 0.77, 0.42, 0.79, 0.56, 0.805, 0.7, 0.815, 1.08, 0.815, 1.2, 0.8, 1.4, 0.78, 1.6, 0.765, 3, 0.76];
// Pines: x, height, brightness.
const PINES = [[0.05, 0.17, 0.8], [0.14, 0.27, 1], [0.26, 0.23, 1], [0.37, 0.15, 0.9], [0.47, 0.11, 0.85], [0.31, 0.08, 0.55], [1.15, 0.09, 0.7], [1.08, 0.12, 0.75], [1.57, 0.14, 0.85], [1.65, 0.2, 1], [1.74, 0.25, 1]];
// Clouds: x, y, half width, half height.
const CLOUDS = [[0.2, 0.15, 0.17, 0.028], [1.24, 0.1, 0.14, 0.024], [1.58, 0.175, 0.16, 0.026], [0.52, 0.115, 0.07, 0.014], [1.38, 0.13, 0.09, 0.018], [0.07, 0.205, 0.07, 0.012], [0.36, 0.18, 0.09, 0.016]];
/** y on a polyline at x; Infinity outside it. */
function at(P: readonly number[], x: number) {
  if (x < P[0] || x > P[P.length - 2]) return Infinity;
  for (let k = 2; k < P.length; k += 2) if (x <= P[k]) return P[k - 1] + (P[k + 1] - P[k - 1]) * ((x - P[k - 2]) / (P[k] - P[k - 2] || 1));
  return Infinity;
}

function createField() {
  let key = "", W = SW, off = 0, n = 0, active = 0, lean = 0.4, rx = SX, ry = 0.9;
  let sG = new Int8Array(0), sV = new Float32Array(0), sK = new Uint8Array(0), sR = new Uint8Array(0), sGr = new Uint8Array(0), sB = new Uint8Array(0);
  let fG = new Int8Array(0), fV = new Float32Array(0), veil = new Float32Array(0), lake: number[] = [], wins: number[] = [], tufts: number[][] = [];

  /** The still parts, drawn once per size: mountains, ground, lake bed, pines, the cabin and the grass. */
  function build(c: FieldContext, o: Live) {
    const { cols, rows, aspect, hash: H, seed: sd } = c;
    n = cols * rows; W = (cols * aspect) / rows; off = (W - SW) / 2;
    sG = new Int8Array(n).fill(-1); sV = new Float32Array(n); sK = new Uint8Array(n); sR = new Uint8Array(n); sGr = new Uint8Array(n); sB = new Uint8Array(n);
    fG = new Int8Array(n); fV = new Float32Array(n); veil = new Float32Array(n); lake = []; wins = []; tufts = [];
    const X = (x: number) => ((x + 0.5) / cols) * W - off, Y = (y: number) => (y + 0.5) / rows;
    const col = (x: number) => Math.floor(((x + off) / W) * cols), row = (y: number) => Math.floor(y * rows), cw = W / cols;
    const put = (x: number, y: number, ch: string, rgb: RGB, v: number, k: number) => {
      if (x < 0 || y < 0 || x >= cols || y >= rows) return;
      const i = y * cols + x;
      if (sK[i] === 3 && k !== 3) return;
      sG[i] = ch ? G.indexOf(ch) : -1; sV[i] = v; sK[i] = k; sR[i] = rgb[0]; sGr[i] = rgb[1]; sB[i] = rgb[2];
    };
    /** A straight stroke, its glyph picked by its angle on screen (or cycled from chars), with seeded gaps. */
    const line = (ax: number, ay: number, bx: number, by: number, rgb: RGB, v: number, k: number, gap = 0, chars = "") => {
      const x0 = ((ax + off) / W) * cols, y0 = ay * rows, dx = ((bx + off) / W) * cols - x0, dy = by * rows - y0;
      const deg = ((Math.atan2(-dy, dx * aspect) * 180) / Math.PI + 180) % 180;
      const ch = deg < 14 || deg >= 166 ? "-" : deg < 74 ? "/" : deg < 106 ? "|" : "\\", steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 2) || 1;
      for (let s = 0; s <= steps; s++) {
        const x = Math.floor(x0 + (dx * s) / steps), y = Math.floor(y0 + (dy * s) / steps);
        if (!gap || H(x, y, sd + 1) >= gap) put(x, y, chars ? chars[x % chars.length] : ch, rgb, v, k);
      }
    };
    const poly = (P: readonly number[], dy: number, rgb: RGB, v: number, k: number, gap: number, chars = "") => {
      for (let q = 2; q < P.length; q += 2) line(P[q - 2], P[q - 1] + dy, P[q], P[q + 1] + dy, rgb, v, k, gap, chars);
    };

    for (const [P, rgb, v, gap, tex, inner] of MOUNTAINS) {
      // Each ridge hides what is behind it; faces towards the sun get a few dots, faces away a denser stipple.
      for (let x = 0; x < cols; x++) {
        const sx = X(x), top = at(P, sx);
        if (top === Infinity) continue;
        const lit = (at(P, sx + 0.01) - at(P, sx - 0.01)) * (SX - sx) > 0;
        for (let y = Math.max(0, row(top)); y < rows; y++) {
          const sy = Y(y), d = sy - top;
          if (d < 0) continue;
          put(x, y, "", FAINT, 0, 1);
          if (!tex) continue;
          if (d < 0.035 && PEAKS.some(([px, py]) => Math.hypot(sx - px, sy - py) < 0.075) && H(x, y, sd + 3) < 0.6) put(x, y, "#*+^"[(H(y, x, sd + 4) * 4) | 0], INK, 0.85, 1);
          else if (lit ? (x + y) % 2 === 0 && H(x, y, sd + 5) < 0.32 * Math.exp(-d / 0.1) : x % 2 === 0 && y % 2 === 0 && H(x, y, sd + 6) < 0.75 * Math.exp(-d / 0.2)) put(x, y, lit ? "." : ":", lit ? DIM : FAINT, 0.35, 1);
        }
      }
      if (tex && rgb === INK) poly(P, 0.014, DIM, 0.6, 1, 0.55);
      poly(P, 0, rgb, v, 1, gap);
      for (const [ax, ay, bx, by] of inner) line(ax, ay, bx, by, DIM, 0.7, 1, 0.35);
    }

    // Meadow and lake: a stipple on the grass, the lake left dark for the frame to draw.
    for (let x = 0; x < cols; x++) {
      const sx = X(x), top = at(GROUND, sx);
      for (let y = Math.max(0, row(top)); y < rows; y++) {
        const sy = Y(y);
        if (sy < top) continue;
        if (sy > SHORE && Math.abs(sx - SX) < lakeHalf(sy)) { put(x, y, "", LAKE, 0, 3); lake.push(y * cols + x); }
        else put(x, y, (x + 2 * y) % 4 === 0 && H(x, y, sd + 7) < 0.12 ? "." : "", FAINT, 0.3, 2);
      }
    }
    poly(GROUND, 0, DIM, 0.7, 2, 0.2, "+-");
    poly(GROUND, 0.04, FAINT, 0.45, 2, 0.4, ".");

    // A row of tiny far pines on the valley floor, for depth between the ranges.
    for (let q = 0; q < 26; q++) {
      const px = 0.62 + 0.52 * H(q, 11, sd), py = 0.7 + 0.03 * H(q, 12, sd) + 0.04 * Math.abs(px - SX);
      if (Math.abs(px - SX) < 0.06) continue;
      put(col(px), row(py), "^", FAINT, 0.4, 1); put(col(px), row(py) + 1, "|", FAINT, 0.3, 1);
    }
    for (const [px, h, v] of PINES) {
      const base = at(GROUND, px) + 0.012, top = base - h, rgb = v > 0.8 ? INK : DIM, tiers = Math.max(3, Math.round((h * rows) / 2.6));
      line(px, base, px, top + 0.01, rgb, v, 6);
      put(col(px), row(top), "^", rgb, v, 6);
      for (let j = 1; j <= tiers; j++) {
        const ty = top + (h * 0.82 * j) / (tiers + 0.5), hw = 0.008 + h * 0.3 * (j / tiers);
        line(px - cw, ty, px - hw, ty + hw * 0.75, rgb, v, 6);
        line(px + cw, ty, px + hw, ty + hw * 0.75, rgb, v, 6);
      }
    }

    // The cabin: a gable with a window, a long shingled roof with a chimney, planked walls, a lit door.
    const L = 1.19, GB = 1.31, R = 1.5, AX = (L + GB) / 2, AY = 0.625, EA = 0.705, FL = 0.8, RR = 1.46;
    for (let y = row(0.6); y <= row(FL); y++) for (let x = col(L - 0.02); x <= col(R + 0.02); x++) {
      const sx = X(x), sy = Y(y), gr = AX + 0.072 * ((sy - AY) / (EA - AY)), rr = RR + (R + 0.015 - RR) * ((sy - AY) / (EA - AY));
      if (sy >= EA && sy <= FL && sx >= L && sx <= R) put(x, y, y % 2 ? "-" : "", FAINT, 0.3, 4);
      else if (sy >= AY && sy < EA && Math.abs(sx - AX) < 0.072 * ((sy - AY) / (EA - AY))) put(x, y, "", FAINT, 0, 4);
      else if (sy >= AY && sy < EA && sx > gr && sx < rr) put(x, y, y % 2 ? "=" : "-", ROOF, y % 2 ? 0.55 : 0.4, 4);
    }
    line(L - 0.012, EA + 0.004, AX, AY, INK, 1, 4); line(AX, AY, GB + 0.012, EA + 0.004, INK, 1, 4);
    line(AX, AY, RR, AY, INK, 0.9, 4, 0, "_"); line(RR, AY, R + 0.015, EA, INK, 1, 4); line(GB, EA, R + 0.015, EA, INK, 0.8, 4, 0, "_");
    for (const wx of [L, GB, R]) line(wx, EA, wx, FL - 0.005, INK, 0.9, 4);
    line(L - 0.015, FL, R + 0.015, FL, INK, 0.9, 4, 0, "_");
    line(1.4, 0.59, 1.4, AY - 0.005, INK, 0.9, 4); line(1.425, 0.59, 1.425, AY - 0.005, INK, 0.9, 4); line(1.395, 0.585, 1.43, 0.585, INK, 0.9, 4, 0, "_");
    const lit = (x0: number, y0: number, x1: number, y1: number, ch: string, v: number) => {
      for (let y = row(y0); y <= row(y1); y++) for (let x = col(x0); x <= col(x1); x++) { put(x, y, ch, INK, v, 5); wins.push(y * cols + x); }
    };
    lit(1.23, 0.728, 1.27, 0.765, "#", 1); lit(1.35, 0.735, 1.385, 0.762, ":", 0.75); lit(1.435, 0.735, 1.455, FL - 0.012, "|", 1);
    lit(1.41, FL + 0.012, 1.48, FL + 0.03, ".", 0.35);
    // A dotted path from the door down to the water, then the grass.
    for (let s = 0; s <= 1; s += 0.5 / rows) {
      const px = (1 - s) ** 2 * 1.445 + 2 * (1 - s) * s * 1.4 + s * s * 1.24, py = (1 - s) ** 2 * (FL + 0.04) + 2 * (1 - s) * s * 0.9 + s * s * 0.99;
      if (col(px) % 2 === 0) put(col(px), row(py), ".", DIM, 0.45, 2);
    }
    for (let q = 0, N = Math.round(cols / 8); q < N; q++) {
      const sx = H(q, 1, sd) * SW, sy = 0.855 + 0.12 * H(q, 2, sd), x = col(sx), y = row(sy);
      if (Math.abs(sx - SX) < lakeHalf(Math.max(sy, SHORE)) + 0.04 || (sx > 1.2 && sx < 1.5 && sy < 0.93)) continue;
      const one = H(q, 3, sd) < 0.3;
      if (one) put(x, y, "Y", DIM, 0.6, 7); else { put(x - 1, y, "\\", DIM, 0.6, 7); put(x, y, "|", DIM, 0.6, 7); put(x + 1, y, "/", DIM, 0.6, 7); }
      tufts.push([y * cols + x, H(q, 4, sd) * TAU, one ? 1 : 0]);
    }
    const sa = o.safeArea;
    if (sa) for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const e = 0.06, nx = (x + 0.5) / cols, ny = (y + 0.5) / rows, x0 = sa.x / 100, x1 = (sa.x + sa.w) / 100, y0 = sa.y / 100, y1 = (sa.y + sa.h) / 100;
      veil[i] = Math.min(Math.max(0, (nx - x0 + e) / e), Math.max(0, (x1 + e - nx) / e), 1) * Math.min(Math.max(0, (ny - y0 + e) / e), Math.max(0, (y1 + e - ny) / e), 1);
    }
  }

  return (c: FieldContext, o: Live) => {
    const { cols, rows, lum, r, g, b, alpha, layer, depth, pointer, hash: H, seed: sd } = c;
    const k = `${cols}x${rows}|${sd}|${JSON.stringify(o.safeArea ?? null)}`;
    if (k !== key) { key = k; build(c, o); }
    const tt = ((c.t % LOOP) + LOOP) % LOOP, w = (TAU * tt) / LOOP, dt = Math.min(0.05, c.dt || 0), breathe = 0.92 + 0.08 * Math.sin(w);
    const sun = hex(o.sunColor), sunHi = mixc(sun, [255, 250, 232], 0.4), sunLo = mixc(sun, [232, 96, 24], 0.4);
    const set = (i: number, ch: number, v: number, rgb: RGB) => { fG[i] = ch; fV[i] = v; r[i] = rgb[0]; g[i] = rgb[1]; b[i] = rgb[2]; };
    // The pointer: the smoke leans towards it, and over the lake it sends out rings.
    const pX = (pointer.x / cols) * W - off, pY = pointer.y / rows;
    active += ((pointer.inside ? 1 : 0) - active) * (1 - Math.exp(-4 * dt));
    if (pointer.inside) { rx += (pX - rx) * (1 - Math.exp(-6 * dt)); ry += (pY - ry) * (1 - Math.exp(-6 * dt)); }
    lean += ((pointer.inside ? c.clamp((pX - 1.41) * 1.5, -1, 1) : 0.4) - lean) * (1 - Math.exp(-1.5 * dt));

    // Sky: stars, dotted clouds, the striped sun with its haze and halo. The still parts sit over it.
    const cl = c.clamp(o.clouds, 0, 2), nClouds = Math.round(CLOUDS.length * Math.min(1, cl)), thick = 0.6 + 0.4 * cl, epoch = Math.floor(tt * 2);
    for (let y = 0, i = 0; y < rows; y++) {
      const sy = (y + 0.5) / rows;
      for (let x = 0; x < cols; x++, i++) {
        if (sK[i]) { fG[i] = sG[i]; fV[i] = sV[i]; r[i] = sR[i]; g[i] = sGr[i]; b[i] = sB[i]; continue; }
        fG[i] = -1; fV[i] = 0;
        const sx = ((x + 0.5) / cols) * W - off, dx = sx - SX, dy = sy - SY, d = Math.hypot(dx, dy);
        if (d < SR) {
          // Solid on top, then stripes that slide down and thin out towards the horizon.
          const rel = (dy + SR) / (2 * SR), ph = rel * 7 - tt * 0.25;
          const ch = rel < 0.05 ? DASH : rel < 0.48 ? HASH : ph - Math.floor(ph) < 0.7 - 1.3 * (rel - 0.48) ? (rel < 0.74 ? PLUS : DASH) : -1;
          if (ch >= 0) set(i, ch, (0.82 + 0.18 * (1 - rel)) * breathe, rel < 0.5 ? mixc(sunHi, sun, rel * 2) : mixc(sun, sunLo, (rel - 0.5) * 2));
          continue;
        }
        const ad = Math.abs(dx) / (2 * SR);
        if (ad < 1 && [SY + 0.035, SY + 0.085].some((ys) => Math.abs(sy - ys) < 0.5 / rows) && Math.sin(sx * 140 - w * 3) > -0.2 + ad) { set(i, DASH, 0.45 * (1 - ad), dim(sun, 0.85)); continue; }
        if (d < SR * 1.4 && d > SR * 1.06 && H(x, y, epoch) < 0.08 * (1 - (d - SR * 1.06) / (SR * 0.34))) { set(i, DOT, 0.3, dim(sun, 0.7)); continue; }
        let best = 0;
        for (let q = 0; q < nClouds; q++) {
          const [cx, cy, hx, hy] = CLOUDS[q], e = ((sx - cx - 0.035 * Math.sin(w + q * 1.7)) / hx) ** 2 + ((sy - cy) / hy) ** 2 + 0.15 * c.noise2(sx * 25 + q * 3, sy * 40);
          if (e < 1) best = Math.max(best, 1 - e);
        }
        if (best > 0 && (y % 2 === 0 ? x % 2 === 0 : x % 4 === 1) && H(x, y, sd + 8) < (0.45 + 0.55 * best) * thick) {
          const v = 0.35 + 0.35 * best;
          set(i, best > 0.45 && H(y, x, sd + 9) < 0.5 ? COLON : DOT, v, dim(mixc(CLOUD, sun, Math.exp(-Math.max(0, d - SR) / 0.18) * 0.7), v + 0.3));
          continue;
        }
        if (sy < 0.3 && d > SR * 1.5 && H(x, y, sd + 10) < 22 / n) set(i, DOT, 0.3, dim(STAR, 0.4 + 0.35 * (0.5 + 0.5 * Math.sin(w * (2 + (x % 3)) + y))));
      }
    }

    // Birds: a small flock glides across in the first part of the loop, dark against the sun.
    if (o.birds && tt > 1 && tt < 17) for (let j = 0; j < 3; j++) {
      const kk = (tt - 1) / 16, bx = -0.1 + (SW + 0.2) * kk - [0, 0.04, 0.075][j], by = 0.2 - 0.05 * kk + [0, 0.02, -0.012][j] + 0.006 * Math.sin(kk * 20 + j);
      const x = Math.floor(((bx + off) / W) * cols), y = Math.floor(by * rows), up = Math.sin(tt * 9 + j * 2) > 0;
      const rgb = Math.hypot(bx - SX, by - SY) < SR + 0.02 ? [255, 248, 228] : DIM;
      for (let q = 0; q < 2; q++) { const i = y * cols + x + q; if (x + q >= 0 && x + q < cols && y >= 0 && y < rows && !sK[i]) set(i, (up ? "\\/" : "/\\").charCodeAt(q) === 92 ? BACK : SLASH, 0.6, rgb); }
    }

    // The lake: ripple lines, the sun's broken reflection and, under the pointer, rings.
    for (const i of lake) {
      const x = i % cols, y = (i / cols) | 0, sx = ((x + 0.5) / cols) * W - off, sy = (y + 0.5) / rows, kk = (sy - SHORE) / (1 - SHORE);
      let ch = -1, v = 0, rgb = LAKE;
      if (y % 2 === 0 && c.noise2(sx * 18 + 2 * Math.sin(w + y * 0.7), y * 0.9) > 0.25) { ch = DASH; v = 0.3; }
      const ax = Math.abs(sx - SX) / (0.15 * (1 - 0.7 * kk));
      if (ax < 1 && c.noise2(sx * 30 + 2.2 * Math.sin(2 * w + y * 0.9), y * 1.3 + Math.cos(w)) > -0.25 + 0.75 * ax) { ch = ax < 0.35 && kk < 0.5 ? EQ : DASH; v = (0.95 - 0.45 * kk) * breathe; rgb = mixc(sun, sunLo, kk); }
      if (active > 0.02) {
        const dd = Math.hypot(sx - rx, (sy - ry) * 3.2);
        if (dd < 0.2 && Math.cos(dd * 70 - tt * 7) > 0.82) { ch = TILDE; v = Math.max(v, 0.75 * active * (1 - dd / 0.2)); rgb = INK; }
      }
      set(i, ch, v, rgb);
    }

    // Firelight in the windows, grass in the breeze, smoke from the chimney.
    const fire = 0.84 + 0.09 * Math.sin(w * 19) + 0.07 * Math.sin(w * 31 + 1);
    for (const i of wins) set(i, sG[i], sV[i] * fire, dim(sun, (0.55 + 0.45 * sV[i]) * fire));
    for (const [i, ph, one] of tufts) {
      if (one) continue;
      const s = Math.sin(2 * w + ph) + 0.6 * Math.sin(5 * w + ph * 1.7) + (active * (pX - (i % cols) / cols * W + off)) * 0.8;
      const ls = s > 0.9 ? "|//" : s < -0.9 ? "\\\\|" : "\\|/";
      for (let q = 0; q < 3; q++) if (sK[i - 1 + q] === 7) fG[i - 1 + q] = G.indexOf(ls[q]);
    }
    if (o.smoke) for (let j = 0; j < 8; j++) {
      const age = (((tt - j * 1.5) % 12) + 12) % 12, kk = age / 12, rr = 0.012 + 0.05 * kk, dens = (1 - kk) ** 1.1 * 1.15;
      const px = 1.4125 + (0.05 + 0.1 * lean) * kk + 0.012 * Math.sin(age * 1.4 + j), py = 0.578 - 0.26 * kk;
      const cx = ((px + off) / W) * cols, cy = py * rows, ex = (rr / W) * cols, ey = rr * rows;
      for (let y = Math.max(0, Math.floor(cy - ey)); y <= Math.min(rows - 1, Math.ceil(cy + ey)); y++)
        for (let x = Math.max(0, Math.floor(cx - ex)); x <= Math.min(cols - 1, Math.ceil(cx + ex)); x++) {
          const i = y * cols + x, q = ((x + 0.5 - cx) / ex) ** 2 + ((y + 0.5 - cy) / ey) ** 2;
          if (q < 1 && sK[i] !== 4 && sK[i] !== 6 && H(x - (cx | 0), y - (cy | 0), j + 40) < dens * (1 - q)) set(i, kk < 0.35 ? COLON : DOT, 0.35 + 0.55 * (1 - kk), dim(SMOKE, 0.5 + 0.5 * (1 - kk)));
        }
    }

    for (let i = 0; i < n; i++) {
      const ch = fG[i], v = fV[i], vl = veil[i];
      lum[i] = ch < 0 ? 0 : o.own ? (1 + Math.min(BANDS - 1, (v * BANDS) | 0) * G.length + ch) / TOP : c.clamp(v) * (1 - 0.6 * vl);
      alpha[i] = 1 - 0.75 * vl; layer[i] = 0; depth[i] = DEPTH[sK[i]];
    }
  };
}

export default function CabinSunset(props: CabinSunsetProps) {
  const p = { ...defaults, ...props } as Live;
  const own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ ...p, own });
  useEffect(() => { latest.current = { ...p, own }; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} style={own ? RAMP : stage.style} minCols={110} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A gold sun sets between line-drawn mountains over a lake, beside pines and a cabin with lit windows and smoke rising from its chimney, drawn in text characters"} />
    </div>
  );
}
