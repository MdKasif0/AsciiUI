"use client";
// AsciiUI · Bloom branch · https://asciiui.site/animations/bloom-branch
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "bloom-branch",
  name: "Bloom branch",
  job: "Hero backgrounds",
  use: "A little wooden cabinet on a mossy, flowering branch in warm sunlight",
  description: "A sunlit product scene in fine, colourful glyphs on cream paper. A small white cabinet with a wooden door, a leather handle and a swinging tag sits on a mossy branch; leaves sway, white blossoms nod, sun rays shimmer through the haze, dust motes drift towards your pointer and a butterfly loops around. The left side stays calm for your headline.",
  tags: ["product", "nature", "branch", "moss", "flowers", "leaves", "sunlight", "warm", "light", "colourful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type BloomBranchProps = PieceProps & {
  /** How much the leaves and blossoms move, 0 to 2. */
  wind?: number;
  /** How strong the sun rays are, 0 to 2. */
  rays?: number;
  /** The paper behind the scene. Pass transparent to draw on your own page instead. */
  paperColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { wind: 1, rays: 1, paperColor: "#FBF0E0" };

type Live = BloomBranchProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const ell = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
/** Signed distance to a rounded rectangle centred at (cx, cy): negative inside. */
const rrect = (x: number, y: number, cx: number, cy: number, hw: number, hh: number, r: number) => {
  const qx = Math.abs(x - cx) - hw + r, qy = Math.abs(y - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};
function seg(x: number, y: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, k = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - dx * k, y - ay - dy * k);
}

// The scene is drawn in a 16:9 frame (height 1). On narrow stages the camera keeps the cabinet in view.
const SW = 16 / 9, FOCUS = 1.25;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  body: hex("#CFC4B4"), bodyRim: hex("#7E705F"), side: hex("#B4A691"), top: hex("#E2D8C8"), vent: hex("#3A2E26"),
  frame: hex("#C9732E"), wood: hex("#D98A44"), grain: hex("#A85F26"), woodHi: hex("#F0AE62"), hinge: hex("#8E8A84"), hingeHi: hex("#CFCBC4"),
  strap: hex("#B4602A"), stitch: hex("#F0B27A"), rivet: hex("#9A948C"), tag: hex("#F2B01E"), tagRim: hex("#C98A0C"),
  bark: hex("#86552F"), barkDark: hex("#4E3019"), barkHi: hex("#BE8A58"), moss: hex("#7F9424"), mossHi: hex("#C2C23E"), mossDark: hex("#4D6418"),
  leaf: [hex("#5E9A2C"), hex("#7DB238"), hex("#4A8424"), hex("#9CC24A")], petal: hex("#E9DCCB"), petalRim: hex("#B9A68C"), heart: hex("#EDA51A"),
  ray: hex("#E7B56C"), haze: hex("#EBCB9C"), mote: hex("#E9A94A"), bokeh: hex("#9DBB5C"), wing: hex("#E8822A"), wingDark: hex("#5A2E14"),
};

