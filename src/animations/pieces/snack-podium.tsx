"use client";
// AsciiUI · Snack podium · https://asciiui.site/animations/snack-podium
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "snack-podium",
  name: "Snack podium",
  job: "Hero backgrounds",
  use: "Seven snack bars in bright wrappers float over a podium",
  description: "A product line-up in fine, colourful glyphs on lavender. Seven snack bars in caramel, mint, strawberry, peanut and berry wrappers fan out over a round podium, each with crimped ends and its own fruit drawn on the front. They float gently, a gloss sweeps across the foil, the one nearest your pointer rises, leaf shadows drift across the backdrop and fruit and oats lie in front. The bottom middle stays calm for your headline.",
  tags: ["product", "food", "packaging", "snack", "podium", "fruit", "ecommerce", "light", "colourful", "playful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type SnackPodiumProps = PieceProps & {
  /** How much the bars float, 0 to 2. */
  float?: number;
  /** How bright the gloss on the wrappers is, 0 to 2. */
  shine?: number;
  /** The backdrop behind the glyphs. Pass transparent to draw on your own page instead. */
  backdropColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { float: 1, shine: 1, backdropColor: "#D8CBEC" };

type Live = SnackPodiumProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const ell = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;

const SW = 16 / 9;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  shade: hex("#8E78B8"), leafShadow: hex("#A893CC"), stone: hex("#B6A6D6"), stoneTop: hex("#CFC2E8"), stoneDark: hex("#7E6AA8"), ink: hex("#3A2448"),
  red: hex("#D8293A"), redDark: hex("#8E1626"), seed: hex("#F4D27A"), stem: hex("#3E8A2A"), blue: hex("#33407E"), blueHi: hex("#8C9AD8"), oat: hex("#E8D2A2"), oatRim: hex("#B8995E"),
  caramel: hex("#E08A2A"), choc: hex("#5A2E1C"), mint: hex("#3E9A4A"), nut: hex("#E2B86E"),
};
/** Each bar: x, top y, height, tilt, wrapper colour, its darker crimp, and what is drawn on the front. */
const BARS = [
  { x: 0.89, top: 0.16, h: 0.5, w: 0.24, tilt: 0, col: hex("#E9B86A"), dark: hex("#B07E30"), art: "nut" },
  { x: 1.14, top: 0.25, h: 0.41, w: 0.185, tilt: 0.06, col: hex("#9F82DE"), dark: hex("#6A4CB0"), art: "berry" },
  { x: 0.64, top: 0.25, h: 0.41, w: 0.185, tilt: -0.07, col: hex("#F07C98"), dark: hex("#B84866"), art: "straw" },
  { x: 1.35, top: 0.29, h: 0.37, w: 0.165, tilt: 0.14, col: hex("#F0A818"), dark: hex("#B07208"), art: "caramel" },
  { x: 0.43, top: 0.29, h: 0.37, w: 0.165, tilt: -0.15, col: hex("#4FC08C"), dark: hex("#2A8A5E"), art: "mint" },
  { x: 1.56, top: 0.34, h: 0.33, w: 0.15, tilt: 0.24, col: hex("#4FC08C"), dark: hex("#2A8A5E"), art: "mint" },
  { x: 0.22, top: 0.35, h: 0.32, w: 0.15, tilt: -0.24, col: hex("#F0A818"), dark: hex("#B07208"), art: "caramel" },
] as const;

const HIT = { a: 0, s: 0, c: C.stone as RGB };
const hit = (a: number, s: number, c: RGB) => { HIT.a = a; HIT.s = s; HIT.c = c; return true; };

