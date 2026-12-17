"use client";
// AsciiUI · Line spinner · https://asciiui.site/components/line-spinner
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const FPS = 12;
const TAU = 6.283185307179586;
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

export type LineSpinnerProps = {
  /** Caption under the wheel and the accessible name. Empty string hides the caption. */
  label?: string;
  spokes?: number;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

/** A wheel of line-drawn spokes inside a dotted ring; the lit spoke sweeps round, leaving a fading trail. */
export default function LineSpinner({ label = "Loading", spokes = 12, color = "currentColor", className, speed = 1, paused = false }: LineSpinnerProps) {
  const [ref, tick] = useTick<HTMLPreElement>(speed, paused);
  const W = 29, H = 15, R = 7, ASPECT = 0.6; // R in rows; a cell is ~0.6 rows wide
  const cx = (W - 1) / 2, cy = (H - 1) / 2;
  const head = Math.floor(tick) % spokes;
  const rows: Cell[][] = Array.from({ length: H }, (_, y) =>
    Array.from({ length: W }, (_, x): Cell => {
      const px = (x - cx) * ASPECT, py = y - cy;
      const r = Math.sqrt(px * px + py * py);
      return Math.abs(r - R) < 0.32 && (x + y) % 2 === 0 ? ["·", 0.22] : [" ", 0.22];
    }),
  );
  for (let k = 0; k < spokes; k++) {
    const a = (k / spokes) * TAU; // clockwise from 12 o'clock
    const dx = sin(a), dy = -sin(a + TAU / 4);
    const age = ((head - k + spokes) % spokes) / spokes;
    const op = [1, 0.8, 0.6, 0.45, 0.32, 0.22][Math.min(5, Math.floor(age * 6))];
    const deg = ((k / spokes) * 360) % 180; // stroke that matches the spoke's direction
    const stroke = deg < 20 || deg > 160 ? "│" : deg < 70 ? "╱" : deg < 110 ? "─" : "╲"; // box-drawing, so each spoke is one stroke
    const step = 1 / Math.max(Math.abs(dx) / ASPECT, Math.abs(dy)); // one cell along the main axis
    for (let s = R * 0.35; s <= R * 0.85; s += step) {
      const x = Math.round(cx + (dx * s) / ASPECT), y = Math.round(cy + dy * s);
      if (rows[y]?.[x]) rows[y][x] = [stroke, op];
    }
  }
  const caption = label.slice(0, W);
  if (caption) rows.push([[" ".repeat(W), 1]], [[caption.padStart(Math.floor((W + caption.length) / 2)).padEnd(W), 1]]);

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre ref={ref} className={className} style={style} role="status" aria-label={label || "Loading"}>
      <span aria-hidden="true">{paint(rows)}</span>
    </pre>
  );
}