/** The branch's top edge: x, y pairs, joined smoothly. */
const SPINE = [[-0.1, 1.08], [0.3, 0.98], [0.7, 0.83], [1.05, 0.745], [1.4, 0.72], [1.62, 0.6], [1.85, 0.34], [2.0, 0.2]] as const;
function spine(x: number) {
  let i = 0;
  while (i < SPINE.length - 2 && x > SPINE[i + 1][0]) i++;
  const [x0, y0] = SPINE[i], [x1, y1] = SPINE[i + 1], u = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
  return y0 + (y1 - y0) * (u * u * (3 - 2 * u));
}
const FLOWERS = [[0.92, 0.75, 0.032], [1.52, 0.6, 0.03], [1.62, 0.55, 0.024], [1.4, 0.24, 0.026], [0.62, 0.86, 0.02], [1.75, 0.45, 0.02]] as const;
/** Leaves: base x, y, angle, length. Some grow from the branch, some climb the cabinet. */
const LEAVES = [[1.42, 0.24, -0.6, 0.06], [1.45, 0.22, -1.3, 0.07], [1.5, 0.3, -0.2, 0.07], [1.47, 0.35, 0.4, 0.06], [1.52, 0.5, -0.4, 0.08], [1.55, 0.6, 0.3, 0.08], [1.6, 0.52, -1.0, 0.07], [1.68, 0.47, -0.3, 0.09], [1.7, 0.56, 0.6, 0.08], [1.36, 0.18, -2.0, 0.05], [0.88, 0.74, -2.4, 0.06], [0.95, 0.73, -0.8, 0.06], [0.86, 0.78, 2.2, 0.06], [1.78, 0.4, -1.6, 0.08], [1.74, 0.62, 1.0, 0.07], [0.5, 0.9, -2.0, 0.05]] as const;
const BOKEH = [[0.02, 0.84, 0.16, 0.1, -0.6], [0.14, 0.98, 0.14, 0.08, -0.2], [0.0, 0.7, 0.1, 0.06, -1.1], [1.72, 0.05, 0.14, 0.08, 0.5], [1.6, 0.12, 0.1, 0.06, 0.9], [1.76, 0.24, 0.1, 0.06, 0.2], [1.3, 0.0, 0.12, 0.06, -0.3], [1.48, 0.03, 0.08, 0.05, 0.4]] as const;

const HIT = { a: 0, s: 0, c: C.body as RGB };
const hit = (a: number, s: number, c: RGB) => { HIT.a = a; HIT.s = s; HIT.c = c; return true; };

