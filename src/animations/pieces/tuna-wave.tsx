"use client";
// AsciiUI · Tuna wave · https://asciiui.site/animations/tuna-wave
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "tuna-wave",
  name: "Tuna wave",
  job: "Hero backgrounds",
  use: "A school of great fish sweeps past a red sun and a startled girl",
  description: "An editorial print in fine, colourful glyphs on cream paper. A school of big navy and silver fish swims in a tight stack past a grainy orange sun, their bodies rippling and their round eyes following your pointer. Waves curl in with white foam, leaves blow past, and below the fish a girl with wild black hair and wide eyes looks out, blinking now and then. The left side stays calm for your headline.",
  tags: ["illustration", "editorial", "print", "fish", "ocean", "wave", "sun", "character", "light", "colourful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type TunaWaveProps = PieceProps & {
  /** How fast the fish swim and the waves roll, 0 to 2. */
  current?: number;
  /** How much white foam the waves throw, 0 to 2. */
  foam?: number;
  /** The paper behind the glyphs. Pass transparent to draw on your own page instead. */
  paperColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { current: 1, foam: 1, paperColor: "#F1E8D8" };

type Live = TunaWaveProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const E = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;

const SW = 16 / 9, FOCUS = 1.25;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  paper: hex("#C8B898"), sun: hex("#F06A1C"), sunLo: hex("#D04A10"), navy: hex("#1E3452"), navyLo: hex("#0E1A2C"), steel: hex("#5A7290"),
  belly: hex("#C8CED4"), bellyHi: hex("#F4F6F8"), gold: hex("#E8A838"), iris: hex("#E8D8A8"), ink: hex("#141A22"),
  wave: hex("#2E4E78"), waveHi: hex("#7A98C0"), foam: hex("#F8F4EA"), skin: hex("#E8B494"), skinLo: hex("#B07A5C"), cheek: hex("#E8A090"),
  hair: hex("#1A1C22"), hairHi: hex("#4A5060"), eyeW: hex("#FFFFFF"), brown: hex("#8A5A2A"), robe: hex("#EDE6DA"), robeLo: hex("#A8A090"),
};
/** Each fish: head x, head y, length, depth, angle. Back to front. */
const FISH = [
  [1.56, 0.2, 0.42, 0.1, -0.12], [1.04, 0.13, 0.72, 0.13, -0.1], [1.0, 0.34, 0.76, 0.145, -0.04], [1.24, 0.47, 0.66, 0.13, -0.08], [1.14, 0.6, 0.56, 0.11, 0.02],
] as const;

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

type Hit = [number, number, RGB];

