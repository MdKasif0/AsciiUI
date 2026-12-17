"use client";
// AsciiUI · Terrain wave · https://asciiui.site/animations/terrain-wave
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "terrain-wave",
  name: "Terrain wave",
  job: "Hero backgrounds",
  use: "Drifting topographic ridges behind your copy",
  description: "A 3D perspective landscape of elevation ridges and contour lines sculpted from layered noise. Move your pointer across the horizon to raise a local swell, or let it drift as a calm hero backdrop.",
  tags: ["hero", "terrain", "topographic", "3d", "noise", "background"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  style: "braille",
  posterT: 2.0,
  layers: ["Terrain", "Contours"],
} as const;

export type TerrainWaveProps = PieceProps & {
  /** Optional headline or CTA overlaid on the terrain. */
  children?: ReactNode;
  /** Peak height of the ridges, 0.3 to 2. */
  elevation?: number;
  /** Density of topographic contour bands, 2 to 18. */
  contours?: number;
  /** Horizon tilt, 0.1 (low) to 0.7 (steep). */
  horizon?: number;
  /** Ridge fill colour. */
  ridgeColor?: string;
  /** Highlighted contour line colour. */
  contourColor?: string;
  ariaLabel?: string;
};

export const defaults = {
  elevation: 1.15,
  contours: 9,
  horizon: 0.38,
  ridgeColor: "#4E6E8E",
  contourColor: "#E8E5DE",
  ariaLabel: "Drifting topographic terrain ridges drawn in ASCII characters",
};

type Live = TerrainWaveProps & typeof defaults;
const rgb = (hex: string) => {
  const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff";
  return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
};

function createTerrain() {
  let px = 0.5, py = 0.5, strength = 0, lastT = -1;
  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, pointer, lum, r, g, b, layer, depth } = c;
    const dt = lastT < 0 || t < lastT ? 0 : Math.min(0.05, t - lastT);
    lastT = t;

    const target = pointer.inside ? (pointer.down ? 1.5 : 1) : 0;
    strength += (target - strength) * (1 - Math.exp(-5 * dt));
    if (pointer.inside) {
      px += (pointer.x / cols - px) * (1 - Math.exp(-10 * dt));
      py += (pointer.y / rows - py) * (1 - Math.exp(-10 * dt));
    }

    const R = rgb(o.ridgeColor);
    const C = rgb(o.contourColor);
    const driftX = t * 0.18;
    const driftZ = t * 0.28;
    const hor = c.clamp(o.horizon, 0.1, 0.7);

    for (let y = 0, i = 0; y < rows; y++) {
      const ny = (y + 0.5) / rows;
      // Sky / above horizon: subtle atmospheric stars & haze.
      if (ny < hor * 0.55) {
        const haze = c.smoothstep(0, hor * 0.55, ny) * 0.08;
        for (let x = 0; x < cols; x++, i++) {
          const star = c.hash(x, y, 7) > 0.996 ? 0.25 + 0.2 * Math.sin(t * 1.4 + c.hash(y, x) * 6) : 0;
          lum[i] = Math.max(haze, star);
          r[i] = R[0]; g[i] = R[1]; b[i] = R[2];
          layer[i] = 0;
          depth[i] = 1;
        }
        continue;
      }

      // Perspective ground projection from horizon downward.
      const ground = Math.max(0.04, (ny - hor * 0.5) / (1 - hor * 0.5));
      const z = 1 / ground;
      const distFade = c.smoothstep(14, 1.3, z);

      for (let x = 0; x < cols; x++, i++) {
        const nx = ((x + 0.5) / cols - 0.5) * aspect * 2.2;
        const wx = nx * z * 0.55 + driftX;
        const wz = z * 0.55 - driftZ;

        // Multi-octave ridge noise.
        const n1 = c.fbm(wx * 0.45, wz * 0.45, 3);
        const ridge = 1 - Math.abs(n1 * 2 - 1);
        let h = ridge * ridge * o.elevation;

        // Interactive cursor swell in screen-space projected into terrain height.
        if (strength > 0.01) {
          const dx = ((x + 0.5) / cols - px) * aspect;
          const dy = (y + 0.5) / rows - py;
          const d2 = dx * dx + dy * dy;
          h += strength * 0.55 * Math.exp(-d2 * 26);
        }

        // Compare terrain elevation against scanline height.
        const projected = ground - h * 0.26 * ground;
        const band = Math.abs(projected - ground * 0.72);
        const crest = c.smoothstep(0.24, 0, band);

        // Topographic contour lines across elevation.
        const phase = h * o.contours;
        const frac = Math.abs(phase - Math.round(phase));
        const contour = c.smoothstep(0.16, 0.02, frac);

        const baseLum = (0.14 + 0.52 * c.clamp(h / Math.max(0.4, o.elevation))) * distFade;
        const finalLum = c.clamp(Math.max(baseLum, contour * 0.85 * distFade) * (0.55 + 0.45 * crest));

        if (finalLum < 0.02) continue;

        const isContour = contour > 0.45;
        const mix = isContour ? 0.8 : 0.15 * c.clamp(h);
        lum[i] = finalLum;
        r[i] = Math.round(R[0] + (C[0] - R[0]) * mix);
        g[i] = Math.round(R[1] + (C[1] - R[1]) * mix);
        b[i] = Math.round(R[2] + (C[2] - R[2]) * mix);
        layer[i] = isContour ? 1 : 0;
        depth[i] = c.clamp((z - 1) / 10);
      }
    }
  };
}

export default function TerrainWave(props: TerrainWaveProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createTerrain();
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
