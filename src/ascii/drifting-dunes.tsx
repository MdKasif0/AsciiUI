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

export type DriftingDunesProps = {
  cols?: number;
  rows?: number;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

// Far to near: base height (fraction of rows), amplitude, wavelength, drift speed, brightness.
const LAYERS = [
  [0.34, 0.07, 0.09, 0.05, 0.62],
  [0.5, 0.1, 0.065, 0.11, 0.48],
  [0.68, 0.12, 0.05, 0.2, 0.36],
  [0.86, 0.1, 0.04, 0.34, 0.26],
] as const;

/** Four ridges of dunes sliding past at parallax speeds; slopes facing the light are brighter, with wind-combed ripples. */
export default function DriftingDunes({ cols = 56, rows = 20, color = "currentColor", className, speed = 1, paused = false }: DriftingDunesProps) {
  const [ref, tick] = useTick<HTMLPreElement>(speed, paused);
  const t = tick + 20;
  const ridge = (k: number, x: number) => {
    const [base, amp, f, v] = LAYERS[k];
    const u = x + t * v * 6;
    return rows * (base - amp * (sin(u * f + k * 1.7) + 0.35 * sin(u * f * 2.3 + k)));
  };
  const grid: Cell[][] = Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x): Cell => {
      for (let k = LAYERS.length - 1; k >= 0; k--) {
        const top = ridge(k, x);
        if (y + 0.5 < top) continue;
        const slope = ridge(k, x + 1) - ridge(k, x - 1); // > 0 faces the light (from the left)
        const crest = y + 0.5 - top < 1 ? 0.22 : 0;
        const ripple = 0.06 * sin(x * 0.9 + y * 2.6 + k * 3 + t * 0.05 * (k + 1));
        return tone(LAYERS[k][4] + slope * 0.09 + crest + ripple - (y - top) * 0.012, x, y);
      }
      return hashStar(x, y) ? [".", 0.3] : [" ", 0.3]; // night sky
    }),
  );

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre ref={ref} className={className} style={style} aria-hidden="true">
      {paint(grid)}
    </pre>
  );
}

/** Sparse fixed stars: true for about 3% of sky cells. */
function hashStar(x: number, y: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296 < 0.03;
}
