"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const FPS = 12;
const TAU = 6.283185307179586;
const RAMP = " .:-=+*#%@";
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
type Cell = [glyph: string, opacity: number];

/** Sine from + - * / only, so the server and every browser draw the same frame. */
function sin(x: number) {
  const a = x - TAU * Math.floor(x / TAU + 0.5);
  const q = a * a;
  return a * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - q / 110)))));
}

/** Brightness 0..1 to an ordered-dithered glyph and opacity. */
function tone(v: number, x: number, y: number): Cell {
  if (v < 0.04) return [" ", 0.35];
  const t = Math.min(1, Math.max(0, v + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) / RAMP.length));
  return [RAMP[Math.round(t * (RAMP.length - 1))], [0.35, 0.6, 0.8, 1][Math.min(3, Math.floor(t * 4))]];
}

/**
 * One full-size text layer per opacity level, stacked in a single grid cell.
 * A frame only changes the text inside the layers, so nothing moves: no
 * layout shift, and a handful of DOM nodes instead of a span per run.
 */
function paint(rows: Cell[][]): ReactNode {
  const glyphs = rows.flat().filter(([ch]) => ch !== " ");
  const levels = glyphs.length ? [...new Set(glyphs.map(([, o]) => o))].sort((a, b) => b - a) : [1];
  return (
    <span aria-hidden="true" style={{ display: "grid" }}>
      {levels.map((o) => (
        <span key={o} data-layer="" style={{ gridArea: "1 / 1", opacity: o }}>
          {rows.map((row) => row.map(([ch, op]) => (op === o ? ch : " ".repeat([...ch].length))).join("")).join("\n")}
        </span>
      ))}
    </span>
  );
}

/** Frame counter on rAF at FPS, scaled by speed. Stops off screen and with reduced motion. */
function useTick<T extends HTMLElement>(speed: number, paused: boolean) {
  const ref = useRef<T>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 1000 / FPS) return;
      last = t;
      setTick((n) => n + speed);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(loop);
    });
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [speed, paused]);
  return [ref, tick] as const;
}

export type RippleFieldProps = {
  cols?: number;
  rows?: number;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

/** Three drifting drops whose rings overlap into a dithered interference pattern, fading toward the edges. */
export default function RippleField({ cols = 56, rows = 20, color = "currentColor", className, speed = 1, paused = false }: RippleFieldProps) {
  const [ref, tick] = useTick<HTMLPreElement>(speed, paused);
  const t = tick + 10;
  const ASPECT = 0.6; // measure distance in rows so rings stay round
  const sources = [0, 1, 2].map((k) => [
    (cols * (0.5 + 0.32 * sin(t * 0.013 + k * 2.1))) * ASPECT,
    rows * (0.5 + 0.32 * sin(t * 0.017 + k * 1.3 + 1)),
  ]);
  const grid: Cell[][] = Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x) => {
      let v = 0;
      for (const [sx, sy] of sources) {
        const dx = x * ASPECT - sx, dy = y - sy, d = Math.sqrt(dx * dx + dy * dy);
        v += sin(d * 1.05 - t * 0.38) / (1 + d * 0.09);
      }
      const ex = Math.min(x, cols - 1 - x) / (cols * 0.18), ey = Math.min(y, rows - 1 - y) / (rows * 0.22);
      const vignette = Math.min(1, ex, ey);
      return tone((0.5 + v * 0.26) * (0.25 + 0.75 * vignette), x, y);
    }),
  );

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre ref={ref} className={className} style={style} aria-hidden="true">
      {paint(grid)}
    </pre>
  );
}
