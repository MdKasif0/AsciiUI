"use client";
// AsciiUI · Reaching hands · https://asciiui.site/animations/reaching-hands
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "reaching-hands",
  name: "Reaching hands",
  job: "Hero backgrounds",
  use: "A robot hand and a human hand reach for each other",
  description: "A warm, quiet scene in fine, colourful glyphs on cream. From the left a robot hand of white shell plates and dark, copper-lit joints reaches out; from the right a human hand reaches back. Light gathers at both fingertips, sparks drift across the gap, an orange orbit turns round the middle with a star on it, and the hands lean closer when your pointer comes between them. The middle stays calm for your headline.",
  tags: ["ai", "robot", "human", "hands", "agency", "technology", "light", "warm", "colourful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type ReachingHandsProps = PieceProps & {
  /** How bright the light between the fingertips is, 0 to 2. */
  spark?: number;
  /** How much the hands drift, 0 to 2. */
  drift?: number;
  /** The paper behind the glyphs. Pass transparent to draw on your own page instead. */
  paperColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { spark: 1, drift: 1, paperColor: "#F4EEE8" };

type Live = ReachingHandsProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

const SW = 16 / 9, CX = 0.89, CY = 0.47, S = 1.45;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  paper: hex("#C9B8A6"), ring: hex("#D2B49A"), dune: hex("#D8C6B4"), orange: hex("#F08A2C"), gold: hex("#F5B04A"),
  shellLo: hex("#8A847C"), shell: hex("#E4DFD8"), shellHi: hex("#FFFFFF"), metal: hex("#2C2622"), copper: hex("#E8782A"),
  skinLo: hex("#A2522E"), skin: hex("#DE9068"), skinHi: hex("#F6C6A2"), nail: hex("#F2C8B8"),
};

type Seg = readonly [number, number, number, number, number, number];
/** Each finger: joints from the knuckle out, and its radius at the knuckle and the tip. */
const chain = (pts: readonly (readonly [number, number])[], r0: number, r1: number): Seg[] =>
  pts.slice(1).map((p, n) => [pts[n][0], pts[n][1], p[0], p[1], r0 + ((r1 - r0) * n) / (pts.length - 1), r0 + ((r1 - r0) * (n + 1)) / (pts.length - 1)] as const);
const ROBOT = {
  index: chain([[0.36, 0.425], [0.45, 0.442], [0.53, 0.458], [0.6, 0.468]], 0.027, 0.019),
  middle: chain([[0.355, 0.452], [0.43, 0.495], [0.462, 0.565], [0.444, 0.622]], 0.027, 0.02),
  ring: chain([[0.335, 0.476], [0.392, 0.548], [0.402, 0.615], [0.376, 0.66]], 0.025, 0.019),
  pinky: chain([[0.305, 0.49], [0.342, 0.558], [0.343, 0.608], [0.318, 0.64]], 0.021, 0.016),
  thumb: chain([[0.235, 0.468], [0.268, 0.54], [0.31, 0.596], [0.352, 0.616]], 0.03, 0.022),
};
const HUMAN = {
  index: chain([[1.375, 0.452], [1.292, 0.462], [1.222, 0.47], [1.158, 0.476]], 0.03, 0.022),
  middle: chain([[1.385, 0.49], [1.335, 0.54], [1.328, 0.6], [1.36, 0.636]], 0.029, 0.023),
  ring: chain([[1.43, 0.512], [1.39, 0.565], [1.392, 0.615], [1.422, 0.642]], 0.027, 0.021),
  pinky: chain([[1.475, 0.525], [1.452, 0.57], [1.46, 0.607], [1.484, 0.625]], 0.023, 0.018),
  thumb: chain([[1.5, 0.5], [1.44, 0.548], [1.385, 0.578]], 0.034, 0.026),
};

