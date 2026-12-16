"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const FPS = 15;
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

export type StarfieldProps = {
  cols?: number;
  rows?: number;
  stars?: number;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

/** Stars fly out of a vanishing point, growing from dots to bright glyphs, the nearest drawing streaks; fixed dust behind. */
export default function Starfield({ cols = 56, rows = 20, stars = 110, color = "currentColor", className, speed = 1, paused = false }: StarfieldProps) {
  const [ref, tick] = useTick<HTMLPreElement>(speed, paused);
  const cx = (cols - 1) / 2, cy = (rows - 1) / 2, fx = cols * 0.11, fy = fx * 0.6; // focal length; a cell is ~0.6 as wide as tall
  const grid: Cell[][] = Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x): Cell => (hash(x * 7 + 3, y * 13 + 1) < 0.035 ? [".", 0.16] : [" ", 0.16])),
  );
  const put = (x: number, y: number, c: Cell) => {
    const X = Math.round(x), Y = Math.round(y);
    if (Y >= 0 && Y < rows && X >= 0 && X < cols && grid[Y][X][1] <= c[1]) grid[Y][X] = c;
  };

  for (let i = 0; i < stars; i++) {
    const travel = hash(i, 9) + tick * (0.006 + hash(i, 8) * 0.006);
    const cycle = Math.floor(travel);
    const z = 1.02 - (travel - cycle); // 1.02 far .. 0.02 near
    const sx = hash(i, cycle * 2 + 1) * 2 - 1, sy = hash(i, cycle * 2 + 2) * 2 - 1;
    const x = cx + (sx / z) * fx, y = cy + (sy / z) * fy;
    const near = 1 - z;
    if (near > 0.7) {
      const zp = z + 0.08; // where it was a moment ago
      const tx = cx + (sx / zp) * fx, ty = cy + (sy / zp) * fy;
      const ddx = (x - tx) * 0.6, ddy = y - ty;
      const streak = Math.abs(ddx) > 2 * Math.abs(ddy) ? "-" : Math.abs(ddy) > 2 * Math.abs(ddx) ? "|" : ddx * ddy > 0 ? "\\" : "/";
      for (let s = 0.25; s < 1; s += 0.25) put(tx + (x - tx) * s, ty + (y - ty) * s, [streak, 0.35]);
    }
    put(x, y, near > 0.85 ? ["@", 1] : near > 0.65 ? ["*", 0.9] : near > 0.4 ? ["+", 0.65] : near > 0.2 ? [".", 0.55] : [".", 0.3]);
  }

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre ref={ref} className={className} style={style} aria-hidden="true">
      {paint(grid)}
    </pre>
  );
}
