"use client";
// AsciiUI · Autumn leaves · https://asciiui.site/animations/autumn-leaves
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "autumn-leaves",
  name: "Autumn leaves",
  job: "Hero backgrounds",
  use: "A great tree that dresses your hero for the season",
  description: "A great tree over a bench in low sun, its leaves tumbling across your page and stepping out of the pointer's way. One prop, season, turns it from autumn maple to spring blossom to summer green, so the same hero can follow the year. For seasonal sales, blogs, cafés, travel, events and newsletters.",
  tags: ["autumn", "fall", "leaves", "maple", "tree", "blossom", "spring", "summer", "season", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 7.4,
  loopSeconds: null,
  fps: 60,
  layers: ["Tree, hills and ground", "Falling leaves"],
} as const;

export type SafeArea = { x: number; y: number; w: number; h: number };

export type AutumnLeavesProps = PieceProps & {
  season?: "autumn" | "blossom" | "summer";
  /** How many leaves are in the air, 0 to 1. */
  leaves?: number;
  /** How far the wind carries them, 0 to 1. */
  wind?: number;
  /** Where the trunk stands, 0 (left) to 1 (right). */
  treeX?: number;
  /** The low sun. */
  sun?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { season: "autumn" as "autumn" | "blossom" | "summer", leaves: 0.6, wind: 0.45, treeX: 0.76, sun: "#FFC27A" };

type Live = AutumnLeavesProps & typeof defaults;

const LAND = 0.8;
/** Under the default look: everything in Round dots, the falling leaves on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
/** Each season: leaf colours from shade to light, the ground, and the air. */
const SEASONS: Record<Live["season"], { leaf: number[][]; ground: number[]; air: number[] }> = {
  autumn: { leaf: [[126, 34, 26], [204, 62, 30], [240, 120, 36], [255, 190, 72]], ground: [112, 62, 36], air: [92, 62, 74] },
  blossom: { leaf: [[156, 70, 110], [226, 118, 160], [250, 170, 200], [255, 226, 236]], ground: [74, 96, 62], air: [80, 72, 104] },
  summer: { leaf: [[24, 78, 48], [48, 128, 62], [112, 176, 70], [206, 226, 110]], ground: [62, 96, 48], air: [58, 86, 96] },
};
const BARK = [96, 66, 56];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** The boughs: from, to, and the thickness at each end, in stage heights from the foot of the trunk. */
const BOUGHS = [[0, 0.02, 0.01, -0.3, 0.046, 0.032], [0.01, -0.28, -0.13, -0.47, 0.034, 0.018], [0.01, -0.28, 0.13, -0.5, 0.032, 0.017], [0.0, -0.22, -0.26, -0.4, 0.026, 0.011], [-0.13, -0.46, -0.3, -0.58, 0.013, 0.006], [0.02, -0.26, 0.28, -0.42, 0.025, 0.011], [0.13, -0.5, 0.24, -0.64, 0.012, 0.005], [-0.13, -0.46, -0.05, -0.66, 0.012, 0.005], [-0.26, -0.4, -0.46, -0.44, 0.008, 0.004]];
/** The crown, as clumps of leaves: x, y, radius. */
const CLUMPS = [[-0.5, -0.45, 0.1], [-0.38, -0.53, 0.13], [-0.3, -0.42, 0.1], [-0.24, -0.62, 0.15], [-0.1, -0.52, 0.12], [-0.06, -0.7, 0.16], [0.08, -0.6, 0.14], [0.14, -0.74, 0.15], [0.26, -0.6, 0.15], [0.22, -0.46, 0.1], [0.36, -0.47, 0.12], [0.42, -0.62, 0.13], [-0.4, -0.65, 0.12], [0.02, -0.82, 0.14], [-0.17, -0.8, 0.13], [0.3, -0.74, 0.13], [-0.36, -0.44, 0.09], [0.04, -0.5, 0.09]];
/** A leaf's edge at angle a, 0 to 1: five points for a maple, a plain oval or a petal otherwise. */
const edge = (a: number, maple: boolean) => maple ? 0.5 + 0.5 * Math.abs(Math.cos(a * 2.5)) ** 1.5 * (0.72 + 0.28 * Math.cos(a)) : 0.52 + 0.48 * Math.abs(Math.cos(a)) ** 1.4;

/** 0 to 1: how much of each cell the safe area covers, with soft edges. */
function veilOf(sa: SafeArea | undefined, cols: number, rows: number, out: Float32Array) {
  out.fill(0);
  if (!sa) return;
  const x0 = sa.x / 100, x1 = (sa.x + sa.w) / 100, y0 = sa.y / 100, y1 = (sa.y + sa.h) / 100, e = 0.06;
  for (let y = 0, i = 0; y < rows; y++) {
    const ny = (y + 0.5) / rows, vy = Math.min(Math.max(0, (ny - y0 + e) / e), Math.max(0, (y1 + e - ny) / e), 1);
    for (let x = 0; x < cols; x++, i++) { const nx = (x + 0.5) / cols; out[i] = vy * Math.min(Math.max(0, (nx - x0 + e) / e), Math.max(0, (x1 + e - nx) / e), 1); }
  }
}

/** On a light page: the same picture in its real colours, with ink wherever it isn't white. */
function onPaper(c: FieldContext) {
  c.trueColour = true;
  const { lum, r, g, b } = c;
  for (let i = 0; i < lum.length; i++) { const l = Math.min(1, lum[i]), k = 0.4 + 0.6 * Math.min(1, l * 1.7), low = Math.min(r[i], g[i], b[i]) / 255; lum[i] = 1 - l * low * 0.95; r[i] *= k; g[i] *= k; b[i] *= k; }
}

function createField() {
  // The still scene, drawn once per size and look: light, r, g, b, depth and how much a cell stirs in the wind.
  let key = "", still = new Float32Array(0), veil = new Float32Array(0);
  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, lum, r, g, b, alpha, layer, depth, pointer } = c, wide = aspect * (cols / rows), look = SEASONS[o.season] ?? SEASONS.autumn, S = rgb(o.sun), tx = (o.treeX - 0.5) * wide, z = Math.min(1, 0.55 + wide * 0.27), sunX = tx - Math.min(0.62, wide * 0.42);
    const soft = (x: number, y: number) => 0.5 + 0.5 * c.noise2(x, y), tint = (k: number) => { const q = Math.min(2.999, Math.max(0, k * 3)), a = Math.floor(q), A = look.leaf[a], B = look.leaf[a + 1]; return [0, 1, 2].map((n) => c.mix(A[n], B[n], q - a)); };
    const k = [cols, rows, o.season, o.treeX, o.sun, JSON.stringify(o.safeArea ?? null)].join("|");
    if (k !== key) {
      key = k; still = new Float32Array(cols * rows * 6); veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil);
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
        const u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows, du = u - sunX, ds = Math.hypot(du, v - 0.6), glow = Math.exp(-ds * 3.1), disc = c.smoothstep(0.086, 0.07, ds);
        // Air: haze lit by a low sun, two wooded hills, then the ground with its drifts of leaves.
        let l = 0.13 + 0.12 * v + 0.42 * glow + 0.6 * disc, C = [0, 1, 2].map((n) => c.mix(look.air[n], S[n], c.clamp(glow * 1.7 + disc))), near = 0.95, stir = 0;
        for (let h = 0; h < 2; h++) {
          const top = (h ? 0.735 : 0.665) - 0.05 * soft(u * (1.4 + h) + h * 9, 2 + h) - 0.022 * soft(u * 17 + h * 5, 4) ** 2;
          if (v > top) { const mist = c.clamp((v - top) * 7); l = (h ? 0.11 : 0.17) + 0.16 * mist + 0.22 * glow; C = [0, 1, 2].map((n) => c.mix(c.mix(look.ground[n] * 0.8, look.air[n], h ? 0.45 : 0.75), S[n], c.clamp(glow * 0.9 + 0.22 * mist))); near = 0.88 - h * 0.08; }
        }
        if (v > LAND - 0.012 * Math.sin(u * 2.2 + 1)) {
          const far = c.clamp((v - LAND) / (1 - LAND)), size = 60 - 34 * far, f = c.hash(Math.floor(u * size * 1.2 + (Math.floor(v * size * 2.4) % 2) * 0.5), Math.floor(v * size * 2.4), 3), under = Math.exp(-(((u - tx) / (0.62 * z)) ** 2)), litter = f < 0.22 + 0.5 * under * (0.6 + 0.6 * soft(u * 4, v * 9)) ? 1 : 0, beam = Math.exp(-((du / (0.16 + far * 0.4)) ** 2)) * (1 - 0.55 * far);
          const shade = Math.exp(-(((u - tx - 0.12 * far) / (0.3 * z)) ** 2) - ((v - LAND - 0.045) / 0.05) ** 2);
          l = 0.13 + 0.09 * soft(u * 9, v * 26) + 0.42 * beam; C = [0, 1, 2].map((n) => c.mix(look.ground[n], S[n], c.clamp(beam * 0.9)));
          if (litter) { const m = tint(0.15 + 0.85 * c.hash(Math.floor(f * 9999), 7)); l = 0.3 + 0.35 * c.hash(Math.floor(f * 9999), 8) + 0.25 * beam; C = m; }
          l *= 1 - 0.55 * shade; near = 0.6 - 0.3 * far;
        }
        const U = (u - tx) / z, V = (v - LAND - 0.02) / z;
        // A bench under the tree, for scale.
        const bx = U + 0.3, by = V - 0.012, seat = Math.abs(bx) < 0.1 && (Math.abs(by + 0.045) < 0.006 || Math.abs(by + 0.078) < 0.005 || Math.abs(by + 0.097) < 0.005), leg = Math.abs(Math.abs(bx) - 0.078) < 0.006 && by > -0.1 && by < 0;
        if (seat || leg) { l = seat ? 0.5 : 0.06; C = seat ? [176, 122, 84] : [30, 24, 24]; near = 0.3; }
        // Trunk and boughs, lit on the side that faces the sun.
        for (const [ax, ay, ex, ey, w0, w1] of BOUGHS) {
          const dx = ex - ax, dy = ey - ay, h = c.clamp(((U - ax) * dx + (V - ay) * dy) / (dx * dx + dy * dy)), root = ay > 0 ? 0.034 * Math.exp(-h * 22) : 0, w = c.mix(w0, w1, h) + root, d = Math.hypot(U - ax - dx * h, V - ay - dy * h);
          if (d < w) { const s = c.clamp(0.5 - (U - ax - dx * h) / w * 0.5), groove = 0.5 + 0.5 * Math.sin(U * 210 + 5 * soft(U * 20, V * 7)); l = 0.16 + 0.55 * s ** 1.8 + 0.1 * groove; C = [0, 1, 2].map((n) => c.mix(BARK[n] * (0.6 + 0.4 * s), S[n], 0.65 * s ** 3)); near = 0.4; stir = 0; }
        }
        // The crown: clumps with ragged edges, bright towards the sun and dark underneath.
        for (let q = 0; q < CLUMPS.length; q++) {
          const [px, py, pr] = CLUMPS[q], ex = (U - px) / pr, ey = (V - py) / (pr * 0.8), d = Math.hypot(ex, ey), rag = 0.72 + 0.62 * soft(U * 13 + q * 3, V * 13) + 0.3 * (c.hash(x, y, q) - 0.5);
          if (d < rag) { const lit = c.clamp(0.5 - 0.17 * ex - 0.24 * ey - 0.34 * U - 0.42 * (V + 0.6) + 0.5 * (soft(U * 34, V * 34 + q) - 0.5) + 0.2 * (c.hash(x, y, 40) - 0.5)); l = 0.14 + 0.78 * lit; C = tint(lit * 1.02); near = 0.35; stir = 1; }
        }
        still.set([c.clamp(l), C[0], C[1], C[2], near, stir], i * 6);
      }
    }
    const gust = 0.5 + 0.5 * Math.sin(t * 0.45) * Math.sin(t * 0.21 + 1), blow = o.wind * (0.6 + 0.8 * gust);
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      let q = i * 6;
      // Leaves on the tree stir: each cell now and then shows its neighbour.
      const stir = still[q + 5]; if (stir) { const w = Math.sin(t * (1.6 + 1.4 * blow) + x * 0.21 + y * 0.13) + Math.sin(t * 2.3 + x * 0.37); if (w > 1.25 - 0.7 * blow && x + 1 < cols) q += 6; }
      const l = still[q]; lum[i] = stir ? c.clamp(l * (0.94 + 0.1 * Math.sin(t * 1.9 + x * 0.3 - y * 0.2))) : l; r[i] = still[q + 1]; g[i] = still[q + 2]; b[i] = still[q + 3]; depth[i] = still[i * 6 + 4]; layer[i] = 0;
    }

    // The fall: each leaf rocks from side to side, tumbles, and starts again. Everything follows from the time.
    const maple = o.season === "autumn", many = Math.round(o.leaves * 120 * Math.min(1.25, 0.45 + wide * 0.32)), mx = pointer.inside ? ((pointer.x / cols) - 0.5) * wide : 9, my = pointer.inside ? pointer.y / rows : 9;
    for (let q = 0; q < many; q++) {
      const near = c.hash(q, 1) ** 2.2, R = (0.013 + 0.03 * near) * (maple ? 1 : 0.8), pace = 0.055 + 0.07 * near + 0.02 * c.hash(q, 2), run = 1.25 / pace, age = (t + c.hash(q, 3) * run) % run, turn = Math.floor((t + c.hash(q, 3) * run) / run), k0 = c.hash(q, 4, turn);
      const rock = Math.sin(age * (1.1 + 0.7 * c.hash(q, 5)) + q), v0 = -0.12 + age * pace + 0.018 * Math.cos(age * 2.2 + q * 2), drift = age * o.wind * (0.05 + 0.05 * near);
      let U = (((k0 - drift / (wide + 0.3)) % 1) + 1) % 1; U = (U - 0.5) * (wide + 0.3) + rock * (0.035 + 0.02 * near); let V = v0;
      const away = Math.hypot(U - mx, V - my), push = 0.13 * Math.exp(-((away / 0.17) ** 2)); if (away > 1e-4 && push > 0.001) { U += ((U - mx) / away) * push; V += ((V - my) / away) * push * 0.7; }
      const spin = age * (0.7 + 1.3 * c.hash(q, 6)) + q, tip = Math.cos(age * (1.3 + 1.2 * c.hash(q, 7)) + q * 1.7), flat = 0.28 + 0.72 * Math.abs(tip), cs = Math.cos(spin * 0.6 + rock * 0.5), sn = Math.sin(spin * 0.6 + rock * 0.5), C = tint(0.2 + 0.8 * c.hash(q, 8)), bright = 0.55 + 0.4 * Math.abs(tip) - (near < 0.05 ? 0.12 : 0);
      for (let y = Math.max(0, Math.floor((V - R * 1.3) * rows)); y <= Math.min(rows - 1, (V + R * 1.3) * rows); y++) for (let x = Math.max(0, Math.floor(((U - R * 1.3) / wide + 0.5) * cols)); x <= Math.min(cols - 1, ((U + R * 1.3) / wide + 0.5) * cols); x++) {
        const dx = ((x + 0.5) / cols - 0.5) * wide - U, dy = (y + 0.5) / rows - V, X = (dx * cs + dy * sn) / R, Y = (-dx * sn + dy * cs) / (R * flat), d = Math.hypot(X, Y), stem = maple && X < -0.35 && X > -1.25 && Math.abs(Y) < 0.09;
        if (d > edge(Math.atan2(Y, X), maple) && !stem) continue;
        const i = y * cols + x, vein = R > 0.024 && maple && Math.abs(Y) < 0.1 && X > -0.6 ? 0.22 : 0, l = c.clamp(bright - 0.22 * d + vein + (tip > 0 ? 0.08 : -0.1)); lum[i] = stem && d > 0.6 ? 0.4 : l; r[i] = C[0]; g[i] = C[1]; b[i] = C[2]; layer[i] = 1; depth[i] = 0.25 - 0.2 * near;
      }
    }
    if (c.paper) onPaper(c);
    if (o.safeArea) for (let i = 0; i < cols * rows; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - (c.paper ? 0.88 : 0.72) * v; } }
  };
}

export default function AutumnLeaves(props: AutumnLeavesProps) {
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
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Leaves drifting down from a great tree over a bench in low sun"} />
    </div>
  );
}
