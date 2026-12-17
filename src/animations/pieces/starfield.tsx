"use client";
// AsciiUI · Starfield · https://asciiui.site/animations/starfield
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "starfield",
  name: "Starfield",
  job: "Hero backgrounds",
  use: "Flying through stars behind a launch",
  description: "Stars stream out of a vanishing point, growing from specks to bright glyphs, the nearest drawing streaks, over a still layer of dust. The vanishing point leans toward the pointer. For launches, space and anything about speed.",
  tags: ["space", "stars", "background", "warp", "loop"],
  aspect: "16 / 9",
  defaultPreset: "signal",
  posterT: 2.4,
  layers: ["Stars", "Streaks", "Dust"],
} as const;

export type StarfieldProps = PieceProps & {
  /** How many stars, 0.2 (sparse) to 2 (dense). */
  density?: number;
  /** Streaks behind the nearest stars. */
  streaks?: boolean;
  /** How far the vanishing point follows the pointer, 0 to 1. */
  steer?: number;
  /** Star colour, shown by presets that keep the piece's own colours (Signal, True colour). */
  ink?: string;
  ariaLabel?: string;
};

export const defaults = { density: 1, streaks: true, steer: 0.35, ink: "#E8F0FF" };

type Live = StarfieldProps & typeof defaults;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };

function createField() {
  let vx = -1, vy = -1, lastT = -1;
  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c;
    const I = rgb(o.ink);
    // The vanishing point eases toward the pointer, and back to the centre when it leaves.
    const dt = lastT < 0 || t < lastT ? 1 : Math.min(0.1, t - lastT);
    lastT = t;
    const tx = (cols - 1) / 2 + (pointer.inside ? (pointer.x - cols / 2) * o.steer : 0);
    const ty = (rows - 1) / 2 + (pointer.inside ? (pointer.y - rows / 2) * o.steer : 0);
    const k = dt >= 1 ? 1 : 1 - Math.exp(-2.5 * dt);
    vx = vx < 0 ? tx : vx + (tx - vx) * k; vy = vy < 0 ? ty : vy + (ty - vy) * k;
    const fx = cols * 0.11, fy = fx * aspect;
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const dust = c.hash(x * 7 + 3, y * 13 + 1) < 0.03;
      lum[i] = dust ? 0.1 : 0; layer[i] = 2; depth[i] = 1; r[i] = I[0]; g[i] = I[1]; b[i] = I[2];
    }
    const put = (x: number, y: number, v: number, l: number, z: number) => {
      const X = Math.round(x), Y = Math.round(y);
      if (X < 0 || Y < 0 || X >= cols || Y >= rows) return;
      const i = Y * cols + X;
      if (v > lum[i]) { lum[i] = v; layer[i] = l; depth[i] = z; }
    };
    const n = Math.round((cols * rows) / 82 * c.clamp(o.density, 0.1, 3));
    for (let s = 0; s < n; s++) {
      const travel = c.hash(s, 9) + t * (0.09 + c.hash(s, 8) * 0.09);
      const cycle = Math.floor(travel), z = 1.02 - (travel - cycle); // 1.02 far to 0.02 near
      const sx = c.hash(s, cycle * 2 + 1) * 2 - 1, sy = c.hash(s, cycle * 2 + 2) * 2 - 1;
      const x = vx + (sx / z) * fx, y = vy + (sy / z) * fy, near = 1 - z;
      if (o.streaks && near > 0.6) {
        const zp = z + 0.1, px = vx + (sx / zp) * fx, py = vy + (sy / zp) * fy;
        const steps = Math.min(24, Math.ceil(Math.hypot(x - px, y - py)));
        for (let q = 1; q < steps; q++) put(px + ((x - px) * q) / steps, py + ((y - py) * q) / steps, 0.2 + 0.35 * (q / steps) * near, 1, z);
      }
      put(x, y, 0.25 + 0.75 * near * near + (near > 0.85 ? 0.2 : 0), 0, z);
    }
  };
}

export default function Starfield(props: StarfieldProps) {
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
      <AsciiStage {...stage} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Stars streaming past toward the viewer"} />
    </div>
  );
}
