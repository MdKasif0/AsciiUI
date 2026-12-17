"use client";
// AsciiUI · Matrix rain · https://asciiui.site/animations/matrix-rain
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "matrix-rain",
  name: "Matrix rain",
  job: "Hero backgrounds",
  use: "Falling code behind a technical hero",
  description: "Columns of glyphs fall at two depths, each with a bright head and a trail that fades to dots, over a faint dot mesh. For developer tools, security products and anything about code.",
  tags: ["code", "rain", "background", "technical", "loop"],
  aspect: "16 / 9",
  defaultPreset: "digitalRain",
  posterT: 3.2,
  layers: ["Rain", "Mesh"],
} as const;

export type MatrixRainProps = PieceProps & {
  /** Share of columns that carry rain, 0.2 to 1. */
  density?: number;
  /** Trail length, 0.2 (short) to 1.5 (long). */
  length?: number;
  /** The faint dot mesh behind the rain. */
  mesh?: boolean;
  /** Rain colour, shown by presets that keep the piece's own colours (Signal, True colour). */
  ink?: string;
  ariaLabel?: string;
};

export const defaults = { density: 0.85, length: 1, mesh: true, ink: "#7CFFB2" };

type Live = MatrixRainProps & typeof defaults;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };

function createField() {
  return (c: FieldContext, o: Live) => {
    const { cols, rows, t, lum, r, g, b, layer, depth } = c;
    const I = rgb(o.ink), flick = Math.floor(t * 10);
    lum.fill(0); layer.fill(0); depth.fill(1);
    if (o.mesh) for (let y = 0; y < rows; y += 2) for (let x = 0; x < cols; x += 2) { const i = y * cols + x; lum[i] = 0.07; layer[i] = 1; }
    for (let x = 0; x < cols; x++) {
      if (c.hash(x, 7) > c.clamp(o.density, 0.05, 1)) continue;
      const near = c.hash(x, 5) > 0.38;
      // Rows per second: near columns fall about twice as fast as far ones.
      const fall = (near ? 0.34 + c.hash(x, 1) * 0.37 : 0.13 + c.hash(x, 1) * 0.15) * rows;
      const len = Math.max(3, Math.floor(rows * ((near ? 0.45 : 0.3) + c.hash(x, 2) * 0.5) * o.length));
      const cycle = rows + len + Math.floor(c.hash(x, 3) * rows * 0.8);
      const head = (t * fall + c.hash(x, 4) * cycle) % cycle;
      const top = Math.floor(head);
      for (let d = 0; d < len; d++) {
        const y = top - d;
        if (y < 0 || y >= rows) continue;
        const k = 1 - d / len, i = y * cols + x;
        // A bright head, then a trail that dims with distance and flickers a little.
        const v = (near ? 1 : 0.5) * (d === 0 ? 1 : 0.22 + 0.62 * k * k) * (d === 0 ? 1 : 0.85 + 0.15 * c.hash(i, flick));
        if (v <= lum[i]) continue;
        lum[i] = v; layer[i] = 0; depth[i] = near ? 0.2 : 0.8;
        const w = d === 0 ? 0.75 : 0; // the head runs white-hot
        r[i] = I[0] + (255 - I[0]) * w; g[i] = I[1] + (255 - I[1]) * w; b[i] = I[2] + (255 - I[2]) * w;
      }
    }
    for (let i = 0; i < lum.length; i++) if (layer[i] === 1) { r[i] = I[0]; g[i] = I[1]; b[i] = I[2]; }
  };
}

export default function MatrixRain(props: MatrixRainProps) {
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
      <AsciiStage {...stage} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Columns of code falling down the screen"} />
    </div>
  );
}
