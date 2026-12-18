"use client";
// AsciiUI · Neon coupe · https://asciiui.site/animations/neon-coupe
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "neon-coupe",
  name: "Neon coupe",
  job: "Hero backgrounds",
  use: "A silver sports coupe on a wet floor ringed by lime light",
  description: "A dark automotive scene in fine, colourful glyphs. A silver sports coupe with a rear wing, lime brake callipers and a red tail light sits low on a wet black floor, its wheels turning. Lime light trails sweep round it on the floor, shafts of lime light slant down the sides, smoke rolls in from both edges and the floor mirrors the car in ripples. The trails speed up as your pointer moves towards the front. The top middle stays calm for your headline.",
  tags: ["car", "automotive", "sports car", "performance", "studio", "dark", "neon", "lime", "colourful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type NeonCoupeProps = PieceProps & {
  /** How bright the light trails on the floor are, 0 to 2. */
  trails?: number;
  /** How thick the smoke is, 0 to 2. */
  smoke?: number;
  /** The dark behind the glyphs. Pass transparent to draw on your own page instead. */
  shadeColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { trails: 1, smoke: 1, shadeColor: "#070807" };

type Live = NeonCoupeProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

const SW = 16 / 9, LIFT = 0.07, FLOOR = 0.925, RW = [0.5, 1.3] as const, WY = 0.835, WRAD = 0.098;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  lime: hex("#C6F02A"), limeHi: hex("#F0FFB0"), body: hex("#9EA4AA"), bodyHi: hex("#F2F6FA"), bodyLo: hex("#4A4E54"), black: hex("#2A2D31"),
  glass: hex("#38404A"), glassHi: hex("#8C98A8"), tyre: hex("#3A3C3E"), rim: hex("#6E7276"), red: hex("#FF2A2A"), smoke: hex("#7A8A80"), floor: hex("#1A1E1C"), lamp: hex("#EFFFD0"),
};
/** The coupe's roof and bonnet line, rear to front: x, y. Smoothed with Catmull-Rom. */
const TOP = [[0.18, 0.7], [0.24, 0.665], [0.38, 0.645], [0.5, 0.62], [0.62, 0.555], [0.78, 0.528], [0.92, 0.548], [1.06, 0.625], [1.2, 0.668], [1.42, 0.694], [1.58, 0.722], [1.64, 0.76]] as const;
const topAt = (x: number) => {
  if (x <= TOP[0][0]) return TOP[0][1];
  for (let n = 0; n < TOP.length - 1; n++) if (x <= TOP[n + 1][0]) {
    const p0 = TOP[Math.max(0, n - 1)][1], p1 = TOP[n][1], p2 = TOP[n + 1][1], p3 = TOP[Math.min(TOP.length - 1, n + 2)][1], u = (x - TOP[n][0]) / (TOP[n + 1][0] - TOP[n][0]);
    return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);
  }
  return TOP[TOP.length - 1][1];
};
/** The glasshouse: where the windows start and end, and where the side glass meets the body. */
const belt = (x: number) => 0.645 - 0.03 * sst(0.55, 1.05, x) + 0.03 * sst(0.9, 1.1, x);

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

type Hit = [number, RGB];

