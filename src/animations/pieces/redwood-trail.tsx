"use client";
// AsciiUI · Redwood trail · https://asciiui.site/animations/redwood-trail
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "redwood-trail",
  name: "Redwood trail",
  job: "Hero backgrounds",
  use: "A hiker walks a sunlit trail between giant redwoods",
  description: "A forest of giant redwoods in fine, colourful glyphs. Shafts of morning light fall through the haze, a hiker with a backpack walks slowly up the trail between ferns, dust glitters in the beams, the ferns stir and the light follows your pointer. The left side stays calm for your headline.",
  tags: ["forest", "trees", "trail", "hiker", "sunlight", "rays", "nature", "outdoors", "dark", "colourful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type RedwoodTrailProps = PieceProps & {
  /** How strong the shafts of light are, 0 to 2. */
  rays?: number;
  /** How thick the haze is between the trees, 0 to 2. */
  mist?: number;
  /** The shade behind the glyphs. Pass transparent to draw on your own page instead. */
  shadeColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { rays: 1, mist: 1, shadeColor: "#0E120B" };

type Live = RedwoodTrailProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const ell = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;

// The scene is drawn in a 16:9 frame (height 1). The trail vanishes at (VX, VY); the light comes from the upper middle.
const SW = 16 / 9, VX = 0.97, VY = 0.62, LX = 0.62, LY = -0.25;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  glow: hex("#F6E2B0"), haze: hex("#C9C08A"), far: hex("#7F8C5E"), farTrunk: hex("#9A8A6A"), bark: hex("#7A3E22"), barkLit: hex("#E08A48"), barkDark: hex("#2E160C"),
  pine: hex("#3E6A2A"), pineLit: hex("#A8B848"), fern: hex("#4E8A2A"), fernLit: hex("#B6C450"), fernDark: hex("#1E3A14"),
  path: hex("#8A5A36"), pathLit: hex("#E2A464"), rock: hex("#4E4A3E"), rockLit: hex("#9AA06A"), ray: hex("#FFD890"), mote: hex("#FFE6A8"),
  pack: hex("#4E5A3A"), coat: hex("#5E6248"), skin: hex("#8E6A4C"), pants: hex("#5A5444"), boot: hex("#2E261E"),
};
const HIT = { v: 0, c: C.bark as RGB };
const hit = (v: number, c: RGB) => { HIT.v = v; HIT.c = c; return true; };

/** Trunks: centre x at the ground, half width, ground y, lean, and how near (1 near, 0 far). */
const TRUNKS = [[0.12, 0.17, 1.1, 0.02, 1], [1.58, 0.2, 1.1, -0.03, 1], [1.33, 0.085, 0.86, -0.01, 0.8], [0.5, 0.06, 0.8, 0.01, 0.7], [1.17, 0.04, 0.74, -0.005, 0.55], [0.72, 0.035, 0.72, 0.004, 0.5], [0.82, 0.022, 0.68, 0, 0.35], [1.07, 0.02, 0.67, 0, 0.3], [0.9, 0.012, 0.65, 0, 0.15], [1.0, 0.01, 0.645, 0, 0.1], [0.38, 0.05, 0.82, 0.01, 0.75], [1.75, 0.08, 1.0, -0.01, 0.9]] as const;

