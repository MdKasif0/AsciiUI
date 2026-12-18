"use client";
// AsciiUI · Lantern isle · https://asciiui.site/animations/lantern-isle
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "lantern-isle",
  name: "Lantern isle",
  job: "Hero backgrounds",
  use: "A lantern-lit island with a stone arch on a lake at dusk",
  description: "A lake at the edge of night in fine, colourful glyphs. A ruined stone arch hung with vines and a tree strung with lanterns stand on a small island; the last of the sunset glows behind the hills, stars come out round a crescent moon, lantern light trembles on the water, a boat with its own lantern rocks by the shore and fireflies gather round your pointer. The lower middle stays calm for your headline.",
  tags: ["lake", "night", "island", "arch", "lanterns", "tree", "moon", "stars", "fantasy", "dark", "colourful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type LanternIsleProps = PieceProps & {
  /** How bright the lanterns and their reflections are, 0 to 2. */
  lanterns?: number;
  /** How many stars, 0 to 2. */
  stars?: number;
  /** The night behind the glyphs. Pass transparent to draw on your own page instead. */
  skyColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { lanterns: 1, stars: 1, skyColor: "#0C1226" };

type Live = LanternIsleProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const ell = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
function seg(x: number, y: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, k = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - dx * k, y - ay - dy * k);
}

// The scene is drawn in a 16:9 frame (height 1). H is the waterline.
const SW = 16 / 9, H = 0.585;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  top: hex("#1A2650"), dusk: hex("#3B4C86"), ember: hex("#F2884A"), rose: hex("#C9677E"), cloud: hex("#6C6FA8"), cloudLit: hex("#F2A070"), star: hex("#F4EEDC"), moon: hex("#F6E6B8"),
  far: hex("#7088BC"), mid: hex("#4F6A9C"), forest: hex("#355A56"), water: hex("#22396E"), waterLit: hex("#E58A52"),
  stone: hex("#8E8678"), stoneLit: hex("#E4B07A"), joint: hex("#3E3A36"), vine: hex("#4E7A34"), vineLit: hex("#A6B848"),
  rock: hex("#6A6672"), rockLit: hex("#E0A468"), grass: hex("#7CAA3E"), grassLit: hex("#C6B44A"), step: hex("#B49A7A"),
  canopy: hex("#2E5A2C"), canopyLit: hex("#D7A548"), trunk: hex("#4A3426"), lamp: hex("#FFB648"), core: hex("#FFF0B8"), boat: hex("#5A3A26"), boatLit: hex("#C87F45"), fly: hex("#FFD36A"),
};
const HIT = { v: 0, c: C.rock as RGB };
const hit = (v: number, c: RGB) => { HIT.v = v; HIT.c = c; return true; };

/** Lanterns: x, y where they hang (or stand), and the string's top for hanging ones. */
const LAMPS = [[1.06, 0.405, 0.35], [1.1, 0.44, 0.37], [1.19, 0.425, 0.36], [1.24, 0.45, 0.38], [0.9, 0.46, 0], [0.7, 0.565, 0], [0.87, 0.565, 0]] as const;