/** The fruit on a wrapper, in the wrapper's own units (u across −1..1, v down 0..1). */
function art(kind: string, u: number, v: number): boolean {
  const y = (v - 0.55) * 2.2;
  if (Math.abs(y) > 0.55 || Math.abs(u) > 0.85) return false;
  if (kind === "caramel") for (const [ax, ay, s] of [[-0.3, 0.05, 0.28], [0.28, -0.1, 0.3], [0.05, 0.32, 0.25]]) {
    if (Math.abs(u - ax) < s && Math.abs(y - ay) < s * 0.8) return hit(1, Math.abs(u - ax) > s * 0.75 || y - ay < -s * 0.55 ? 0.05 : 0.3, C.caramel);
  }
  if (kind === "straw") for (const [ax, ay, s] of [[-0.25, 0.1, 0.42], [0.3, 0.12, 0.38]]) {
    const d = ell(u, y, ax, ay, s, s * 1.05);
    if (y < ay - s * 0.75 && Math.abs(u - ax) < s * 0.5) return hit(1, 0.2, C.stem);
    if (d < 1) return hit(1, (u * 37 + y * 23) % 0.5 < 0.08 && d < 0.8 ? 0.05 : 0.25 + 0.4 * sst(-0.5, 1, u - ax + y - ay), (u * 37 + y * 23) % 0.5 < 0.08 && d < 0.8 ? C.seed : C.red);
  }
  if (kind === "berry") for (const [ax, ay, s, col] of [[-0.35, 0.15, 0.28, C.blue], [0.0, 0.25, 0.28, C.blue], [0.35, -0.05, 0.3, C.red], [-0.1, -0.15, 0.25, C.blue]] as const) {
    const d = ell(u, y, ax, ay, s, s);
    if (d < 1) return hit(1, d < 0.2 && u < ax ? 0 : 0.35, d < 0.2 && u < ax ? C.blueHi : col);
  }
  if (kind === "mint") {
    for (const [ax, ay, s] of [[-0.25, 0.25, 0.26], [0.3, 0.3, 0.22], [0.0, 0.05, 0.2]]) if (Math.abs(u - ax) + Math.abs(y - ay) < s) return hit(1, 0.5, C.choc);
    if (Math.abs(u) < 0.45 - Math.abs(y + 0.25) * 0.9 && y < 0.05) return hit(1, Math.abs(u) < 0.04 ? 0.05 : 0.25, C.mint);
  }
  if (kind === "nut") {
    for (const [ax, ay, s] of [[-0.35, 0.0, 0.22], [0.3, 0.2, 0.22], [0.0, -0.25, 0.2], [-0.1, 0.35, 0.22], [0.4, -0.2, 0.18]]) if (Math.abs(u - ax) + Math.abs(y - ay) < s) return hit(1, 0.55, C.choc);
    for (const [ax, ay] of [[-0.05, 0.05], [0.25, -0.05], [-0.3, 0.3], [0.15, 0.4], [-0.35, -0.3], [0.45, 0.15]]) if (ell(u, y, ax, ay, 0.13, 0.22) < 1) return hit(1, u < ax ? 0.05 : 0.3, C.nut);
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
  const lift = new Float32Array(BARS.length);

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, dt, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), fl = c.clamp(o.float, 0, 2), shine = c.clamp(o.shine, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); }
    for (let x = 0; x < cols; x++) cx[x] = SW / 2 + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const X = (sx: number) => (((sx - SW / 2) / k + w / 2) / w) * cols - 0.5, Y = (sy: number) => (1 - (1 - sy) / k) * rows - 0.5;
    const put = (i: number, a: number, s: number, col: RGB, d = 0.5) => {
      const m = 0.9 - 0.45 * c.clamp(s);
      lum[i] = c.clamp(paper ? a * (0.72 + 0.28 * s) : a * (0.95 - 0.5 * s));
      r[i] = col[0] * m; g[i] = col[1] * m; b[i] = col[2] * m; depth[i] = d; layer[i] = 0;
    };
    const box = (x0: number, y0: number, x1: number, y1: number, fn: (i: number, sx: number, sy: number) => void) => {
      const a0 = Math.max(0, Math.floor(X(x0))), a1 = Math.min(cols - 1, Math.ceil(X(x1))), b0 = Math.max(0, Math.floor(Y(y0))), b1 = Math.min(rows - 1, Math.ceil(Y(y1)));
      for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) fn(y * cols + x, cx[x], cy[y]);
    };
    // The bar nearest the pointer rises; the others settle back.
    const px = SW / 2 + (((pointer.x + 0.5) / cols) * w - w / 2) * k;
    let near = -1;
    if (pointer.inside) { let best = 0.12; BARS.forEach((q, n) => { const d = Math.abs(px - q.x); if (d < best) { best = d; near = n; } }); }
    for (let n = 0; n < BARS.length; n++) lift[n] += ((n === near ? 0.035 : 0) - lift[n]) * Math.min(1, dt * 6);
    const sweep = ((t * 0.22) % 1.6) - 0.3;

    const bar = (sx: number, sy: number): boolean => {
      for (let n = 0; n < BARS.length; n++) {
        const q = BARS[n], bob = fl * 0.008 * Math.sin(t * 1.1 + n * 1.9) + lift[n], cxb = q.x, cyb = q.top + q.h / 2 - bob;
        const ca = Math.cos(q.tilt), sa = Math.sin(q.tilt), dx = sx - cxb, dy = sy - cyb, lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca;
        const hw = q.w / 2, hh = q.h / 2;
        if (Math.abs(ly) > hh || Math.abs(lx) > hw * 1.05) continue;
        const v = (ly + hh) / q.h, u = lx / hw, crimp = 0.07;
        // Crimped ends: a zigzag edge and ridged foil.
        if (v < crimp || v > 1 - crimp) {
          const zig = Math.abs(((lx * 120) % 2 + 2) % 2 - 1) * 0.012;
          if ((v < crimp && ly < -hh + zig) || (v > 1 - crimp && ly > hh - zig) || Math.abs(u) > 1.03) continue;
          return hit(1, 0.2 + (Math.sin(ly * 500) > 0 ? 0.3 : 0), q.dark);
        }
        if (Math.abs(u) > 1 - 0.06 * Math.sin(Math.PI * (v - crimp) / (1 - 2 * crimp))) continue;
        // Label lines: the brand and the flavour at the top, the protein line at the bottom.
        const line = (vy: number, half: number) => Math.abs(v - vy) < 0.016 && Math.abs(u) < half;
        if (line(0.17, 0.5) || line(0.25, 0.65) || line(0.31, 0.45)) return hit(1, 0.85, C.ink);
        if (line(0.84, 0.55) || line(0.9, 0.4)) return hit(0.9, 0.7, C.ink);
        if (art(q.art, u, v)) return true;
        // The foil: rounded shading, a soft fold down the middle and a gloss that sweeps across.
        const gloss = shine * Math.exp(-(((u * 0.5 + 0.5 + (n * 0.07) - sweep) / 0.06) ** 2)), fold = Math.abs(u) > 0.82 ? 0.35 : 0;
        return hit(1 - 0.75 * Math.min(1, gloss), 0.08 + 0.22 * Math.abs(u) ** 2 + fold + 0.1 * sst(0.5, 1, v), mixc(q.col, [255, 255, 255], Math.min(0.6, gloss * 0.6)));
      }
      return false;
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        if (sy < 0.72 && bar(sx, sy)) { put(i, HIT.a, HIT.s, HIT.c, 0.4); continue; }
        // The podium: a round stone plinth, its top lit, its front band curving away, shadows under each bar.
        const top = ell(sx, sy, 0.89, 0.665, 0.76, 0.075), front = sy > 0.665 && sy < 0.795 + 0.075 * Math.sqrt(Math.max(0, 1 - ((sx - 0.89) / 0.76) ** 2));
        if (top < 1) {
          const sh = BARS.reduce((m, q) => Math.max(m, Math.exp(-(((sx - q.x) / (q.w * 0.6)) ** 2)) * Math.exp(-(((sy - 0.675) / 0.02) ** 2))), 0);
          put(i, 0.35 + 0.15 * c.noise2(sx * 80, sy * 80) + 0.4 * sh + (top > 0.9 ? 0.3 : 0), 0.05 + 0.5 * sh + (top > 0.9 ? 0.2 : 0), top > 0.9 ? C.stoneTop : C.stone, 0.6);
          continue;
        }
        if (front && Math.abs(sx - 0.89) < 0.76) {
          const edge = Math.abs(sx - 0.89) / 0.76;
          put(i, 0.55 + 0.15 * c.noise2(sx * 60, sy * 120) + 0.25 * edge ** 3, 0.25 + 0.4 * edge ** 2 + 0.2 * sst(0.7, 0.85, sy), mixc(C.stone, C.stoneDark, edge ** 2), 0.6);
          continue;
        }
        // Backdrop: soft light from the upper middle, leaf shadows drifting at the top corners, the floor below.
        const sway = 0.02 * Math.sin(t * 0.4 + sy * 3), leaves = Math.max(0, c.noise2((sx + sway) * 5, sy * 5) * 0.6 + c.noise2((sx + sway) * 14, sy * 14) * 0.4) * (sst(0.7, 0.1, Math.hypot(sx - 0.1, sy)) + sst(0.7, 0.1, Math.hypot(sx - 1.75, sy - 0.05)));
        const floor = sy > 0.8 ? 0.12 + 0.06 * c.noise2(sx * 30, sy * 60) : 0;
        put(i, 0.08 + 0.12 * sst(0.2, 1, Math.hypot(sx - 0.89, sy - 0.3)) + 0.5 * sst(0.1, 0.4, leaves) + floor, 0.05, leaves > 0.1 ? C.leafShadow : C.shade, 0.95);
      }
    }

    // Fruit in front: strawberries at the lower left, blueberries and oats at the lower right.
    const berry = (bx: number, by: number, rr: number, half: boolean) => box(bx - rr, by - rr * 1.2, bx + rr, by + rr, (i, sx, sy) => {
      const d = ell(sx, sy, bx, by, rr, rr * 1.05 * (sy > by ? 1.1 : 1));
      if (sy < by - rr * 0.7 && Math.abs(sx - bx) < rr * 0.7 && d < 1.6) return put(i, 1, 0.25, C.stem, 0.1);
      if (d > 1) return;
      if (half && d < 0.6) return put(i, 0.55, 0.05, mixc(C.red, [255, 220, 220], 0.5 - d * 0.6), 0.1);
      const seed = ((sx * 160 + Math.floor(sy * 120) * 0.5) % 1 + 1) % 1 < 0.15 && Math.floor(sy * 120) % 2 === 0;
      put(i, 1, seed ? 0.05 : 0.2 + 0.5 * sst(-rr, rr, sx - bx + (sy - by) * 0.5), seed ? C.seed : C.red, 0.1);
    });
    berry(0.04, 0.88, 0.09, false); berry(0.17, 0.97, 0.08, true); berry(0.27, 1.02, 0.05, false);
    for (const [bx, by, rr] of [[1.57, 0.9, 0.06], [1.68, 0.86, 0.05], [1.72, 0.97, 0.045], [1.46, 0.97, 0.035]] as const) box(bx - rr, by - rr, bx + rr, by + rr, (i, sx, sy) => {
      const d = ell(sx, sy, bx, by, rr, rr);
      if (d < 1) put(i, 1, d < 0.12 && sx < bx ? 0 : 0.35 + 0.4 * sst(-rr, rr, sx - bx + sy - by), d < 0.12 && sx < bx ? C.blueHi : C.blue, 0.1);
    });
    for (let q = 0; q < 16; q++) {
      const ox = 1.12 + 0.36 * c.hash(q, 1), oy = 0.9 + 0.08 * c.hash(q, 2), a = c.hash(q, 3) * 3;
      box(ox - 0.02, oy - 0.02, ox + 0.02, oy + 0.02, (i, sx, sy) => {
        const dx = sx - ox, dy = sy - oy, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a), e = ell(u, v, 0, 0, 0.016, 0.008);
        if (e < 1) put(i, 0.9, e > 0.7 ? 0.5 : 0.1, e > 0.7 ? C.oatRim : C.oat, 0.1);
      });
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.65 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function SnackPodium(props: SnackPodiumProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.backdropColor }}>
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Seven snack bars in caramel, mint, strawberry, peanut and berry wrappers float over a round podium on lavender, with fruit and oats in front, drawn in coloured text characters"} />
    </div>
  );
}
