"use client";
// AsciiUI · Ink cloud · https://asciiui.site/animations/ink-cloud
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "ink-cloud",
  name: "Ink cloud",
  job: "Hero backgrounds",
  use: "An engraved storm cloud of swirls trails tendrils past an orange sun",
  description: "A hand-engraved scene in fine glyphs on cream paper. A great cloud built from turning ink swirls hangs in front of a grainy orange sun, its tendrils streaming out and waving in the wind. Birds cross the sky, hatched mountains run along the horizon between black pines, and a big shaggy figure stands among the trees. The swirls nearest your pointer turn faster. The left side stays calm for your headline.",
  tags: ["illustration", "engraving", "cloud", "sun", "mountains", "studio", "editorial", "light", "ink", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type InkCloudProps = PieceProps & {
  /** How fast the swirls turn and the tendrils wave, 0 to 2. */
  wind?: number;
  /** How many birds fly, 0 to 2. */
  birds?: number;
  /** The paper behind the glyphs. Pass transparent to draw on your own page instead. */
  paperColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { wind: 1, birds: 1, paperColor: "#F3ECE0" };

type Live = InkCloudProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

const SW = 16 / 9, FOCUS = 1.2, HORIZON = 0.84;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = { paper: hex("#C8BCA8"), ink: hex("#1C1A18"), inkMid: hex("#5A5650"), inkLo: hex("#9A948A"), sun: hex("#F0601A"), sunLo: hex("#D84810"), hill: hex("#8A847A") };
/** The cloud as a cluster of round puffs: x, y, radius. */
const PUFFS = [[1.0, 0.42, 0.13], [1.12, 0.3, 0.12], [1.25, 0.27, 0.1], [1.33, 0.38, 0.12], [1.2, 0.44, 0.14], [1.05, 0.55, 0.1], [1.22, 0.58, 0.11], [1.36, 0.52, 0.09], [0.93, 0.33, 0.08], [1.1, 0.2, 0.07]] as const;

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
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0), spin = 0, hotX = -9, hotY = -9;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, dt, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), wind = c.clamp(o.wind, 0, 2), birds = c.clamp(o.birds, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); }
    const vw = w * k, mid = Math.min(Math.max(FOCUS, vw / 2), SW - vw / 2);
    for (let x = 0; x < cols; x++) cx[x] = mid + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const X = (sx: number) => (((sx - mid) / k + w / 2) / w) * cols - 0.5, Y = (sy: number) => (1 - (1 - sy) / k) * rows - 0.5;
    // Ink on paper: v is how much ink, 0 to 1.
    const put = (i: number, v: number, col: RGB, d = 0.5) => {
      lum[i] = c.clamp(paper ? v : 1 - v * 0.85);
      r[i] = col[0]; g[i] = col[1]; b[i] = col[2]; depth[i] = d; layer[i] = 0;
    };
    const dot = (sx: number, sy: number, v: number, col: RGB) => { const gx = Math.round(X(sx)), gy = Math.round(Y(sy)); if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) put(gy * cols + gx, v, col, 0.1); };

    spin += dt * wind;
    const px = mid + (((pointer.x + 0.5) / cols) * w - w / 2) * k, py = 1 - (1 - (pointer.y + 0.5) / rows) * k;
    hotX += ((pointer.inside ? px : -9) - hotX) * Math.min(1, dt * 3); hotY += ((pointer.inside ? py : -9) - hotY) * Math.min(1, dt * 3);

    /** The cloud: puffs whose insides are engraved as turning spirals, darker on the shaded underside. */
    const cloud = (sx: number, sy: number): number => {
      let inside = -1, best = 9, pcx = 0, pcy = 0, pr = 1;
      for (const [qx, qy, qr] of PUFFS) {
        const d = Math.hypot(sx - qx, (sy - qy) * 1.1) / (qr * (1 + 0.08 * c.noise2(sx * 30, sy * 30)));
        if (d < 1) { inside = 1; if (d < best) { best = d; pcx = qx; pcy = qy; pr = qr; } }
      }
      if (inside < 0) return -1;
      if (best > 0.9) return 1;
      // Small swirls on a jittered grid inside the puff, each a spiral of ink lines.
      const cell = 0.045, gx = Math.floor(sx / cell), gy = Math.floor(sy / cell);
      let sd = 9, scx = 0, scy = 0, sr = cell;
      for (let a = -1; a <= 1; a++) for (let bb = -1; bb <= 1; bb++) {
        const ux = gx + a, uy = gy + bb, qx = (ux + 0.5 + 0.4 * (c.hash(ux, uy) - 0.5)) * cell, qy = (uy + 0.5 + 0.4 * (c.hash(uy, ux + 7) - 0.5)) * cell, d = Math.hypot(sx - qx, sy - qy);
        if (d < sd) { sd = d; scx = qx; scy = qy; sr = cell * (0.55 + 0.3 * c.hash(ux + 3, uy)); }
      }
      const near = 1 + 2.5 * Math.exp(-((scx - hotX) ** 2 + (scy - hotY) ** 2) / 0.01);
      const ang = Math.atan2(sy - scy, sx - scx), turn = spin * 0.5 * near * (c.hash(Math.floor(scx * 99), 2) > 0.5 ? 1 : -1);
      const spiral = (((sd / sr) * 4 - (ang + turn) / (2 * Math.PI)) % 1 + 1) % 1;
      const shadow = sst(-0.4, 0.9, (sy - pcy) / pr + 0.4 * (pcx - sx) / pr);
      const line = spiral < 0.28 + 0.25 * shadow, rim = Math.abs(sd - sr) < 0.0035;
      return rim ? 0.95 : sd > sr ? 0.45 + 0.5 * shadow : line ? 0.75 + 0.25 * shadow : 0.12 + 0.45 * shadow;
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        // Pines and the big shaggy figure, black against the hills; then the dark ground.
        if (sy > HORIZON) { put(i, 0.92 + 0.08 * c.hash(x, y), C.ink, 0.6); continue; }
        let tree = false;
        for (const [tx, th, tw] of [[0.04, 0.24, 0.05], [0.1, 0.17, 0.035], [0.16, 0.12, 0.03], [0.66, 0.07, 0.022], [1.4, 0.1, 0.028], [1.58, 0.16, 0.035], [1.66, 0.25, 0.05], [1.74, 0.2, 0.04]] as const) {
          const up = HORIZON - sy;
          if (up > 0 && up < th && Math.abs(sx - tx) < tw * (1 - up / th) * (0.75 + 0.25 * Math.abs(Math.sin(up * 90)))) { tree = true; break; }
          if (up > 0 && up < th + 0.02 && Math.abs(sx - tx) < 0.004) { tree = true; break; }
        }
        const fx = 1.5 + 0.002 * Math.sin(t * 0.6), fy = HORIZON;
        const figure = Math.hypot((sx - fx) / 0.03, (sy - (fy - 0.105)) / 0.022) < 1 || (Math.abs(sx - fx) < 0.035 - 0.01 * sst(fy - 0.08, fy - 0.03, sy) && sy > fy - 0.095 && sy < fy - 0.03) ||
          (Math.abs(sx - fx - 0.012 + 0.008 * Math.sin(t * 0.8)) < 0.011 && sy > fy - 0.04) || (Math.abs(sx - fx + 0.014) < 0.011 && sy > fy - 0.04) ||
          (Math.abs(sx - fx - 0.042 + (sy - fy + 0.08) * 0.15) < 0.009 && sy > fy - 0.085 && sy < fy - 0.025);
        if (tree || figure) { put(i, 1, C.ink, 0.3); continue; }
        // The cloud in front of the sun.
        const cl = sx > 0.75 && sx < 1.55 && sy < 0.72 ? cloud(sx, sy) : -1;
        if (cl >= 0) { put(i, cl, cl > 0.6 ? C.ink : C.inkMid, 0.3); continue; }
        // Tendrils streaming off to the right and waving in the wind.
        let tendril = 0;
        for (let n = 0; n < 9; n++) {
          const y0 = 0.22 + n * 0.045 + 0.02 * c.hash(n, 1), x0 = 1.3 + 0.06 * c.hash(n, 2), len = 0.28 + 0.22 * c.hash(n, 3), u = (sx - x0) / len;
          if (u < 0 || u > 1) continue;
          const yy = y0 + 0.035 * Math.sin(u * 9 + spin * 1.4 + n) * u + 0.04 * u * (c.hash(n, 4) - 0.5), thick = 0.016 * (1 - u) + 0.003;
          const d = Math.abs(sy - yy);
          if (d < thick) tendril = Math.max(tendril, d > thick * 0.55 ? 1 : 0.45 + 0.4 * Math.max(0, Math.sin((sx - x0) * 300)));
        }
        if (tendril) { put(i, tendril, tendril > 0.8 ? C.ink : C.inkMid, 0.3); continue; }
        // Hatched mountains along the horizon.
        const ridge = HORIZON - 0.1 - 0.06 * Math.abs(Math.sin(sx * 4.2 + 0.5)) - 0.03 * c.noise2(sx * 9, 3) - 0.015 * c.noise2(sx * 30, 5);
        if (sy > ridge) {
          const hatch = Math.sin((sx + sy * 1.6) * 260) > 0.4 && c.noise2(sx * 20, sy * 20) > -0.3, edge = sy - ridge < 0.004;
          put(i, edge ? 0.8 : hatch ? 0.35 + 0.3 * sst(ridge, HORIZON, sy) : 0.06, edge ? C.inkMid : C.hill, 0.7);
          continue;
        }
        // The grainy orange sun and the paper.
        const sun = Math.hypot(sx - 1.4, sy - 0.28);
        if (sun < 0.19) { const grain = c.hash(x * 7, y * 3); put(i, 0.55 + 0.4 * grain, grain > 0.85 ? C.sunLo : C.sun, 0.8); continue; }
        put(i, 0.03 + 0.04 * c.hash(x * 3, y * 5) * (c.noise2(sx * 6, sy * 6) > 0.2 ? 1 : 0.3), C.paper, 0.95);
      }
    }

    // Birds crossing the sky, wings beating.
    for (let q = 0; q < Math.round(8 * birds); q++) {
      const ph = (t * (0.025 + 0.015 * c.hash(q, 1)) + c.hash(q, 2)) % 1, bx = -0.1 + ph * 2, by = 0.1 + 0.55 * c.hash(q, 3) + 0.02 * Math.sin(ph * 20 + q);
      const flap = Math.sin(t * 9 + q * 2), span = 0.016;
      for (let s = -1; s <= 1; s += 0.1) dot(bx + s * span, by - Math.abs(s) * span * 0.6 * flap + Math.abs(s) * 0.004, 1, C.ink);
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.65 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function InkCloud(props: InkCloudProps) {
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
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "An engraved cloud of turning ink swirls trails tendrils past a grainy orange sun above hatched mountains, black pines and a big shaggy figure, on cream paper, drawn in text characters"} />
    </div>
  );
}
