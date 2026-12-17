"use client";
// AsciiUI · Pagoda dusk · https://asciiui.site/animations/pagoda-dusk
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "pagoda-dusk",
  name: "Pagoda dusk",
  job: "Brand and content",
  use: "A twilight pagoda reflected in rippling water",
  description: "A five-tiered pagoda at dusk with warm glowing lantern windows, drifting clouds, flanking pines, and a rippling water reflection below. Move your pointer over the water to stir ripples.",
  tags: ["scenic", "pagoda", "reflection", "water", "twilight", "aesthetic"],
  aspect: "4 / 5",
  defaultPreset: "trueColour",
  posterT: 1.5,
  layers: ["Scene", "Lanterns"],
} as const;

export type PagodaDuskProps = PieceProps & {
  /** Number of pagoda tiers, 3 to 6. */
  tiers?: number;
  /** Warm lantern glow intensity, 0.3 to 1.6. */
  lanterns?: number;
  /** Water reflection ripple strength, 0.2 to 2. */
  ripples?: number;
  /** Upper twilight sky colour. */
  skyColor?: string;
  /** Horizon glow colour. */
  horizonColor?: string;
  /** Lantern window colour. */
  lanternColor?: string;
  ariaLabel?: string;
};

export const defaults = {
  tiers: 5,
  lanterns: 1.05,
  ripples: 1.0,
  skyColor: "#1B296E",
  horizonColor: "#D98A82",
  lanternColor: "#FFC247",
  ariaLabel: "A twilight pagoda framed by pines and reflected in rippling water, rendered in ASCII characters",
};

type Live = PagodaDuskProps & typeof defaults;
const rgb = (hex: string) => {
  const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff";
  return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
};

