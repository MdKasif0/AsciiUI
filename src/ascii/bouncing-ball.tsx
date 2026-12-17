"use client";
// AsciiUI · Bouncing ball · https://asciiui.site/components/bouncing-ball
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const FPS = 15;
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

export type BouncingBallProps = {
  label?: string;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

/** A lit, dithered sphere that bounces, squashes on landing and casts a shadow that tightens as it falls. */
export default function BouncingBall({ label = "Loading", color = "currentColor", className, speed = 1, paused = false }: BouncingBallProps) {
  const [ref, tick] = useTick<HTMLPreElement>(speed, paused);
  const W = 31, H = 15, R = 3.3, ASPECT = 0.6, cx = (W - 1) / 2;
  const lift = Math.abs(sin(tick * 0.17 + 1.1)); // 0 on the ground, 1 at the top
  const height = lift * (H - 2 - R * 2);
  const squash = height < 0.5 ? 0.78 : 1;
  const rx = R / squash, ry = R * squash, cy = H - 2 - ry - height;
  const shadow = (1 - lift * 0.65) * rx * 2.2;

  const rows: Cell[][] = Array.from({ length: H }, (_, y) =>
    Array.from({ length: W }, (_, x): Cell => {
      if (y === H - 1) {
        const off = Math.abs((x - cx) * ASPECT);
        return off < shadow * 0.35 ? ["━", 0.7] : off < shadow * 0.6 ? ["━", 0.35] : ["─", 0.18]; // contact shadow on a hairline floor
      }
      const px = ((x - cx) * ASPECT) / rx, py = (y - cy) / ry, d2 = px * px + py * py;
      if (d2 > 1) return [" ", 0.35];
      const nz = Math.sqrt(1 - d2);
      const light = Math.max(0, -0.48 * px - 0.56 * py + 0.67 * nz); // key light from the upper left
      const rim = d2 > 0.72 ? 0.3 : 0; // keeps the silhouette readable on the dark side
      return tone(Math.max(rim, 0.1 + 0.9 * light), x, y);
    }),
  );

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre ref={ref} className={className} style={style} role="status" aria-label={label}>
      <span aria-hidden="true">{paint(rows)}</span>
    </pre>
  );
}