function createField() {
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0), roll = 0, run = 0, pace = 1;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, dt, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), trails = c.clamp(o.trails, 0, 2), smoke = c.clamp(o.smoke, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); }
    for (let x = 0; x < cols; x++) cx[x] = SW / 2 + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const put = (i: number, v: number, col: RGB, d = 0.5) => {
      lum[i] = c.clamp(paper ? 1 - v : v);
      // On a light page the silver and lime would vanish into white: darken them to ink.
      const m = paper ? 0.42 : 1;
      r[i] = col[0] * m; g[i] = col[1] * m; b[i] = col[2] * m; depth[i] = d; layer[i] = 0;
    };

    // The trails run faster as the pointer moves towards the front of the car.
    const px = SW / 2 + (((pointer.x + 0.5) / cols) * w - w / 2) * k;
    pace += ((pointer.inside ? 0.6 + 1.4 * c.clamp(px / SW) : 1) - pace) * Math.min(1, dt * 2);
    run += dt * pace; roll += dt * 3 * pace;
    const pulse = trails * (0.85 + 0.15 * Math.sin(t * 2));

    const car = (sx: number, sy: number): Hit | null => {
      // Wheels: tyre, multi-spoke rim turning, lime calliper behind the spokes.
      for (const wx of RW) {
        const dx = sx - wx, dy = sy - WY, d = Math.hypot(dx, dy);
        if (d < WRAD) {
          const a = Math.atan2(dy, dx);
          if (d > WRAD * 0.74) return [0.22 + 0.2 * Math.max(0, -Math.sin(a)) + (d > WRAD * 0.96 ? 0.1 : 0), C.tyre];
          if (d < WRAD * 0.12) return [0.75, C.bodyHi];
          const sp = Math.sin((a - roll) * 10);
          if (sp > 0.55 || d > WRAD * 0.68) return [0.32 + 0.3 * Math.max(0, -Math.sin(a)), C.rim];
          if (d < WRAD * 0.62 && d > WRAD * 0.3 && Math.cos(a - 0.4) > 0.55) return [0.9 * pulse + 0.1, C.lime];
          return [0.08, C.black];
        }
      }
      const top = topAt(sx), bottom = 0.87 - 0.02 * sst(1.5, 1.64, sx) - 0.025 * sst(0.3, 0.18, sx);
      // The rear wing on its stands.
      if (sx > 0.16 && sx < 0.33 && Math.abs(sy - (0.585 - (sx - 0.16) * 0.06)) < 0.011) return [sy < 0.58 - (sx - 0.16) * 0.06 ? 0.7 : 0.35, sy < 0.58 - (sx - 0.16) * 0.06 ? C.bodyHi : C.black];
      if ((Math.abs(sx - 0.22) < 0.006 || Math.abs(sx - 0.29) < 0.006) && sy > 0.59 && sy < top + 0.01) return [0.3, C.black];
      if (sx < 0.17 || sx > 1.65 || sy < top || sy > bottom) return null;
      // Arches round the wheels.
      for (const wx of RW) if (Math.hypot(sx - wx, sy - WY) < WRAD + 0.014) return Math.hypot(sx - wx, sy - WY) > WRAD + 0.008 ? [0.3, C.bodyLo] : [0.05, C.black];
      const dTop = sy - top;
      // Windows: dark glass with a sweep of reflection, split by a pillar.
      if (sx > 0.5 && sx < 1.08 && sy < belt(sx) && dTop > 0.012) {
        if (Math.abs(sx - 0.86) < 0.008) return [0.25, C.black];
        const refl = Math.exp(-(((sx * 0.6 + sy - 1.05 - ((t * 0.05) % 0.6) + 0.3) / 0.025) ** 2));
        return [0.26 + 0.5 * refl, mixc(C.glass, C.glassHi, refl)];
      }
      // Tail light, headlight, the side intake and the mirror.
      if (sx < 0.215 && Math.abs(sy - 0.705) < 0.009) return [1, C.red];
      if (sx > 1.56 && Math.abs(sy - (0.75 + (sx - 1.56) * 0.3)) < 0.008) return [1, C.lamp];
      if (sx > 0.62 && sx < 0.71 && sy > 0.69 && sy < 0.75 && sy - 0.69 > (sx - 0.62) * 0.2) return [0.08, C.black];
      if (Math.hypot((sx - 1.06) / 1.8, sy - 0.65) < 0.016) return [0.5, C.bodyHi];
      if (Math.abs(sx - 1.08) < 0.003 && sy > 0.66 && sy < 0.82) return [0.25, C.bodyLo];
      if (Math.abs(sy - 0.735) < 0.002 && sx > 0.72 && sx < 1.04) return [0.5, C.bodyLo];
      // The silver body: a bright shoulder line, a lime reflection along the sill, darker towards the bottom.
      const shoulder = Math.exp(-(((dTop - 0.03) / 0.008) ** 2)), sill = Math.exp(-(((sy - bottom + 0.025) / 0.008) ** 2)) * pulse;
      const base = 0.44 + 0.25 * sst(0.1, 0, dTop) - 0.18 * sst(0.75, 0.86, sy) + 0.03 * Math.sin(sx * 60);
      if (sill > 0.35) return [0.45 + 0.4 * sill, mixc(C.body, C.lime, sill)];
      return [base + 0.45 * shoulder, mixc(mixc(C.bodyLo, C.body, base * 1.6), C.bodyHi, shoulder)];
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        if (sy > 0.53 - LIFT && sy < FLOOR - LIFT) {
          const h = car(sx, sy + LIFT);
          if (h) { put(i, h[0], h[1], 0.3); continue; }
        }
        // Light trails: ellipses on the floor with dashes of light running round them.
        const fy = (sy - 0.93 + LIFT) / 0.075, fx = (sx - 0.9) / 1.05, rr = Math.hypot(fx, fy), ang = Math.atan2(fy, fx);
        const ring = Math.max(Math.exp(-(((rr - 1) / 0.03) ** 2)), 0.7 * Math.exp(-(((rr - 1.35) / 0.03) ** 2)));
        const dash = 0.35 + 0.65 * Math.max(0, Math.sin(ang * 3 - run * 2.4)) ** 3;
        if (sy > 0.82 - LIFT && ring * pulse > 0.2) { put(i, Math.min(1, ring * dash * pulse), mixc(C.lime, C.limeHi, dash > 0.8 ? 0.6 : 0), 0.6); continue; }
        if (sy > FLOOR - LIFT) {
          // The wet floor mirrors the car, broken into ripples.
          const ry = 2 * FLOOR - LIFT - sy + 0.003 * Math.sin(sy * 240 + t * 3), rx = sx + 0.004 * Math.sin(sy * 120 - t * 2);
          const m = ry > 0.53 ? car(rx, ry) : null, fade = sst(FLOOR - LIFT + 0.12, FLOOR - LIFT, sy);
          if (m) { put(i, m[0] * 0.5 * fade, m[1], 0.7); continue; }
          put(i, 0.05 + 0.05 * Math.max(0, Math.sin(sx * 30 + sy * 400)) + 0.04 * c.noise2(sx * 20, sy * 60), C.floor, 0.8);
          continue;
        }
        // Slanted shafts of lime light down both sides, smoke rolling in from the edges, the dark between.
        const ul = sx - 0.5 + sy * 0.5, ur = sx - 1.3 - sy * 0.5;
        const shaftL = Math.exp(-((ul / 0.012) ** 2)) * sst(0.85, 0.05, sy), shaftR = Math.exp(-((ur / 0.012) ** 2)) * sst(0.95, 0.1, sy);
        const glowL = Math.exp(-((ul / 0.06) ** 2)) * 0.05 * (ul < 0 ? 1.5 : 0.5), glowR = Math.exp(-((ur / 0.06) ** 2)) * 0.05 * (ur > 0 ? 1.5 : 0.5);
        const edge = Math.max(sst(0.5, 0.05, sx), sst(1.28, 1.75, sx)) * sst(0.4, 0.8, sy);
        const fog = smoke * edge * Math.max(0, c.noise2(sx * 3 + t * 0.08 * (sx < 0.9 ? 1 : -1), sy * 4 - t * 0.04) * 0.6 + c.noise2(sx * 9, sy * 9 + t * 0.1) * 0.3 + 0.35);
        const shaft = Math.max(shaftL, shaftR) * pulse;
        if (shaft > 0.25) { put(i, 0.3 + 0.5 * shaft, C.lime, 0.9); continue; }
        put(i, 0.03 + 0.25 * fog + (glowL + glowR) * pulse, fog > 0.15 ? C.smoke : C.lime, 0.95);
      }
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.65 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function NeonCoupe(props: NeonCoupeProps) {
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
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A silver sports coupe with a rear wing and lime brake callipers sits on a wet black floor ringed by lime light trails, with smoke at the edges, drawn in coloured text characters"} />
    </div>
  );
}