function createPagoda() {
  let px = 0.5, py = 0.8, active = 0, lastT = -1;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, pointer, lum, r, g, b, layer, depth } = c;
    const dt = lastT < 0 || t < lastT ? 0 : Math.min(0.05, t - lastT);
    lastT = t;

    active += ((pointer.inside ? 1 : 0) - active) * (1 - Math.exp(-6 * dt));
    if (pointer.inside) {
      px += (pointer.x / cols - px) * (1 - Math.exp(-10 * dt));
      py += (pointer.y / rows - py) * (1 - Math.exp(-10 * dt));
    }

    const Sky = rgb(o.skyColor);
    const Hor = rgb(o.horizonColor);
    const Lan = rgb(o.lanternColor);
    const Mid = [Math.round((Sky[0] + Hor[0]) * 0.52), Math.round((Sky[1] + Hor[1]) * 0.36), Math.round((Sky[2] + Hor[2]) * 0.58)];
    const Pine = [22, 68, 28];
    const Wood = [74, 24, 18];
    const Eave = [20, 22, 28];
    const Cloud = [242, 240, 236];

    const waterY = 0.63;
    const tierCount = Math.max(3, Math.min(6, Math.round(o.tiers)));

    const sampleScene = (nx: number, ny: number): [number, number, number, number, number] => {
      // Returns [lum, r, g, b, isLantern]
      const sy = ny / waterY; // 0 at top, 1 at waterline
      const k = c.clamp(sy);
      // 3-stop twilight sky.
      let sr: number, sg: number, sb: number;
      if (k < 0.58) {
        const f = k / 0.58;
        sr = Sky[0] + (Mid[0] - Sky[0]) * f;
        sg = Sky[1] + (Mid[1] - Sky[1]) * f;
        sb = Sky[2] + (Mid[2] - Sky[2]) * f;
      } else {
        const f = (k - 0.58) / 0.42;
        sr = Mid[0] + (Hor[0] - Mid[0]) * f;
        sg = Mid[1] + (Hor[1] - Mid[1]) * f;
        sb = Mid[2] + (Hor[2] - Mid[2]) * f;
      }
      let sl = 0.34 + 0.24 * Math.pow(k, 1.4);

      // Subtle stars in upper sky.
      if (k < 0.5) {
        const st = c.hash(Math.floor(nx * 140), Math.floor(ny * 140), 3);
        if (st > 0.992) {
          const tw = 0.35 + 0.35 * Math.sin(t * 2.1 + st * 40);
          sl = Math.max(sl, tw);
          sr = 225; sg = 230; sb = 250;
        }
      }

      // Drifting clouds.
      const clouds = [
        { cx: (0.48 + t * 0.008) % 1.2 - 0.1, cy: 0.14, rx: 0.14, ry: 0.045 },
        { cx: (0.22 + t * 0.005) % 1.2 - 0.1, cy: 0.32, rx: 0.13, ry: 0.036 },
        { cx: (0.88 + t * 0.006) % 1.2 - 0.1, cy: 0.27, rx: 0.15, ry: 0.042 },
      ];
      for (const cl of clouds) {
        const dx = (nx - cl.cx) / cl.rx;
        const dy = (ny - cl.cy) / cl.ry;
        const puff = dx * dx + dy * dy + (c.fbm(nx * 8 + t * 0.05, ny * 8, 2) - 0.5) * 0.35;
        if (puff < 0.72 && dy < 0.35) {
          const cf = c.smoothstep(0.72, 0.25, puff);
          sr = sr + (Cloud[0] - sr) * cf;
          sg = sg + (Cloud[1] - sg) * cf;
          sb = sb + (Cloud[2] - sb) * cf;
          sl = Math.max(sl, 0.88 * cf);
        }
      }

      // Pagoda spire & tiers centered at nx = 0.5.
      const dx = Math.abs(nx - 0.5);
      const topY = 0.14;
      const botY = waterY;
      const span = botY - topY;
      const tierH = span / (tierCount + 0.7);

      // Spire.
      if (ny >= topY && ny < topY + tierH * 0.85 && dx < 0.011) {
        return [0.9, Lan[0], Lan[1], Lan[2], 1];
      }

      let isStructure = false;
      for (let ti = 0; ti < tierCount; ti++) {
        const ty0 = topY + tierH * (0.7 + ti * 0.96);
        const ty1 = ty0 + tierH * 0.96;
        const progress = ti / Math.max(1, tierCount - 1);
        const roofW = 0.14 + progress * 0.17;
        const bodyW = roofW * 0.62;

        if (ny >= ty0 && ny <= ty1) {
          const localY = (ny - ty0) / (ty1 - ty0);
          // Curved eave roof in upper 38% of each tier.
          if (localY < 0.38) {
            const rf = localY / 0.38;
            const curveW = bodyW * 0.7 + (roofW - bodyW * 0.7) * Math.pow(rf, 0.72);
            if (dx < curveW) {
              const tip = dx > bodyW * 0.92 ? 0.12 : 0.24;
              return [tip, Eave[0], Eave[1], Eave[2], 0];
            }
          } else if (dx < bodyW) {
            isStructure = true;
            // Warm glowing lantern windows in the center of each tier.
            const winY = localY > 0.48 && localY < 0.84;
            const winX = dx < bodyW * 0.56 && (Math.abs((dx * 22) % 1 - 0.5) < 0.34);
            if (winY && winX) {
              const flicker = 0.86 + 0.14 * Math.sin(t * 3.1 + ti * 1.7 + dx * 12);
              return [c.clamp(0.88 * o.lanterns * flicker), Lan[0], Lan[1], Lan[2], 1];
            }
            return [0.36, Wood[0], Wood[1], Wood[2], 0];
          }
        }
      }

      // Flanking pine trees (drawn over sky/clouds, framing the pagoda).
      if (!isStructure) {
        const trees = [
          { x: 0.09, h: 0.36, w: 0.085 },
          { x: 0.19, h: 0.27, w: 0.065 },
          { x: 0.90, h: 0.38, w: 0.09 },
          { x: 0.79, h: 0.25, w: 0.06 },
        ];
        for (const tr of trees) {
          if (ny > waterY - tr.h && ny <= waterY) {
            const tf = (ny - (waterY - tr.h)) / tr.h;
            const bough = 0.78 + 0.22 * Math.sin(tf * 26);
            const tw = tr.w * tf * bough;
            if (Math.abs(nx - tr.x) < tw) {
              const shade = 0.24 + 0.24 * (1 - Math.abs(nx - tr.x) / Math.max(0.01, tw));
              return [shade, Pine[0], Pine[1], Pine[2], 0];
            }
          }
        }
      }

      return [sl, sr, sg, sb, 0];
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const ny = (y + 0.5) / rows;
      for (let x = 0; x < cols; x++, i++) {
        const nx = (x + 0.5) / cols;

        if (ny <= waterY) {
          const [l, cr, cg, cb, lan] = sampleScene(nx, ny);
          lum[i] = l;
          r[i] = cr; g[i] = cg; b[i] = cb;
          layer[i] = lan;
          depth[i] = lan ? 0.1 : 0.7;
        } else {
          // Water reflection: mirror across waterY with wave distortion.
          const dy = ny - waterY;
          const wave = Math.sin(dy * 95 - t * 3.6 + nx * 12) * 0.012 * o.ripples * (0.4 + dy * 2);
          const nWave = (c.fbm(nx * 14 + t * 0.4, dy * 22 - t * 0.8, 2) - 0.5) * 0.018 * o.ripples;

          let pRipple = 0;
          if (active > 0.02 && py > waterY) {
            const pdx = (nx - px) * aspect * (cols / rows);
            const pdy = ny - py;
            const pd = Math.hypot(pdx, pdy);
            pRipple = Math.sin(pd * 55 - t * 6) * Math.exp(-pd * 7) * 0.022 * active;
          }

          const srcY = Math.max(0.02, waterY - dy * 1.18 + nWave * 0.6);
          const srcX = c.clamp(nx + wave + nWave + pRipple, 0.001, 0.999);
          const [l, cr, cg, cb, lan] = sampleScene(srcX, srcY);

          const waterTint = 0.55 + 0.35 * Math.sin(dy * 120 - t * 4);
          const fade = c.smoothstep(1.02, waterY, ny);
          lum[i] = c.clamp(l * (0.58 + 0.25 * waterTint) * (0.35 + 0.65 * fade));
          r[i] = Math.round(cr * 0.72 + 12);
          g[i] = Math.round(cg * 0.78 + 22);
          b[i] = Math.round(cb * 0.86 + 38);
          layer[i] = lan ? 1 : 0;
          depth[i] = 0.9;
        }
      }
    }
  };
}

export default function PagodaDusk(props: PagodaDuskProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createPagoda();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);

  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
    </div>
  );
}
