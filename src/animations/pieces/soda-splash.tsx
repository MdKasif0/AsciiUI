"use client";
// AsciiUI · Soda splash · https://asciiui.site/animations/soda-splash
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "soda-splash",
  name: "Soda splash",
  job: "Hero backgrounds",
  use: "Four fruit soda cans in a splash of water, ice and bubbles",
  description: "A bright drinks line-up in fine, colourful glyphs on royal blue. Four cold cans in strawberry red, kiwi green, grape purple and orange lean together on a wet floor, beaded with drops that slide down, each with its fruit on the label and a gloss that sweeps across. Strawberries, a halved kiwi, grapes and an orange slice sit among ice cubes, water splashes up at both sides and bubbles rise through the blue. The can nearest your pointer lifts. The top and bottom stay calm for your headline and buttons.",
  tags: ["product", "drink", "soda", "cans", "fruit", "splash", "ecommerce", "blue", "colourful", "playful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type SodaSplashProps = PieceProps & {
  /** How many bubbles rise, 0 to 2. */
  fizz?: number;
  /** How high the water splashes, 0 to 2. */
  splash?: number;
  /** The backdrop behind the glyphs. Pass transparent to draw on your own page instead. */
  backdropColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { fizz: 1, splash: 1, backdropColor: "#0A2490" };

type Live = SodaSplashProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

const SW = 16 / 9, FLOOR = 0.79;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  blue: hex("#2A5AE8"), blueHi: hex("#6A9CFF"), blueLo: hex("#10288A"), white: hex("#FFFFFF"), silver: hex("#C8D0DC"), silverLo: hex("#6A7488"),
  water: hex("#B8E0FF"), ice: hex("#D8F0FF"), iceLo: hex("#7AA8E0"),
  red: hex("#E8203A"), green: hex("#5AB82A"), purple: hex("#7A2AB8"), orange: hex("#F87A18"),
  berry: hex("#E81830"), seed: hex("#FFE070"), leaf: hex("#2E9A2E"), kiwi: hex("#8AD03A"), kiwiCore: hex("#F4F8D0"), kiwiSkin: hex("#8A6A30"),
  grape: hex("#5A1A8A"), grapeHi: hex("#B888E8"), peel: hex("#FFA020"), pulp: hex("#FFC850"),
};
/** Each can: centre x, top y, tilt, its colour and the fruit on its label. */
const CANS = [
  { x: 0.64, top: 0.33, tilt: -0.13, col: C.red, fruit: "straw" },
  { x: 0.885, top: 0.31, tilt: -0.05, col: C.green, fruit: "kiwi" },
  { x: 1.13, top: 0.31, tilt: 0.04, col: C.purple, fruit: "grape" },
  { x: 1.375, top: 0.33, tilt: 0.12, col: C.orange, fruit: "orange" },
] as const;
const CW = 0.105, CH = 0.4;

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

/** The fruit on a label, in the can's own units (u across −1..1, v down 0..1). */
function label(kind: string, u: number, v: number): Hit | null {
  const y = (v - 0.55) / 0.13, x = u / 0.55;
  if (kind === "straw") {
    if (y < -0.75 && Math.abs(x) < 0.6 && y > -1.15) return [0.7, C.leaf];
    const e = x * x + (y + 0.1 * x * x) ** 2 * (y > 0 ? 1.6 : 1);
    if (e < 1) return [0.95, (Math.floor(u * 40) + Math.floor(v * 90)) % 4 === 0 && e < 0.8 ? C.seed : C.berry];
  }
  if (kind === "kiwi") {
    const d = Math.hypot(x, y);
    if (d < 1) return d > 0.88 ? [0.7, C.kiwiSkin] : d < 0.25 ? [1, C.kiwiCore] : Math.abs(d - 0.45) < 0.06 && Math.sin(Math.atan2(y, x) * 14) > 0.4 ? [0.9, C.grape] : [0.95, C.kiwi];
  }
  if (kind === "grape") for (const [gx, gy] of [[-0.45, -0.5], [0, -0.55], [0.45, -0.5], [-0.25, 0], [0.25, 0], [0, 0.5], [-0.5, 0.35], [0.5, 0.35]]) {
    const e = (x - gx) ** 2 + (y - gy) ** 2;
    if (e < 0.1) return [0.9, e < 0.02 && x < gx ? C.grapeHi : C.grape];
  }
  if (kind === "orange") {
    const d = Math.hypot(x, y);
    if (d < 1) return d > 0.85 ? [1, C.peel] : Math.sin(Math.atan2(y, x) * 5) > 0.85 || d < 0.1 ? [1, C.white] : [0.95, C.pulp];
  }
  return null;
}