/** The hiker, seen from behind, walking: legs and arms swing, the body bobs. */
function hiker(x: number, y: number, t: number): boolean {
  // Walking on the spot as the camera drifts with them: the stride and the bob carry the motion.
  const hx = 0.968 + 0.003 * Math.sin(t * 0.4), hy = 0.8, sc = 1.25;
  const u = (x - hx) / sc, v = (y - hy) / sc, step = Math.sin(t * 3.2), bob = Math.abs(step) * 0.003;
  if (Math.abs(u) > 0.04 || v < -0.13 || v > 0.012) return false;
  const vv = v + bob;
  if (ell(u, vv, 0, -0.118, 0.0095, 0.012) < 1) return hit(0.3, C.skin);
  if (ell(u, vv, 0, -0.085, 0.02, 0.028) < 1) return hit(0.16 + 0.22 * sst(0.012, -0.012, u), u < -0.004 ? C.pack : mixc(C.pack, C.rockLit, 0.3));
  if (vv > -0.105 && vv < -0.05 && Math.abs(u) < 0.017) return hit(0.16, C.coat);
  for (const side of [-1, 1]) {
    const sw = side * step * 0.008;
    if (Math.abs(u - side * 0.017 - sw * (vv + 0.1) * 10) < 0.004 && vv > -0.1 && vv < -0.06) return hit(0.14, C.coat);
    const lx = side * 0.007 + sw * ((vv + 0.05) / 0.05);
    if (vv > -0.05 && vv < -0.004 && Math.abs(u - lx) < 0.0055) return hit(0.13, C.pants);
    if (vv >= -0.004 && vv < 0.003 && Math.abs(u - lx) < 0.006) return hit(0.08, C.boot);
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
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0);

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), vw = w * k, mid = Math.min(Math.max(VX, vw / 2), SW - vw / 2);
    const rays = c.clamp(o.rays, 0, 2), mist = c.clamp(o.mist, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); }
    for (let x = 0; x < cols; x++) cx[x] = mid + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const X = (sx: number) => (((sx - mid) / k + w / 2) / w) * cols - 0.5, Y = (sy: number) => (1 - (1 - sy) / k) * rows - 0.5;
    const put = (i: number, v: number, col: RGB, d = 0.5) => { lum[i] = c.clamp(paper ? 1 - v : v); r[i] = col[0]; g[i] = col[1]; b[i] = col[2]; depth[i] = d; layer[i] = 0; };
    const add = (i: number, v: number, col: RGB, f: number) => { const k2 = c.clamp(f); lum[i] = c.clamp(lum[i] + (paper ? -v : v) * k2); r[i] += (col[0] - r[i]) * k2; g[i] += (col[1] - g[i]) * k2; b[i] += (col[2] - b[i]) * k2; };
    const ptr = pointer.inside, px = mid + (((pointer.x + 0.5) / cols) * w - w / 2) * k;
    // The beams: angles from the light, with the pointer nudging the brightest one.
    const beam = (sx: number, sy: number) => {
      const a = Math.atan2(sx - LX, sy - LY), shift = ptr ? (px - LX) * 0.08 : 0;
      return rays * (sst(0.25, 0.75, c.noise2(a * 9 + t * 0.03, 1.5) * 0.6 + c.noise2(a * 23 - t * 0.05, 3) * 0.4) * 0.8 + 0.6 * Math.exp(-(((a + 0.35 - shift) / 0.05) ** 2))) * sst(-0.1, 0.5, sy) * (1 - sst(0.7, 1, sy) * 0.6);
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        if (hiker(sx, sy, t)) { put(i, HIT.v, HIT.c, 0.3); continue; }
        const ray = beam(sx, sy);
        // Trunks, nearest first: deep furrowed bark lit gold on the side facing the light, fading into haze with distance.
        let drawn = false;
        for (const [tx0, hw, gy, lean, near] of TRUNKS) {
          const tx = tx0 + lean * (gy - sy) * 3, flare = 1 + 0.6 * sst(gy - 0.12 * near, gy, sy), half = hw * flare;
          if (Math.abs(sx - tx) > half || sy > gy) continue;
          const u = (sx - tx) / half, facing = tx < LX ? u : -u;
          const furrow = Math.sin(u * 9 + c.noise2(sx * 30, sy * 4) * 2.5), lit = sst(0.1, 0.95, facing) * (0.55 + 0.45 * ray);
          const haze = (1 - near) * (0.7 + 0.3 * mist);
          let v = 0.2 + 0.18 * (furrow > 0.3 ? 1 : 0) + 0.55 * lit - 0.12 * sst(0.6, 1, Math.abs(u));
          let col = mixc(furrow < -0.5 ? C.barkDark : C.bark, C.barkLit, lit);
          v = v * (1 - haze) + (0.4 + 0.2 * sst(0.7, 0.3, sy)) * haze; col = mixc(col, near < 0.4 ? C.farTrunk : C.haze, haze);
          put(i, v, col, 0.5 + (1 - near) * 0.4); drawn = true; break;
        }
        if (drawn) continue;
        // The ground: a trail narrowing to the vanishing point, sun-dappled, with ferns and young pines either side.
        if (sy > VY + 0.01) {
          const d = (sy - VY) / (1 - VY), pw = 0.008 + d * 0.06 + d * d * 0.2, wiggle = 0.03 * Math.sin(d * 5) * d, onPath = Math.abs(sx - VX - wiggle) < pw;
          const dapple = c.noise2(sx * 12 / (d + 0.1), sy * 30 / (d + 0.1)) > 0.2 ? 1 : 0;
          if (onPath) { const pool = Math.exp(-Math.hypot((sx - 0.968) * 1.4, (sy - 0.81) * 5) * 7), lit = Math.min(1, (0.35 + 0.65 * dapple) * (0.55 + 0.45 * ray) + pool); put(i, 0.3 + 0.45 * lit + 0.08 * c.noise2(sx * 200, sy * 200), mixc(C.path, C.pathLit, lit), 0.6); continue; }
          const fernH = c.noise2(sx * 14, 2) * 0.5 + 0.5, f = c.noise2(sx * 60 / (d + 0.3), sy * 40 / (d + 0.3) + Math.sin(t * 0.8 + sx * 5) * 0.4);
          const lit = (0.5 + 0.5 * dapple) * (0.4 + 0.6 * ray) * sst(0.2, 0.8, 1 - d * 0.6);
          put(i, 0.18 + 0.3 * (f > 0 ? 1 : 0.3) * (0.5 + fernH * 0.5) + 0.35 * lit * (f > 0 ? 1 : 0), f > 0.35 ? mixc(C.fern, C.fernLit, lit) : f > -0.2 ? C.fern : C.fernDark, 0.6);
          continue;
        }
        // Far forest in the glow: pale trunks and pines dissolving into the light.
        const fog = 0.55 + 0.45 * sst(0.2, 0.62, sy), farTree = c.noise2(sx * 40, 1) > 0.3 && sy > 0.1;
        const pine = Math.abs(((sx * 7) % 0.3) - 0.15) * 2 < (sy - 0.35 - 0.05 * c.noise2(sx * 7, 9)) * 0.8 && sy > 0.35;
        let v = 0.42 + 0.25 * sst(0.7, 0, Math.hypot(sx - LX, (sy - 0.25) * 1.3)) + 0.35 * ray;
        let col = mixc(C.haze, C.glow, sst(0.6, 0.1, Math.hypot(sx - LX, sy - 0.2)));
        if (pine) { v = v * 0.75; col = mixc(C.far, C.pineLit, 0.2 + 0.4 * ray); } else if (farTree) { v *= 0.85; col = mixc(C.farTrunk, col, 0.5); }
        put(i, v * fog + 0.1 * mist * c.noise2(sx * 3 - t * 0.04, sy * 5), mixc(col, C.ray, ray * 0.4), 0.9);
      }
    }
    // Beams over everything but the nearest trunks, and dust glittering in them.
    for (let i = 0, n = cols * rows; i < n; i++) {
      if (depth[i] < 0.52) continue;
      const sx = cx[i % cols], sy = cy[(i / cols) | 0], ray = beam(sx, sy);
      if (ray > 0.12) add(i, 0.45 * ray, C.ray, ray * 0.6);
    }
    for (let p = 0; p < 90; p++) {
      const mx = LX - 0.5 + c.hash(p, 1) * 1.0 + 0.02 * Math.sin(t * 0.3 + p), my = ((c.hash(p, 2) + t * 0.004 * (0.5 + c.hash(p, 3))) % 1) * 0.85;
      const gx = Math.round(X(mx)), gy = Math.round(Y(my));
      if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) continue;
      const ray = beam(mx, my);
      if (ray > 0.3) put(gy * cols + gx, 0.6 + 0.4 * Math.sin(t * 3 + p), C.mote, 0.8);
    }
    // Foreground: big fern fronds and a mossy boulder at the corners, stirring.
    const frond = (bx: number, by: number, ang: number, L: number, n: number) => {
      const sway = 0.06 * Math.sin(t * 0.9 + n * 1.3) + (ptr && Math.abs(px - bx) < 0.2 ? 0.08 * Math.sin(t * 6 + n) : 0);
      for (let q = 0; q < 26; q++) {
        const s = q / 25, a = ang + sway * s - 0.5 * s * s * Math.sign(Math.cos(ang)), qx = bx + Math.cos(a) * L * s, qy = by + Math.sin(a) * L * s + 0.12 * L * s * s;
        const leafL = L * 0.16 * Math.sin(Math.PI * Math.min(1, s * 1.1 + 0.05));
        for (const side of [-1, 1]) for (let e = 0; e <= 4; e++) {
          const lx = qx + Math.cos(a + side * 1.2) * leafL * e / 4, ly = qy + Math.sin(a + side * 1.2) * leafL * e / 4 + 0.006 * e;
          const gx = Math.round(X(lx)), gy = Math.round(Y(ly));
          if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) continue;
          put(gy * cols + gx, 0.45 + 0.25 * (e < 2 ? 1 : 0) + 0.2 * s, mixc(C.fern, C.fernLit, 0.3 + 0.4 * (1 - s)), 0.1);
        }
      }
    };
    [[0.02, 1.02, -0.7, 0.32], [0.18, 1.04, -1.2, 0.3], [0.32, 1.02, -0.4, 0.26], [1.5, 1.02, -2.5, 0.3], [1.7, 1.03, -2.0, 0.3], [1.3, 1.04, -2.8, 0.24], [0.6, 1.04, -0.9, 0.18], [1.2, 1.05, -2.2, 0.18]].forEach(([bx, by, a, L], n) => frond(bx, by, a, L, n));
    const rx0 = 1.32, ry0 = 0.86;
    for (let y = Math.max(0, Math.floor(Y(ry0 - 0.07))); y <= Math.min(rows - 1, Math.ceil(Y(ry0 + 0.06))); y++) for (let x = Math.max(0, Math.floor(X(rx0 - 0.12))); x <= Math.min(cols - 1, Math.ceil(X(rx0 + 0.12))); x++) {
      const sx = cx[x], sy = cy[y], e = ell(sx, sy, rx0, ry0, 0.11, 0.06) * (1 + 0.1 * c.noise2(sx * 20, sy * 20));
      if (e < 1 && depth[y * cols + x] > 0.2) { const lit = sst(0, -0.8, (sy - ry0) / 0.06); put(y * cols + x, 0.25 + 0.35 * lit, mixc(C.rock, C.rockLit, lit), 0.25); }
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.7 * v; } }
  };
}

export default function RedwoodTrail(props: RedwoodTrailProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.shadeColor }}>
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A hiker walks a sunlit trail between giant redwoods, with shafts of light and ferns, drawn in coloured text characters"} />
    </div>
  );
}
