"use client";
// AsciiUI · Desert highway · https://asciiui.site/animations/desert-highway
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "desert-highway",
  name: "Desert highway",
  job: "Hero backgrounds",
  use: "A road to the horizon, from noon to night",
  description: "A straight road runs through the dunes to a low sun, its centre line rushing towards you and heat shimmering on the horizon. Time of day runs from noon through dusk to a starry night, and can follow the page's scroll. For journeys, onboarding and roadmaps.",
  tags: ["landscape", "desert", "road", "journey", "sunset", "perspective", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3,
  loopSeconds: 12,
  fps: 60,
  layers: ["Ground", "Sky", "Road and lights"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type DesertHighwayProps = PieceProps & {
  /** 0 noon, 0.5 dusk, 1 night with stars. */
  timeOfDay?: number;
  /** Let the page's scroll set the time of day instead: noon at the top, night as the stage leaves the screen. */
  followScroll?: boolean;
  /** A car ahead, its tail lights pulling away towards the horizon once a loop. */
  tailLights?: boolean;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { timeOfDay: 0.5, followScroll: false, tailLights: true };

type Live = DesertHighwayProps & typeof defaults;
type RGB = readonly [number, number, number];

const TAU = Math.PI * 2, LOOP = 12, H = 0.5, SUN_X = 0.62;
/** Under the default look: sand and sky in Round dots (density for depth), the road's lines and lights in Classic. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots", "classic"];
// Noon, dusk, night: sky high, sky low, sun, sand in light, sand in shadow, road.
const KEYS: readonly (readonly RGB[])[] = [
  [[96, 156, 214], [214, 232, 244], [255, 248, 222], [236, 196, 140], [168, 120, 78], [58, 54, 52]],
  [[58, 40, 108], [240, 138, 75], [255, 176, 96], [226, 150, 98], [106, 66, 52], [42, 34, 38]],
  [[5, 7, 15], [23, 25, 58], [200, 210, 255], [62, 66, 98], [26, 28, 46], [20, 20, 30]],
];
const RED: RGB = [255, 50, 40], LINE: RGB = [240, 226, 190];

const pick = (tod: number, k: number, out: number[]) => {
  const s = tod < 0.5 ? 0 : 1, f = tod < 0.5 ? tod / 0.5 : (tod - 0.5) / 0.5, a = KEYS[s][k], b = KEYS[s + 1][k];
  out[0] = a[0] + (b[0] - a[0]) * f; out[1] = a[1] + (b[1] - a[1]) * f; out[2] = a[2] + (b[2] - a[2]) * f;
  return out;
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

function createField() {
  let key = "", dune = new Float32Array(0), slope = new Float32Array(0), star = new Float32Array(0), grain = new Float32Array(0), veil = new Float32Array(0), vx = 0.5;
  const hi = [0, 0, 0], lo = [0, 0, 0], sun = [0, 0, 0], lit = [0, 0, 0], dark = [0, 0, 0], road = [0, 0, 0];

  return (c: FieldContext, o: Live) => {
    const { cols, rows, t, aspect, lum, r, g, b, alpha, layer, depth, pointer, scrollProgress } = c;
    const k = `${cols}x${rows}|${c.seed}|${JSON.stringify(o.safeArea ?? null)}`;
    if (k !== key) {
      key = k;
      // Static: two dune lines (far and near) per column with their slopes, the sand's grain, and the stars.
      dune = new Float32Array(2 * cols); slope = new Float32Array(2 * cols); star = new Float32Array(cols * rows); grain = new Float32Array(cols * rows); veil = new Float32Array(cols * rows);
      for (let q = 0; q < 2; q++) for (let x = 0; x < cols; x++) {
        const nx = (x + 0.5) / cols, side = Math.abs(nx - 0.5);
        const n = 0.5 + 0.5 * c.fbm(nx * (q ? 3.2 : 11) + q * 4.1, q * 2.3, 0.3, 4);
        dune[q * cols + x] = q ? H - 0.01 - (0.04 + 0.16 * n) * c.smoothstep(0.1, 0.48, side) : H - 0.006 - 0.05 * n;
      }
      for (let q = 0; q < 2; q++) for (let x = 0; x < cols; x++) {
        const span = Math.max(1, Math.round(cols / 50)), a = dune[q * cols + Math.max(0, x - span)], b2 = dune[q * cols + Math.min(cols - 1, x + span)];
        slope[q * cols + x] = ((a - b2) * cols) / (2 * span); // above 0: the ridge rises to the right, so its face looks left
      }
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) grain[i] = 0.12 * c.fbm(((x + 0.5) / cols) * 7, ((y + 0.5) / rows) * 9, 1.7, 2);
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++)
        star[i] = y < rows * 0.42 && c.hash(x, y, c.seed + 21) < Math.min(0.012, 120 / (cols * rows)) ? 0.2 + 0.3 * c.hash(y, x, 22) : 0;
      veilOf(o.safeArea, cols, rows, veil);
    }

    const tod = c.clamp(o.followScroll ? scrollProgress : o.timeOfDay), w = (TAU * t) / LOOP;
    pick(tod, 0, hi); pick(tod, 1, lo); pick(tod, 2, sun); pick(tod, 3, lit); pick(tod, 4, dark); pick(tod, 5, road);
    const night = c.smoothstep(0.6, 0.95, tod), shimmer = 1 - c.smoothstep(0.2, 0.75, tod);
    // The sun sinks from high at noon to the horizon at dusk, and is gone by night (its glow lingers low down).
    const sunY = H - 0.02 - 0.34 * (1 - c.smoothstep(0, 0.55, tod)), sunUp = 1 - c.smoothstep(0.55, 0.7, tod), wide = aspect * (cols / rows);
    // The pointer steers a little; with no pointer the road sways slowly, once a loop.
    vx = pointer.inside ? vx + (0.5 + (pointer.x / cols - 0.5) * 0.08 - vx) * (1 - Math.exp(-4 * Math.min(0.05, c.dt || 0))) : 0.5 + 0.015 * Math.sin(w);
    const carZ = 0.55 * (1 - ((t / LOOP) % 1)) + 0.04, carFade = c.smoothstep(0.04, 0.12, carZ) * c.smoothstep(0.59, 0.5, carZ);

    for (let y = 0, i = 0; y < rows; y++) {
      const ny = (y + 0.5) / rows;
      // Heat shimmer: rows near the horizon slide sideways by a small sine.
      const near = Math.exp(-(((ny - H) / 0.035) ** 2)), shift = shimmer * near * 0.006 * Math.sin(y * 3.1 + w * 8);
      for (let x = 0; x < cols; x++, i++) {
        const nx = (x + 0.5) / cols + shift, xc = Math.min(cols - 1, Math.max(0, Math.round(nx * cols - 0.5)));
        const far = dune[xc], nearD = dune[cols + xc];
        if (ny < Math.min(far, nearD, H)) {
          // Sky: a gradient to the horizon, the sun and its glow, stars at night.
          const k2 = c.clamp(ny / H), dsx = (nx - SUN_X) * wide, ds = Math.hypot(dsx, ny - sunY);
          const glow = Math.exp(-ds / 0.12) * (0.4 + 0.6 * sunUp) + Math.exp(-Math.abs(ny - H) / 0.05) * 0.3 * (1 - night);
          let l = 0.08 + 0.14 * k2 * k2 + glow * 0.35, cr = hi[0] + (lo[0] - hi[0]) * k2 * k2, cg = hi[1] + (lo[1] - hi[1]) * k2 * k2, cb = hi[2] + (lo[2] - hi[2]) * k2 * k2;
          if (ds < 0.055 && sunUp > 0.02) { l = 0.95 * sunUp + l * (1 - sunUp); cr = sun[0]; cg = sun[1]; cb = sun[2]; }
          else if (glow > 0.05) { const m = c.clamp(glow * 0.8); cr += (sun[0] - cr) * m; cg += (sun[1] - cg) * m; cb += (sun[2] - cb) * m; }
          if (night > 0 && star[i] * night > l * 0.9) { l = star[i] * night + 0.06 * Math.sin(w * 3 + x); cr = 220; cg = 226; cb = 255; }
          lum[i] = c.clamp(l); r[i] = cr; g[i] = cg; b[i] = cb; layer[i] = 1; depth[i] = 1;
          continue;
        }
        const z = Math.max(0.001, (ny - H) / (1 - H)), half = 0.01 + 0.4 * z, dx = nx - (vx + (0.5 - vx) * z);
        if (ny > H && Math.abs(dx) < half) {
          // The road: dark asphalt, edge lines, and dashes that rush towards the viewer (8 per loop).
          const edge = Math.abs(Math.abs(dx) - half * 0.94) < 0.004 + 0.01 * z;
          const dash = Math.abs(dx) < 0.003 + 0.012 * z && ((0.6 / z + (8 * t) / LOOP) % 1) < 0.45;
          let l = 0.22 + 0.18 * z, cr = road[0], cg = road[1], cb = road[2], lay = 0;
          if (edge || dash) { l = 0.55 + 0.3 * z; cr = LINE[0]; cg = LINE[1]; cb = LINE[2]; lay = 2; }
          if (o.tailLights && carFade > 0) {
            const cz = carZ, cy = H + cz * (1 - H) - 0.01, ccx = vx + (0.5 - vx) * cz + (0.01 + 0.4 * cz) * 0.45;
            const sep = (0.01 + 0.4 * cz) * 0.14, rr = 0.004 + 0.012 * cz;
            const d1 = Math.hypot((nx - ccx + sep) * wide, ny - cy), d2 = Math.hypot((nx - ccx - sep) * wide, ny - cy);
            const tl = Math.max(Math.exp(-Math.min(d1, d2) / rr), 0) * carFade * (0.5 + 0.5 * c.smoothstep(0.2, 0.6, tod));
            if (tl > 0.12) { l = Math.max(l, c.clamp(tl)); cr = RED[0]; cg = RED[1]; cb = RED[2]; lay = 2; }
          }
          lum[i] = l; r[i] = cr; g[i] = cg; b[i] = cb; layer[i] = lay; depth[i] = 0.5 * (1 - z);
          continue;
        }
        // Sand: dunes lit on the faces that turn to the sun (on the right), denser towards the viewer.
        // The slope's light fades within a little of the crest, into sand that only gets denser towards you.
        const q = ny >= nearD ? 1 : 0, crest = ny - (q ? nearD : far), s = slope[q * cols + xc] * (q ? 1 : 0.5);
        const face = 0.5 + (c.clamp(0.5 - s * 0.9) - 0.5) * Math.exp(-Math.max(0, crest) / 0.09) + grain[i];
        const l = c.clamp((ny > H && q === 0 ? 0.3 + 0.45 * z : q ? 0.5 + 0.25 * z : 0.24) + face * 0.18);
        // Haze: the far dunes take on the low sky's colour.
        const hz = q ? 0 : 0.45;
        lum[i] = l; r[i] = (dark[0] + (lit[0] - dark[0]) * face) * (1 - hz) + lo[0] * hz; g[i] = (dark[1] + (lit[1] - dark[1]) * face) * (1 - hz) + lo[1] * hz; b[i] = (dark[2] + (lit[2] - dark[2]) * face) * (1 - hz) + lo[2] * hz;
        layer[i] = 0; depth[i] = ny > H ? 0.6 * (1 - z) : 0.7;
      }
    }

    if (o.safeArea) for (let i = 0; i < cols * rows; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function DesertHighway(props: DesertHighwayProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A straight desert road running through dunes to a low sun on the horizon"} />
    </div>
  );
}
