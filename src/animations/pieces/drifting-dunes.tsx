"use client";
// AsciiUI · Drifting dunes · https://asciiui.site/animations/drifting-dunes
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "drifting-dunes",
  name: "Drifting dunes",
  job: "Hero backgrounds",
  use: "A slow desert at night for a calm hero",
  description: "Four ridges of dunes slide past at different speeds under a starry sky. Slopes that face the light are brighter, and the sand is combed by wind. For travel, outdoor brands and slow, calm pages.",
  tags: ["landscape", "desert", "parallax", "background", "calm"],
  aspect: "16 / 9",
  defaultPreset: "halftone",
  posterT: 6,
  layers: ["Dunes", "Sky"],
} as const;

export type DriftingDunesProps = PieceProps & {
  /** How fast the ridges drift, 0 (still) to 3. */
  wind?: number;
  /** Stars in the sky. */
  stars?: boolean;
  /** Sand colour, shown by presets that keep the piece's own colours (Halftone, True colour, Signal). */
  sand?: string;
  /** Sky colour behind the stars. */
  sky?: string;
  ariaLabel?: string;
};

export const defaults = { wind: 1, stars: true, sand: "#E9C79A", sky: "#9FB4E8" };

type Live = DriftingDunesProps & typeof defaults;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };

// Far to near: base height (share of rows), amplitude, wavelength, drift, brightness.
const RIDGES = [
  [0.38, 0.09, 0.09, 0.05, 0.62],
  [0.54, 0.12, 0.065, 0.11, 0.5],
  [0.72, 0.13, 0.05, 0.2, 0.4],
  [0.9, 0.11, 0.04, 0.34, 0.3],
] as const;

function createField() {
  return (c: FieldContext, o: Live) => {
    const { cols, rows, t, lum, r, g, b, layer, depth } = c;
    const S = rgb(o.sand), K = rgb(o.sky), unit = 56 / cols, drift = t * 72 * o.wind;
    // The ridge line of layer k at column x, in rows from the top.
    const ridge = (k: number, x: number) => {
      const [base, amp, f, v] = RIDGES[k], u = x * unit + drift * v;
      return rows * (base - amp * (Math.sin(u * f + k * 1.7) + 0.35 * Math.sin(u * f * 2.3 + k)));
    };
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      let hit = -1, top = 0;
      for (let k = RIDGES.length - 1; k >= 0; k--) { top = ridge(k, x); if (y + 0.5 >= top) { hit = k; break; } }
      if (hit < 0) {
        const star = o.stars && c.hash(x, y, 11) < 0.012;
        lum[i] = star ? 0.3 + 0.4 * c.hash(x, y, 12) : 0; // a clear night: only the stars
        r[i] = K[0]; g[i] = K[1]; b[i] = K[2]; layer[i] = 1; depth[i] = 1;
        continue;
      }
      const slope = ridge(hit, x + 1) - ridge(hit, x - 1); // above 0 faces the light, from the left
      const crest = y + 0.5 - top < 1 ? 0.22 : 0;
      const ripple = 0.06 * Math.sin(x * unit * 0.9 + y * (40 / rows) * 2.6 + hit * 3 + t * 0.6 * (hit + 1) * o.wind);
      lum[i] = c.clamp(RIDGES[hit][4] + slope * 0.09 * (40 / rows) + crest + ripple - (y - top) * 0.012 * (40 / rows));
      const shade = 0.55 + 0.45 * (hit / 3); // nearer ridges are warmer and fuller
      r[i] = S[0] * shade; g[i] = S[1] * shade; b[i] = S[2] * shade; layer[i] = 0; depth[i] = 1 - hit / 3;
    }
  };
}

export default function DriftingDunes(props: DriftingDunesProps) {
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
      <AsciiStage {...stage} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Sand dunes drifting past under a night sky"} />
    </div>
  );
}
