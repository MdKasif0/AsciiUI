"use client";
// AsciiUI · Ripple field · https://asciiui.site/animations/ripple-field
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "ripple-field",
  name: "Ripple field",
  job: "Hero backgrounds",
  use: "Calm rings behind a headline",
  description: "A few drifting drops whose rings overlap into an interference pattern that fades toward the edges. The pointer drops one more. Quiet enough to sit behind text. For calm landing pages, audio and wellness.",
  tags: ["water", "waves", "background", "calm", "cursor"],
  aspect: "16 / 9",
  defaultPreset: "mono",
  posterT: 4,
  layers: ["Rings"],
} as const;

export type RippleFieldProps = PieceProps & {
  /** How many drifting drops, 1 to 5. */
  drops?: number;
  /** Ring spacing, 0.5 (tight) to 2 (wide). */
  spacing?: number;
  /** The pointer adds a drop where it is. */
  follow?: boolean;
  /** How strongly the field fades toward its edges, 0 to 1. */
  fade?: number;
  /** Ring colour, shown by presets that keep the piece's own colours (Signal, True colour). */
  ink?: string;
  ariaLabel?: string;
};

export const defaults = { drops: 3, spacing: 1, follow: true, fade: 0.75, ink: "#BFD8FF" };

type Live = RippleFieldProps & typeof defaults;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };

function createField() {
  const sx = new Float32Array(6), sy = new Float32Array(6);
  let px = -1, py = -1, weight = 0, lastT = -1;
  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, pointer } = c;
    const I = rgb(o.ink), n = Math.round(c.clamp(o.drops, 1, 5));
    // Distances in rows, so rings stay round; the scale keeps the same number of rings at any size.
    const unit = 20 / rows, wave = 1.05 / c.clamp(o.spacing, 0.3, 3);
    for (let k = 0; k < n; k++) {
      sx[k] = cols * aspect * (0.5 + 0.32 * Math.sin(t * 0.16 + k * 2.1));
      sy[k] = rows * (0.5 + 0.32 * Math.sin(t * 0.2 + k * 1.3 + 1));
    }
    const dt = lastT < 0 || t < lastT ? 0 : Math.min(0.1, t - lastT);
    lastT = t;
    const want = o.follow && pointer.inside ? 1 : 0;
    weight += (want - weight) * (1 - Math.exp(-3 * dt));
    if (pointer.inside) { px = pointer.x * aspect; py = pointer.y; }
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      let v = 0;
      for (let k = 0; k < n; k++) {
        const d = Math.hypot(x * aspect - sx[k], y - sy[k]) * unit;
        v += Math.sin(d * wave - t * 4.5) / (1 + d * 0.09);
      }
      if (weight > 0.01 && px >= 0) {
        const d = Math.hypot(x * aspect - px, y - py) * unit;
        v += (weight * 1.3 * Math.sin(d * wave * 1.2 - t * 6)) / (1 + d * 0.12);
      }
      const ex = Math.min(x, cols - 1 - x) / (cols * 0.18), ey = Math.min(y, rows - 1 - y) / (rows * 0.22);
      const edge = 1 - o.fade + o.fade * Math.min(1, ex, ey);
      lum[i] = c.clamp((0.5 + (v * 0.78) / Math.sqrt(n + weight)) * edge);
      r[i] = I[0]; g[i] = I[1]; b[i] = I[2]; layer[i] = 0;
    }
  };
}

export default function RippleField(props: RippleFieldProps) {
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
      <AsciiStage {...stage} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Rings spreading across water and overlapping"} />
    </div>
  );
}
