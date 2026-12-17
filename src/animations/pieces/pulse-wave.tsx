"use client";
// AsciiUI · Pulse wave · https://asciiui.site/animations/pulse-wave
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "pulse-wave",
  name: "Pulse wave",
  job: "Transitions and loaders",
  use: "A live signal or voice waveform",
  description: "Multi-band harmonic waves and spectrum bars that breathe on their own and resonate when you hover or tap. Built for AI voice states, audio players and live processing indicators.",
  tags: ["audio", "voice", "waveform", "spectrum", "ai", "state"],
  aspect: "16 / 9",
  defaultPreset: "signal",
  style: "braille",
  posterT: 1.6,
  layers: ["Wave", "Peaks"],
} as const;

export type PulseWaveProps = PieceProps & {
  /** Visual mode: layered harmonic ribbons, discrete spectrum bars, or a single ribbon. */
  mode?: "harmonic" | "spectrum" | "ribbon";
  /** Number of harmonic layers or spectrum columns, 3 to 24. */
  bands?: number;
  /** Wave height, 0.2 to 1.4. */
  amplitude?: number;
  /** Base wave colour. */
  baseColor?: string;
  /** Peak / crest highlight colour. */
  peakColor?: string;
  ariaLabel?: string;
};

export const defaults = {
  mode: "harmonic" as "harmonic" | "spectrum" | "ribbon",
  bands: 12,
  amplitude: 0.85,
  baseColor: "#4870FF",
  peakColor: "#F4F1EA",
  ariaLabel: "An animated audio and signal waveform rendered in ASCII characters",
};

type Live = PulseWaveProps & typeof defaults;
const rgb = (hex: string) => {
  const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff";
  return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
};

function createPulse() {
  let energy = 0, pulseX = 0.5, burst = 0, wasDown = false, lastT = -1;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, t, pointer, lum, r, g, b, layer, depth } = c;
    const dt = lastT < 0 || t < lastT ? 0 : Math.min(0.05, t - lastT);
    lastT = t;

    const target = pointer.inside ? 1 : 0;
    energy += (target - energy) * (1 - Math.exp(-6 * dt));
    if (pointer.inside) pulseX += (pointer.x / cols - pulseX) * (1 - Math.exp(-12 * dt));
    if (pointer.down && !wasDown && pointer.inside) burst = 1;
    wasDown = pointer.down;
    burst *= Math.exp(-3.2 * dt);

    const B = rgb(o.baseColor);
    const P = rgb(o.peakColor);
    const midY = rows / 2;
    const amp = o.amplitude * (rows * 0.36);

    if (o.mode === "spectrum") {
      const count = Math.max(4, Math.min(36, Math.round(o.bands * 1.5)));
      const gap = cols / count;
      for (let bIdx = 0; bIdx < count; bIdx++) {
        const u = bIdx / Math.max(1, count - 1);
        const env = Math.sin(u * Math.PI);
        const n = c.fbm(u * 3.5 + t * 0.9, t * 0.7, 2);
        const ripple = energy * Math.exp(-Math.pow((u - pulseX) * 4.5, 2)) * (0.45 + 0.55 * burst);
        const h = Math.max(1, (0.18 + 0.75 * n * env + ripple * 0.85) * amp);
        const x0 = Math.floor(bIdx * gap + 0.25);
        const x1 = Math.max(x0 + 1, Math.floor((bIdx + 1) * gap - 0.25));

        for (let x = Math.max(0, x0); x < Math.min(cols, x1); x++) {
          for (let y = 0; y < rows; y++) {
            const dy = Math.abs(y + 0.5 - midY);
            if (dy > h) continue;
            const i = y * cols + x;
            const k = dy / Math.max(1, h);
            const isPeak = k > 0.75;
            lum[i] = c.clamp(0.28 + 0.72 * k);
            r[i] = Math.round(B[0] + (P[0] - B[0]) * k);
            g[i] = Math.round(B[1] + (P[1] - B[1]) * k);
            b[i] = Math.round(B[2] + (P[2] - B[2]) * k);
            layer[i] = isPeak ? 1 : 0;
            depth[i] = 1 - k * 0.5;
          }
        }
      }
      return;
    }

    const waves = o.mode === "ribbon" ? 1 : Math.max(2, Math.min(16, Math.round(o.bands * 0.6)));
    for (let x = 0; x < cols; x++) {
      const u = (x + 0.5) / cols;
      const env = Math.pow(Math.sin(u * Math.PI), 0.7);
      const local = energy * Math.exp(-Math.pow((u - pulseX) * 5, 2)) * (0.4 + 0.8 * burst);

      for (let w = 0; w < waves; w++) {
        const phase = w * 0.65;
        const freq = 2.2 + w * 0.45;
        const speed = 2.2 + w * 0.35;
        const yOff =
          Math.sin(u * Math.PI * freq - t * speed + phase) * 0.55 +
          Math.sin(u * Math.PI * (freq * 1.9) + t * (speed * 0.7) - phase) * 0.28 +
          (c.fbm(u * 4 + t * 0.6, w * 1.7, 2) - 0.5) * 0.45;

        const wy = midY + yOff * amp * env * (0.65 + 0.45 * local) / (1 + w * 0.06);
        const thick = o.mode === "ribbon" ? 2.4 : 1.35;

        const y0 = Math.max(0, Math.floor(wy - thick * 2));
        const y1 = Math.min(rows - 1, Math.ceil(wy + thick * 2));
        for (let y = y0; y <= y1; y++) {
          const dist = Math.abs(y + 0.5 - wy);
          const v = c.smoothstep(thick * 1.6, 0, dist) * (1 - w / (waves + 2));
          if (v <= 0.02) continue;
          const i = y * cols + x;
          const mix = c.clamp(v * 0.9 + local * 0.35);
          if (v > lum[i]) {
            lum[i] = c.clamp(v + local * 0.25);
            r[i] = Math.round(B[0] + (P[0] - B[0]) * mix);
            g[i] = Math.round(B[1] + (P[1] - B[1]) * mix);
            b[i] = Math.round(B[2] + (P[2] - B[2]) * mix);
            layer[i] = mix > 0.65 ? 1 : 0;
            depth[i] = w / Math.max(1, waves);
          }
        }
      }
    }
  };
}

export default function PulseWave(props: PulseWaveProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createPulse();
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