const HIT = { nx: 0, ny: 0, u: 0, d: 0 };
/** Is p inside the tapered capsule a→b? Fills HIT with the surface normal, how far along, and how deep. */
function cap(px: number, py: number, s: Seg) {
  const vx = s[2] - s[0], vy = s[3] - s[1], wx = px - s[0], wy = py - s[1];
  const u = Math.min(1, Math.max(0, (wx * vx + wy * vy) / (vx * vx + vy * vy)));
  const qx = px - (s[0] + vx * u), qy = py - (s[1] + vy * u), rr = s[4] + (s[5] - s[4]) * u, d = Math.hypot(qx, qy);
  if (d >= rr) return false;
  HIT.nx = qx / rr; HIT.ny = qy / rr; HIT.u = u; HIT.d = d / rr;
  return true;
}
/** Light from the upper left and the front: a soft lambert term and a small highlight. */
const lit = () => { const nz = Math.sqrt(Math.max(0, 1 - HIT.nx * HIT.nx - HIT.ny * HIT.ny)); return Math.max(0, -0.42 * HIT.nx - 0.55 * HIT.ny + 0.72 * nz); };
const spec = () => Math.exp(-(((HIT.nx + 0.32) ** 2 + (HIT.ny + 0.48) ** 2) / 0.04));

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
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0), lean = 0;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, dt, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), spark = c.clamp(o.spark, 0, 2), drift = c.clamp(o.drift, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); }
    // On a narrow stage, keep both fingertips in view.
    for (let x = 0; x < cols; x++) cx[x] = CX + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const X = (sx: number) => (((sx - CX) / k + w / 2) / w) * cols - 0.5, Y = (sy: number) => (1 - (1 - sy) / k) * rows - 0.5;
    const put = (i: number, a: number, s: number, col: RGB, d = 0.5) => {
      // On a light page the pale glass and plating would fade into white: darken them a little more.
      const m = (0.9 - 0.42 * c.clamp(s)) * (paper ? 0.7 : 1);
      lum[i] = c.clamp(paper ? a * (0.62 + 0.38 * s) : a * (0.95 - 0.5 * s));
      r[i] = col[0] * m; g[i] = col[1] * m; b[i] = col[2] * m; depth[i] = d; layer[i] = 0;
    };
    const box = (x0: number, y0: number, x1: number, y1: number, fn: (i: number, sx: number, sy: number) => void) => {
      const a0 = Math.max(0, Math.floor(X(x0))), a1 = Math.min(cols - 1, Math.ceil(X(x1))), b0 = Math.max(0, Math.floor(Y(y0))), b1 = Math.min(rows - 1, Math.ceil(Y(y1)));
      for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) fn(y * cols + x, cx[x], cy[y]);
    };

    // The hands lean in when the pointer comes between them, and breathe a little on their own.
    const px = CX + (((pointer.x + 0.5) / cols) * w - w / 2) * k, py = 1 - (1 - (pointer.y + 0.5) / rows) * k;
    const between = pointer.inside && Math.abs(px - CX) < 0.32 && Math.abs(py - CY) < 0.25 ? 1 : 0;
    lean += (between - lean) * Math.min(1, dt * 2.5);
    const breathe = drift * 0.008 * Math.sin(t * 0.7), robX = 0.012 * lean + breathe, robY = drift * 0.004 * Math.sin(t * 0.9 + 1);
    const humX = -0.012 * lean - breathe, humY = drift * 0.004 * Math.sin(t * 0.8 + 2.3);
    const tipL = [0.6 + robX, 0.468 + robY] as const, tipR = [1.158 + humX, 0.476 + humY] as const;
    const pulse = spark * (0.75 + 0.25 * Math.sin(t * 3.1) + 0.35 * lean);

    /** The robot hand: shell plates over dark joints whose edges catch copper light. */
    const robot = (sx: number, sy: number): [number, number, RGB] | null => {
      const qx = 0.6 + (sx - robX - 0.6) / S, qy = 0.468 + (sy - robY - 0.468) / S;
      const shell = (): [number, number, RGB] => { const l = lit(), sp = spec(); if (HIT.d > 0.9) return [0.9, 0.7, C.shellLo]; return [0.5 + 0.45 * (1 - l), 0.75 - 0.65 * l - 0.15 * sp, mixc(mixc(C.shellLo, C.shell, Math.min(1, l * 1.2)), C.shellHi, sp)]; };
      const joint = (): [number, number, RGB] => { const ring = sst(0.45, 0.7, HIT.d) * (1 - sst(0.82, 0.95, HIT.d)), toward = Math.max(0, HIT.nx) * 0.5 + 0.5, glow = Math.min(1, ring * toward * 1.3 * (0.85 + 0.15 * Math.sin(t * 2 + HIT.u * 6))); return [1, 0.85 - 0.75 * glow, mixc(C.metal, C.copper, glow)]; };
      for (const f of [ROBOT.index, ROBOT.thumb, ROBOT.middle, ROBOT.ring, ROBOT.pinky]) for (let n = f.length - 1; n >= 0; n--) {
        if (!cap(qx, qy, f[n])) continue;
        const last = n === f.length - 1, gap = HIT.u < 0.16 || (!last && HIT.u > 0.86);
        if (gap) { if (HIT.d > 0.8) continue; return joint(); }
        return shell();
      }
      // The back of the hand, the wrist and the forearm with its banded plates and the mechanics underneath.
      if (cap(qx, qy, [0.205, 0.392, 0.325, 0.44, 0.066, 0.06])) return HIT.ny > 0.55 ? joint() : shell();
      if (cap(qx, qy, [0.14, 0.372, 0.18, 0.384, 0.058, 0.058])) return joint();
      if (cap(qx, qy, [-0.2, 0.29, 0.13, 0.365, 0.092, 0.08])) {
        if (HIT.ny > 0.5 || ((HIT.u * 5) % 1) > 0.9) return joint();
        return shell();
      }
      return null;
    };

    /** The human hand: skin lit from the left, creases at the knuckles and a nail on the pointing finger. */
    const human = (sx: number, sy: number): [number, number, RGB] | null => {
      const qx = 1.158 + (sx - humX - 1.158) / S, qy = 0.476 + (sy - humY - 0.476) / S;
      const skin = (crease: boolean): [number, number, RGB] => {
        const l = lit(), sp = spec(), rim = Math.max(0, -HIT.nx) * (1 - Math.sqrt(Math.max(0, 1 - HIT.d * HIT.d)));
        const col = mixc(mixc(mixc(C.skinLo, C.skin, Math.min(1, l * 1.25)), C.skinHi, sp * 0.8), C.orange, rim * 0.5);
        return [crease ? 1 : 0.72 + 0.28 * (1 - l), crease ? 0.75 : 0.62 - 0.5 * l - 0.1 * sp, crease ? C.skinLo : col];
      };
      for (const sg of HUMAN.thumb) if (cap(qx, qy, sg)) return skin(false);
      const idx = HUMAN.index;
      for (let n = idx.length - 1; n >= 0; n--) if (cap(qx, qy, idx[n])) {
        if (n === idx.length - 1 && HIT.u > 0.55 && HIT.ny < -0.15 && HIT.d > 0.35) return [1, 0.3 - 0.25 * spec(), mixc(C.nail, C.shellHi, spec())];
        return skin(n > 0 && HIT.u < 0.05 && HIT.ny < 0.2);
      }
      for (const f of [HUMAN.middle, HUMAN.ring, HUMAN.pinky]) for (let n = f.length - 1; n >= 0; n--) if (cap(qx, qy, f[n])) return skin(n > 0 && HIT.u < 0.06 && HIT.ny > -0.3);
      if (cap(qx, qy, [1.565, 0.42, 1.42, 0.478, 0.078, 0.07])) return skin(false);
      if (cap(qx, qy, [2.0, 0.29, 1.58, 0.4, 0.105, 0.085])) return skin(false);
      return null;
    };

    const ra = -0.3, ca = Math.cos(ra), sa = Math.sin(ra), orbitPhase = t * 0.35;
    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        const hit = sx < 0.64 ? robot(sx, sy) : sx > 1.13 ? human(sx, sy) : null;
        if (hit) { put(i, hit[0], hit[1], hit[2], 0.3); continue; }
        // Light gathered at each fingertip.
        const gl = Math.exp(-((sx - tipL[0]) ** 2 + (sy - tipL[1]) ** 2) / 0.0035) + Math.exp(-((sx - tipR[0]) ** 2 + (sy - tipR[1]) ** 2) / 0.0035);
        // The orbit: a thin tilted ellipse round the middle, brighter where a light travels along it.
        const ox = sx - CX, oy = sy - 0.455, ex = ox * ca + oy * sa, ey = -ox * sa + oy * ca, ell = Math.hypot(ex / 0.32, ey / 0.1);
        const ang = Math.atan2(ey / 0.1, ex / 0.32), wrap = ((((ang - orbitPhase) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI, trav = Math.exp(-(wrap * wrap) / 0.25);
        const orbit = Math.exp(-(((ell - 1) / 0.022) ** 2));
        // Big faint rings behind everything, a soft dune at the lower left and a warm haze round the middle.
        const d0 = Math.hypot(sx - CX, sy - 0.5), rings = Math.exp(-(((d0 - 0.62) / 0.004) ** 2)) * 0.6 + Math.exp(-(((d0 - 0.86) / 0.004) ** 2)) * 0.35;
        const dune = sy > 0.78 + 0.12 * Math.cos((sx - 0.3) * 2.2) && sx < 1 ? 1 : 0;
        const haze = Math.exp(-(d0 * d0) / 0.12);
        if (gl * pulse > 0.08) { put(i, Math.min(1, 0.25 + gl * pulse * 0.7), 0.05, mixc(C.gold, C.orange, Math.min(1, gl)), 0.2); continue; }
        if (orbit > 0.25) { put(i, 0.35 + 0.6 * orbit * (0.5 + trav), 0.05, mixc(C.orange, C.gold, trav), 0.4); continue; }
        if (rings > 0.2) { put(i, 0.3 * rings, 0.05, C.ring, 0.9); continue; }
        put(i, 0.07 + 0.1 * haze + 0.05 * c.noise2(sx * 40, sy * 40) + (dune ? 0.12 + 0.05 * sst(0.75, 1, sy) : 0), 0.05, dune ? C.dune : mixc(C.paper, C.gold, haze * 0.35), 0.95);
      }
    }

    // A four-point star riding the orbit at the upper right of the middle.
    const st = [1.18, 0.3] as const, tw = 0.8 + 0.2 * Math.sin(t * 2.2);
    box(st[0] - 0.05, st[1] - 0.06, st[0] + 0.05, st[1] + 0.06, (i, sx, sy) => {
      const dx = Math.abs(sx - st[0]), dy = Math.abs(sy - st[1]);
      if (Math.sqrt(dx) + Math.sqrt(dy * 0.8) < 0.17 * tw) put(i, 1, 0.05, dx + dy < 0.01 ? C.gold : C.orange, 0.1);
    });
    // Sparks drifting across the gap from fingertip to fingertip.
    for (let q = 0; q < 26 * spark; q++) {
      const ph = (t * (0.12 + 0.08 * c.hash(q, 1)) + c.hash(q, 2)) % 1, dir = q % 2 ? 1 : -1;
      const x0 = dir > 0 ? tipL[0] : tipR[0], x1 = dir > 0 ? tipR[0] : tipL[0];
      const sx = x0 + (x1 - x0) * ph, sy = 0.472 + Math.sin(ph * Math.PI) * (c.hash(q, 3) - 0.5) * 0.12;
      const fade = Math.sin(ph * Math.PI) ** 0.5 * (ph < 0.5 ? 1 : 0.6);
      const gx = Math.round(X(sx)), gy = Math.round(Y(sy));
      if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) put(gy * cols + gx, 0.5 + 0.5 * fade, 0.05, c.hash(q, 4) > 0.5 ? C.gold : C.orange, 0.15);
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.65 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function ReachingHands(props: ReachingHandsProps) {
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
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A robot hand of white plates and copper-lit joints and a human hand reach for each other on cream, light gathering at their fingertips, drawn in coloured text characters"} />
    </div>
  );
}
