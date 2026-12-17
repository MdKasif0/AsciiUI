"use client";
// AsciiUI · Torus knot · https://asciiui.site/animations/torus-knot
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "torus-knot",
  name: "Torus knot",
  job: "Brand and content",
  use: "A raymarched 3D sculpture you can spin",
  description: "A twisted 3D torus knot raymarched in real time with specular highlights and a glowing rim. Drag to spin it with inertia. Built for product showcases, creative studio headers and technical brand pages.",
  tags: ["3d", "raymarch", "sculpture", "drag", "brand"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  style: "braille",
  posterT: 1.8,
  layers: ["Body", "Rim"],
} as const;

export type TorusKnotProps = PieceProps & {
  /** Number of twists around the ring, 2 to 6. */
  twists?: number;
  /** Tube thickness, 0.14 to 0.42. */
  thickness?: number;
  /** Auto-rotation speed in degrees/sec. */
  spin?: number;
  /** Specular highlight intensity, 0 to 1.5. */
  shine?: number;
  /** Primary body colour. */
  ink?: string;
  /** Rim highlight colour. */
  rimColor?: string;
  ariaLabel?: string;
};

export const defaults = {
  twists: 3,
  thickness: 0.24,
  spin: 22,
  shine: 0.9,
  ink: "#6384FF",
  rimColor: "#F4F1EA",
  ariaLabel: "A 3D twisted torus knot rendered in ASCII characters",
};

type Live = TorusKnotProps & typeof defaults;
const D = Math.PI / 180;
const rgb = (hex: string) => {
  const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff";
  return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
};

function createKnot() {
  let userY = 0, userX = 0.35, velY = 0, velX = 0, lastX = -1, lastY = -1, lastT = -1;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, pointer, lum, r, g, b, layer, depth } = c;
    const dt = lastT < 0 || t < lastT ? 0 : Math.min(0.05, t - lastT);
    lastT = t;

    if (pointer.down && pointer.inside) {
      if (lastX >= 0 && dt > 0) {
        const dx = (pointer.x - lastX) / cols;
        const dy = (pointer.y - lastY) / rows;
        userY += dx * 4.5;
        userX = c.clamp(userX + dy * 3.5, -1.2, 1.2);
        velY = (dx * 4.5) / dt;
        velX = (dy * 3.5) / dt;
      }
      lastX = pointer.x;
      lastY = pointer.y;
    } else {
      lastX = -1;
      lastY = -1;
      userY += velY * dt;
      userX = c.clamp(userX + velX * dt, -1.2, 1.2);
      velY *= Math.exp(-3 * dt);
      velX *= Math.exp(-3 * dt);
    }

    const ay = t * o.spin * D + userY;
    const ax = userX + 0.18 * Math.sin(t * 0.6);
    const cy = Math.cos(ay), sy = Math.sin(ay);
    const cx = Math.cos(ax), sx = Math.sin(ax);

    const twists = Math.round(o.twists);
    const thick = o.thickness;
    const sdf = (x: number, y: number, z: number) => {
      // Rotate into knot space.
      const x1 = x * cy + z * sy;
      const z1 = -x * sy + z * cy;
      const y2 = y * cx - z1 * sx;
      const z2 = y * sx + z1 * cx;

      // Torus-space coordinates twisted along the major angle.
      const ringR = Math.hypot(x1, z2) - 0.92;
      const theta = Math.atan2(z2, x1) * twists * 0.5;
      const ct = Math.cos(theta), st = Math.sin(theta);
      const qx = ringR * ct - y2 * st;
      const qy = ringR * st + y2 * ct;
      // Twin-lobed twisted cross-section.
      const d1 = Math.hypot(Math.abs(qx) - 0.18, qy) - thick * 0.72;
      return d1 * 0.75;
    };

    const I = rgb(o.ink);
    const R = rgb(o.rimColor);
    const scale = Math.min(rows * 0.44, cols * aspect * 0.38);
    const midX = cols / 2, midY = rows / 2;
    const ro: [number, number, number] = [0, 0, -3.2];
    const rd: [number, number, number] = [0, 0, 1];
    const n: [number, number, number] = [0, 0, 0];

    for (let y = 0, i = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++, i++) {
        const vx = ((x + 0.5 - midX) * aspect) / scale;
        const vy = (midY - y - 0.5) / scale;
        if (vx * vx + vy * vy > 2.2) continue;

        ro[0] = vx;
        ro[1] = vy;
        const d = c.raymarch(ro, rd, sdf, 6.2);
        if (d < 0) continue;

        const pz = -3.2 + d;
        c.normal(sdf, vx, vy, pz, n);
        const diff = Math.max(0, -0.45 * n[0] + 0.6 * n[1] - 0.66 * n[2]);
        const rim = Math.pow(1 - Math.max(0, -n[2]), 2.4);
        // Blinn-Phong specular from upper-left key light.
        const hx = -0.32, hy = 0.42, hz = -0.85;
        const spec = Math.pow(Math.max(0, n[0] * hx + n[1] * hy + n[2] * hz), 16) * o.shine;

        const l = c.clamp(0.12 + 0.62 * diff + 0.45 * rim + spec);
        const rimMix = c.clamp(rim * 0.75 + spec * 0.85);
        lum[i] = l;
        r[i] = Math.round(I[0] + (R[0] - I[0]) * rimMix);
        g[i] = Math.round(I[1] + (R[1] - I[1]) * rimMix);
        b[i] = Math.round(I[2] + (R[2] - I[2]) * rimMix);
        layer[i] = rimMix > 0.45 ? 1 : 0;
        depth[i] = c.clamp((pz + 1.5) / 3);
      }
    }
  };
}

export default function TorusKnot(props: TorusKnotProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createKnot();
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
