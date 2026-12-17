"use client";
// AsciiUI · Aurora ribbon · https://asciiui.site/animations/aurora-ribbon
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "aurora-ribbon",
  name: "Aurora ribbon",
  job: "Hero backgrounds",
  use: "Silky flowing curtains of light",
  description: "Domain-warped aurora curtains that fold and shimmer across the stage in three-stop iridescent colour. Move your pointer to send a gentle breeze through the ribbons.",
  tags: ["hero", "aurora", "silk", "gradient", "ambient", "aesthetic"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  style: "braille",
  posterT: 2.2,
  layers: ["Curtain", "Crest"],
} as const;

export type AuroraRibbonProps = PieceProps & {
  children?: ReactNode;
  /** Number of flowing light curtains, 2 to 6. */
  curtains?: number;
  /** Shimmer & fold intensity, 0.3 to 1.8. */
  folds?: number;
  /** Primary ribbon colour. */
  colorA?: string;
  /** Mid-tone iridescent colour. */
  colorB?: string;
  /** Highlight crest colour. */
  colorC?: string;
  ariaLabel?: string;
};

export const defaults = {
  curtains: 4,
  folds: 1.1,
  colorA: "#3A5BFF",
  colorB: "#E85D9A",
  colorC: "#FFE2A8",
  ariaLabel: "Flowing iridescent aurora ribbons drawn in ASCII characters",
};

type Live = AuroraRibbonProps & typeof defaults;
const rgb = (hex: string) => {
  const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff";
  return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
};

function createAurora() {
  let px = 0.5, py = 0.5, wind = 0, lastT = -1;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, pointer, lum, r, g, b, layer, depth } = c;
    const dt = lastT < 0 || t < lastT ? 0 : Math.min(0.05, t - lastT);
    lastT = t;

    wind += ((pointer.inside ? 1 : 0) - wind) * (1 - Math.exp(-5 * dt));
    if (pointer.inside) {
      px += (pointer.x / cols - px) * (1 - Math.exp(-9 * dt));
      py += (pointer.y / rows - py) * (1 - Math.exp(-9 * dt));
    }

    const A = rgb(o.colorA);
    const B = rgb(o.colorB);
    const C = rgb(o.colorC);
    const count = Math.max(2, Math.min(6, Math.round(o.curtains)));

    for (let y = 0, i = 0; y < rows; y++) {
      const ny = (y + 0.5) / rows;
      for (let x = 0; x < cols; x++, i++) {
        const nx = (x + 0.5) / cols;
        const wx = (nx - 0.5) * aspect * 1.4;
        const wy = ny - 0.5;

        let bend = 0;
        if (wind > 0.01) {
          const dx = (nx - px) * aspect;
          const dy = ny - py;
          bend = wind * 0.24 * Math.exp(-(dx * dx + dy * dy) * 14);
        }

        let best = 0;
        let bestMix = 0;
        let bestDepth = 1;

        for (let k = 0; k < count; k++) {
          const fk = k / Math.max(1, count - 1);
          const phase = k * 1.35 + t * (0.22 + k * 0.04);
          const warp = c.fbm(wx * 1.3 + phase * 0.4, wy * 1.2 - t * 0.16 + k * 2.1, 3) - 0.5;
          const center = 0.28 + fk * 0.44 + warp * 0.42 * o.folds + 0.1 * Math.sin(wx * 2.6 + phase) - bend * (k % 2 === 0 ? 1 : -1);
          const dist = Math.abs(ny - center);
          const width = 0.14 + 0.06 * Math.sin(wx * 3.1 - t * 0.5 + k);
          const ribbon = Math.exp(-(dist * dist) / (width * width * 0.45));
          const shimmer = 0.65 + 0.35 * Math.sin(wx * 7 + warp * 8 - t * 1.3 + k);
          const val = ribbon * shimmer * (0.72 + 0.28 * (1 - fk));

          if (val > best) {
            best = val;
            bestMix = c.clamp(fk * 0.65 + ribbon * 0.45);
            bestDepth = fk;
          }
        }

        if (best < 0.03) continue;

        const l = c.clamp(best);
        lum[i] = l;
        // 3-stop gradient: A -> B -> C
        const m = bestMix * 2;
        const c0 = m < 1 ? A : B;
        const c1 = m < 1 ? B : C;
        const f = m < 1 ? m : m - 1;
        r[i] = Math.round(c0[0] + (c1[0] - c0[0]) * f);
        g[i] = Math.round(c0[1] + (c1[1] - c0[1]) * f);
        b[i] = Math.round(c0[2] + (c1[2] - c0[2]) * f);
        layer[i] = best > 0.65 ? 1 : 0;
        depth[i] = bestDepth;
      }
    }
  };
}

export default function AuroraRibbon(props: AuroraRibbonProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createAurora();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  // Under its own preset it draws in Braille: eight dots a cell resolve the form, where a letter ramp turns it to noise.
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? meta.style : stage.style;

  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", overflow: "hidden" }}>
      <AsciiStage {...stage} style={style} field={field} posterT={meta.posterT} ariaLabel={p.children ? undefined : p.ariaLabel} />
      {p.children && (
        <div style={{ position: "relative", zIndex: 1, height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "clamp(20px, 5vw, 56px)", pointerEvents: "none" }}>
          <div style={{ pointerEvents: "auto" }}>{p.children}</div>
        </div>
      )}
    </div>
  );
}