/** The cabinet, front to back: tag, handle, door, hinges, body, side, top. */
function cabinet(x: number, y: number, t: number): boolean {
  if (x < 1.08 || x > 1.52 || y < 0.1 || y > 0.74) return false;
  // The tag swings on its string from the latch.
  const sw = 0.12 * Math.sin(t * 1.4), tx = 1.36 + Math.sin(sw) * 0.065, ty = 0.495 + Math.cos(sw) * 0.065;
  if (seg(x, y, 1.36, 0.47, tx, ty - 0.04) < 0.0025) return hit(1, 0.6, C.tagRim);
  const td = Math.hypot(x - tx, y - ty);
  if (td < 0.042) {
    if (seg(x, y, tx - 0.012, ty + 0.012, tx + 0.014, ty - 0.014) < 0.004) return hit(0.3, 0, C.petal);
    return hit(1, td > 0.035 ? 0.55 : 0.1 + 0.25 * sst(-0.04, 0.04, x - tx + y - ty), td > 0.035 ? C.tagRim : C.tag);
  }
  // Leather handle on top, with stitching and a rivet.
  const hd = Math.abs(Math.hypot((x - 1.285) / 1.1, y - 0.225) - 0.085);
  if (y < 0.215 && hd < 0.013) return hit(1, Math.abs(hd - 0.007) < 0.0018 ? 0.05 : 0.35 + 0.3 * sst(1.25, 1.36, x), Math.abs(hd - 0.007) < 0.0018 ? C.stitch : C.strap);
  if (Math.hypot(x - 1.2, y - 0.19) < 0.012) return hit(1, 0.2, C.rivet);
  // Front face.
  const f = rrect(x, y, 1.265, 0.47, 0.155, 0.25, 0.055);
  if (f < 0) {
    if (x > 1.348 && x < 1.372 && y > 0.4 && y < 0.47) return hit(1, x > 1.365 ? 0.4 : 0.05, C.woodHi);
    if ((Math.abs(y - 0.39) < 0.03 || Math.abs(y - 0.575) < 0.03) && x > 1.1 && x < 1.13) return hit(1, x < 1.11 ? 0.05 : 0.45, x < 1.11 ? C.hingeHi : C.hinge);
    const d = rrect(x, y, 1.27, 0.475, 0.125, 0.22, 0.045);
    if (d < -0.012) {
      const g = Math.sin((x + 0.012 * Math.sin(y * 14) + 0.006 * Math.sin(y * 40 + x * 90)) * 260);
      const edge = sst(-0.05, -0.012, d);
      return hit(1, 0.12 + (g > 0.55 ? 0.3 : 0) + 0.35 * edge + 0.15 * sst(1.3, 1.39, x) - 0.12 * Math.exp(-(((x - 1.19) / 0.02) ** 2)), g > 0.55 ? C.grain : mixc(C.wood, C.woodHi, Math.exp(-(((x - 1.19) / 0.025) ** 2))));
    }
    if (d < 0) return hit(1, 0.2 + 0.3 * sst(-0.006, -0.012, d), C.frame);
    return hit(f > -0.006 ? 0.9 : 0.34, f > -0.006 ? 0.5 : 0.08 + 0.12 * sst(1.15, 1.42, x), f > -0.006 ? C.bodyRim : C.body);
  }
  // Right side in perspective, with vents and a wooden knob.
  if (x > 1.4 && x < 1.5) {
    const k = (x - 1.4) / 0.1, top = 0.245 - 0.05 * k, bot = 0.705 - 0.04 * k;
    if (y > top && y < bot) {
      for (let v = 0; v < 3; v++) if (Math.abs(y - (0.355 + v * 0.032) + 0.04 * k) < 0.008 && k > 0.2 && k < 0.72) return hit(1, 0.9, C.vent);
      const kd = ell(x, y, 1.462, 0.545 - 0.04 * 0.62, 0.026, 0.04);
      if (kd < 1) return hit(1, 0.15 + 0.45 * sst(0.2, 1, kd) * sst(1.44, 1.48, x), C.wood);
      return hit(0.5, 0.35 + 0.1 * k + (y > bot - 0.006 || y < top + 0.006 ? 0.3 : 0), C.side);
    }
  }
  // Top in perspective.
  if (y < 0.235 && y > 0.17 && x > 1.13 + (0.235 - y) * 1.6 && x < 1.42 + (0.235 - y) * 1.5 && y > 0.235 - 0.05 * Math.min(1, (x - 1.13) / 0.1)) return hit(0.3, 0.05, C.top);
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
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0), top = new Float32Array(0), moss = new Float32Array(0);

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), vw = w * k, mid = Math.min(Math.max(FOCUS, vw / 2), SW - vw / 2);
    const wind = c.clamp(o.wind, 0, 2), rays = c.clamp(o.rays, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); top = new Float32Array(cols); moss = new Float32Array(cols); }
    for (let x = 0; x < cols; x++) {
      const sx = (cx[x] = mid + (((x + 0.5) / cols) * w - w / 2) * k);
      top[x] = spine(sx);
      moss[x] = sst(0.25, 0.5, sx) * (1 - sst(1.62, 1.8, sx)) * (0.02 + 0.022 * Math.abs(c.noise2(sx * 30, 2)) + 0.012 * c.noise2(sx * 90, 5));
    }
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const X = (sx: number) => (((sx - mid) / k + w / 2) / w) * cols - 0.5, Y = (sy: number) => (1 - (1 - sy) / k) * rows - 0.5;
    // a is how much ink a cell carries, s how deep in shadow it is.
    const put = (i: number, a: number, s: number, col: RGB, d = 0.5) => {
      const m = 0.88 - 0.42 * c.clamp(s);
      lum[i] = c.clamp(paper ? a * (0.6 + 0.4 * s) : a * (0.95 - 0.5 * s));
      r[i] = col[0] * m; g[i] = col[1] * m; b[i] = col[2] * m; depth[i] = d; layer[i] = 0;
    };
    const box = (x0: number, y0: number, x1: number, y1: number, fn: (i: number, sx: number, sy: number) => void) => {
      const a0 = Math.max(0, Math.floor(X(x0))), a1 = Math.min(cols - 1, Math.ceil(X(x1))), b0 = Math.max(0, Math.floor(Y(y0))), b1 = Math.min(rows - 1, Math.ceil(Y(y1)));
      for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) fn(y * cols + x, cx[x], cy[y]);
    };
    const leaf = (bx: number, by: number, ang: number, L: number, col: RGB, a = 1) => {
      const ux = Math.cos(ang), uy = Math.sin(ang);
      box(bx - L, by - L, bx + L, by + L, (i, sx, sy) => {
        const dx = sx - bx, dy = sy - by, u = dx * ux + dy * uy, q = -dx * uy + dy * ux;
        if (u < 0 || u > L) return;
        const half = L * 0.32 * Math.sin((Math.PI * u) / L) ** 0.75;
        if (Math.abs(q) > half) return;
        const vein = Math.abs(q) < half * 0.12 || Math.abs(Math.abs(q) - ((u * 0.6) % (L * 0.22))) < L * 0.012;
        put(i, a, (q > 0 ? 0.42 : 0.12) + (Math.abs(q) > half * 0.8 ? 0.3 : 0) + (vein ? -0.1 : 0), vein ? mixc(col, C.mossHi, 0.4) : col, 0.2);
      });
    };
    const ptr = pointer.inside, px = mid + (((pointer.x + 0.5) / cols) * w - w / 2) * k, py = 1 - (1 - (pointer.y + 0.5) / rows) * k;

    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        if (cabinet(sx, sy, t)) { put(i, HIT.a, HIT.s, HIT.c, 0.4); continue; }
        // The branch: bark with ridges along its length, moss on top, shade under the cabinet.
        const tp = top[x], th = 0.24 - 0.09 * sst(0.4, 1.8, sx);
        if (sy > tp - moss[x] && sy < tp + th) {
          const shadow = Math.exp(-(((sx - 1.3) / 0.16) ** 2)) * sst(0.06, 0, sy - tp) * 0.5;
          if (sy < tp + 0.012 && moss[x] > 0.004) {
            const tuft = c.noise2(sx * 160, sy * 140);
            put(i, 1, 0.15 + (tuft > 0.3 ? -0.1 : 0.25) + shadow, tuft > 0.3 ? C.mossHi : tuft < -0.3 ? C.mossDark : C.moss, 0.6);
            continue;
          }
          const v = (sy - tp) / th, ridge = c.noise2(sx * 14 + v * 2, v * 9) + 0.5 * c.noise2(sx * 50, v * 26);
          const lit = sst(0.5, 0.05, v), dark = ridge < -0.35, mossy = c.noise2(sx * 25, sy * 25) > 0.45 && v < 0.6;
          put(i, 1, (dark ? 0.7 : 0.25) + 0.35 * v - 0.2 * lit + shadow, mossy ? C.moss : dark ? C.barkDark : mixc(C.bark, C.barkHi, lit * (ridge > 0.3 ? 1 : 0.4)), 0.6);
          continue;
        }
        // Sunlit haze: rays from the upper left, shimmering slowly.
        const ang = Math.atan2(sy + 0.4, sx + 0.3), streak = c.noise2(ang * 26, t * 0.08) * 0.7 + c.noise2(ang * 70, t * 0.12) * 0.3;
        const ray = rays * sst(0.15, 0.6, streak) * (1 - sst(0.4, 1.6, Math.hypot(sx + 0.3, sy + 0.4)) * 0.6);
        const haze = c.noise2(sx * 2 - t * 0.02, sy * 3) * 0.5 + 0.5;
        const a = 0.1 + 0.3 * ray + 0.12 * haze * sst(0.3, 1, sy);
        put(i, a, 0, mixc(C.haze, C.ray, sst(0.1, 0.5, ray)), 0.95);
      }
    }

    // Leaves on the branch and the cabinet, swaying; blossoms nod; out-of-focus leaves at the corners.
    LEAVES.forEach(([lx, ly, ang, L], n) => leaf(lx, ly, ang + 0.12 * wind * Math.sin(t * 1.1 + n * 1.7) + (ptr && Math.hypot(px - lx, py - ly) < 0.12 ? 0.25 * Math.sin(t * 9 + n) : 0), L * 1.35, C.leaf[n % 4]));
    for (const [fx0, fy0, fr] of FLOWERS) {
      const fx = fx0 + 0.004 * wind * Math.sin(t * 1.3 + fx0 * 9), fy = fy0;
      box(fx - fr * 1.3, fy - fr * 1.3, fx + fr * 1.3, fy + fr * 1.3, (i, sx, sy) => {
        const dx = sx - fx, dy = sy - fy, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + 0.3 * Math.sin(t * 0.7 + fx0), pr = fr * (0.55 + 0.45 * Math.abs(Math.cos(a * 2.5)));
        if (d < fr * 0.28) return put(i, 1, d < fr * 0.16 ? 0.1 : 0.4, C.heart, 0.15);
        if (d < pr) put(i, d > pr * 0.82 ? 0.9 : 0.45, d > pr * 0.82 ? 0.45 : 0.05 + 0.25 * sst(-fr, fr, dx + dy), d > pr * 0.82 ? C.petalRim : C.petal, 0.15);
      });
    }
    for (const [bx, by, rx, ry, ang] of BOKEH) {
      const sway = 0.01 * wind * Math.sin(t * 0.6 + bx * 7);
      box(bx - rx * 1.3, by - rx * 1.3, bx + rx * 1.3, by + rx * 1.3, (i, sx, sy) => {
        const dx = sx - bx - sway, dy = sy - by, u = dx * Math.cos(ang) + dy * Math.sin(ang), v = -dx * Math.sin(ang) + dy * Math.cos(ang), e = (u / rx) ** 2 + (v / ry) ** 2;
        if (e < 1) put(i, 0.9 * (1 - e * 0.4), 0.05 + 0.3 * sst(0, ry, v), C.bokeh, 0.05);
      });
    }
    // A butterfly looping round the cabinet, wings beating.
    const bt = t * 0.35, bfx = 1.15 + 0.3 * Math.sin(bt) + 0.08 * Math.sin(bt * 3.1), bfy = 0.13 + 0.06 * Math.sin(bt * 2) + 0.03 * Math.cos(bt * 5), flap = 0.35 + 0.65 * Math.abs(Math.sin(t * 9));
    box(bfx - 0.03, bfy - 0.03, bfx + 0.03, bfy + 0.03, (i, sx, sy) => {
      const dx = Math.abs(sx - bfx) / flap, dy = sy - bfy;
      if (dx * flap < 0.003 && Math.abs(dy) < 0.012) return put(i, 1, 0.8, C.wingDark, 0.05);
      const wing = ell(dx, dy, 0.011, -0.006, 0.011, 0.01) < 1 || ell(dx, dy, 0.008, 0.009, 0.008, 0.007) < 1;
      if (wing) put(i, 1, dx > 0.017 ? 0.75 : 0.15, dx > 0.017 ? C.wingDark : C.wing, 0.05);
    });
    // Dust motes drifting in the light, drawn towards the pointer.
    for (let p = 0; p < 46; p++) {
      let mx = ((c.hash(p, 1) * 2.2 + t * 0.008 * (0.5 + c.hash(p, 3))) % 2.2) - 0.2, my = c.hash(p, 2) * 0.9 + 0.02 * Math.sin(t * 0.5 + p);
      if (ptr) { const d = Math.hypot(px - mx, py - my); if (d < 0.25) { mx += (px - mx) * 0.25 * (1 - d / 0.25); my += (py - my) * 0.25 * (1 - d / 0.25); } }
      const gx = Math.round(X(mx)), gy = Math.round(Y(my));
      if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) continue;
      const i = gy * cols + gx;
      if (depth[i] > 0.9) put(i, 0.5 + 0.4 * Math.sin(t * 2 + p * 1.3), 0.1, C.mote, 0.9);
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.7 * v; alpha[i] = 1 - 0.75 * v; } }
  };
}

export default function BloomBranch(props: BloomBranchProps) {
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
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A small white cabinet with a wooden door sits on a mossy, flowering branch in warm sunlight, drawn in coloured text characters"} />
    </div>
  );
}