/** The island, its arch and its tree. Returns false for open sky. */
function isle(x: number, y: number, t: number, n2: (a: number, b: number) => number): boolean {
  // Lanterns first: a glowing body with a bright core.
  for (const [lx, ly0, top] of LAMPS) {
    const sw = top ? 0.004 * Math.sin(t * 1.3 + lx * 20) : 0, lx2 = lx + sw, ly = ly0;
    if (top && seg(x, y, lx, top, lx2, ly - 0.014) < 0.0016) return hit(0.4, C.trunk);
    if (Math.abs(x - lx2) < 0.008 && Math.abs(y - ly) < 0.013) { const f = 0.85 + 0.15 * Math.sin(t * 5 + lx * 30); return hit(f, Math.abs(x - lx2) < 0.004 ? C.core : C.lamp); }
  }
  // The tree: a broad canopy lit warm from below by its lanterns, on a twisting trunk.
  const leaves = n2(x * 40, y * 40) * 0.6 + n2(x * 9, y * 9) * 0.4;
  const can = ell(x, y, 1.16, 0.31, 0.2, 0.105) + 0.35 * leaves - 0.05 * Math.sin(t * 0.8 + x * 6);
  if (can < 1 && y < 0.42) { const lit = sst(0.26, 0.4, y) * 0.8 + 0.2; return hit(0.25 + 0.45 * lit * (leaves > 0 ? 1 : 0.6), mixc(C.canopy, C.canopyLit, lit * 0.75)); }
  const tx = 1.13 + 0.02 * Math.sin(y * 18);
  if (y > 0.36 && y < 0.56 && Math.abs(x - tx) < 0.012 + 0.03 * sst(0.48, 0.56, y)) return hit(0.2 + 0.25 * sst(0.01, -0.01, x - tx), C.trunk);
  for (const [ax, ay, bx, by] of [[1.13, 0.4, 1.05, 0.34], [1.13, 0.39, 1.24, 0.33], [1.12, 0.37, 1.13, 0.27]] as const) if (seg(x, y, ax, ay, bx, by) < 0.006) return hit(0.22, C.trunk);
  // The arch: a ring of stone blocks, broken at the top right, with vines hanging from it.
  const ax = (x - 0.86) / 1.0, ay = (y - 0.33) / 1.05, rr = Math.hypot(ax, ay), ang = Math.atan2(ay, ax);
  const broken = ang > -1.05 && ang < -0.55 && rr > 0.19 - 0.04 * Math.sin((ang + 1.05) * 6);
  if (rr > 0.15 && rr < 0.215 && y < 0.56 && !broken) {
    const block = Math.abs(Math.sin(ang * 22)) < 0.12 || Math.abs(rr - 0.182) < 0.003, lit = sst(0.15, 0.2, rr) * 0.5 + 0.5 * sst(-0.2, 0.6, Math.cos(ang - 2.4));
    return hit(block ? 0.12 : 0.3 + 0.35 * lit, block ? C.joint : mixc(C.stone, C.stoneLit, lit * 0.6));
  }
  for (let v = 0; v < 9; v++) {
    const vx = 0.7 + v * 0.03 + 0.01 * Math.sin(v * 7), vtop = 0.33 - Math.sqrt(Math.max(0, 0.04 - (vx - 0.86) ** 2)) * 1.05, len = 0.07 + 0.08 * ((v * 37) % 5) / 5;
    if (vx > 0.94) break;
    const sway = 0.006 * Math.sin(t * 0.9 + v + (y - vtop) * 20) * (y - vtop) * 8;
    if (y > vtop && y < vtop + len && Math.abs(x - vx - sway) < 0.004 + 0.003 * n2(y * 90, v)) return hit(0.3 + 0.2 * (n2(x * 200, y * 200) > 0.2 ? 1 : 0), n2(x * 200, y * 200) > 0.2 ? C.vineLit : C.vine);
  }
  // The island: rocks at the water, grass on top, stone steps up the middle.
  const rim = 0.475 + 0.3 * (x - 0.93) ** 2 + 0.015 * n2(x * 10, 1), shore = H + 0.01 * n2(x * 22, 3);
  const span = x > 0.42 + 0.08 * (y - 0.5) && x < 1.42 - 0.1 * (y - 0.5);
  if (span && y > rim && y < shore + 0.02) {
    if (y > 0.5 && y < 0.585 && Math.abs(x - 0.88 - (y - 0.5) * 0.4) < 0.03 && ((y - 0.5) / 0.0085) % 1 < 0.6) return hit(0.35 + 0.25 * sst(0.6, 0.5, y), C.step);
    const rocks = n2(x * 30, y * 40), rocky = y > rim + 0.04 || rocks > 0.35;
    const glow = Math.max(...LAMPS.map(([lx, ly]) => Math.exp(-Math.hypot(x - lx, (y - ly) * 1.5) * 14)));
    return rocky ? hit(0.3 + 0.2 * (rocks > 0 ? 1 : 0) + 0.5 * glow, mixc(C.rock, C.rockLit, glow)) : hit(0.45 + 0.25 * (n2(x * 120, y * 60) > 0 ? 1 : 0) + 0.4 * glow, mixc(C.grass, C.grassLit, glow + 0.2));
  }
  return false;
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
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0), m1 = new Float32Array(0), m2 = new Float32Array(0), m3 = new Float32Array(0);

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), glowK = c.clamp(o.lanterns, 0, 2), starK = c.clamp(o.stars, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); m1 = new Float32Array(cols); m2 = new Float32Array(cols); m3 = new Float32Array(cols); }
    for (let x = 0; x < cols; x++) {
      const sx = (cx[x] = SW / 2 + (((x + 0.5) / cols) * w - w / 2) * k);
      m1[x] = 0.47 - 0.05 * Math.max(0, c.noise2(sx * 2.2, 1)) - 0.04 * Math.exp(-(((sx - 1.52) / 0.12) ** 2)) - 0.03 * Math.exp(-(((sx - 0.3) / 0.15) ** 2));
      m2[x] = 0.51 - 0.03 * Math.abs(c.noise2(sx * 5, 4)) - 0.025 * sst(1.4, 1.7, sx);
      m3[x] = 0.555 - 0.02 * Math.abs(c.noise2(sx * 40, 6)) - 0.012 * Math.max(0, c.noise2(sx * 120, 7)) - 0.03 * (sx < 0.35 || sx > 1.4 ? 1 : 0);
    }
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const X = (sx: number) => (((sx - SW / 2) / k + w / 2) / w) * cols - 0.5, Y = (sy: number) => (1 - (1 - sy) / k) * rows - 0.5;
    const put = (i: number, v: number, col: RGB, d = 0.5) => { lum[i] = c.clamp(paper ? 1 - v : v); r[i] = col[0]; g[i] = col[1]; b[i] = col[2]; depth[i] = d; layer[i] = 0; };
    const add = (i: number, v: number, col: RGB, f: number) => { const k2 = c.clamp(f); lum[i] = c.clamp(lum[i] + (paper ? -v : v) * k2); r[i] += (col[0] - r[i]) * k2; g[i] += (col[1] - g[i]) * k2; b[i] += (col[2] - b[i]) * k2; };
    const box = (x0: number, y0: number, x1: number, y1: number, fn: (i: number, sx: number, sy: number) => void) => {
      const a0 = Math.max(0, Math.floor(X(x0))), a1 = Math.min(cols - 1, Math.ceil(X(x1))), b0 = Math.max(0, Math.floor(Y(y0))), b1 = Math.min(rows - 1, Math.ceil(Y(y1)));
      for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) fn(y * cols + x, cx[x], cy[y]);
    };
    const n2 = (a: number, b2: number) => c.noise2(a, b2);
    const ptr = pointer.inside, px = SW / 2 + (((pointer.x + 0.5) / cols) * w - w / 2) * k, py = 1 - (1 - (pointer.y + 0.5) / rows) * k;
    const skyAt = (sx: number, sy: number, xi: number): [number, RGB] => {
      const warm = Math.exp(-(((sx - 0.3) / 0.45) ** 2));
      if (sy > m3[xi]) return [0.14 + 0.08 * n2(sx * 60, sy * 60) + 0.35 * sst(H - 0.03, H, sy), mixc(C.forest, C.far, sst(H - 0.03, H, sy))];
      if (sy > m2[xi]) return [sy - m2[xi] < 0.005 ? 0.5 : 0.24 + 0.06 * n2(sx * 30, sy * 30) + 0.2 * sst(m3[xi] - 0.03, m3[xi], sy), sy - m2[xi] < 0.005 ? mixc(C.far, C.ember, warm * 0.6) : mixc(C.mid, C.far, sst(m3[xi] - 0.03, m3[xi], sy))];
      if (sy > m1[xi]) return sy - m1[xi] < 0.006 ? [0.6, mixc(C.far, C.ember, warm * 0.8)] : [0.3 + 0.12 * Math.exp(-(((sx - 0.3) / 0.35) ** 2)), mixc(C.far, C.rose, 0.3 * Math.exp(-(((sx - 0.3) / 0.35) ** 2)))];
      const sun = Math.exp(-(((sx - 0.3) / 0.6) ** 2)) * sst(0.12, 0.47, sy), md = Math.hypot(sx - 1.47, sy - 0.18);
      if (md < 0.05 && Math.hypot(sx - 1.49, sy - 0.165) > 0.045) return [0.95, C.moon];
      let col = mixc(C.top, C.dusk, sst(0.0, 0.45, sy)), v = 0.14 + 0.1 * sy;
      col = mixc(col, mixc(C.rose, C.ember, sst(0.28, 0.46, sy)), sun); v += 0.6 * sun;
      const streak = n2(sx * 2.4 - t * 0.01, sy * 13) * 0.7 + n2(sx * 8 - t * 0.02, sy * 30) * 0.3, cl = sst(0.15, 0.5, streak) * sst(0.15, 0.32, sy) * (1 - sst(0.42, 0.47, sy));
      if (cl > 0) { col = mixc(col, mixc(C.cloud, C.cloudLit, sun), cl); v += 0.25 * cl; }
      v += 0.25 * Math.exp(-md * 10);
      return [v, col];
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        if (isle(sx, sy, t, n2)) { put(i, HIT.v, HIT.c, 0.5); continue; }
        if (sy < H) { const [v, col] = skyAt(sx, sy, x); put(i, v, col, 0.95); continue; }
        // Water: the sky, hills and island mirrored and broken by ripples, lantern light trembling in columns.
        const d = sy - H, zz = 1 / (d + 0.02), wave = n2(sx * zz * 0.25, zz * 1.6 - t * 0.5), wob = 0.006 * wave + 0.002 * Math.sin(sy * 300 - t * 2);
        const ry = 2 * H - sy;
        let v: number, col: RGB;
        if (isle(sx + wob, ry, t, n2)) { v = HIT.v * 0.65; col = HIT.c; } else { const s = skyAt(sx + wob, Math.max(0, ry), Math.min(cols - 1, Math.max(0, Math.round(X(sx + wob))))); v = s[0] * 0.6; col = s[1]; }
        col = mixc(col, C.water, 0.3 + 0.35 * sst(0, 0.4, d)); v *= 1 - 0.4 * sst(0, 0.45, d);
        for (const [lx, ly] of LAMPS) {
          const col2 = Math.exp(-(((sx + wob * 2 - lx) / (0.006 + d * 0.03)) ** 2)) * Math.exp(-Math.abs(sy - (2 * H - ly)) * 5) * (wave > -0.2 ? 1 : 0.3);
          if (col2 > 0.05) { v += 0.6 * col2 * glowK; col = mixc(col, C.lamp, Math.min(1, col2 * 1.5)); }
        }
        if (wave > 0.45) v += 0.1;
        put(i, v + 0.04, col, 0.9);
      }
    }

    // Stars twinkling over the dusk.
    for (let s = 0, n = Math.round(160 * starK); s < n; s++) {
      const sx = c.hash(s, 1) * 2 - 0.1, sy = c.hash(s, 2) * 0.42, gx = Math.round(X(sx)), gy = Math.round(Y(sy));
      if (gx < 0 || gy < 0 || gx >= cols || gy >= rows || depth[gy * cols + gx] < 0.9 || sy > m1[gx] - 0.01) continue;
      const tw = 0.5 + 0.5 * Math.sin(t * (1 + c.hash(s, 3) * 2) + s), dusk = 1 - Math.exp(-(((sx - 0.32) / 0.5) ** 2)) * sst(0.1, 0.4, sy);
      put(gy * cols + gx, (0.35 + 0.6 * tw * c.hash(s, 4)) * dusk, C.star, 0.95);
    }
    // Halos round every lantern.
    for (const [lx, ly] of LAMPS) box(lx - 0.08, ly - 0.08, lx + 0.08, ly + 0.08, (i, sx, sy) => { const dd = Math.hypot(sx - lx, (sy - ly) * 1.2); if (dd < 0.08 && dd > 0.012) add(i, 0.35 * glowK, C.lamp, (1 - dd / 0.08) ** 2); });
    // The boat at the near shore, rocking, with a lantern on a post.
    const roll = 0.03 * Math.sin(t * 0.8), bob = 0.004 * Math.sin(t * 1.1);
    const lampX = 0.27 + Math.sin(roll) * 0.1, lampY = 0.665 + bob;
    box(-0.05, 0.6, 0.45, 0.82, (i, sx, sy) => {
      const u = sx - 0.2, v = sy - 0.76 - bob - u * roll;
      const hull = v > -0.025 && v < 0.035 - 0.02 * (u / 0.25) ** 2 && u > -0.25 && u < 0.22 - 0.4 * Math.max(0, -v);
      if (hull) { const lit = Math.exp(-Math.hypot(sx - lampX, sy - lampY) * 6); return put(i, 0.3 + 0.15 * (Math.abs(v - 0.008) < 0.003 ? 1 : 0) + 0.55 * lit + (v < -0.018 ? 0.25 : 0), mixc(C.boat, C.boatLit, lit + (v < -0.018 ? 0.4 : 0)), 0.2); }
      if (seg(sx, sy, 0.24, 0.745 + bob, lampX, lampY - 0.02) < 0.004 || seg(sx, sy, lampX, lampY - 0.02, lampX + 0.035, lampY - 0.02) < 0.003) return put(i, 0.3, C.boat, 0.2);
      if (Math.abs(sx - lampX - 0.035) < 0.009 && Math.abs(sy - lampY) < 0.014) put(i, 0.95, Math.abs(sx - lampX - 0.035) < 0.004 ? C.core : C.lamp, 0.2);
    });
    box(lampX - 0.05, lampY - 0.07, lampX + 0.13, lampY + 0.07, (i, sx, sy) => { const dd = Math.hypot(sx - lampX - 0.035, sy - lampY); if (dd < 0.08 && dd > 0.012) add(i, 0.35 * glowK, C.lamp, (1 - dd / 0.08) ** 2); });
    box(lampX - 0.02, H + 0.02, lampX + 0.09, 1, (i, sx, sy) => { const f = Math.exp(-(((sx - lampX - 0.035 + 0.008 * n2(sy * 40, t)) / (0.006 + (sy - 0.75) * 0.03)) ** 2)) * sst(0.79, 0.82, sy) * Math.exp(-(sy - 0.8) * 4); if (f > 0.05) add(i, 0.5 * glowK, C.lamp, f); });
    // Foreground: rocks with warm rims at the lower right, reeds at both corners, leaves overhead at the upper left.
    for (const [rx0, ry0, rw, rh] of [[1.62, 0.97, 0.2, 0.11], [1.36, 1.0, 0.1, 0.06], [0.05, 1.0, 0.14, 0.06]] as const) box(rx0 - rw, ry0 - rh, rx0 + rw, ry0 + rh, (i, sx, sy) => {
      const e = ell(sx, sy, rx0, ry0, rw, rh) * (1 + 0.1 * n2(sx * 20, sy * 20));
      if (e < 1) { const lit = sst(0, -0.7, (sy - ry0) / rh) * sst(0.95, 0.5, e); put(i, 0.1 + 0.05 * n2(sx * 50, sy * 50) + 0.4 * lit, mixc(C.rock, C.rockLit, lit * 0.6), 0.1); }
    });
    for (let q = 0; q < 26; q++) {
      const side = q % 2, bx = side ? 1.55 + 0.22 * c.hash(q, 5) : 0.02 + 0.2 * c.hash(q, 5), len = 0.08 + 0.09 * c.hash(q, 6), lean = (side ? -1 : 1) * 0.03 + 0.015 * Math.sin(t * 0.9 + q);
      box(bx - 0.06, 1 - len, bx + 0.06, 1.02, (i, sx, sy) => { const u = (1 - sy) / len; if (u > 0 && u < 1 && Math.abs(sx - bx - lean * u * u) < 0.003 * (1 - u) + 0.001) put(i, 0.35, mixc(C.grass, C.grassLit, u * 0.5), 0.1); });
    }
    box(-0.05, -0.05, 0.6, 0.35, (i, sx, sy) => {
      const sway = 0.008 * Math.sin(t * 0.7 + sy * 4), u = sx + sway, f = n2(u * 22, sy * 22) * 0.6 + n2(u * 6, sy * 6) * 0.4 - (u * 0.9 + sy * 1.4 - 0.32) * 2.2;
      if (f > 0) put(i, 0.22 + 0.35 * (f > 0.15 ? sst(0.2, 0.5, n2(u * 40, sy * 40)) : 0.5), f < 0.08 ? C.canopyLit : C.forest, 0.05);
    });
    // Fireflies over the island and the near water, drawn to the pointer.
    for (let p = 0; p < 22; p++) {
      let fx = 0.5 + 1.0 * c.hash(p, 7) + 0.03 * Math.sin(t * 0.5 + p * 1.7), fy = 0.45 + 0.25 * c.hash(p, 8) + 0.02 * Math.sin(t * 0.7 + p);
      if (ptr) { const dd = Math.hypot(px - fx, py - fy); if (dd < 0.3) { const pull = 0.5 * (1 - dd / 0.3); fx += (px - fx) * pull; fy += (py - fy) * pull; } }
      const blink = 0.5 + 0.5 * Math.sin(t * 2 + p * 2.3), gx = Math.round(X(fx)), gy = Math.round(Y(fy));
      if (gx < 1 || gy < 1 || gx >= cols - 1 || gy >= rows - 1) continue;
      put(gy * cols + gx, 0.5 + 0.5 * blink, C.fly, 0.05);
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.7 * v; } }
  };
}

export default function LanternIsle(props: LanternIsleProps) {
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
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A small island with a ruined stone arch and a tree hung with lanterns on a lake at dusk, with a boat and its lantern by the shore, drawn in coloured text characters"} />
    </div>
  );
}
