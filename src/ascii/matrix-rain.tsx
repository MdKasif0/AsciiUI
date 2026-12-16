"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const FPS = 15;
const GLYPHS = String.raw`01<>/\{}[]=+*#%$&;?abcdefxyz`;
type Cell = [glyph: string, opacity: number];

/** Deterministic 0..1 hash, so server and client render the same frame. */
function hash(a: number, b: number) {
  let h = Math.imul(a, 374761393) + Math.imul(b, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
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

export type MatrixRainProps = {
  cols?: number;
  rows?: number;
  /** Faint dot mesh behind the rain. */
  mesh?: boolean;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

/** Two layers of falling glyph trails (near and far) that fade from a bright head into dots. */
export default function MatrixRain({ cols = 56, rows = 20, mesh = true, color = "currentColor", className, speed = 1, paused = false }: MatrixRainProps) {
  const [ref, tick] = useTick<HTMLPreElement>(speed, paused);
  const grid: Cell[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c): Cell => (mesh && r % 2 === 0 && c % 2 === 0 ? [".", 0.16] : [" ", 0])),
  );
  for (let c = 0; c < cols; c++) {
    const near = hash(c, 5) > 0.38;
    const fall = near ? 0.45 + hash(c, 1) * 0.5 : 0.18 + hash(c, 1) * 0.2; // rows per frame
    const len = Math.floor(rows * (near ? 0.45 : 0.3) + hash(c, 2) * rows * 0.5);
    const cycle = rows + len + Math.floor(hash(c, 3) * rows * 0.8);
    const head = Math.floor(tick * fall + hash(c, 4) * cycle) % cycle;
    for (let d = 0; d < len; d++) {
      const r = head - d;
      if (r < 0 || r >= rows) continue;
      const k = 1 - d / len;
      const bright = (near ? 1 : 0.5) * (d === 0 ? 1 : 0.25 + 0.6 * k * k);
      const g = GLYPHS[Math.floor(hash(c * 131 + r, Math.floor(tick / 5) + (d === 0 ? Math.floor(tick) : 0)) * GLYPHS.length)];
      const op = bright > 0.9 ? 1 : bright > 0.6 ? 0.8 : bright > 0.4 ? 0.55 : 0.32;
      grid[r][c] = [k < 0.18 ? (k < 0.08 ? "." : ":") : g, op];
    }
  }

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre ref={ref} className={className} style={style} aria-hidden="true">
      {paint(grid)}
    </pre>
  );
}
