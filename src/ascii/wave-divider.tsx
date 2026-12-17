"use client";
// AsciiUI · Wave divider · https://asciiui.site/components/wave-divider
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const FPS = 12;
const TAU = 6.283185307179586;
// A light ramp: the body is water under a crisp crest, not a solid block, so the divider stays quiet.
const RAMP = " .·:-=+";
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
  if (v < 0.04) return [" ", 0.35]; // keep empty space clean, no dither speckle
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

export type WaveDividerProps = {
  cols?: number;
  rows?: number;
  /** Optional label set into the middle of the swell. */
  label?: string;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

/** A band of rolling swell: a clean crest line over a dithered body, three wave trains moving at different speeds. */
export default function WaveDivider({ cols = 72, rows = 6, label = "", color = "currentColor", className, speed = 1, paused = false }: WaveDividerProps) {
  const [ref, tick] = useTick<HTMLPreElement>(speed, paused);
  const t = tick + 6; // frame 0 shows a well-formed crest
  const surface = (x: number) => rows * (0.42 + 0.22 * sin(x * 0.13 - t * 0.22) + 0.1 * sin(x * 0.31 + t * 0.35) + 0.05 * sin(x * 0.77 - t * 0.6));
  const grid: Cell[][] = Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x): Cell => {
      const s = surface(x);
      const d = y + 0.5 - s; // rows below the water line
      if (d < -0.5) return [" ", 0.35];
      if (d >= 0.5) return tone(0.62 - (d / rows) * 0.9, x, y);
      const slope = surface(x + 1) - surface(x - 1); // + means the line falls to the right
      return [slope > 0.7 ? "\\" : slope < -0.7 ? "/" : slope > 0.25 ? "." : slope < -0.25 ? "'" : "~", 1]; // crest
    }),
  );
  if (label) {
    const tag = ` ${label} `.slice(0, cols);
    const y = Math.floor(rows / 2), at = Math.floor((cols - tag.length) / 2);
    [...tag].forEach((ch, i) => (grid[y][at + i] = [ch, 1]));
  }

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <div role="separator" aria-label={label || undefined}>
      <pre ref={ref} className={className} style={style} aria-hidden="true">
        {paint(grid)}
      </pre>
    </div>
  );
}
