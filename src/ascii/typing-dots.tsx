"use client";
// AsciiUI · Typing dots · https://asciiui.site/components/typing-dots
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const FPS = 15;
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

export type TypingDotsProps = {
  /** Who is typing, shown beside the bubble tail and used as the accessible name. */
  label?: string;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

/**
 * A rounded chat bubble whose three dots hop in turn. Each dot is a half block,
 * so it moves in half-row steps and stays square.
 */
export default function TypingDots({ label = "Someone is typing", color = "currentColor", className, speed = 1, paused = false }: TypingDotsProps) {
  const [ref, tick] = useTick<HTMLPreElement>(speed, paused);
  const t = tick + 3;
  const inner = 11, dotsAt = [3, 5, 7];
  const body: Cell[][] = [0, 1].map(() => Array.from({ length: inner }, (): Cell => [" ", 1]));
  dotsAt.forEach((x, i) => {
    const lift = Math.max(0, sin(t * 0.42 - i * 0.95)); // 0 resting, 1 top of the hop
    const step = Math.round(lift * 3); // half rows above the floor: 0..3
    const row = step < 2 ? 1 : 0;
    body[row][x] = [step % 2 ? "▀" : "▄", 0.45 + 0.55 * Math.round(lift * 3) / 3];
  });

  const rows: Cell[][] = [
    [["╭" + "─".repeat(inner) + "╮", 1]],
    ...body.map((r): Cell[] => [["│", 1], ...r, ["│", 1]]),
    [["╰┬" + "─".repeat(inner - 1) + "╯", 1]],
    [[" ╰─ ", 1], [label.slice(0, 40), 0.55]],
  ];
  const W = Math.max(inner + 2, 4 + Math.min(40, label.length)); // pad every row to one width
  rows.forEach((r) => {
    const len = r.reduce((n, [t]) => n + t.length, 0);
    if (len < W) r.push([" ".repeat(W - len), 1]);
  });

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre ref={ref} className={className} style={style} role="status" aria-label={label}>
      <span aria-hidden="true">{paint(rows)}</span>
    </pre>
  );
}
