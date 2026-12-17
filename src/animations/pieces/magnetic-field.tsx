"use client";
// AsciiUI · Magnetic field · https://asciiui.site/animations/magnetic-field
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "magnetic-field",
  name: "Magnetic field",
  job: "Interaction and states",
  use: "Flux lines that bend toward your cursor",
  description: "Orbiting magnetic dipoles and field lines that align toward your pointer. Press to reverse polarity and send a shockwave through the grid. For interactive sections, empty states and tactile backgrounds.",
  tags: ["interactive", "cursor", "physics", "field", "particles"],
  aspect: "16 / 9",
  defaultPreset: "signal",
  posterT: 1.5,
  layers: ["Field", "Core"],
} as const;

export type MagneticFieldProps = PieceProps & {
  /** Number of orbiting dipole poles, 2 to 6. */
  poles?: number;
  /** Density of flux lines, 4 to 20. */
  density?: number;
  /** Field line colour. */
  fieldColor?: string;
  /** Bright pole core colour. */
  coreColor?: string;
  ariaLabel?: string;
};

export const defaults = {
  poles: 3,
  density: 11,
  fieldColor: "#5C7CFA",
  coreColor: "#F4F1EA",
  ariaLabel: "Interactive magnetic flux lines rendered in ASCII characters",
};

type Live = MagneticFieldProps & typeof defaults;
const rgb = (hex: string) => {
  const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff";
  return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
};

function createMagnetic() {
  let px = 0.5, py = 0.5, active = 0, shock = 0, wasDown = false, lastT = -1;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, pointer, lum, r, g, b, layer, depth } = c;
    const dt = lastT < 0 || t < lastT ? 0 : Math.min(0.05, t - lastT);
    lastT = t;

    active += ((pointer.inside ? 1 : 0) - active) * (1 - Math.exp(-6 * dt));
    if (pointer.inside) {
      px += (pointer.x / cols - px) * (1 - Math.exp(-12 * dt));
      py += (pointer.y / rows - py) * (1 - Math.exp(-12 * dt));
    }
    if (pointer.down && !wasDown && pointer.inside) shock = 1;
    wasDown = pointer.down;
    shock *= Math.exp(-2.8 * dt);

    const F = rgb(o.fieldColor);
    const C = rgb(o.coreColor);
    const poleCount = Math.max(2, Math.min(6, Math.round(o.poles)));

    const poles: { x: number; y: number; q: number }[] = [];
    for (let k = 0; k < poleCount; k++) {
      const a = t * (0.45 + k * 0.12) + (k * Math.PI * 2) / poleCount;
      const rx = 0.5 + 0.28 * Math.cos(a) * Math.cos(t * 0.23 + k);
      const ry = 0.5 + 0.26 * Math.sin(a * 1.15);
      poles.push({ x: rx, y: ry, q: k % 2 === 0 ? 1 : -1 });
    }
    if (active > 0.02) {
      poles.push({ x: px, y: py, q: (pointer.down ? -2.2 : 1.6) * active });
    }

    for (let y = 0, i = 0; y < rows; y++) {
      const ny = (y + 0.5) / rows;
      for (let x = 0; x < cols; x++, i++) {
        const nx = (x + 0.5) / cols;
        let fx = 0, fy = 0, pot = 0, near = 0;

        for (let k = 0; k < poles.length; k++) {
          const dx = (nx - poles[k].x) * aspect * (cols / rows);
          const dy = ny - poles[k].y;
          const d2 = dx * dx + dy * dy + 0.0025;
          const d = Math.sqrt(d2);
          const f = poles[k].q / d2;
          fx += (dx / d) * f;
          fy += (dy / d) * f;
          pot += poles[k].q / (d + 0.05);
          near = Math.max(near, Math.exp(-d2 * 55) * Math.abs(poles[k].q));
        }

        const mag = Math.hypot(fx, fy);
        const angle = Math.atan2(fy, fx);
        const lines = Math.abs(Math.sin(angle * o.density * 0.5 + pot * 0.45 - t * 0.8));
        const flux = Math.pow(1 - lines, 3) * c.clamp(mag * 0.035);

        let wave = 0;
        if (shock > 0.02 && active > 0.02) {
          const dx = (nx - px) * aspect * (cols / rows);
          const dy = ny - py;
          const dist = Math.hypot(dx, dy);
          const ring = Math.abs(dist - (1 - shock) * 0.85);
          wave = c.smoothstep(0.08, 0, ring) * shock;
        }

        const l = c.clamp(flux * 0.85 + near * 0.9 + wave * 0.8);
        if (l < 0.02) continue;

        const coreMix = c.clamp(near * 0.85 + wave * 0.7);
        lum[i] = l;
        r[i] = Math.round(F[0] + (C[0] - F[0]) * coreMix);
        g[i] = Math.round(F[1] + (C[1] - F[1]) * coreMix);
        b[i] = Math.round(F[2] + (C[2] - F[2]) * coreMix);
        layer[i] = coreMix > 0.45 ? 1 : 0;
        depth[i] = 1 - c.clamp(l);
      }
    }
  };
}

export default function MagneticField(props: MagneticFieldProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createMagnetic();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);

  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
    </div>
  );
}
