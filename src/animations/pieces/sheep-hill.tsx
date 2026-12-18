"use client";
// AsciiUI · Sheep hill · https://asciiui.site/animations/sheep-hill
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "sheep-hill",
  name: "Sheep hill",
  job: "Hero backgrounds",
  use: "A painter at an easel among a grazing flock on a spring hill",
  description: "A soft watercolour scene in fine, colourful glyphs, framed in a rounded blob on cream paper. A painter in a striped sweater sits at an easel on a green hillside among a flock of woolly sheep that graze, lift their heads and wander. A great oak spreads over the hill, clouds drift across a pale sky, daisies twinkle in the grass, leaf shadows sway in the corner and a yellow sprig nods. Sheep near your pointer look up at it. The left side stays calm for your headline.",
  tags: ["illustration", "watercolour", "sheep", "meadow", "painter", "nature", "spring", "light", "colourful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type SheepHillProps = PieceProps & {
  /** How busily the sheep graze and wander, 0 to 2. */
  graze?: number;
  /** How hard the breeze moves clouds, leaves and grass, 0 to 2. */
  breeze?: number;
  /** The paper behind the glyphs. Pass transparent to draw on your own page instead. */
  paperColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { graze: 1, breeze: 1, paperColor: "#F6EFE2" };

type Live = SheepHillProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const E = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;

const SW = 16 / 9, FOCUS = 1.24, BCX = 1.24, BCY = 0.535, BRX = 0.53, BRY = 0.44;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  paper: hex("#C8BCA4"), sky: hex("#8EB6D0"), skyLo: hex("#C8DADC"), cloud: hex("#FFFFFF"), cloudLo: hex("#B4BCC4"), hills: hex("#8EA4A8"),
  grass: hex("#5C9A1C"), grassHi: hex("#9CC22E"), grassLo: hex("#346A14"), pine: hex("#24502A"), leaf: hex("#6E9E2E"), leafHi: hex("#B4CC48"), bark: hex("#5A3A22"),
  wool: hex("#F2ECDF"), woolLo: hex("#9C907A"), woolEdge: hex("#5E5444"), face: hex("#CDB89C"), hoof: hex("#4A4038"), eye: hex("#1E1A16"), shadow: hex("#4E7428"),
  hair: hex("#16161A"), skin: hex("#E8B898"), white: hex("#F4F2EC"), black: hex("#1C1C22"), pants: hex("#24242C"), wood: hex("#8A5A30"), bag: hex("#7A4A24"),
  rock: hex("#9A948A"), rockLo: hex("#5E5850"), daisy: hex("#FFFFFF"), yellow: hex("#F2C230"), stem: hex("#6E9440"), shade: hex("#8A9A80"),
};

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

/** The blob frame: an ellipse with soft lobes. Under 1 is inside. */
const blob = (sx: number, sy: number) => {
  const dx = (sx - BCX) / BRX, dy = (sy - BCY) / BRY, th = Math.atan2(dy, dx);
  return Math.hypot(dx, dy) / (1 + 0.05 * Math.sin(3 * th + 0.6) + 0.035 * Math.sin(5 * th + 2) + 0.02 * Math.sin(7 * th + 1));
};
const hillTop = (sx: number) => 0.53 - 0.17 * (sx - 0.7) + 0.012 * Math.sin(sx * 7);

type Sheep = { x: number; y: number; s: number; dir: number; ph: number };
function flock(hash: (a: number, b: number) => number): Sheep[] {
  const out: Sheep[] = [];
  for (let n = 0; out.length < 34 && n < 600; n++) {
    const x = 0.76 + 0.96 * hash(n, 11), top = hillTop(x) + 0.03, y = top + (0.95 - top) * hash(n, 12) ** 0.8;
    if (blob(x, y) > 0.9 || (x > 0.98 && x < 1.5 && y > 0.5 && y < 0.92)) continue;
    const s = 0.016 + 0.044 * sst(0.38, 0.95, y);
    if (out.some((q) => Math.abs(q.x - x) < (q.s + s) * 1.1 && Math.abs(q.y - y) < (q.s + s) * 0.45)) continue;
    out.push({ x, y, s, dir: hash(n, 13) > 0.5 ? 1 : -1, ph: hash(n, 14) * 20 });
  }
  return out.sort((a, b) => a.y - b.y);
}

