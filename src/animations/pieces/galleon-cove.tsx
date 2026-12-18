"use client";
// AsciiUI · Galleon cove · https://asciiui.site/animations/galleon-cove
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "galleon-cove",
  name: "Galleon cove",
  job: "Hero backgrounds",
  use: "A tall ship at sunset, seen from a misty sea cave",
  description: "A sunset sea seen from a cave, in fine, colourful glyphs. A galleon with lit windows rides the swell, its sails billowing and its reflection breaking on the water, between cliffs with waterfalls and a stone arch. Mist drifts across, vines sway at the cave mouth, mushrooms glow on the rocks, a gull glides by and fireflies gather round your pointer. The middle stays calm for your headline.",
  tags: ["ship", "sea", "sunset", "cave", "fantasy", "game", "colourful", "dark", "mist", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type GalleonCoveProps = PieceProps & {
  /** How thick the mist is, 0 to 2. */
  mist?: number;
  /** How many fireflies glow at the cave mouth, 0 to 2. */
  fireflies?: number;
  /** The dusk behind the glyphs. Pass transparent to draw on your own page instead. */
  skyColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { mist: 1, fireflies: 1, skyColor: "#16132A" };

type Live = GalleonCoveProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const R0 = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const ell = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
const SEG = { k: 0 };
function seg(x: number, y: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, k = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  SEG.k = k; return Math.hypot(x - ax - dx * k, y - ay - dy * k);
}

// The scene is drawn in a 16:9 frame (height 1). H is the horizon, WL the ship's waterline.
const SW = 16 / 9, H = 0.8, WL = 0.818;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  top: hex("#3A3C86"), violet: hex("#6E4E9A"), rose: hex("#E07C96"), peach: hex("#F8A57A"), sun: hex("#FFC27A"), cloudLit: hex("#F29AAE"), cloudDim: hex("#8B6FB0"),
  cliff: hex("#5A4E8E"), cliffRim: hex("#F09AAA"), canopy: hex("#4A6E5E"), fall: hex("#E9E2F6"), far: hex("#8A78B4"), mist: hex("#D6B3D6"),
  sea: hex("#27346A"), seaLit: hex("#F09A86"), glint: hex("#FFD3A0"), hull: hex("#46302A"), hullRim: hex("#E89A78"), gold: hex("#D9A24A"),
  sail: hex("#EBD3B0"), sailShade: hex("#B98FA0"), rope: hex("#3A2E3C"), window: hex("#FFB547"), flag: hex("#D44A34"),
  rock: hex("#241B2C"), rockRim: hex("#F0A07E"), moss: hex("#5E7A3A"), leaf: [hex("#7FA63A"), hex("#5D8A33"), hex("#A6B94A")], shroom: hex("#FFAE42"), stem: hex("#F2DEC0"), fly: hex("#FFC75A"),
};
const HIT = { v: 0, c: C.hull as RGB };
const hit = (v: number, c: RGB) => { HIT.v = v; HIT.c = c; return true; };

/** Sails on each mast: the mast's x, then [top, bottom, half width] for each sail, front mast first. */
const MASTS = [{ x: 1.0, top: 0.22, sails: [[0.27, 0.39, 0.075], [0.42, 0.54, 0.09], [0.57, 0.66, 0.1]] }, { x: 0.8, top: 0.08, sails: [[0.14, 0.27, 0.085], [0.3, 0.46, 0.11], [0.49, 0.66, 0.13]] }, { x: 0.63, top: 0.28, sails: [[0.33, 0.44, 0.065], [0.47, 0.61, 0.085]] }] as const;
const RIGGING = [[0.8, 0.08, 1.33, 0.635], [0.8, 0.08, 0.5, 0.71], [1.0, 0.22, 1.25, 0.66], [0.63, 0.28, 0.5, 0.7], [0.8, 0.1, 1.0, 0.24], [0.63, 0.3, 0.8, 0.14], [1.0, 0.24, 1.18, 0.73], [0.8, 0.2, 0.7, 0.75], [0.63, 0.32, 0.56, 0.71]] as const;

/** The galleon at rest, front to back: lanterns and windows glow; the caller moves the point into its frame. */
function ship(x: number, y: number, t: number): boolean {
  if (x < 0.47 || x > 1.36 || y < 0.06 || y > 0.86) return false;
  const top = x < 0.62 ? 0.7 : x < 0.7 ? 0.7 + (x - 0.62) * 0.56 : x > 1.12 ? 0.745 - (x - 1.12) * 0.4 : 0.745;
  const bot = 0.845 - 0.02 * ((x - 0.85) / 0.35) ** 2, xl = 0.5 + (y - 0.7) * 0.3, xr = 1.2 - (y - 0.73) * 0.9;
  if (y > top && y < bot && x > xl && x < xr) {
    const d = y - top;
    if (x < 0.61 && y < 0.745) { // stern castle: two rows of lit windows
      const wx = (x - 0.52) / 0.03, wy = (y - 0.708) / 0.017;
      if (wx > 0 && wx < 3 && wy > 0 && wy < 2 && wx % 1 < 0.65 && wy % 1 < 0.7) return hit(0.85 + 0.15 * Math.sin(t * 3 + Math.floor(wx) * 2 + Math.floor(wy)), C.window);
    }
    if (Math.abs(y - 0.787) < 0.007 && x > 0.95 && x < 1.13 && ((x - 0.95) / 0.036) % 1 < 0.6) return hit(0.95 + 0.05 * Math.sin(t * 4 + x * 50), C.window);
    if (Math.abs(y - 0.772) < 0.005 && x > 0.66 && x < 0.93 && ((x - 0.66) / 0.034) % 1 < 0.45) return hit(0.08, C.rope);
    if (d < 0.006 || Math.abs(y - 0.762) < 0.003 || Math.abs(y - 0.8) < 0.003) return hit(0.6, C.gold);
    const rim = sst(0.012, 0, Math.min(d, x - xl, xr - x)) * 0.5;
    return hit(0.2 + rim + 0.06 * Math.sin(y * 400) + 0.05 * Math.sin(x * 90 + y * 30), mixc(C.hull, C.hullRim, rim));
  }
  // Lantern at the stern, the bowsprit and a jib.
  if (ell(x, y, 0.5, 0.688, 0.009, 0.012) < 1) return hit(1, C.sun);
  if (seg(x, y, 1.15, 0.73, 1.34, 0.63) < 0.004) return hit(0.3, C.hull);
  const jx = (y - 0.25) / 0.39;
  if (y > 0.25 && y < 0.64 && x > 1.0 + jx * 0.06 && x < 1.0 + jx * 0.32 && x > 1.0 + (y - 0.25) * 0.9 - 0.02) return hit(0.34 + 0.18 * jx, mixc(C.sail, C.sailShade, jx * 0.5));
  // Sails with seams, bellying in the wind, outlined by their yards; pennants at the mast heads.
  for (const m of MASTS) {
    if (Math.abs(x - m.x) < 0.0045 && y > m.top && y < 0.75) return hit(0.25, C.hull);
    const fy = y - m.top + 0.005, wave = Math.sin(x * 60 - t * 5);
    if (fy > 0 && fy < 0.03 && x > m.x && x < m.x + 0.06 - fy * 1.6 + 0.004 * wave) return hit(0.7, C.flag);
    for (const [st, sb, hw] of m.sails) {
      if (y < st - 0.004 || y > sb) continue;
      const v = (y - st) / (sb - st), belly = 0.012 * Math.sin(Math.PI * v) * (1 + 0.3 * Math.sin(t * 0.8 + m.x * 9)), half = hw * (1 + 0.12 * v), u = (x - m.x - belly) / half;
      if (Math.abs(u) > 1) continue;
      if (y < st || Math.abs(u) > 0.96 || v > 0.97) return hit(0.3, C.rope);
      return hit(0.46 + 0.26 * Math.sin(Math.PI * v) * (1 - 0.5 * Math.abs(u)) + 0.1 * u - (Math.abs((u * 5) % 1) < 0.08 ? 0.12 : 0), mixc(C.sail, C.sailShade, 0.25 + v * 0.5 + Math.abs(u) * 0.2));
    }
  }
  for (const [ax, ay, bx, by] of RIGGING) if (seg(x, y, ax, ay, bx, by) < 0.0016) return hit(0.22, C.rope);
  return false;
}

const VINES = Array.from({ length: 12 }, (_, i) => { const right = i >= 7; return { x: right ? 1.36 + 0.16 * R0(i) : 0.16 + 0.26 * R0(i), top: right ? 0.02 : 0.02 + 0.06 * R0(i + 9), len: 0.12 + 0.22 * R0(i + 20) }; });
const ROCKS = [[0.08, 0.95, 0.16, 0.1], [0.32, 0.99, 0.13, 0.06], [0.0, 0.84, 0.08, 0.13], [1.72, 0.9, 0.13, 0.13], [1.53, 0.98, 0.15, 0.06], [1.8, 0.75, 0.06, 0.12]] as const;
const SHROOMS = [[0.17, 0.872, 0.016], [0.205, 0.888, 0.011], [0.135, 0.897, 0.01], [0.245, 0.905, 0.008]] as const;
const PLANTS = [[0.04, 0.82, -1.1], [0.09, 0.8, -1.4], [0.15, 0.84, -0.6], [0.02, 0.7, -0.4], [1.66, 0.55, -2.4], [1.72, 0.5, -2.0], [1.62, 0.82, -2.2], [1.7, 0.78, -1.9]] as const;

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
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0), lt = new Float32Array(0), rt = new Float32Array(0), ft = new Float32Array(0);

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), mist = c.clamp(o.mist, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); lt = new Float32Array(cols); rt = new Float32Array(cols); ft = new Float32Array(cols); }
    for (let x = 0; x < cols; x++) {
      const sx = (cx[x] = SW / 2 + (((x + 0.5) / cols) * w - w / 2) * k), crowns = 0.028 * Math.max(0, c.noise2(sx * 34, 1)) + 0.012 * c.noise2(sx * 9, 4);
      lt[x] = 0.43 + 0.33 * sst(0.34, 0.54, sx) + 0.05 * sst(0.0, 0.3, sx) - crowns;
      rt[x] = sx < 1.22 ? 2 : 0.45 + 0.28 * (1 - sst(1.22, 1.32, sx)) - 0.04 * sst(1.6, 1.75, sx) - crowns;
      ft[x] = 0.69 + 0.03 * c.noise2(sx * 4, 7) + 0.04 * sst(0.9, 1.3, sx);
    }
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const X = (sx: number) => (((sx - SW / 2) / k + w / 2) / w) * cols - 0.5, Y = (sy: number) => (1 - (1 - sy) / k) * rows - 0.5;
    // v is how bright the cell is (0 to 1). On a light page the ink goes where the scene is dark.
    const put = (i: number, v: number, col: RGB, d = 0.5) => { lum[i] = c.clamp(paper ? 1 - v : v); r[i] = col[0]; g[i] = col[1]; b[i] = col[2]; depth[i] = d; layer[i] = 0; };
    const add = (i: number, v: number, col: RGB, f: number) => { const k2 = c.clamp(f); lum[i] = c.clamp(lum[i] + (paper ? -v : v) * k2); r[i] += (col[0] - r[i]) * k2; g[i] += (col[1] - g[i]) * k2; b[i] += (col[2] - b[i]) * k2; };
    const box = (x0: number, y0: number, x1: number, y1: number, fn: (i: number, sx: number, sy: number) => void) => {
      const a0 = Math.max(0, Math.floor(X(x0))), a1 = Math.min(cols - 1, Math.ceil(X(x1))), b0 = Math.max(0, Math.floor(Y(y0))), b1 = Math.min(rows - 1, Math.ceil(Y(y1)));
      for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) fn(y * cols + x, cx[x], cy[y]);
    };
    const leaf = (bx: number, by: number, ang: number, L: number, col: RGB, v = 0.55) => {
      const ux = Math.cos(ang), uy = Math.sin(ang);
      box(bx - L, by - L, bx + L, by + L, (i, sx, sy) => {
        const dx = sx - bx, dy = sy - by, u = dx * ux + dy * uy, q = -dx * uy + dy * ux;
        if (u < 0 || u > L) return;
        const half = L * 0.3 * Math.sin((Math.PI * u) / L) ** 0.8;
        if (Math.abs(q) <= half) put(i, v * (q > 0 ? 0.65 : 1) + (Math.abs(q) < half * 0.15 ? 0.15 : 0), col, 0.2);
      });
    };
    const ptr = pointer.inside, px = SW / 2 + (((pointer.x + 0.5) / cols) * w - w / 2) * k, py = 1 - (1 - (pointer.y + 0.5) / rows) * k;
    const bob = 0.004 * Math.sin(t * 0.9), roll = 0.01 * Math.sin(t * 0.7), cr = Math.cos(roll), sr = Math.sin(roll);
    const onShip = (sx: number, sy: number) => { const u = sx - 0.86, v = sy - 0.8 - bob; return ship(0.86 + u * cr + v * sr, 0.8 - u * sr + v * cr, t); };
    const skyAt = (sx: number, sy: number): [number, RGB] => {
      const sunD = Math.hypot((sx - 0.88) * 0.7, sy - 0.77), glow = Math.exp(-sunD * 2.6);
      let col = sy < 0.4 ? mixc(C.top, C.violet, sy / 0.4) : mixc(C.violet, C.rose, sst(0.4, 0.68, sy));
      col = mixc(col, C.peach, sst(0.55, 0.8, sy) * 0.85);
      col = mixc(col, C.sun, glow * 0.8);
      const streak = c.noise2(sx * 2.2 - t * 0.015, sy * 11) * 0.7 + c.noise2(sx * 7 - t * 0.03, sy * 26) * 0.3, cl = sst(0.12, 0.45, streak) * sst(0.1, 0.3, sy) * (1 - sst(0.64, 0.76, sy));
      col = mixc(col, mixc(C.cloudDim, C.cloudLit, sst(0.2, 0.6, sy) * 0.7 + glow), cl);
      return [0.22 + 0.22 * sy + 0.45 * glow + 0.3 * cl, col];
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y], fog = mist * sst(0.6, 0.79, sy) * (1 - sst(0.84, 0.93, sy));
      for (let x = 0, sx = cx[0]; x < cols; x++, i++) {
        sx = cx[x];
        const mf = fog > 0 ? fog * (0.45 + 0.55 * c.noise2(sx * 3 - t * 0.06, sy * 7 + t * 0.02)) : 0;
        if (sy < WL && onShip(sx, sy)) { put(i, HIT.v + mf * 0.3, mixc(HIT.c, C.mist, mf * 0.5), 0.4); continue; }
        if (sy < H) {
          // Cliffs with tree crowns and rose-lit rims, waterfalls, the arch and its window of sky, far ridges in the haze.
          const inArch = ell(sx, sy, 1.47, 0.69, 0.075, 0.135) < 1 && sy > 0.57;
          const cliffTop = sy > lt[x] ? lt[x] : sy > rt[x] && !inArch ? rt[x] : -1;
          if (cliffTop >= 0) {
            const e = sy - cliffTop, isCrown = e < 0.03 && c.noise2(sx * 34, 1) > 0;
            const fall = [[0.13, 0.48], [0.38, 0.6], [1.445, 0.5], [1.665, 0.56]].find(([fx, ft0]) => Math.abs(sx - fx) < 0.006 + 0.008 * sst(fx === 0.13 ? 0.48 : 0.6, H, sy) && sy > ft0);
            if (fall) { const f = c.noise2(sx * 140, sy * 30 - t * 3.2), fade = sst(fall[1], fall[1] + 0.04, sy); put(i, (0.22 + 0.45 * Math.max(0, f) + 0.25 * sst(H - 0.06, H, sy)) * fade + 0.15 + mf * 0.2, mixc(C.fall, C.mist, mf), 0.8); continue; }
            const rim = sst(0.025, 0, e) + (sx > 0.42 && sx < 0.6 ? 0.4 * sst(0.52, 0.45, sx) : 0);
            const v = 0.24 + 0.1 * c.noise2(sx * 40, sy * 12) + 0.08 * Math.sin(sx * 180 + c.noise2(sx * 6, sy * 6) * 4) + 0.42 * rim + 0.12 * sst(lt[x] + 0.1, H, sy), col = mixc(isCrown ? C.canopy : C.cliff, C.cliffRim, rim * 0.7);
            put(i, v * (1 - mf * 0.4) + mf * 0.4, mixc(col, C.mist, mf * 0.7), 0.8);
            continue;
          }
          const [sv, scol] = skyAt(sx, sy);
          if (sy > ft[x]) { put(i, 0.3 + 0.15 * sst(ft[x], H, sy) + mf * 0.3, mixc(C.far, C.mist, 0.3 + mf * 0.5), 0.9); continue; }
          put(i, sv + mf * 0.4, mixc(scol, C.mist, mf * 0.6), 0.95);
          continue;
        }
        // Sea: the sky and the ship mirrored and broken by swell, a glitter path under the sun.
        const d = sy - H, zz = 1 / (d + 0.03), sw = c.noise2(sx * zz * 0.3 + t * 0.04, zz * 2 - t * 0.7), wob = 0.008 * sw;
        const [rv, rcol] = skyAt(sx + wob, 2 * H - sy);
        let v = 0.18 + 0.35 * rv * Math.exp(-d * 5), col = mixc(C.sea, rcol, 0.55 * Math.exp(-d * 6));
        if (onShip(sx + wob, 2 * WL - sy)) { const f = 0.6 * Math.exp(-(sy - WL) * 4); v = v * (1 - f) + HIT.v * 0.8 * f; col = mixc(col, HIT.c, f); }
        const path = Math.exp(-(((sx - 0.88) / (0.05 + d * 0.6)) ** 2));
        if (sw > 0.35 - 0.3 * path) { v += 0.25 + 0.4 * path; col = mixc(col, path > 0.3 ? C.glint : C.seaLit, 0.6); } else if (sw < -0.4) v *= 0.6;
        put(i, v + mf * 0.3, mixc(col, C.mist, mf * 0.5), 0.9);
      }
    }

    // A gull gliding across the right, wings beating now and then.
    const gx = 1.25 + ((t * 0.012) % 0.35), gy = 0.4 + 0.012 * Math.sin(t * 0.5), flap = Math.sin(t * 6) * (Math.sin(t * 0.7) > 0.3 ? 1 : 0.2);
    box(gx - 0.03, gy - 0.03, gx + 0.03, gy + 0.03, (i, sx, sy) => {
      if (seg(sx, sy, gx, gy, gx - 0.026, gy - 0.01 - 0.012 * flap) < 0.0025 || seg(sx, sy, gx, gy, gx + 0.026, gy - 0.01 - 0.012 * flap) < 0.0025 || ell(sx, sy, gx, gy + 0.002, 0.007, 0.003) < 1) put(i, 0.12, C.rock, 0.3);
    });

    // The cave mouth: dark rock on both sides and overhead, lit at its edges by the sunset.
    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y], lb = 0.05 + 0.24 * Math.exp(-sy * 4.5) + 0.03 * c.noise2(sy * 8, 7) - 0.06 * sst(0.55, 0.85, sy), rb = 0.06 + 0.2 * Math.exp(-sy * 3.8) + 0.03 * c.noise2(sy * 8, 9);
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x], e = Math.max(lb - sx, sx - (SW - rb), 0.13 - sy - sx * 0.25, 0.13 - sy - (SW - sx) * 0.3);
        if (e <= 0) continue;
        const rim = sst(0.018, 0, e), tex = c.noise2(sx * 30, sy * 30);
        put(i, 0.07 + 0.06 * tex + 0.45 * rim, mixc(tex > 0.45 ? C.moss : C.rock, C.rockRim, rim * 0.8), 0.1);
      }
    }
    // Vines hanging from the cave roof, swaying.
    VINES.forEach((vn, n) => {
      let ox = vn.x, oy = vn.top;
      for (let q = 1; q <= 14; q++) {
        const s = q / 14, nx = vn.x + 0.02 * Math.sin(t * 0.8 + n + s * 2) * s, ny = vn.top + vn.len * s;
        box(Math.min(ox, nx) - 0.003, oy, Math.max(ox, nx) + 0.003, ny, (i, sx, sy) => { if (seg(sx, sy, ox, oy, nx, ny) < 0.0022) put(i, 0.3, C.moss, 0.15); });
        if (q % 2 === 0) leaf(nx, ny, (q % 4 ? 0.6 : 2.5) + 0.3 * Math.sin(t + q), 0.02 + 0.008 * R0(n * 9 + q), C.leaf[(n + q) % 3], 0.5);
        ox = nx; oy = ny;
      }
    });
    // Foreground boulders with lit tops, ferns, and mushrooms glowing on the left.
    for (const [rx0, ry0, rw, rh] of ROCKS) box(rx0 - rw, ry0 - rh, rx0 + rw, ry0 + rh, (i, sx, sy) => {
      const e = ell(sx, sy, rx0, ry0, rw, rh) * (1 + 0.08 * c.noise2(sx * 18, sy * 18));
      if (e < 1) { const lit = sst(0.0, -0.6, (sy - ry0) / rh) * sst(1, 0.6, e); put(i, 0.08 + 0.05 * c.noise2(sx * 40, sy * 40) + 0.4 * lit, mixc(C.rock, C.rockRim, lit * 0.7), 0.1); }
    });
    PLANTS.forEach(([lx, ly, ang], n) => { for (let q = 0; q < 4; q++) leaf(lx, ly, ang + (q - 1.5) * 0.35 + 0.05 * Math.sin(t * 1.1 + n + q), 0.06 + 0.03 * R0(n * 4 + q), C.leaf[(n + q) % 3], 0.55); });
    for (const [mx, my, mr] of SHROOMS) {
      const pulse = 0.8 + 0.2 * Math.sin(t * 1.6 + mx * 40);
      box(mx - mr * 4, my - mr * 4, mx + mr * 4, my + mr * 4, (i, sx, sy) => {
        const dd = Math.hypot(sx - mx, sy - my);
        if (sy < my && ell(sx, sy, mx, my, mr * 1.4, mr * 0.9) < 1) return put(i, pulse, C.shroom, 0.05);
        if (sy >= my && sy < my + mr * 1.6 && Math.abs(sx - mx) < mr * 0.3) return put(i, 0.6, C.stem, 0.05);
        if (dd < mr * 4) add(i, 0.35 * pulse, C.shroom, (1 - dd / (mr * 4)) * 0.8);
      });
    }
    // The stern lantern's halo.
    const lx = 0.86 + (0.5 - 0.86) * cr + (0.688 - 0.8) * sr, ly = 0.8 + bob - (0.5 - 0.86) * sr + (0.688 - 0.8) * cr;
    box(lx - 0.05, ly - 0.05, lx + 0.05, ly + 0.05, (i, sx, sy) => { const dd = Math.hypot(sx - lx, sy - ly); if (dd < 0.05 && dd > 0.012) add(i, 0.3, C.sun, 1 - dd / 0.05); });
    // Fireflies at the cave mouth, drifting towards the pointer when it is near.
    for (let p = 0, n = Math.round(26 * c.clamp(o.fireflies, 0, 2)); p < n; p++) {
      const side = p % 2, hx = side ? SW - 0.05 - 0.25 * c.hash(p, 1) : 0.05 + 0.3 * c.hash(p, 1), hy = 0.25 + 0.6 * c.hash(p, 2);
      let fx = hx + 0.03 * Math.sin(t * 0.5 + p * 1.7), fy = hy + 0.02 * Math.sin(t * 0.7 + p);
      if (ptr) { const dd = Math.hypot(px - fx, py - fy); if (dd < 0.3) { const pull = 0.5 * (1 - dd / 0.3); fx += (px - fx) * pull; fy += (py - fy) * pull; } }
      const blink = 0.5 + 0.5 * Math.sin(t * 2 + p * 2.3), gx2 = Math.round(X(fx)), gy2 = Math.round(Y(fy));
      if (gx2 < 1 || gy2 < 1 || gx2 >= cols - 1 || gy2 >= rows - 1) continue;
      put(gy2 * cols + gx2, 0.6 + 0.4 * blink, C.fly, 0.05);
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) add((gy2 + oy) * cols + gx2 + ox, 0.4 * blink, C.fly, 0.6);
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function GalleonCove(props: GalleonCoveProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.skyColor }}>
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A tall ship with lit windows sails a sunset sea between misty cliffs and a stone arch, seen from a cave, drawn in coloured text characters"} />
    </div>
  );
}
