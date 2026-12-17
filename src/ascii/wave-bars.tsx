"use client";
// AsciiUI · Wave bars · https://asciiui.site/components/wave-bars
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const FPS = 15;
const TAU = 6.283185307179586;
const LEVELS = " ▁▂▃▄▅▆▇█"; // eighth blocks: bar tops move in 1/8-row steps
type Cell = [glyph: string, opacity: number];

/** Sine from + - * / only, so the server and every browser draw the same frame. */
function sin(x: number) {
  const a = x - TAU * Math.floor(x / TAU + 0.5);
  const q = a * a;
  return a * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - q / 110)))));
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

export type WaveBarsProps = {
  bars?: number;
  /** Bar height in rows (the reflection adds two more). */
  rows?: number;
  label?: string;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

/** Equaliser bars with eighth-block tops over a faint reflection. Stacked blocks stay opaque: semi-transparent ones stripe where rows overlap. */
export default function WaveBars({ bars = 11, rows = 6, label = "Loading", color = "currentColor", className, speed = 1, paused = false }: WaveBarsProps) {
  const [ref, tick] = useTick<HTMLPreElement>(speed, paused);
  const t = tick + 4;
  const heights = Array.from({ length: bars }, (_, i) => {
    const swell = 0.5 + 0.5 * sin(t * 0.32 - i * 0.62);
    const drift = 0.65 + 0.35 * (0.5 + 0.5 * sin(t * 0.11 + i * 0.37));
    return 0.12 + 0.88 * swell * drift; // 0..1
  });

  const grid: Cell[][] = [];
  for (let r = 0; r < rows; r++) {
    const level = rows - 1 - r; // rows above the baseline
    grid.push(
      heights.flatMap((h, i): Cell[] => {
        const n = Math.max(0, Math.min(8, Math.round(h * rows * 8 - level * 8)));
        const cell: Cell = [LEVELS[n], 1];
        return i < bars - 1 ? [cell, cell, [" ", 1]] : [cell, cell];
      }),
    );
  }
  for (const [depth, glyph, o] of [[1, "▀", 0.22], [2, "▔", 0.12]] as const) { // a faint reflection that fades out
    grid.push(heights.flatMap((h, i): Cell[] => {
      const cell: Cell = h * rows > depth + 0.5 ? [glyph, o] : [" ", o];
      return i < bars - 1 ? [cell, cell, [" ", o]] : [cell, cell];
    }));
  }

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre ref={ref} className={className} style={style} role="status" aria-label={label}>
      <span aria-hidden="true">{paint(grid)}</span>
    </pre>
  );
}