function createField() {
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0), sheep: Sheep[] = [], wind = 0, munch = 0;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, dt, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), graze = c.clamp(o.graze, 0, 2), breeze = c.clamp(o.breeze, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); }
    if (!sheep.length) sheep = flock(c.hash);
    const vw = w * k, mid = Math.min(Math.max(FOCUS, vw / 2), SW - vw / 2);
    for (let x = 0; x < cols; x++) cx[x] = mid + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const X = (sx: number) => (((sx - mid) / k + w / 2) / w) * cols - 0.5, Y = (sy: number) => (1 - (1 - sy) / k) * rows - 0.5;
    const put = (i: number, a: number, s: number, col: RGB, d = 0.5) => {
      const m = 0.96 - 0.36 * c.clamp(s), pale = paper && d < 0.9 ? 1 - 0.45 * sst(170, 250, 0.3 * col[0] + 0.59 * col[1] + 0.11 * col[2]) : 1;
      lum[i] = c.clamp(paper ? a * pale * (0.8 + 0.2 * s) : a * (0.95 - 0.5 * s));
      r[i] = col[0] * m; g[i] = col[1] * m; b[i] = col[2] * m; depth[i] = d; layer[i] = 0;
    };
    const box = (x0: number, y0: number, x1: number, y1: number, fn: (i: number, sx: number, sy: number) => void) => {
      const a0 = Math.max(0, Math.floor(X(x0))), a1 = Math.min(cols - 1, Math.ceil(X(x1))), b0 = Math.max(0, Math.floor(Y(y0))), b1 = Math.min(rows - 1, Math.ceil(Y(y1)));
      for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) fn(y * cols + x, cx[x], cy[y]);
    };

    wind += dt * breeze; munch += dt * graze;
    const px = mid + (((pointer.x + 0.5) / cols) * w - w / 2) * k, py = 1 - (1 - (pointer.y + 0.5) / rows) * k;
    const sway = Math.sin(wind * 0.9) * 0.006;

    // Paper, sky, clouds, far hills, the hillside and its trees, all clipped to the blob except the oak's crown.
    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x], bl = blob(sx, sy);
        // The great oak: trunk, branches and a crown of leaf clusters that may spill over the frame.
        const ox = 1.53, oy = hillTop(1.53) + 0.01;
        if (sx > 1.2 && sx < 1.85 && sy < oy + 0.01 && sy > 0.02) {
          const up = oy - sy, trunk = Math.abs(sx - ox - 0.02 * Math.sin(up * 9)) < 0.018 - 0.008 * sst(0, 0.16, up) && up < 0.17;
          let branch = false;
          for (const [a0, len] of [[-0.75, 0.2], [0.7, 0.22], [-0.25, 0.16], [0.25, 0.18], [1.2, 0.14]] as const) {
            const bx0 = ox, by0 = oy - 0.12, dx = sx - bx0, dy = by0 - sy, along = dx * Math.sin(a0) + dy * Math.cos(a0), across = dx * Math.cos(a0) - dy * Math.sin(a0);
            if (along > 0 && along < len && Math.abs(across - 0.03 * Math.sin(along * 20)) < 0.006 * (1 - along / len) + 0.002) { branch = true; break; }
          }
          const crownD = E(sx, sy, ox + sway, oy - 0.27, 0.27, 0.13), leafy = c.fbm(sx * 22 + wind * 0.15, sy * 22, 3);
          if (crownD < 1.15 && leafy > -0.28 + 0.6 * sst(0.6, 1.15, crownD)) {
            const lit = c.clamp(0.5 - (sy - (oy - 0.27)) * 4 + (sx - ox) * 1.5 + leafy);
            put(i, 0.98, 0.65 - 0.45 * lit, lit > 0.75 ? C.leafHi : lit > 0.35 ? C.leaf : C.grassLo, 0.3); continue;
          }
          if ((trunk || branch) && (bl < 1 || sy < 0.3)) { put(i, 0.9, 0.7, C.bark, 0.3); continue; }
        }
        if (bl > 1) {
          // Outside the frame: paper, swaying leaf shadows at the top left and a yellow sprig at the bottom left.
          let v = 0.025 + 0.03 * c.hash(x * 3, y * 7), col: RGB = C.paper, s = 0.3;
          for (let n = 0; n < 7; n++) {
            const lx = 0.02 + 0.06 * n + 0.01 * Math.sin(wind * 0.7 + n), ly = 0.03 + 0.05 * ((n * 3) % 5), a = 0.9 + 0.4 * Math.sin(n * 2.1) + 0.06 * Math.sin(wind + n);
            const du = (sx - lx) * Math.cos(a) + (sy - ly) * Math.sin(a), dv = -(sx - lx) * Math.sin(a) + (sy - ly) * Math.cos(a);
            if ((du / 0.05) ** 2 + (dv / 0.016) ** 2 < 1) { v = 0.3; col = C.shade; s = 0.2; break; }
          }
          const stem = Math.abs(sx - (0.07 + 0.08 * (1 - sy) ** 1.4 + 0.004 * Math.sin(wind * 1.3) * (1 - sy) * 4)) < 0.0035 && sy > 0.76;
          if (stem) { v = 0.8; col = C.stem; s = 0.5; }
          for (const [fx, fy] of [[0.085, 0.79], [0.1, 0.78], [0.115, 0.8], [0.13, 0.83], [0.075, 0.84]] as const) {
            const fxx = fx + 0.004 * Math.sin(wind * 1.3) * (1 - fy) * 4, d = Math.hypot(sx - fxx, sy - fy), ang = Math.atan2(sy - fy, sx - fxx);
            if (d < 0.004) { v = 0.9; col = C.bag; s = 0.4; } else if (d < 0.011 * (0.75 + 0.25 * Math.cos(5 * ang))) { v = 0.85; col = C.yellow; s = 0.15; }
          }
          put(i, v, s, col, 0.95); continue;
        }
        const top = hillTop(sx);
        if (sy < top) {
          // Sky, clouds and the far blue hills with a row of small trees.
          const ridge = 0.45 + 0.03 * Math.sin(sx * 6 + 1) + 0.012 * c.noise2(sx * 14, 2);
          const row = top - 0.012 - 0.025 * Math.max(0, c.noise2(sx * 40, 4)) - 0.04 * Math.exp(-(((sx - 1.03) / 0.02) ** 2)) * sst(0, 1, (top - sy) / 0.16);
          const pine = Math.abs(sx - 1.03) < 0.035 * sst(top - 0.17, top, sy) * (0.7 + 0.3 * Math.abs(Math.sin(sy * 140))) && sy > top - 0.17;
          const birch = [1.11, 1.18, 1.26].some((bx, n) => (Math.abs(sx - bx) < 0.003 && sy > top - 0.1) || (E(sx, sy, bx + sway, top - 0.11 - 0.01 * n, 0.035, 0.05) < 1 && c.noise2(sx * 50, sy * 50 + n) > -0.2));
          if (pine) { put(i, 1, 0.75, C.pine, 0.5); continue; }
          if (birch) { const lit = c.noise2(sx * 60, sy * 60) * 0.5 + 0.5; put(i, 0.95, 0.55 - 0.35 * lit, lit > 0.6 ? C.leafHi : C.leaf, 0.5); continue; }
          if (sy > row) { put(i, 0.9, 0.6, C.pine, 0.6); continue; }
          if (sy > ridge && sx < 1.35) { put(i, 0.6, 0.4 + 0.2 * c.noise2(sx * 20, sy * 20), C.hills, 0.7); continue; }
          const cl = c.fbm(sx * 3.2 - wind * 0.012, sy * 6.5, 4) + 0.35 - 1.6 * Math.abs(sy - 0.24);
          if (cl > 0.05) { const under = sst(0.2, 0.34, sy); put(i, 0.3 + 0.35 * under, 0.1 + 0.4 * under, mixc(C.cloud, C.cloudLo, under * 0.8), 0.95); continue; }
          put(i, 0.42, 0.25, mixc(C.sky, C.skyLo, sst(0.1, 0.45, sy)), 0.9); continue;
        }
        // The hillside: grass with blades and light, daisies and a boulder.
        const rock = E(sx, sy, 0.83, 0.88, 0.08, 0.05) < 1 + 0.15 * c.noise2(sx * 30, sy * 30);
        if (rock) { const lit = c.clamp(0.5 - (sy - 0.86) * 12 + (sx - 0.8) * 4); put(i, 0.95, 0.7 - 0.5 * lit, mixc(C.rockLo, C.rock, lit), 0.4); continue; }
        if (E(sx, sy, 1.63, 0.93, 0.04, 0.02) < 1) { put(i, 0.7, 0.4, C.rock, 0.4); continue; }
        const blade = Math.sin(sx * 420 + Math.sin(sy * 90) * 3 + Math.sin(wind * 2 + sx * 8) * 0.8), depthK = sst(top, 0.95, sy);
        const fl = c.hash(x, y), tw = 0.5 + 0.5 * Math.sin(t * 2 + fl * 40);
        if (fl > 0.985 - 0.004 * depthK) { put(i, 0.8 * tw + 0.2, 0.05, fl > 0.994 ? C.yellow : C.daisy, 0.3); continue; }
        const lit = 0.55 - 0.35 * depthK + 0.25 * c.noise2(sx * 8, sy * 8) + (blade > 0.6 ? 0.15 : 0);
        put(i, 0.9 + 0.1 * depthK, c.clamp(0.8 - lit), lit > 0.62 ? C.grassHi : lit > 0.3 ? C.grass : C.grassLo, 0.85);
      }
    }

    // The flock, back to front: shadow, legs, woolly body, head that grazes or looks up at the pointer.
    for (const q of sheep) {
      const walk = 0.012 * Math.sin(munch * 0.08 + q.ph), x0 = q.x + walk, y0 = q.y, s = q.s;
      const near = Math.hypot(px - x0, py - y0) < 0.18 && pointer.inside, look = near ? Math.sign(px - x0) || q.dir : q.dir;
      const down = near ? 0 : sst(0.2, 0.6, Math.sin(munch * 0.6 + q.ph)) * 0.8;
      const hx = x0 + look * s * 1.05, hy = y0 - s * (0.95 - 0.75 * down);
      box(x0 - s * 1.6, y0 - s * 1.5, x0 + s * 1.6, y0 + s * 0.2, (i, sx, sy) => {
        if (blob(sx, sy) > 1) return;
        const head = E(sx, sy, hx, hy, s * 0.32, s * 0.4);
        if (head < 1) {
          const ex = hx + look * s * 0.12, eye = Math.hypot(sx - ex, sy - (hy - s * 0.08)) < s * 0.07;
          put(i, 1, eye ? 0.95 : 0.35 + 0.35 * sst(0.4, 1, head), eye ? C.eye : C.face, 0.9); return;
        }
        if (E(sx, sy, hx - look * s * 0.25, hy - s * 0.25, s * 0.22, s * 0.09) < 1) { put(i, 1, 0.55, C.face, 0.9); return; }
        const body = E(sx, sy, x0, y0 - s * 0.58, s, s * 0.5) + 0.14 * c.noise2(sx / s * 3, sy / s * 3);
        if (body < 1) {
          const curl = c.noise2(sx / s * 9, sy / s * 9), shade = sst(-0.3, 0.6, (sy - (y0 - s * 0.58)) / (s * 0.5));
          if (body > 0.7) { put(i, 1, 0.75, C.woolEdge, 0.9); return; }
          const tuft = Math.abs(curl) > 0.22;
          put(i, tuft ? 0.95 : 0.55 + 0.25 * shade, tuft ? 0.55 : 0.1 + 0.4 * shade, tuft ? mixc(C.woolLo, C.woolEdge, shade * 0.5) : mixc(C.wool, C.woolLo, shade * 0.7), 0.9); return;
        }
        for (const lx of [-0.55, -0.3, 0.35, 0.6]) if (Math.abs(sx - x0 - lx * s) < s * 0.07 && sy > y0 - s * 0.25 && sy < y0) { put(i, 0.95, 0.8, C.hoof, 0.2); return; }
        if (E(sx, sy, x0, y0 + s * 0.02, s * 1.1, s * 0.13) < 1) put(i, 0.85, 0.85, C.shadow, 0.6);
      });
    }

    // The painter, drawn large in front: stool, easel with a small landscape on its canvas, a bag, then the figure with a moving brush hand.
    const stroke = Math.sin(t * 3.1) * 0.006 + Math.sin(t * 1.3) * 0.004;
    const PS = 1.7, PX = 1.24, PY = 0.86;
    box(PX - 0.16 * PS, PY - 0.28 * PS, PX + 0.14 * PS, PY + 0.02 * PS, (i, gx, gy) => {
      const sx = PX + (gx - PX) / PS, sy = PY + (gy - PY) / PS;
      // Canvas and its picture.
      if (sx > 1.11 && sx < 1.205 && sy > 0.6 && sy < 0.685) {
        const edge = sx < 1.115 || sx > 1.2 || sy < 0.605 || sy > 0.68;
        if (edge) return put(i, 0.8, 0.3, C.white, 0.2);
        const hill = sy > 0.655 - (sx - 1.11) * 0.25;
        return put(i, 0.7, 0.3, hill ? C.grass : sy > 0.63 ? C.hills : C.sky, 0.2);
      }
      // Easel legs and the ledge.
      const legs = [[1.157, 0.59, 1.13, 0.86], [1.157, 0.59, 1.19, 0.86], [1.165, 0.6, 1.17, 0.84]] as const;
      for (const [a, b0, c0, d0] of legs) { const f = (sy - b0) / (d0 - b0); if (f > 0 && f < 1 && Math.abs(sx - (a + (c0 - a) * f)) < 0.003) return put(i, 0.9, 0.6, C.wood, 0.25); }
      if (sy > 0.684 && sy < 0.69 && sx > 1.105 && sx < 1.21) return put(i, 0.9, 0.6, C.wood, 0.25);
      // Bag by the easel.
      if (sx > 1.14 && sx < 1.19 && sy > 0.82 && sy < 0.86) return put(i, 0.9, 0.5 + 0.2 * Math.sin(sx * 300), C.bag, 0.25);
      if (Math.abs(Math.hypot(sx - 1.165, (sy - 0.822) * 1.6) - 0.016) < 0.002 && sy < 0.822) return put(i, 0.9, 0.6, C.bag, 0.25);
      // Stool.
      if ((Math.abs(sx - 1.3 - (sy - 0.79) * 0.6) < 0.003 || Math.abs(sx - 1.33 + (sy - 0.79) * 0.6) < 0.003) && sy > 0.79 && sy < 0.86) return put(i, 0.9, 0.6, C.wood, 0.25);
      if (sy > 0.785 && sy < 0.793 && sx > 1.28 && sx < 1.35) return put(i, 0.9, 0.5, C.wood, 0.25);
      // Head: messy black hair over a face turned to the easel.
      const hd = E(sx, sy, 1.29, 0.636, 0.024, 0.027);
      if (hd < 1.25 && c.noise2(sx * 400, sy * 400) > -0.3 + 0.9 * sst(0.9, 1.25, hd) && (sx > 1.278 || sy < 0.624)) return put(i, 0.95, 0.9, C.hair, 0.2);
      if (hd < 1) return put(i, 0.85, sx < 1.274 ? 0.5 : 0.3, C.skin, 0.2);
      // Arm reaching to the canvas with the brush.
      const hx = 1.215 + stroke, hy = 0.665 + stroke * 0.6, ax = 1.27, ay = 0.675, f = c.clamp(((sx - ax) * (hx - ax) + (sy - ay) * (hy - ay)) / ((hx - ax) ** 2 + (hy - ay) ** 2));
      const armD = Math.hypot(sx - ax - (hx - ax) * f, sy - ay - (hy - ay) * f);
      if (armD < 0.009) return put(i, 0.95, 0.3, Math.floor((f * 6)) % 2 ? C.black : C.white, 0.2);
      if (Math.hypot(sx - hx, sy - hy) < 0.007) return put(i, 0.9, 0.3, C.skin, 0.2);
      if (Math.abs((sy - hy) + (sx - hx) * 0.6) < 0.002 && sx < hx && sx > hx - 0.03) return put(i, 0.9, 0.7, C.wood, 0.2);
      // Striped sweater, trousers to the knees and down to white shoes.
      const torso = sy > 0.66 && sy < 0.785 && Math.abs(sx - 1.3 - (sy - 0.72) * 0.15) < 0.03 + 0.008 * sst(0.66, 0.7, sy);
      if (torso) return put(i, 0.95, 0.35, Math.floor((sy - 0.66) / 0.0115) % 2 ? C.black : C.white, 0.2);
      const thigh = sy > 0.77 && sy < 0.8 && sx > 1.235 && sx < 1.32 && sy > 0.775 + (sx - 1.32) * -0.05;
      const shin = Math.abs(sx - 1.245 - (sy - 0.8) * 0.15) < 0.011 && sy > 0.79 && sy < 0.855;
      if (thigh || shin) return put(i, 0.95, 0.8, C.pants, 0.2);
      if (E(sx, sy, 1.24, 0.858, 0.02, 0.008) < 1) return put(i, 0.8, 0.2, C.white, 0.2);
    });

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.65 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function SheepHill(props: SheepHillProps) {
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
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A painter in a striped sweater sits at an easel among a flock of grazing sheep on a green spring hill under a great oak, framed in a soft rounded shape on cream paper, drawn in coloured text characters"} />
    </div>
  );
}
