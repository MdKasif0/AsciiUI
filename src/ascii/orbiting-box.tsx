"use client";
// AsciiUI · Orbiting box · https://asciiui.site/components/orbiting-box
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const FPS = 15;
const TAU = 6.283185307179586;
type Cell = [glyph: string, opacity: number];
type V3 = [number, number, number];

/** Sine from + - * / only, so the server and every browser draw the same frame. */
function sin(x: number) {
  const a = x - TAU * Math.floor(x / TAU + 0.5);
  const q = a * a;
  return a * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - q / 110)))));
}
const cos = (x: number) => sin(x + TAU / 4);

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

export type OrbitingBoxProps = {
  label?: string;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

/** A wireframe cube turning in 3D, depth-shaded, with a satellite that passes behind it on a dotted orbit. */
export default function OrbitingBox({ label = "Loading", color = "currentColor", className, speed = 1, paused = false }: OrbitingBoxProps) {
  const [ref, tick] = useTick<HTMLPreElement>(speed, paused);
  const W = 33, H = 15, S = 3.3, ASPECT = 0.6, cx = (W - 1) / 2, cy = (H - 1) / 2;
  const t = tick + 5;
  const ay = t * 0.09, ax = 0.55 + 0.12 * sin(t * 0.04);
  const turn = ([x, y, z]: V3): V3 => {
    const x1 = x * cos(ay) + z * sin(ay), z1 = -x * sin(ay) + z * cos(ay);
    return [x1, y * cos(ax) - z1 * sin(ax), y * sin(ax) + z1 * cos(ax)];
  };
  const grid: Cell[][] = Array.from({ length: H }, () => Array.from({ length: W }, (): Cell => [" ", 1]));
  const depth: number[][] = Array.from({ length: H }, () => Array<number>(W).fill(-9));
  const put = (p: V3, c: Cell) => {
    const x = Math.round(cx + (p[0] * S) / ASPECT), y = Math.round(cy + p[1] * S);
    if (y < 0 || y >= H || x < 0 || x >= W || p[2] < depth[y][x]) return;
    depth[y][x] = p[2];
    grid[y][x] = c;
  };
  const shade = (z: number) => (z > 0.6 ? 1 : z > 0 ? 0.75 : z > -0.6 ? 0.5 : 0.32);

  for (let k = 0; k < 64; k++) {
    const a = (k / 64) * TAU, p = turn([2.15 * cos(a), 0.15, 2.15 * sin(a)]);
    put([p[0], p[1], p[2] - 0.5], [k % 2 ? " " : "·", 0.35]); // orbit, pushed back so edges win
  }
  const corners: V3[] = [];
  for (let i = 0; i < 8; i++) corners.push(turn([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]));
  for (let i = 0; i < 8; i++)
    for (const b of [1, 2, 4]) {
      if (i & b) continue;
      const [p, q] = [corners[i], corners[i | b]];
      const vx = (q[0] - p[0]) * S, vy = (q[1] - p[1]) * S; // on-screen direction, in rows
      const sx = vx / ASPECT, sy = vy; // the same, in cells
      // Box-drawing lines join cell to cell, so an edge reads as one stroke rather than a row of dashes.
      const glyph = Math.abs(vx) > 2 * Math.abs(vy) ? "─" : Math.abs(vy) > 2 * Math.abs(vx) ? "│" : vx * vy > 0 ? "╲" : "╱";
      const steps = Math.ceil(Math.max(Math.abs(sx), Math.abs(sy)) * 1.5) + 1;
      for (let s = 0; s <= steps; s++) {
        const m = s / steps, pt: V3 = [p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m, p[2] + (q[2] - p[2]) * m];
        put(pt, [glyph, shade(pt[2])]);
      }
    }
  for (const c of corners) put([c[0], c[1], c[2] + 0.01], ["•", shade(c[2])]);
  const sat = turn([2.15 * cos(t * 0.21), 0.15, 2.15 * sin(t * 0.21)]);
  put([sat[0], sat[1], sat[2] + 0.02], sat[2] > 0 ? ["●", 1] : ["○", 0.45]);

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre ref={ref} className={className} style={style} role="status" aria-label={label}>
      <span aria-hidden="true">{paint(grid)}</span>
    </pre>
  );
}
