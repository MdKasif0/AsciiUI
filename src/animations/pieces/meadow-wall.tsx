"use client";
// AsciiUI · Meadow wall · https://asciiui.site/animations/meadow-wall
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "meadow-wall",
  name: "Meadow wall",
  job: "Hero backgrounds",
  use: "Three furry friends peeking over a sunlit garden wall",
  description: "A warm garden in fine, colourful glyphs on cream paper. Three furry creatures peek over an old stone wall, blink and follow your pointer, a cat looks out of a hole, and leaves, vines and grass sway while sunbeams turn and pollen drifts. The upper middle stays calm for your headline. For friendly AI products, kids' brands and anything warm.",
  tags: ["garden", "creatures", "cute", "colourful", "light", "warm", "characters", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3.4,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type MeadowWallProps = PieceProps & {
  /** How much the leaves, vines and grass move in the breeze, 0 to 2. */
  wind?: number;
  /** How much pollen drifts in the light, 0 to 2. */
  pollen?: number;
  /** The paper behind the scene. Pass transparent to draw on your own page instead. */
  paperColor?: string;
  /** The three creatures' fur, left to right. */
  leftColor?: string;
  middleColor?: string;
  rightColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { wind: 1, pollen: 1, paperColor: "#F6EDDC", leftColor: "#3E8FDB", middleColor: "#F0B70E", rightColor: "#EC6420" };

type Live = MeadowWallProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Fixed pseudo-random numbers for the garden's layout, the same on every load. */
const R0 = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// The scene is drawn in a 16:9 frame (height 1): a wider stage shows less sky, a narrow one the middle of the wall.
const SW = 16 / 9, N = 8;
/** Under its own preset the scene uses small symbols, no letters: they read as texture, not text. */
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const BARK = hex("#7A5A3C"), INK = hex("#231B16"), HOLE = hex("#3B2B1F"), MORTAR = hex("#6E5137"), MOSS = hex("#6F9230");
const STONE = [hex("#D9A262"), hex("#C98F52"), hex("#E2B57A")], PINK = hex("#F07C88"), WHITE = hex("#FFFFFF"), GOLD = hex("#E9A23B");
const LEAVES = [["#86A91F", "#C3A41A", "#E09A12", "#5F8C22", "#A3BC2A"], ["#6FA22E", "#94B92F", "#4F8A28", "#86AE34"]].map((p) => p.map(hex));
const PETAL = [hex("#EE6A2A"), hex("#F39A3A")];

type Leaf = { s: number; side: number; len: number; col: RGB; ph: number; flower: boolean };
type Twig = { x: number; y: number; a: number; len: number; bend: number; parent: number; at: number; depth: number; seed: number; leaves: Leaf[] };
const TWIGS: Twig[] = [];
function grow(x: number, y: number, a: number, len: number, bend: number, parent: number, at: number, depth: number, seed: number, kind: number) {
  const id = TWIGS.length, leaves: Leaf[] = [];
  TWIGS.push({ x, y, a, len, bend, parent, at, depth, seed, leaves });
  for (let s = 0.22 + R0(seed) * 0.1, n = 0; s < 1; s += 0.11 + R0(seed + s * 9) * 0.06, n++) {
    const pal = LEAVES[kind], q = R0(seed * 1.3 + n);
    leaves.push({ s, side: n % 2 ? 1 : -1, len: (0.04 + 0.018 * R0(seed + n * 3)) * (depth ? 0.85 : 1.05), col: pal[Math.floor(q * pal.length)], ph: q * 6.28, flower: kind === 1 && depth > 0 && n % 3 === 2 });
  }
  if (depth < 2) for (let k = 0; k < 3 - depth; k++) {
    const q = R0(seed * 3 + k);
    grow(0, 0, (k % 2 ? 1 : -1) * (0.55 + q * 0.4), len * (0.34 + q * 0.22), -bend * 0.6, id, 2 + Math.floor(q * 5), depth + 1, seed * 7 + k * 13, kind);
  }
}
// Corner branches, two saplings on the left and two flowering ones on the right: x, y, angle, length, bend, leaves.
([[-0.02, 0.03, 0.5, 0.34, 0.25, 0], [-0.03, 0.2, -0.1, 0.24, 0.3, 0], [0.13, 0.88, -1.42, 0.62, 0.22, 0], [0.05, 0.92, -1.2, 0.42, -0.2, 0],
  [SW + 0.02, 0, 2.55, 0.4, -0.25, 0], [SW + 0.03, 0.12, 2.95, 0.32, -0.2, 0], [SW * 0.72, -0.03, 1.95, 0.16, 0.3, 0],
  [SW * 0.86, 0.9, -1.72, 0.5, -0.2, 1], [SW * 0.95, 0.88, -1.5, 0.42, 0.25, 1]] as const).forEach((v, n) => grow(v[0], v[1], v[2], v[3], v[4], -1, 0, 0, n * 17 + 5, v[5]));

/** The three friends: where they sit, their size and what is on their heads. */
const MATES = [{ x: 0.65, y: 0.6, r: 0.112, head: "horns" }, { x: 0.87, y: 0.63, r: 0.09, head: "ears" }, { x: 1.11, y: 0.585, r: 0.1, head: "cat" }] as const;
const HOLES = [[0.69, 0.825, 0.048], [1.02, 0.795, 0.05], [1.24, 0.79, 0.06], [0.86, 0.905, 0.042]] as const;
const TOPS = [[0.21, 0.74], [0.42, 0.702], [0.62, 0.685], [0.86, 0.676], [1.08, 0.65], [1.34, 0.658], [1.52, 0.672], [1.67, 0.71]] as const;
const DAISIES = [[0.2, 0.97], [0.3, 0.935], [0.37, 0.958], [0.52, 0.962], [0.61, 0.942], [0.9, 0.968], [1.02, 0.95], [1.18, 0.94], [1.33, 0.975], [1.5, 0.935], [1.6, 0.962], [0.74, 0.99]] as const;
const BUDS = [[0.25, 0.905], [0.44, 0.925], [0.71, 0.935], [1.12, 0.925], [1.44, 0.955], [0.58, 0.985], [0.98, 0.99]] as const;
const ROCKS = [[1.4, 0.945, 0.1, 0.055], [1.27, 0.98, 0.06, 0.035], [0.55, 0.995, 0.06, 0.03], [1.64, 0.995, 0.08, 0.04]] as const;
const VINES = [[0.3, 0.16], [0.37, 0.11], [0.45, 0.07], [1.42, 0.2], [1.5, 0.13], [1.58, 0.17]] as const;

/** Is (x, y) inside the triangle a, b, c? */
const tri = (x: number, y: number, ax: number, ay: number, bx: number, by: number, qx: number, qy: number) => {
  const d1 = (x - bx) * (ay - by) - (ax - bx) * (y - by), d2 = (x - qx) * (by - qy) - (bx - qx) * (y - qy), d3 = (x - ax) * (qy - ay) - (qx - ax) * (y - ay);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
};

function wallTop(sx: number) {
  for (let j = 1; j < TOPS.length; j++) if (sx <= TOPS[j][0] || j === TOPS.length - 1) {
    const [x0, y0] = TOPS[j - 1], [x1, y1] = TOPS[j], f = Math.min(1, Math.max(0, (sx - x0) / (x1 - x0)));
    return y0 + (y1 - y0) * (0.5 - 0.5 * Math.cos(Math.PI * f));
  }
  return TOPS[0][1];
}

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
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0);
  const pts = TWIGS.map(() => new Float32Array((N + 1) * 3)), look = MATES.map(() => [0, 0.2]);

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true; // real colours: on paper they stay, and the ink goes where the scene is dark
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), wind = c.clamp(o.wind, 0, 2), f8 = 1 - Math.exp(-8 * Math.min(0.1, c.dt || 0));
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); }
    for (let x = 0; x < cols; x++) cx[x] = SW / 2 + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const X = (sx: number) => (((sx - SW / 2) / k + w / 2) / w) * cols - 0.5, Y = (sy: number) => (1 - (1 - sy) / k) * rows - 0.5;
    const ch = k / rows;
    // a: how much of the cell is the thing; s: how deep in shadow (0 lit, 1 dark). Paper takes more ink where it is dark.
    const put = (i: number, a: number, s: number, C: RGB, d = 0.5) => {
      const m = 1 - 0.42 * s;
      lum[i] = c.clamp(paper ? a * (0.5 + 0.48 * s) : a * (0.95 - 0.5 * s));
      r[i] = C[0] * m; g[i] = C[1] * m; b[i] = C[2] * m; depth[i] = d; layer[i] = 0;
    };
    const dot = (sx: number, sy: number, a: number, s: number, C: RGB) => {
      const x = Math.round(X(sx)), y = Math.round(Y(sy));
      if (x >= 0 && y >= 0 && x < cols && y < rows) put(y * cols + x, a, s, C, 0.3);
    };
    const box = (x0: number, y0: number, x1: number, y1: number, fn: (i: number, sx: number, sy: number, x: number) => void) => {
      const a0 = Math.max(0, Math.floor(X(x0))), a1 = Math.min(cols - 1, Math.ceil(X(x1))), b0 = Math.max(0, Math.floor(Y(y0))), b1 = Math.min(rows - 1, Math.ceil(Y(y1)));
      for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) fn(y * cols + x, cx[x], cy[y], x);
    };
    const leaf = (bx: number, by: number, ang: number, L: number, C: RGB, side: number) => {
      const ux = Math.cos(ang), uy = Math.sin(ang), mx = bx + ux * L * 0.5, my = by + uy * L * 0.5;
      box(mx - L * 0.55, my - L * 0.55, mx + L * 0.55, my + L * 0.55, (i, sx, sy) => {
        const dx = sx - bx, dy = sy - by, u = dx * ux + dy * uy, v = -dx * uy + dy * ux;
        if (u < 0 || u > L) return;
        const half = L * 0.3 * Math.sin((Math.PI * u) / L) ** 0.7;
        if (Math.abs(v) <= half) put(i, 1, (v * side > 0 ? 0.55 : 0.18) + (Math.abs(v) < half * 0.2 ? 0.22 : 0), C, 0.4);
      });
    };
    const ptr = pointer.inside, px = SW / 2 + (((pointer.x + 0.5) / cols) * w - w / 2) * k, py = 1 - (1 - (pointer.y + 0.5) / rows) * k;

    // Sky: fine drifting dust, sunbeams turning slowly from the upper right, and soft hedges behind the wall.
    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x], dx = sx - SW * 0.97, dy = sy + 0.2, d = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
        const ray = (0.5 + 0.5 * Math.sin(ang * 26 + Math.sin(ang * 7 + t * 0.21) * 1.6 + t * 0.09)) ** 6 * c.smoothstep(1.9, 0.3, d);
        const air = 0.5 + 0.5 * c.noise2(sx * 7, sy * 7 + t * 0.06), glow = Math.exp(-d * 1.3);
        const hedge = sy - (0.6 + 0.04 * c.noise2(sx * 2.5, 1) + 0.02 * c.noise2(sx * 9, 4));
        if (hedge > 0) put(i, 0.24 + 0.12 * c.noise2(sx * 14, sy * 14 + t * 0.1) + c.smoothstep(0, 0.08, hedge) * 0.12, 0.3, mixc(hex("#A9AE6C"), hex("#C2AC64"), c.clamp(ray * 2)), 0.85);
        else put(i, 0.02 + 0.06 * air * air + 0.16 * ray + 0.06 * glow, 0.1, mixc([205, 172, 122], [236, 158, 64], c.clamp(ray * 1.5 + glow * 0.6)), 0.95);
      }
    }

    // Branches and saplings, each twig bending from its root so tips sway most; leaves rustle more near the pointer.
    TWIGS.forEach((tw, n) => {
      const P = pts[n];
      let x0: number, y0: number, a0: number;
      if (tw.parent < 0) { x0 = tw.x; y0 = tw.y; a0 = tw.a; } else { const Q = pts[tw.parent], j = tw.at * 3; x0 = Q[j]; y0 = Q[j + 1]; a0 = Q[j + 2] + tw.a; }
      const near = ptr ? Math.exp(-((x0 - px) ** 2 + (y0 - py) ** 2) * 40) : 0, step = tw.len / N;
      for (let j = 0; j <= N; j++) {
        const s = j / N, ang = a0 + tw.bend * s + wind * (0.05 + 0.14 * near) * s * Math.sin(t * 1.15 + tw.seed + s * 1.3);
        if (j) {
          const nx = x0 + step * Math.cos(ang), ny = y0 + step * Math.sin(ang), steps = Math.ceil(step / (ch * 0.6));
          for (let q = 0; q < steps; q++) dot(x0 + ((nx - x0) * q) / steps, y0 + ((ny - y0) * q) / steps, 0.9, 0.7, BARK);
          x0 = nx; y0 = ny;
        }
        P[j * 3] = x0; P[j * 3 + 1] = y0; P[j * 3 + 2] = ang;
      }
      for (const L of tw.leaves) {
        const j = Math.min(N - 1, Math.floor(L.s * N)), f = L.s * N - j, o3 = j * 3;
        const bx = P[o3] + (P[o3 + 3] - P[o3]) * f, by = P[o3 + 1] + (P[o3 + 4] - P[o3 + 1]) * f;
        const ang = P[o3 + 2] + L.side * 0.85 + wind * 0.22 * (1 + 2 * near) * Math.sin(t * 2.6 + L.ph);
        if (!L.flower) { leaf(bx, by, ang, L.len, L.col, L.side); continue; }
        const fx = bx + Math.cos(ang) * 0.012, fy = by + Math.sin(ang) * 0.012;
        box(fx - 0.016, fy - 0.016, fx + 0.016, fy + 0.016, (i, sx, sy) => {
          const d = Math.hypot(sx - fx, sy - fy), th = Math.atan2(sy - fy, sx - fx);
          if (d < 0.0045) put(i, 1, 0.8, GOLD); else if (d < 0.015 * (0.6 + 0.4 * Math.abs(Math.cos(2.5 * th + L.ph)))) put(i, 1, 0.25, PETAL[(L.ph * 3) & 1]);
        });
      }
    });

    // The friends, behind the wall: fuzzy edges, a lit side, fur strands, eyes that blink and follow the pointer.
    const heads: { ox: number; oy: number; C: RGB }[] = [];
    const eye = (i: number, u: number, v: number, ex: number, er: number, closed: boolean, lx: number, ly: number, C: RGB) => {
      const eu = u - ex, ev = v + 0.1, ed = Math.hypot(eu, ev) / er;
      if (ed >= 1) return false;
      if (closed) { put(i, 1, Math.abs(ev) < 0.06 ? 1 : 0.45, Math.abs(ev) < 0.06 ? INK : C); return true; }
      const pu = eu - lx * er * 0.32, pv = ev - ly * er * 0.25;
      if (ed > 0.78) put(i, 1, 1, INK);
      else if (Math.hypot(pu - er * 0.18, pv + er * 0.18) < er * 0.16) put(i, 0, 0, WHITE);
      else if (Math.hypot(pu, pv) < er * 0.5) put(i, 1, 1, INK);
      else put(i, paper ? 0 : 0.9, 0, WHITE);
      return true;
    };
    MATES.forEach((M, m) => {
      const C = hex([o.leftColor, o.middleColor, o.rightColor][m]), R = M.r, cyc = ((t + m * 3.1) % (8 + m * 2.3)) / (8 + m * 2.3);
      const ox = M.x, oy = M.y + Math.sin(t * 1.3 + m * 2) * 0.004 - Math.sin(Math.PI * c.smoothstep(0.62, 0.92, cyc)) ** 2 * 0.026;
      const tx = ptr ? px - ox : Math.sin(t * 0.45 + m * 2), ty = ptr ? py - oy : Math.cos(t * 0.37 + m) * 0.4, tl = Math.hypot(tx, ty) || 1;
      look[m][0] += (tx / tl - look[m][0]) * f8; look[m][1] += (ty / tl - look[m][1]) * f8;
      const [lx, ly] = look[m], closed = (t + m * 1.7) % (3.6 + m * 1.1) < 0.13, er = M.head === "horns" ? 0.31 : 0.29;
      heads.push({ ox, oy, C });
      box(ox - 1.3 * R, oy - 1.35 * R, ox + 1.3 * R, oy + 1.05 * R, (i, sx, sy) => {
        const u = (sx - ox) / R, v = (sy - oy) / R, d = Math.hypot(u, v), th = Math.atan2(v, u);
        const edge = 1 + 0.07 * c.noise2(Math.cos(th) * 2 + m * 5, Math.sin(th) * 2 + t * 0.4) + 0.05 * Math.sin(th * 23 + m) * Math.sin(th * 7 + t * 0.8);
        if (d < edge) {
          if (eye(i, u, v, -0.37, er, closed, lx, ly, C) || eye(i, u, v, 0.37, er, closed, lx, ly, C)) return;
          const mv = v - 0.24, arc = Math.abs(Math.hypot(u, mv + 0.12) - 0.15);
          if (M.head === "cat" ? Math.abs(Math.hypot(Math.abs(u) - 0.07, mv) - 0.07) < 0.03 && mv > 0 : arc < 0.033 && mv > -0.02) return put(i, 1, 1, hex("#5A2A1E"));
          if (M.head === "cat" && Math.abs(u) < 0.07 - (v - 0.1) * 0.4 && v > 0.1 && v < 0.17) return put(i, 1, 0.3, PINK);
          const n = Math.sqrt(Math.max(0, 1 - d * d)), lit = u * 0.42 - v * 0.5 + n * 0.75;
          const s = c.clamp(0.78 - 0.62 * lit + 0.17 * c.noise2(th * 6 + m * 3, d * 9 + m));
          const blush = Math.hypot(Math.abs(u) - 0.52, v - 0.2) < 0.12, rim = d > edge - 0.09;
          return put(i, 1, rim ? Math.max(s, 0.85) : 0.3 + 0.7 * s, blush ? mixc(C, PINK, 0.6) : C, 0.5);
        }
        const au = Math.abs(u);
        if (M.head === "horns") {
          for (let q = 0; q <= 10; q++) {
            const s = q / 10, hx = (1 - s) ** 2 * 0.5 + 2 * (1 - s) * s * 0.98 + s * s * 0.78, hy = (1 - s) ** 2 * -0.72 + 2 * (1 - s) * s * -0.88 + s * s * -1.28;
            if (Math.hypot(au - hx, v - hy) < 0.15 - 0.11 * s) return put(i, 1, 0.35 + 0.3 * s + (u > 0 ? -0.15 : 0.1), hex("#A98B62"));
          }
        } else if (M.head === "ears") {
          const e = Math.hypot(au - 0.62, v + 0.7);
          if (e < 0.26) return put(i, 1, e < 0.13 ? 0.7 : 0.4, e < 0.13 ? mixc(C, hex("#C0601A"), 0.5) : C);
        } else {
          if (tri(au, v, 0.26, -0.72, 0.9, -0.48, 0.74, -1.22)) return put(i, 1, tri(au, v, 0.42, -0.74, 0.76, -0.6, 0.7, -1.0) ? 0.3 : 0.5, tri(au, v, 0.42, -0.74, 0.76, -0.6, 0.7, -1.0) ? PINK : C);
        }
      });
    });

    // The wall: courses that follow its top, stones with rounded corners, dark mortar, pits, moss and drifting sunlit patches.
    box(0.2, 0.6, 1.68, 0.97, (i, sx, sy, x) => {
      const top = wallTop(sx), endL = sx - 0.21, endR = 1.67 - sx, rel = sy - top;
      if (endL < 0 || endR < 0 || rel < -0.026) return;
      for (let h = 0; h < HOLES.length; h++) {
        const [hx, hy, hr] = HOLES[h], hd = Math.hypot((sx - hx) / hr, (sy - hy) / (hr * 0.85)) * (1 + 0.08 * c.noise2(sx * 30, sy * 30));
        if (hd >= 1) continue;
        if (h === 0) {
          const fr = hr * 0.62, fx = hx, fy = hy + hr * 0.3 - (0.5 + 0.5 * Math.sin(t * 0.7)) * hr * 0.18, u = (sx - fx) / fr, v = (sy - fy) / fr, au = Math.abs(u);
          if (Math.hypot(u, v) < 1) {
            if (eye(i, u * 0.9, v, -0.36, 0.22, (t + 0.9) % 4.4 < 0.13, Math.sin(t * 0.5), 0.2, hex("#C98E55")) || eye(i, u * 0.9, v, 0.36, 0.22, (t + 0.9) % 4.4 < 0.13, Math.sin(t * 0.5), 0.2, hex("#C98E55"))) return;
            return put(i, 1, c.clamp(0.45 + 0.3 * v - 0.2 * u + (Math.abs(u) < 0.08 && v > 0.15 && v < 0.25 ? 0.5 : 0)), Math.abs(u) < 0.08 && v > 0.15 && v < 0.25 ? PINK : hex("#C98E55"));
          }
          if (v < -0.6 && v > -1.25 && au > 0.25 && au < 0.95 && v > -1.25 + Math.abs(au - 0.6) * 2) return put(i, 1, 0.5, hex("#B9824B"));
        }
        return put(i, 1, 1, HOLE, 0.9);
      }
      const ccy = 0.064, kc = Math.max(0, Math.floor(rel / ccy)), v = rel / ccy - kc, sw = 0.13 + 0.02 * (kc % 3), off = c.hash(kc, 7) * sw;
      const bnd = (jj: number) => jj * sw - off + (c.hash(kc, jj, 3) - 0.5) * 0.5 * sw;
      let j = Math.floor((sx + off) / sw), L0 = bnd(j), L1 = bnd(j + 1);
      if (sx < L0) { j--; L1 = L0; L0 = bnd(j); } else if (sx >= L1) { j++; L0 = L1; L1 = bnd(j + 1); }
      const u = (sx - L0) / (L1 - L0), bump = 0.012 + 0.012 * c.hash(kc, j, 9), dxE = Math.min(sx - L0, L1 - sx), dyE = Math.min(kc ? v : v + (bump * Math.sin(Math.PI * u)) / ccy, 1 - v) * ccy;
      if (dyE < 0) return;
      const rr = 0.02, gap = 0.0045 + 0.003 * c.hash(kc, j, 5);
      const q = Math.min(dxE < rr && dyE < rr ? rr - Math.hypot(rr - dxE, rr - dyE) : Math.min(dxE, dyE), endL * 0.5 + 0.01, endR * 0.5 + 0.01);
      if (q < gap) return put(i, 1, 0.92, MORTAR, 0.6);
      const pit = c.noise2(sx * 38, sy * 38), sun = c.smoothstep(0.25, 0.6, c.noise2(sx * 4.2 + t * 0.05, sy * 4.2 - t * 0.03));
      const moss = c.noise2(sx * 10, sy * 10) > 0.42 && (endL < 0.12 || endR < 0.14 || sy > 0.89 || rel < 0.02);
      let s = 0.08 + 0.36 * c.clamp(v) ** 1.5 + 0.35 * (1 - c.smoothstep(gap, gap + 0.016, q)) + 0.14 * pit - 0.24 * sun + 0.03 * kc + (c.hash(x, sy * 977) > 0.94 ? 0.25 : 0);
      for (const [hx, hy, hr] of HOLES) if (Math.hypot((sx - hx) / hr, (sy - hy) / (hr * 0.85)) < 1.25) s += 0.3;
      put(i, moss ? 1 : 0.86, c.clamp(s), moss ? MOSS : mixc(STONE[c.hash(kc, j, 11) * 3 | 0], STONE[2], 0.15 * sun), 0.6);
    });

    // In front of the wall: a plant spilling from its hole, hanging vines, and the friends' paws on the top stones.
    const [phx, phy, phr] = HOLES[2];
    for (let q = 0; q < 9; q++) leaf(phx + (q - 4) * 0.006, phy + phr * 0.55, -Math.PI / 2 + (q - 4) * 0.33 + wind * 0.08 * Math.sin(t * 1.4 + q), 0.05 + 0.025 * R0(q + 40), LEAVES[1][q % 4], q < 4 ? -1 : 1);
    VINES.forEach(([vx, len], n) => {
      const top = wallTop(vx);
      for (let s = 0; s <= 1; s += 0.02) {
        const sx = vx + 0.012 * Math.sin(s * 7 + n) + 0.008 * wind * s * Math.sin(t * 0.9 + n), sy = top - 0.004 + s * len;
        dot(sx, sy, 1, 0.75, hex("#4F7A2A"));
        if (Math.round(s * 50) % 3 === 0) leaf(sx, sy, Math.PI / 2 + (Math.round(s * 50) % 2 ? 1.1 : -1.1), 0.017, LEAVES[1][(n + Math.round(s * 50)) % 4], 1);
      }
    });
    heads.forEach(({ ox, C }, m) => {
      const R = MATES[m].r;
      for (const side of [-1, 1]) {
        const pxx = ox + side * 0.47 * R, pyy = wallTop(pxx) - 0.006;
        box(pxx - 0.3 * R, pyy - 0.2 * R, pxx + 0.3 * R, pyy + 0.2 * R, (i, sx, sy) => {
          const u = (sx - pxx) / (0.28 * R), v = (sy - pyy) / (0.17 * R);
          if (u * u + v * v < 1) put(i, 1, v > 0.2 && Math.abs(Math.abs(u) - 0.33) < 0.12 ? 1 : 0.3 + 0.3 * v, v > 0.2 && Math.abs(Math.abs(u) - 0.33) < 0.12 ? mixc(C, INK, 0.6) : C);
        });
      }
    });

    // The ground: grass that ripples in the wind, daisies and yellow buds, and a few rounded rocks.
    box(0, 0.84, SW, 1.1, (i, sx, sy, x) => {
      const gTop = 0.905 + 0.018 * c.noise2(sx * 3, 2), bh = 0.035 * (0.4 + c.hash(x, 1)) * (0.6 + 0.4 * c.noise2(sx * 6, 3)) + 0.006 * wind * Math.sin(sx * 9 - t * 1.5);
      if (sy < gTop - bh) return;
      const h = c.clamp((sy - (gTop - bh)) / Math.max(0.001, bh)), dry = c.hash(x, 2) > 0.8;
      put(i, 1, 0.2 + 0.5 * h, dry ? hex("#D0A64A") : mixc(hex("#9BBE2E"), hex("#4E8E28"), c.hash(x, 3)), 0.3);
    });
    for (const [rx, ry, rw, rh] of ROCKS) box(rx - rw, ry - rh, rx + rw, ry + rh, (i, sx, sy) => {
      const u = (sx - rx) / rw, v = (sy - ry) / rh, d = Math.hypot(u, v) * (1 + 0.06 * c.noise2(sx * 20, sy * 20));
      if (d < 1) put(i, 1, c.clamp(0.3 + 0.4 * v - 0.25 * u + 0.12 * c.noise2(sx * 40, sy * 40)), hex("#BCA98A"), 0.25);
    });
    DAISIES.forEach(([dx0, dy0], n) => {
      const fx = dx0 + 0.003 * wind * Math.sin(t * 1.5 + n), fy = dy0;
      box(fx - 0.016, fy - 0.016, fx + 0.016, fy + 0.016, (i, sx, sy) => {
        const d = Math.hypot(sx - fx, sy - fy), th = Math.atan2(sy - fy, sx - fx);
        if (d < 0.0045) put(i, 1, 0.7, hex("#F2A90C")); else if (d < 0.014 * (0.72 + 0.28 * Math.abs(Math.cos(4 * th)))) put(i, 1, d > 0.011 ? 0.3 : 0.02, d > 0.011 ? hex("#D8CDB8") : WHITE);
      });
    });
    BUDS.forEach(([bx, by], n) => {
      const fx = bx + 0.003 * wind * Math.sin(t * 1.7 + n * 2);
      box(fx - 0.01, by - 0.01, fx + 0.01, by + 0.01, (i, sx, sy) => {
        const d = Math.hypot(sx - fx, sy - by), th = Math.atan2(sy - by, sx - fx);
        if (d < 0.009 * (0.6 + 0.4 * Math.abs(Math.cos(2.5 * th)))) put(i, 1, d < 0.003 ? 0.8 : 0.3, hex("#F2B10A"));
      });
    });

    // Pollen drifting up through the light.
    for (let p = 0, n = Math.round(40 * c.clamp(o.pollen, 0, 2)); p < n; p++) {
      const sp = 0.4 + 0.6 * c.hash(p, 3), sx = ((c.hash(p, 1) * SW * 1.1 + Math.sin(t * 0.3 * sp + p) * 0.04 + t * 0.008 * sp) % (SW * 1.1)) - 0.05;
      const sy = (((c.hash(p, 2) - t * 0.012 * sp) % 1) + 1) % 1 * 0.86;
      dot(sx, sy, 0.55 + 0.4 * Math.sin(t * 2.3 * sp + p * 1.7), 0.15, GOLD);
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function MeadowWall(props: MeadowWallProps) {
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
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Three furry creatures, blue, yellow and orange, peek over a sunlit stone wall in a garden, drawn in coloured text characters"} />
    </div>
  );
}