function createField() {
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0);
  const lift = new Float32Array(CANS.length);

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, dt, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), fizz = c.clamp(o.fizz, 0, 2), splash = c.clamp(o.splash, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); }
    for (let x = 0; x < cols; x++) cx[x] = SW / 2 + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const X = (sx: number) => (((sx - SW / 2) / k + w / 2) / w) * cols - 0.5, Y = (sy: number) => (1 - (1 - sy) / k) * rows - 0.5;
    const put = (i: number, v: number, col: RGB, d = 0.5) => {
      lum[i] = c.clamp(paper ? 1 - v : v);
      r[i] = col[0]; g[i] = col[1]; b[i] = col[2]; depth[i] = d; layer[i] = 0;
    };
    const box = (x0: number, y0: number, x1: number, y1: number, fn: (i: number, sx: number, sy: number) => void) => {
      const a0 = Math.max(0, Math.floor(X(x0))), a1 = Math.min(cols - 1, Math.ceil(X(x1))), b0 = Math.max(0, Math.floor(Y(y0))), b1 = Math.min(rows - 1, Math.ceil(Y(y1)));
      for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) fn(y * cols + x, cx[x], cy[y]);
    };

    const px = SW / 2 + (((pointer.x + 0.5) / cols) * w - w / 2) * k;
    let near = -1;
    if (pointer.inside) { let best = 0.12; CANS.forEach((q, n) => { const d = Math.abs(px - q.x); if (d < best) { best = d; near = n; } }); }
    for (let n = 0; n < CANS.length; n++) lift[n] += ((n === near ? 0.03 : 0) - lift[n]) * Math.min(1, dt * 6);
    const sweep = ((t * 0.2) % 1.6) - 0.3;

    const can = (sx: number, sy: number): Hit | null => {
      for (let n = 0; n < CANS.length; n++) {
        const q = CANS[n], bob = 0.004 * Math.sin(t * 1.2 + n * 1.7) + lift[n], ccy = q.top + CH / 2 - bob;
        const ca = Math.cos(q.tilt), sa = Math.sin(q.tilt), dx = sx - q.x, dy = sy - ccy, lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca;
        if (Math.abs(lx) > CW || Math.abs(ly) > CH / 2 + 0.03) continue;
        const u = lx / CW, v = (ly + CH / 2) / CH, rim = 0.028 * Math.sqrt(Math.max(0, 1 - u * u));
        // The lid: an ellipse of silver with a darker inner ring.
        if (v < 0.07 + rim / CH && v > -0.07 + 0) {
          const e = (u * u) + ((ly + CH / 2 - 0.01) / 0.028) ** 2;
          if (e < 1) return [e > 0.75 ? 0.75 : 0.45 + 0.3 * Math.max(0, -u), e > 0.75 ? C.white : e < 0.35 ? C.silverLo : C.silver];
        }
        if (v < 0.02 || v > 1 + rim / CH) continue;
        if (v > 0.93) return [0.45 + 0.35 * Math.max(0, 1 - Math.abs(u + 0.3)), C.silver];
        // Shading round the cylinder, a gloss sweeping across, and cold drops.
        const shade = 0.55 + 0.4 * Math.max(0, 1 - ((u + 0.35) / 0.8) ** 2) - 0.3 * u * u, gloss = Math.exp(-(((u * 0.5 + 0.5 + n * 0.08 - sweep) / 0.05) ** 2));
        const drop = c.hash(Math.floor(lx * 260), Math.floor((ly + t * 0.01 * (c.hash(Math.floor(lx * 260), 1) > 0.9 ? 1 : 0)) * 200)) > 0.988 && Math.abs(u) < 0.85;
        if (drop) return [0.9, mixc(q.col, C.white, 0.75)];
        // The label: a white wordmark band, the fruit, and small print lines at the bottom.
        const mark = Math.abs(v - 0.24 + u * 0.06) < 0.045 && Math.abs(u) < 0.8 && Math.sin(u * 22) > -0.6;
        if (mark) return [0.95, C.white];
        const lab = label(q.fruit, u, v);
        if (lab) return [lab[0] * shade, lab[1]];
        if ((Math.abs(v - 0.8) < 0.008 || Math.abs(v - 0.86) < 0.008) && Math.abs(u) < 0.5) return [0.8, C.white];
        return [c.clamp(shade + 0.6 * gloss), mixc(q.col, C.white, Math.min(0.7, gloss * 0.8 + 0.15 * Math.max(0, -u - 0.2)))];
      }
      return null;
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        if (sx > 0.45 && sx < 1.55 && sy > 0.26 && sy < FLOOR) { const h = can(sx, sy); if (h) { put(i, h[0], h[1], 0.3); continue; } }
        if (sy > FLOOR) {
          // Wet floor: the cans mirrored in ripples, and a shimmer of light.
          const ry = 2 * FLOOR - sy + 0.003 * Math.sin(sy * 260 + t * 3), rx = sx + 0.004 * Math.sin(sy * 120 - t * 2);
          const m = ry > 0.26 && rx > 0.45 && rx < 1.55 ? can(rx, ry) : null, fade = sst(FLOOR + 0.12, FLOOR, sy);
          if (m) { put(i, m[0] * 0.45 * fade, m[1], 0.7); continue; }
          put(i, 0.1 + 0.12 * Math.max(0, Math.sin(sx * 25 + sy * 300 + t)) * sst(1, FLOOR, sy), mixc(C.blueLo, C.blueHi, 0.3), 0.8);
          continue;
        }
        // Backdrop: deep blue, lighter round the middle, silky swirls in the top corners.
        const halo = Math.exp(-(((sx - 0.9) / 0.8) ** 2) - (((sy - 0.5) / 0.4) ** 2)), swirl = Math.max(0, Math.sin(sx * 5 + sy * 8 + 1.2 * Math.sin(sy * 3 + t * 0.2))) * sst(0.6, 0, Math.min(Math.hypot(sx, sy), Math.hypot(SW - sx, sy)));
        put(i, 0.12 + 0.12 * halo + 0.18 * swirl + 0.03 * c.noise2(sx * 30, sy * 30), mixc(C.blueLo, C.blue, halo * 0.6 + swirl * 0.6), 0.95);
      }
    }

    // Ice cubes at the feet of the cans: pale, faceted, with bright edges.
    for (let q = 0; q < 9; q++) {
      const ix = 0.52 + q * 0.11 + 0.02 * c.hash(q, 1), iy = 0.76 + 0.02 * c.hash(q, 2), s0 = 0.03 + 0.012 * c.hash(q, 3), a = c.hash(q, 4) * 1.5;
      box(ix - s0 * 1.5, iy - s0 * 1.5, ix + s0 * 1.5, iy + s0 * 1.5, (i, sx, sy) => {
        const dx = sx - ix, dy = sy - iy, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a), m = Math.max(Math.abs(u), Math.abs(v));
        if (m < s0) put(i, m > s0 * 0.82 ? 0.95 : 0.5 + 0.25 * (u < 0 ? 1 : 0) + 0.2 * (v < 0 ? 1 : 0), m > s0 * 0.82 ? C.white : mixc(C.iceLo, C.ice, u < 0 ? 0.8 : 0.3), 0.2);
      });
    }
    // Fruit: strawberries at the left, kiwi halves, grapes and an orange slice at the right.
    const fruit = (fx: number, fy: number, rr: number, kind: string) => box(fx - rr * 1.2, fy - rr * 1.3, fx + rr * 1.2, fy + rr * 1.2, (i, sx, sy) => {
      const x = (sx - fx) / rr, y = (sy - fy) / rr, d = Math.hypot(x, y);
      if (kind === "straw") {
        if (y < -0.75 && Math.abs(x) < 0.7 && y > -1.25 && Math.sin(x * 12) > -0.3) return put(i, 0.7, C.leaf, 0.1);
        const e = x * x + (y + 0.15 * x * x) ** 2 * (y > 0 ? 1.4 : 1);
        if (e < 1) return put(i, 0.55 + 0.4 * sst(0.8, -0.6, x + y), (Math.floor(sx * 160) + Math.floor(sy * 120)) % 5 === 0 ? C.seed : C.berry, 0.1);
      }
      if (kind === "kiwi" && d < 1) return put(i, 0.9, d > 0.9 ? C.kiwiSkin : d < 0.3 ? C.kiwiCore : Math.abs(d - 0.5) < 0.06 && Math.sin(Math.atan2(y, x) * 16) > 0.4 ? C.grape : C.kiwi, 0.1);
      if (kind === "grape") for (const [gx, gy] of [[-0.5, -0.3], [0, -0.45], [0.5, -0.3], [-0.6, 0.3], [0, 0.15], [0.55, 0.35], [-0.2, 0.75], [0.3, 0.8]]) {
        const e = (x - gx) ** 2 + (y - gy) ** 2;
        if (e < 0.14) return put(i, 0.7 + 0.3 * (e < 0.03 ? 1 : 0), e < 0.03 && x < gx ? C.grapeHi : C.grape, 0.1);
      }
      if (kind === "orange" && d < 1 && x > -0.2) return put(i, 1, d > 0.86 ? C.peel : Math.sin(Math.atan2(y, x) * 5) > 0.85 ? C.white : C.pulp, 0.1);
    });
    fruit(0.5, 0.73, 0.055, "straw"); fruit(0.585, 0.78, 0.045, "straw"); fruit(0.79, 0.76, 0.05, "kiwi");
    fruit(1.24, 0.74, 0.06, "grape"); fruit(1.52, 0.72, 0.07, "orange"); fruit(1.48, 0.6, 0.03, "straw");

    // Splashes thrown up at both sides, falling back in arcs of drops.
    for (const side of [-1, 1]) for (let q = 0; q < 60; q++) {
      const ph = (t * 0.45 + c.hash(q, side + 5)) % 1, ang = (0.25 + 0.9 * c.hash(q, 7)) * side, sp = (0.25 + 0.25 * c.hash(q, 8)) * splash;
      const sx = (side < 0 ? 0.48 : 1.52) + Math.sin(ang) * sp * ph, sy = 0.72 - Math.cos(ang) * sp * ph + 0.6 * ph * ph;
      const gx = Math.round(X(sx)), gy = Math.round(Y(sy));
      if (gx >= 0 && gx < cols && gy >= 0 && gy < rows && sy < FLOOR) put(gy * cols + gx, 1 - ph * 0.5, ph < 0.3 ? C.white : C.water, 0.1);
    }
    // Bubbles rising through the blue, as small rings.
    for (let q = 0; q < Math.round(40 * fizz); q++) {
      const ph = (t * (0.05 + 0.05 * c.hash(q, 1)) + c.hash(q, 2)) % 1, bx = (c.hash(q, 3) < 0.5 ? 0.2 + 0.3 * c.hash(q, 4) : 1.45 + 0.3 * c.hash(q, 4)) + 0.01 * Math.sin(t * 2 + q);
      const by = 0.85 - ph * 0.7, rr = 0.006 + 0.008 * c.hash(q, 5);
      box(bx - rr, by - rr, bx + rr, by + rr, (i, sx, sy) => { const d = Math.hypot(sx - bx, sy - by) / rr; if (d < 1 && d > 0.55) put(i, 0.9 - ph * 0.4, C.water, 0.05); });
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.65 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function SodaSplash(props: SodaSplashProps) {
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
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Four fruit soda cans in red, green, purple and orange lean together in a splash of water with ice, fruit and rising bubbles on royal blue, drawn in coloured text characters"} />
    </div>
  );
}