function createField() {
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0), lookX = 0, lookY = 0, swim = 0;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, dt, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), current = c.clamp(o.current, 0, 2), foam = c.clamp(o.foam, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); }
    const vw = w * k, mid = Math.min(Math.max(FOCUS, vw / 2), SW - vw / 2);
    for (let x = 0; x < cols; x++) cx[x] = mid + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const X = (sx: number) => (((sx - mid) / k + w / 2) / w) * cols - 0.5, Y = (sy: number) => (1 - (1 - sy) / k) * rows - 0.5;
    const put = (i: number, a: number, s: number, col: RGB, d = 0.5) => {
      const m = 0.92 - 0.4 * c.clamp(s), pale = paper && d < 0.9 ? 1 - 0.45 * sst(170, 250, 0.3 * col[0] + 0.59 * col[1] + 0.11 * col[2]) : 1;
      lum[i] = c.clamp(paper ? a * pale * (0.6 + 0.4 * s) : a * (0.95 - 0.5 * s));
      r[i] = col[0] * m; g[i] = col[1] * m; b[i] = col[2] * m; depth[i] = d; layer[i] = 0;
    };
    const box = (x0: number, y0: number, x1: number, y1: number, fn: (i: number, sx: number, sy: number) => void) => {
      const a0 = Math.max(0, Math.floor(X(x0))), a1 = Math.min(cols - 1, Math.ceil(X(x1))), b0 = Math.max(0, Math.floor(Y(y0))), b1 = Math.min(rows - 1, Math.ceil(Y(y1)));
      for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) fn(y * cols + x, cx[x], cy[y]);
    };

    swim += dt * current;
    // Every eye turns towards the pointer, or wanders when it is away.
    const px = mid + (((pointer.x + 0.5) / cols) * w - w / 2) * k, py = 1 - (1 - (pointer.y + 0.5) / rows) * k;
    lookX += ((pointer.inside ? c.clamp((px - 1.2) * 2, -1, 1) : Math.sin(t * 0.4) * 0.6) - lookX) * Math.min(1, dt * 4);
    lookY += ((pointer.inside ? c.clamp((py - 0.5) * 2, -1, 1) : Math.cos(t * 0.3) * 0.3) - lookY) * Math.min(1, dt * 4);
    const blink = (t % 4.3) < 0.14;

    const eye = (sx: number, sy: number, ex: number, ey: number, rr: number): Hit | null => {
      const d = Math.hypot(sx - ex, sy - ey) / rr;
      if (d > 1) return null;
      if (d > 0.84) return [1, 0.9, C.ink];
      const pd = Math.hypot(sx - ex - lookX * rr * 0.25, sy - ey - lookY * rr * 0.25) / rr;
      if (pd < 0.3) return Math.hypot(sx - ex - lookX * rr * 0.25 + rr * 0.1, sy - ey - lookY * rr * 0.25 + rr * 0.1) / rr < 0.09 ? [0.5, 0, C.eyeW] : [1, 0.95, C.ink];
      return [1, 0.15 + 0.3 * pd, pd < 0.55 ? C.gold : C.iris];
    };

    /** One fish in its own frame: u from the nose (0) to the tail (1), v across. */
    const fish = (sx: number, sy: number, f: readonly number[], n: number): Hit | null => {
      const [hx, hy, L, H, ang] = f, drift = 0.01 * Math.sin(swim * 0.7 + n), ca = Math.cos(ang), sa = Math.sin(ang);
      const dx = sx - hx - drift, dy = sy - hy, lu = dx * ca + dy * sa, lv = -dx * sa + dy * ca, u = lu / L;
      if (u < -0.02 || u > 1.08) return null;
      const v = lv - 0.012 * Math.sin(u * 6 - swim * 3) * u;
      const half = H * (u < 0.85 ? Math.sin(Math.PI * Math.min(1, (u + 0.04) / 0.95) ** 0.6) * (1 - 0.55 * sst(0.6, 0.85, u)) : 0);
      // The forked tail.
      if (u > 0.82) {
        const spread = (u - 0.82) * 1.6 * H / 0.26;
        if (Math.abs(Math.abs(v) - spread * 0.85) < H * 0.16 * (1.1 - (u - 0.82) / 0.26) && u < 1.08) return [1, 0.75, C.navy];
        if (Math.abs(v) < H * 0.12 && u < 0.9) return [1, 0.7, C.navy];
        return null;
      }
      // The dorsal fin and its little finlets.
      if (v < -half && v > -half - H * 0.35 * sst(0.32, 0.4, u) * sst(0.55, 0.42, u) && u > 0.32 && u < 0.55) return [1, 0.8, C.navyLo];
      if (Math.abs(v) > half) return null;
      const e = eye(sx, sy, hx + drift + (L * 0.14) * ca - (-H * 0.18) * sa, hy + (L * 0.14) * sa + (-H * 0.18) * ca, H * 0.3);
      if (e) return e;
      // Open mouth, gill line, lateral line, scales: navy back, silver belly.
      if (u < 0.07 && Math.abs(v - H * 0.15) < H * 0.13 * (1 - u / 0.07)) return [1, 0.95, C.ink];
      if (Math.abs(u - 0.27 - 0.05 * (v / H) ** 2) < 0.006) return [1, 0.85, C.navyLo];
      if (Math.abs(v - H * 0.08 + 0.02 * Math.sin(u * 9) * H) < 0.003 && u > 0.3) return [1, 0.6, C.gold];
      const back = sst(H * 0.15, -H * 0.25, v), scale = Math.sin(lu * 260 + Math.sin(lv * 200) * 2) > 0.6 ? 1 : 0;
      const rim = Math.abs(v) > half * 0.88 ? 1 : 0;
      if (rim) return [1, 0.9, C.navyLo];
      return [1, 0.2 + 0.55 * back + 0.15 * scale, mixc(mixc(C.bellyHi, C.belly, 0.5 + 0.5 * scale), back > 0.7 ? C.navy : C.steel, back)];
    };

    const girl = (sx: number, sy: number): Hit | null => {
      const fx = 1.28, fy = 0.8;
      const face = E(sx, sy, fx, fy, 0.125, 0.16);
      const hairMass = E(sx, sy, fx, fy - 0.06, 0.2 + 0.025 * c.noise2(sy * 20, t * 0.3), 0.17) < 1 && sy < 0.97;
      const fringe = sy < fy - 0.095 + 0.025 * Math.abs(Math.sin((sx - fx) * 55)) + 0.01 * Math.sin(t * 1.3 + sx * 9);
      if (face < 1 && !fringe) {
        for (const ex of [fx - 0.055, fx + 0.055]) {
          if (blink && Math.abs(sy - (fy - 0.01)) < 0.004 && Math.abs(sx - ex) < 0.03) return [1, 0.9, C.ink];
          if (!blink) { const ee = E(sx, sy, ex, fy - 0.01, 0.04, 0.032); if (ee < 1) { if (ee > 0.8) return [1, 0.9, C.ink]; const ir = eye(sx, sy, ex, fy - 0.008, 0.025); return ir ?? [0.5, 0.05, C.eyeW]; } }
          if (Math.abs(sy - (fy - 0.052) + 0.15 * (sx - ex) ** 2 * 40) < 0.004 && Math.abs(sx - ex) < 0.035) return [1, 0.8, C.hair];
        }
        if (Math.abs(sx - fx - 0.003) < 0.003 && sy > fy + 0.03 && sy < fy + 0.045) return [1, 0.6, C.skinLo];
        if (E(sx, sy, fx, fy + 0.08, 0.012, 0.006) < 1) return [1, 0.6, C.cheek];
        if (c.hash(Math.floor(sx * 300), Math.floor(sy * 300)) > 0.93 && E(sx, sy, fx, fy + 0.035, 0.08, 0.02) < 1) return [1, 0.5, C.brown];
        return [1, 0.25 + 0.35 * sst(0.4, 1, face) + 0.15 * sst(fx - 0.03, fx + 0.1, sx), face > 0.85 ? C.skinLo : C.skin];
      }
      if (sy > 0.95 && Math.abs(sx - fx) < 0.24) {
        const vline = Math.abs(Math.abs(sx - fx) - (sy - 0.95) * 0.9) < 0.006;
        return [0.8, vline ? 0.7 : 0.15 + 0.2 * Math.abs(sx - fx) / 0.22, vline ? C.robeLo : C.robe];
      }
      if (hairMass || (face < 1 && fringe)) {
        const strand = 0.5 + 0.5 * Math.sin((sx - fx) * 180 + Math.sin(sy * 30) * 2);
        return [1, 0.75 + 0.2 * strand, strand > 0.9 ? C.hairHi : C.hair];
      }
      return null;
    };

    const wy = swim * 0.15;
    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        let hit: Hit | null = null;
        if (sx > 1.03 && sy > 0.6) hit = girl(sx, sy);
        if (!hit && sx > 0.6) for (let n = FISH.length - 1; n >= 0 && !hit; n--) hit = fish(sx, sy, FISH[n], n);
        if (hit) { put(i, hit[0], hit[1], hit[2], 0.3); continue; }
        // Waves curling in at the right and the bottom: blue bands, white crests and claws of foam.
        const wave = sx > 1.42 ? 0.3 + 0.55 * sst(1.42, 1.78, sx) - 0.08 * Math.sin(sy * 10 + wy) : sx > 0.85 ? 0.9 - 0.15 * sst(0.85, 1.3, sx) + 0.03 * Math.sin(sx * 14 + wy * 3) : 2;
        const inWave = sx > 1.42 ? sx > 1.42 + (1 - sy) * 0.3 + 0.03 * Math.sin(sy * 18 + wy * 2) : sy > wave;
        if (inWave && sx > 0.85) {
          const band = Math.sin((sx * 0.8 + sy) * 70 + Math.sin(sy * 6 + wy) * 5), crest = c.noise2(sx * 18 - wy, sy * 18) > 0.35 - 0.2 * foam;
          if (crest) put(i, 0.55, 0.05, C.foam, 0.6);
          else put(i, 0.85, band > 0.6 ? 0.3 : 0.65, band > 0.6 ? C.waveHi : C.wave, 0.6);
          continue;
        }
        // The orange sun, grainy like a print, and the paper.
        const sun = Math.hypot(sx - 1.13, sy - 0.33);
        if (sun < 0.25) { const grain = c.hash(x, y) * 0.3; put(i, 0.75 + grain, 0.15 + grain, sun > 0.24 ? C.sunLo : mixc(C.sun, C.sunLo, grain), 0.8); continue; }
        put(i, 0.06 + 0.05 * c.hash(x * 3, y * 7) + 0.03 * c.noise2(sx * 8, sy * 8), 0.05, C.paper, 0.95);
      }
    }
    // Leaves and splinters blown across from the right.
    for (let q = 0; q < 16; q++) {
      const ph = (swim * (0.05 + 0.03 * c.hash(q, 1)) + c.hash(q, 2)) % 1, lx = 1.9 - ph * 1.6, ly = 0.1 + 0.8 * c.hash(q, 3) + 0.04 * Math.sin(ph * 12 + q), a = -0.6 + 0.3 * Math.sin(t + q), L = 0.025;
      box(lx - L, ly - L, lx + L, ly + L, (i, sx, sy) => {
        const dx = sx - lx, dy = sy - ly, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a);
        if ((u / L) ** 2 + (v / (L * 0.28)) ** 2 < 1) put(i, 1, 0.7, Math.abs(v) < L * 0.06 ? C.steel : C.navy, 0.1);
      });
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.65 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function TunaWave(props: TunaWaveProps) {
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
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A school of big navy and silver fish sweeps past an orange sun and curling waves above a girl with wild black hair and wide eyes, on cream paper, drawn in coloured text characters"} />
    </div>
  );
}
