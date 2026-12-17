"use client";
// AsciiUI · Aurora range · https://asciiui.site/animations/aurora-range
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "aurora-range",
  name: "Aurora range",
  job: "Hero backgrounds",
  use: "Northern lights over a mountain range and a still lake",
  description: "Curtains of aurora fold slowly over four ridges of mountains, lit from above, and a still lake mirrors them with a small ripple. A calm night for focus apps, wellness and night-mode launches.",
  tags: ["landscape", "aurora", "night", "mountains", "lake", "calm", "hero"],
  aspect: "16 / 9",
  defaultPreset: "halftone",
  posterT: 7,
  loopSeconds: 20,
  fps: 60,
  layers: ["Ground", "Sky", "Aurora"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type AuroraRangeProps = PieceProps & {
  /** How strong the aurora is, 0 (a clear night) to 1. */
  aurora?: number;
  /** "aurora": green to violet on a cold night. "dawn": pale curtains over a rose sky low down. */
  scheme?: "aurora" | "dawn";
  /** The still lake in the lower fifth that mirrors the range and the sky. */
  lake?: boolean;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { aurora: 0.85, scheme: "aurora" as "aurora" | "dawn", lake: true };

type Live = AuroraRangeProps & typeof defaults;
type RGB = readonly [number, number, number];

const TAU = Math.PI * 2, LOOP = 20, SHORE = 0.8;
const SCHEMES: Record<"aurora" | "dawn", { high: RGB; low: RGB; mist: RGB; key: RGB; crown: RGB; star: RGB; rim: RGB; ridges: readonly RGB[] }> = {
  aurora: { high: [5, 7, 15], low: [38, 62, 104], mist: [150, 178, 220], key: [91, 245, 176], crown: [156, 123, 255], star: [220, 230, 255], rim: [130, 240, 205],
    ridges: [[130, 152, 196], [62, 78, 116], [30, 38, 62], [12, 15, 28]] },
  dawn: { high: [20, 26, 56], low: [214, 140, 132], mist: [240, 196, 196], key: [190, 255, 214], crown: [255, 170, 214], star: [255, 236, 230], rim: [255, 214, 190],
    ridges: [[176, 140, 160], [104, 82, 112], [54, 44, 70], [22, 18, 34]] },
};
// Far to near: base (share of rows), height, noise frequency, density.
const RIDGES = [[0.57, 0.16, 2.1, 0.28], [0.65, 0.14, 3.2, 0.4], [0.72, 0.11, 4.6, 0.55], [0.79, 0.08, 6.4, 0.75]] as const;

/** 1 inside the safe area, easing to 0 over a few % outside it. */
function veilOf(sa: SafeArea | undefined, cols: number, rows: number, out: Float32Array) {
  out.fill(0);
  if (!sa) return;
  const x0 = sa.x / 100, x1 = (sa.x + sa.w) / 100, y0 = sa.y / 100, y1 = (sa.y + sa.h) / 100, e = 0.06;
  for (let y = 0, i = 0; y < rows; y++) {
    const ny = (y + 0.5) / rows, vy = Math.min(Math.max(0, (ny - y0 + e) / e), Math.max(0, (y1 + e - ny) / e), 1);
    for (let x = 0; x < cols; x++, i++) {
      const nx = (x + 0.5) / cols, vx = Math.min(Math.max(0, (nx - x0 + e) / e), Math.max(0, (x1 + e - nx) / e), 1);
      out[i] = vx * vy;
    }
  }
}

function createField() {
  let key = "", ridge = new Float32Array(0), star = new Float32Array(0), veil = new Float32Array(0);
  let curtain = new Float32Array(0), fold = new Float32Array(0), px = 0.4, active = 0;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, t, lum, r, g, b, alpha, layer, depth, pointer } = c;
    const k = `${cols}x${rows}|${c.seed}|${JSON.stringify(o.safeArea ?? null)}`;
    if (k !== key) {
      // Static layers, once per size: the ridge lines, the stars and the safe-area veil.
      key = k;
      ridge = new Float32Array(4 * cols); star = new Float32Array(cols * rows); veil = new Float32Array(cols * rows);
      curtain = new Float32Array(cols); fold = new Float32Array(cols);
      for (let q = 0; q < 4; q++) {
        const [base, h, f] = RIDGES[q];
        for (let x = 0; x < cols; x++) {
          const n = c.fbm(((x + 0.5) / cols) * f + q * 7.3, q * 3.1, 0.5, 5);
          ridge[q * cols + x] = rows * (base - h * Math.min(1, Math.max(0, 1 - Math.abs(n * 1.7))));
        }
      }
      const p = Math.min(0.02, (0.012 * 14000) / (cols * rows));
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
        const h = c.hash(x, y, c.seed + 17);
        // Steady stars are positive; a quarter twinkle, stored negative with their phase.
        star[i] = y < rows * 0.42 && h < p ? (c.hash(x, y, c.seed + 18) < 0.25 ? -(0.1 + c.hash(y, x, 19) * 0.9) : 0.16 + 0.26 * (h / p)) : 0;
      }
      veilOf(o.safeArea, cols, rows, veil);
    }

    const S = SCHEMES[o.scheme] ?? SCHEMES.aurora, w = (TAU * t) / LOOP, aur = c.clamp(o.aurora);
    const breathe = 0.82 + 0.18 * Math.sin(2 * w);
    // The pointer leans the curtains towards it; with no pointer an autopilot wanders slowly (one lap per loop).
    const dt = Math.min(0.05, c.dt || 0);
    active += ((pointer.inside ? 1 : 0) - active) * (1 - Math.exp(-4 * dt));
    const target = pointer.inside ? pointer.x / cols : 0.42 + 0.22 * Math.sin(w);
    px += (target - px) * (pointer.inside ? 1 - Math.exp(-5 * dt) : 1);

    // The aurora per column: where its lower fold hangs, and how bright its rays are.
    for (let x = 0; x < cols; x++) {
      const nx = (x + 0.5) / cols, near = Math.exp(-(((nx - px) / 0.14) ** 2)) * (0.3 + 0.7 * active);
      // The fold leans: lower on the left, rising to the right, so the curtain reads as one sheet seen at an angle.
      fold[x] = 0.4 - 0.12 * nx + 0.045 * Math.sin(nx * 5.1 + w) + 0.022 * Math.sin(nx * 11.3 - 2 * w + 1.2) - 0.04 * near;
      const env = 0.15 + 0.85 * Math.exp(-(((nx - 0.4) / 0.34) ** 2));
      const band = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(nx * 7.4 - w + 1.3 * Math.sin(nx * 3.1 + w)));
      const rays = 0.55 + 0.45 * Math.sin(nx * 70 + 1.6 * Math.sin(nx * 9 - 3 * w)) ** 2;
      curtain[x] = aur * env * band * rays * breathe * (1 + 0.35 * near);
    }

    const shoreRow = o.lake ? Math.round(rows * SHORE) : rows;
    for (let y = 0, i = 0; y < shoreRow; y++) {
      const ny = (y + 0.5) / rows, sk = Math.min(1, ny / 0.72);
      const sr = S.high[0] + (S.low[0] - S.high[0]) * sk * sk, sg = S.high[1] + (S.low[1] - S.high[1]) * sk * sk, sb = S.high[2] + (S.low[2] - S.high[2]) * sk * sk;
      for (let x = 0; x < cols; x++, i++) {
        let hit = -1, top = 0;
        for (let q = 3; q >= 0; q--) { top = ridge[q * cols + x]; if (y + 0.5 >= top) { hit = q; break; } }
        if (hit >= 0) {
          // Ground: nearer ridges are darker and denser. Mist pools at the foot of each ridge, so the next ridge's crest
          // cuts dark against it, and every crest catches a little of the aurora's light from above.
          const C = S.ridges[hit], haze = (3 - hit) / 3, below = y + 0.5 - top;
          const next = hit < 3 ? ridge[(hit + 1) * cols + x] - (y + 0.5) : rows;
          const rim = below < 1.2 ? curtain[x] * (0.45 + 0.55 * haze) : 0, mist = Math.exp(-next / (rows * 0.03)) * (0.45 + 0.4 * haze);
          lum[i] = c.clamp(RIDGES[hit][3] * (1 - 0.4 * mist) + rim * 0.5);
          const m = rim * 0.8, u = mist * 0.85;
          r[i] = C[0] + (S.rim[0] - C[0]) * m + (S.mist[0] - C[0]) * u; g[i] = C[1] + (S.rim[1] - C[1]) * m + (S.mist[1] - C[1]) * u; b[i] = C[2] + (S.rim[2] - C[2]) * m + (S.mist[2] - C[2]) * u;
          layer[i] = 0; depth[i] = 0.35 + 0.15 * haze;
          continue;
        }
        // Sky: a faint haze of dots that thickens towards the horizon, stars, and the aurora over them.
        const d = fold[x] - ny, prof = d > 0 ? Math.exp(-d / 0.17) : Math.exp(d / 0.035), a = curtain[x] * prof;
        let l = 0.02 + 0.16 * sk * sk * sk * sk, cr = sr, cg = sg, cb = sb;
        const s = star[i];
        if (s !== 0 && a < 0.25) {
          const v = s > 0 ? s : 0.26 + 0.2 * Math.sin((2 + ((x + y) % 3)) * w + -s * TAU);
          if (v > l) { l = v; cr = S.star[0]; cg = S.star[1]; cb = S.star[2]; }
        }
        if (a > 0.02) {
          const up = c.clamp(d / 0.24), m = c.clamp(a * 1.6);
          cr += (S.key[0] + (S.crown[0] - S.key[0]) * up - cr) * m;
          cg += (S.key[1] + (S.crown[1] - S.key[1]) * up - cg) * m;
          cb += (S.key[2] + (S.crown[2] - S.key[2]) * up - cb) * m;
          l = Math.max(l, Math.min(0.92, a * 1.6));
        }
        lum[i] = l; r[i] = cr; g[i] = cg; b[i] = cb; layer[i] = a > 0.06 ? 2 : 1; depth[i] = a > 0.06 ? 0.15 : 1;
      }
    }

    if (o.lake) {
      // The lake: each row copies the row it mirrors, shifted by a ripple that grows towards the viewer.
      for (let y = shoreRow, i = y * cols; y < rows; y++) {
        const ny = (y + 0.5) / rows, far = (ny - SHORE) / (1 - SHORE);
        // Compressed 2.4×, so the lake holds the aurora too, not only the ridges just above the shore.
        const src = Math.max(0, Math.round(shoreRow - (y - shoreRow + 1) * 2.1)) * cols;
        const shift = Math.round(cols * (0.002 + 0.006 * far) * Math.sin(y * 2.3 + 3 * w) + cols * 0.002 * Math.sin(y * 0.7 - 2 * w));
        const dim = 0.72 - 0.22 * far;
        for (let x = 0; x < cols; x++, i++) {
          const j = src + Math.min(cols - 1, Math.max(0, x + shift));
          lum[i] = y === shoreRow ? 0.3 : lum[j] * dim * (0.7 + 0.3 * Math.sin(y * 3.1 + x * 0.05 + 2 * w));
          r[i] = r[j] * 0.8; g[i] = g[j] * 0.85; b[i] = Math.min(255, b[j] * 0.9 + 14);
          layer[i] = 1; depth[i] = 0.2;
        }
      }
    }

    // The safe area: thinner, dimmer glyphs where the headline sits.
    if (o.safeArea) for (let i = 0; i < cols * rows; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function AuroraRange(props: AuroraRangeProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Northern lights folding over a mountain range, mirrored in a still lake"} />
    </div>
  );
}
