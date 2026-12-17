"use client";
// AsciiUI · Firefly swarm · https://asciiui.site/animations/firefly-swarm
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "firefly-swarm",
  name: "Firefly swarm",
  job: "Interaction and states",
  use: "Drifting particles with glowing trails",
  description: "Bioluminescent particles drifting on curl currents with soft fading trails. Hover to attract the swarm toward your pointer, or press to scatter them outward.",
  tags: ["particles", "swarm", "interactive", "trails", "ambient", "aesthetic"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 1.8,
  layers: ["Trail", "Core"],
} as const;

export type FireflySwarmProps = PieceProps & {
  /** Number of glowing particles, 12 to 60. */
  count?: number;
  /** Trail persistence, 0.7 to 0.96. */
  trail?: number;
  /** Primary glow colour. */
  glowColor?: string;
  /** Secondary highlight colour. */
  accentColor?: string;
  ariaLabel?: string;
};

export const defaults = {
  count: 34,
  trail: 0.88,
  glowColor: "#5CE1E6",
  accentColor: "#FFE28A",
  ariaLabel: "Glowing particles with fading trails rendered in ASCII characters",
};

type Live = FireflySwarmProps & typeof defaults;
const rgb = (hex: string) => {
  const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff";
  return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
};

function createSwarm() {
  let cols0 = 0, rows0 = 0;
  let buf = new Float32Array(0);
  let lastT = -1;
  const MAX = 64;
  const px = new Float32Array(MAX), py = new Float32Array(MAX);
  const vx = new Float32Array(MAX), vy = new Float32Array(MAX);
  const phase = new Float32Array(MAX);
  let seeded = false;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, pointer, lum, r, g, b, layer, depth } = c;
    if (cols !== cols0 || rows !== rows0) {
      cols0 = cols;
      rows0 = rows;
      buf = new Float32Array(cols * rows);
    }
    if (!seeded) {
      seeded = true;
      for (let k = 0; k < MAX; k++) {
        px[k] = c.hash(k, 1, 3);
        py[k] = c.hash(k, 2, 7);
        vx[k] = (c.hash(k, 3, 11) - 0.5) * 0.2;
        vy[k] = (c.hash(k, 4, 13) - 0.5) * 0.2;
        phase[k] = c.hash(k, 5, 17) * Math.PI * 2;
      }
    }

    const dt = lastT < 0 || t < lastT ? 0.016 : Math.min(0.05, t - lastT);
    lastT = t;

    const decay = Math.pow(c.clamp(o.trail, 0.7, 0.96), dt * 30);
    for (let i = 0; i < buf.length; i++) buf[i] *= decay;

    const n = Math.max(12, Math.min(MAX, Math.round(o.count)));
    const mx = pointer.x / cols;
    const my = pointer.y / rows;

    for (let k = 0; k < n; k++) {
      // Smooth curl-like drift from noise.
      const ang = c.fbm(px[k] * 2.5 + t * 0.12, py[k] * 2.5 - t * 0.1, 2) * Math.PI * 4;
      vx[k] += Math.cos(ang) * 0.35 * dt;
      vy[k] += Math.sin(ang) * 0.35 * dt;

      if (pointer.inside) {
        const dx = mx - px[k];
        const dy = my - py[k];
        const d2 = dx * dx + dy * dy + 0.004;
        const dir = pointer.down ? -0.45 : 0.22;
        vx[k] += (dx / d2) * dir * dt;
        vy[k] += (dy / d2) * dir * dt;
      }

      vx[k] *= Math.exp(-1.8 * dt);
      vy[k] *= Math.exp(-1.8 * dt);
      px[k] = (px[k] + vx[k] * dt + 1) % 1;
      py[k] = (py[k] + vy[k] * dt + 1) % 1;

      const cx = px[k] * cols;
      const cy = py[k] * rows;
      const rad = 2.6;
      const x0 = Math.max(0, Math.floor(cx - rad / aspect));
      const x1 = Math.min(cols - 1, Math.ceil(cx + rad / aspect));
      const y0 = Math.max(0, Math.floor(cy - rad));
      const y1 = Math.min(rows - 1, Math.ceil(cy + rad));
      const pulse = 0.65 + 0.35 * Math.sin(t * 2.4 + phase[k]);

      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const dx = (x + 0.5 - cx) * aspect;
          const dy = y + 0.5 - cy;
          const d = Math.hypot(dx, dy);
          const v = Math.exp(-(d * d) / 1.4) * pulse;
          const idx = y * cols + x;
          if (v > buf[idx]) buf[idx] = Math.min(1, v);
        }
      }
    }

    const G = rgb(o.glowColor);
    const A = rgb(o.accentColor);
    for (let i = 0; i < buf.length; i++) {
      const v = buf[i];
      if (v < 0.02) continue;
      const hot = c.clamp((v - 0.35) / 0.65);
      lum[i] = v;
      r[i] = Math.round(G[0] + (A[0] - G[0]) * hot);
      g[i] = Math.round(G[1] + (A[1] - G[1]) * hot);
      b[i] = Math.round(G[2] + (A[2] - G[2]) * hot);
      layer[i] = hot > 0.5 ? 1 : 0;
      depth[i] = 1 - v;
    }
  };
}

export default function FireflySwarm(props: FireflySwarmProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createSwarm();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);

  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
    </div>
  );
}
