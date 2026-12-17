"use client";
// AsciiUI · Horizon grid · https://asciiui.site/animations/horizon-grid
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "horizon-grid",
  name: "Horizon grid",
  job: "Hero backgrounds",
  use: "A perspective grid with a segmented sun",
  description: "A retro-futuristic perspective grid receding into a segmented horizon sun, with traveling light pulses and subtle pointer parallax. Built for developer tools, launch pages and synth-inspired heroes.",
  tags: ["hero", "grid", "retro", "sun", "perspective", "aesthetic"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  style: "braille",
  posterT: 1.7,
  layers: ["Grid", "Sun"],
} as const;

export type HorizonGridProps = PieceProps & {
  children?: ReactNode;
  /** Grid travel speed, 0.2 to 2.5. */
  gridSpeed?: number;
  /** Traveling pulse brightness along the grid, 0 to 1.5. */
  pulse?: number;
  /** Perspective grid colour. */
  gridColor?: string;
  /** Horizon sun colour. */
  sunColor?: string;
  ariaLabel?: string;
};

export const defaults = {
  gridSpeed: 1.0,
  pulse: 0.85,
  gridColor: "#8A5CFF",
  sunColor: "#FF7A59",
  ariaLabel: "A perspective horizon grid and segmented sun drawn in ASCII characters",
};

type Live = HorizonGridProps & typeof defaults;
const rgb = (hex: string) => {
  const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff";
  return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
};

function createHorizon() {
  let tiltX = 0, tiltY = 0, lastT = -1;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, pointer, lum, r, g, b, layer, depth } = c;
    const dt = lastT < 0 || t < lastT ? 0 : Math.min(0.05, t - lastT);
    lastT = t;

    const tx = pointer.inside ? (pointer.x / cols - 0.5) * 0.16 : 0;
    const ty = pointer.inside ? (pointer.y / rows - 0.5) * 0.08 : 0;
    tiltX += (tx - tiltX) * (1 - Math.exp(-6 * dt));
    tiltY += (ty - tiltY) * (1 - Math.exp(-6 * dt));

    const G = rgb(o.gridColor);
    const S = rgb(o.sunColor);
    const hor = 0.46 + tiltY;

    for (let y = 0, i = 0; y < rows; y++) {
      const ny = (y + 0.5) / rows;
      for (let x = 0; x < cols; x++, i++) {
        const nx = (x + 0.5) / cols;

        if (ny < hor) {
          // Sky: segmented sun + faint stars.
          const sx = (nx - 0.5 - tiltX * 0.4) * aspect * 2.1;
          const sy = (hor - ny) * 2.1 - 0.02;
          const sd = Math.hypot(sx, sy);
          if (sd < 0.48) {
            const stripe = sy > 0.12 ? 1 : Math.sin(sy * 54 - t * 1.4) > -0.25 ? 1 : 0;
            const edge = c.smoothstep(0.48, 0.42, sd);
            const l = edge * stripe * (0.45 + 0.55 * c.clamp(sy / 0.45));
            if (l > 0.02) {
              lum[i] = l;
              r[i] = S[0]; g[i] = S[1]; b[i] = S[2];
              layer[i] = 1;
              depth[i] = 0.7;
            }
          } else {
            const star = c.hash(x, y, 5) > 0.995 ? 0.2 + 0.2 * Math.sin(t * 1.5 + c.hash(y, x) * 6) : 0;
            if (star > 0.02) {
              lum[i] = star;
              r[i] = G[0]; g[i] = G[1]; b[i] = G[2];
              depth[i] = 1;
            }
          }
          continue;
        }

        // Ground perspective grid.
        const dy = Math.max(0.015, ny - hor);
        const z = 0.35 / dy;
        const gx = (nx - 0.5 - tiltX) * aspect * z * 1.8;
        const gz = z * 1.4 - t * o.gridSpeed * 1.4;

        const lx = Math.abs(gx - Math.round(gx));
        const lz = Math.abs(gz - Math.round(gz));
        const lineX = c.smoothstep(0.09, 0.015, lx);
        const lineZ = c.smoothstep(0.09, 0.015, lz);
        const grid = Math.max(lineX, lineZ);

        const horizonGlow = Math.exp(-dy * 14) * 0.45;
        const wave = Math.exp(-Math.pow((z % 5) - ((t * 2.5) % 5), 2) * 1.4) * o.pulse * 0.55;
        const fade = c.smoothstep(11, 0.8, z);

        const l = c.clamp((grid * (0.65 + wave) + horizonGlow) * fade);
        if (l < 0.02) continue;

        const mix = c.clamp(horizonGlow * 1.2 + wave * 0.45);
        lum[i] = l;
        r[i] = Math.round(G[0] + (S[0] - G[0]) * mix);
        g[i] = Math.round(G[1] + (S[1] - G[1]) * mix);
        b[i] = Math.round(G[2] + (S[2] - G[2]) * mix);
        layer[i] = mix > 0.5 ? 1 : 0;
        depth[i] = c.clamp(z / 10);
      }
    }
  };
}

export default function HorizonGrid(props: HorizonGridProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createHorizon();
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
