"use client";
// AsciiUI · Empty inbox · https://asciiui.site/components/empty-inbox
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const FPS = 12;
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

// Original inbox tray: an empty back wall, a faint floor line for depth, and a scooped front lip.
const TRAY = String.raw`
╭──────────────────────────╮
│                          │
│  ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄  │
├───────╮          ╭───────┤
│       ╰──────────╯       │
│                          │
└──────────────────────────┘`.slice(1).split("\n");

export type EmptyInboxProps = {
  title?: string;
  message?: string;
  /** Label for an optional action button. */
  actionLabel?: string;
  onAction?: () => void;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

/** An empty tray with a few z's drifting up out of it, a title, a message and an optional action. */
export default function EmptyInbox({ title = "Inbox zero", message = "Nothing new. Enjoy the quiet.", actionLabel, onAction, color = "currentColor", className, speed = 1, paused = false }: EmptyInboxProps) {
  const [ref, tick] = useTick<HTMLPreElement>(speed, paused);
  const W = TRAY[0].length, SKY = 6;
  const sky: Cell[][] = Array.from({ length: SKY }, () => Array.from({ length: W }, (): Cell => [" ", 1]));
  for (let i = 0; i < 3; i++) {
    const p = ((tick * 0.025 + i / 3) % 1 + 1) % 1; // 0 leaving the tray, 1 gone
    const y = SKY - 1 - Math.floor(p * SKY), x = 16 + Math.round(p * 6 + (i % 2) * 2);
    sky[y][x] = [p > 0.45 ? "Z" : "z", p < 0.15 ? 0.5 : p > 0.8 ? 0.25 : 0.85];
  }
  const rows: Cell[][] = [...sky, ...TRAY.map((line): Cell[] => [...line].map((ch): Cell => [ch, ch === "┄" ? 0.35 : 1]))];

  const font = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
  const pre: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: font, fontVariantLigatures: "none" };
  const text: CSSProperties = { margin: 0, fontFamily: font, lineHeight: 1.5 };
  return (
    <div className={className} style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: "1em", color, textAlign: "center" }}>
      <pre ref={ref} style={pre} aria-hidden="true">
        {paint(rows)}
      </pre>
      <div>
        <p style={{ ...text, fontWeight: 600 }}>{title}</p>
        <p style={{ ...text, opacity: 0.6 }}>{message}</p>
      </div>
      {actionLabel && (
        <button type="button" onClick={onAction} style={{ ...text, padding: "0 4px", border: 0, background: "transparent", color: "inherit", cursor: "pointer", fontSize: "inherit", whiteSpace: "pre" }}>
          {`[ ${actionLabel} ]`}
        </button>
      )}
    </div>
  );
}
