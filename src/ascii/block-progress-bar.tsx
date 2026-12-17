"use client";
// AsciiUI · Block progress bar · https://asciiui.site/components/block-progress-bar
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const FPS = 15;
const EIGHTHS = " ▏▎▍▌▋▊▉"; // partial blocks give the leading edge 1/8-cell precision
type Cell = [glyph: string, opacity: number];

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

export type BlockProgressBarProps = {
  /** 0 to 100. Leave undefined for a looping demo. */
  value?: number;
  label?: string;
  /** Total width in characters. */
  cols?: number;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

/** Solid block fill with an 1/8-cell leading edge, a travelling sheen, a hairline track and a quarter ruler. */
export default function BlockProgressBar({ value, label = "Loading assets", cols = 40, color = "currentColor", className, speed = 1, paused = false }: BlockProgressBarProps) {
  const [ref, tick] = useTick<HTMLPreElement>(speed, paused);
  const W = Math.max(cols, 16), inner = W - 2;
  const pct = value === undefined ? Math.min(100, (tick * 0.6 + 62) % 130) : Math.max(0, Math.min(100, value));
  const fill = (pct / 100) * inner, full = Math.floor(fill), part = EIGHTHS[Math.floor((fill - full) * 8)];
  const sheen = ((tick * 0.9) % (inner + 16)) - 8;

  const bar: Cell[] = [["▕", 0.5]];
  for (let i = 0; i < inner; i++) {
    if (i < full) bar.push(["█", Math.abs(i - sheen) < 2 ? 1 : 0.75]);
    else if (i === full && part !== " ") bar.push([part, 0.75]);
    else bar.push(["─", 0.25]); // a hairline rail, so the fill is the only solid thing
  }
  bar.push(["▏", 0.5]);

  const marks = [0, 1, 2, 3, 4].map((k) => Math.round((k * (inner - 1)) / 4));
  const ruler = " " + Array.from({ length: inner }, (_, i) => (marks.includes(i) ? "╵" : " ")).join("") + " ";
  const pctText = `${Math.round(pct)}%`.padStart(4);
  const rows: Cell[][] = [[[label.slice(0, W - 5).padEnd(W - 4), 0.7], [pctText, 1]], [[" ".repeat(W), 1]], bar, [[ruler, 0.3]]];

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre ref={ref} className={className} style={style} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
      <span aria-hidden="true">{paint(rows)}</span>
    </pre>
  );
}
