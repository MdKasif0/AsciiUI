"use client";
// AsciiUI · Solar eclipse · https://asciiui.site/animations/solar-eclipse
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "solar-eclipse",
  name: "Solar eclipse",
  job: "Brand and content",
  use: "A glowing corona around a dark disc",
  description: "A total solar eclipse with turbulent radial corona filaments, a subtle diamond-ring flare, and deep-space starlight. Move your pointer to shift the flare around the rim.",
  tags: ["eclipse", "corona", "space", "glow", "brand", "aesthetic"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  style: "braille",
  posterT: 1.9,
  layers: ["Corona", "Flare"],
} as const;

export type SolarEclipseProps = PieceProps & {
  /** Corona reach, 0.4 to 1.8. */
  corona?: number;
  /** Filament turbulence, 0.3 to 1.8. */
  flares?: number;
  /** Inner rim / diamond-ring colour. */
  coreColor?: string;
  /** Outer corona plasma colour. */
  coronaColor?: string;
  ariaLabel?: string;
};

export const defaults = {
  corona: 1.05,
  flares: 1.1,
  coreColor: "#FFF2D6",
  coronaColor: "#FF6A3D",
  ariaLabel: "A total solar eclipse with a glowing corona rendered in ASCII characters",
};

type Live = SolarEclipseProps & typeof defaults;
const rgb = (hex: string) => {
  const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff";
  return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
};

function createEclipse() {
  let flareAngle = 0.65, flareTarget = 0.65, lastT = -1;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, pointer, lum, r, g, b, layer, depth } = c;
    const dt = lastT < 0 || t < lastT ? 0 : Math.min(0.05, t - lastT);
    lastT = t;

    const R = Math.min(rows * 0.28, cols * aspect * 0.22);
    const cx = cols / 2, cy = rows / 2;

    if (pointer.inside) {
      flareTarget = Math.atan2(cy - pointer.y, (pointer.x - cx) * aspect);
    } else {
      flareTarget = 0.65 + t * 0.14;
    }
    const diffA = Math.atan2(Math.sin(flareTarget - flareAngle), Math.cos(flareTarget - flareAngle));
    flareAngle += diffA * (1 - Math.exp(-5 * dt));

    const Core = rgb(o.coreColor);
    const Cor = rgb(o.coronaColor);

    for (let y = 0, i = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++, i++) {
        const vx = ((x + 0.5 - cx) * aspect) / R;
        const vy = (cy - y - 0.5) / R;
        const dist = Math.hypot(vx, vy);

        // Inside the dark moon disc: faint earthshine near the very edge only.
        if (dist < 0.98) {
          const edge = c.smoothstep(0.88, 0.98, dist) * 0.12;
          if (edge > 0.02) {
            lum[i] = edge;
            r[i] = Cor[0]; g[i] = Cor[1]; b[i] = Cor[2];
            depth[i] = 0.9;
          }
          continue;
        }

        const ang = Math.atan2(vy, vx);
        // Radial streamer noise.
        const n1 = c.fbm(Math.cos(ang) * 2.4 + t * 0.18, Math.sin(ang) * 2.4 - t * 0.15, 3);
        const n2 = c.fbm(vx * 1.4 - t * 0.25, vy * 1.4 + t * 0.2, 2);
        const rays = 0.55 + 0.75 * Math.pow(n1, 1.4) * o.flares + 0.35 * n2;

        const dOut = dist - 0.98;
        const rim = Math.exp(-dOut * 14) * 1.1;
        const glow = Math.exp(-dOut / (0.52 * o.corona)) * rays;

        // Diamond-ring flare around flareAngle.
        const da = Math.abs(Math.atan2(Math.sin(ang - flareAngle), Math.cos(ang - flareAngle)));
        const diamond = Math.exp(-dOut * 5.5) * Math.exp(-da * da * 7.5) * 1.15;

        // Background stars outside the corona.
        const star = dOut > 0.6 && c.hash(x, y, 11) > 0.995 ? 0.22 + 0.22 * Math.sin(t * 1.6 + c.hash(y, x) * 6) : 0;

        const total = c.clamp(Math.max(star, rim * 0.95 + glow * 0.78 + diamond));
        if (total < 0.025) continue;

        const hot = c.clamp(rim * 0.85 + diamond * 0.95);
        lum[i] = total;
        r[i] = Math.round(Cor[0] + (Core[0] - Cor[0]) * hot);
        g[i] = Math.round(Cor[1] + (Core[1] - Cor[1]) * hot);
        b[i] = Math.round(Cor[2] + (Core[2] - Cor[2]) * hot);
        layer[i] = hot > 0.45 ? 1 : 0;
        depth[i] = c.clamp(dOut / 2.2);
      }
    }
  };
}

export default function SolarEclipse(props: SolarEclipseProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createEclipse();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  // Under its own preset it draws in Braille: eight dots a cell resolve the form, where a letter ramp turns it to noise.
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? meta.style : stage.style;

  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
    </div>
  );
}
