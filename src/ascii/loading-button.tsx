"use client";
// AsciiUI · Loading button · https://asciiui.site/components/loading-button
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";

const FPS = 15;
const SPIN = ["|", "/", "-", "\\"];
const EIGHTHS = " ▏▎▍▌▋▊▉";
type Cell = [glyph: string, opacity: number];
type Phase = "idle" | "loading" | "done";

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

/** Frame counter on rAF at FPS while `running`, scaled by speed; stays still with reduced motion. */
function useTick(running: boolean, speed: number) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!running || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 1000 / FPS) return;
      last = t;
      setTick((n) => n + speed);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, speed]);
  return tick;
}

export type LoadingButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "color"> & {
  label?: string;
  loadingLabel?: string;
  doneLabel?: string;
  /** Controlled state. Leave undefined and the button runs its own demo cycle on click. */
  loading?: boolean;
  /** 0 to 1 while loading. Leave undefined for an estimated fill. */
  progress?: number;
  /** Demo length in milliseconds. */
  duration?: number;
  color?: string;
  className?: string;
  /** Animation speed while loading: 1 is normal. */
  speed?: number;
  /** Freeze the spinner and bar. */
  paused?: boolean;
};

/** A real <button> in a rounded frame that turns into a spinner and block progress bar, then confirms. */
export default function LoadingButton({ label = "Deploy", loadingLabel = "Deploying", doneLabel = "Deployed", loading, progress, duration = 2400, color = "currentColor", className, speed = 1, paused = false, type = "button", style: styleProp, onClick, ...rest }: LoadingButtonProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [start, setStart] = useState(0);
  const timers = useRef<number[]>([]);
  const state: Phase = loading === undefined ? phase : loading ? "loading" : "idle";
  const tick = useTick(state === "loading" && !paused, speed);
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const inner = Math.max(label.length, doneLabel.length + 5, loadingLabel.length + 2) + 14;
  const center = (s: string) => s.padStart(Math.floor((inner + s.length) / 2)).padEnd(inner);
  let content: Cell[];
  if (state === "loading") {
    const p = progress ?? Math.min(0.96, (tick - start) / ((duration / 1000) * FPS));
    const slots = inner - loadingLabel.length - 5, fill = p * slots, full = Math.floor(fill);
    const bar = "█".repeat(full) + (full < slots ? EIGHTHS[Math.floor((fill - full) * 8)] : "");
    const shown = bar.slice(0, slots);
    // Solid fill on a hairline rail.
    content = [[` ${SPIN[Math.floor(tick / 2) % 4]} ${loadingLabel} `, 1], [shown, 0.8], ["─".repeat(slots - shown.length), 0.25], [" ", 1]];
  } else content = [[center(state === "done" ? `[ok] ${doneLabel}` : `${label}  >`), 1]];

  const rows: Cell[][] = [[["╭" + "─".repeat(inner) + "╮", 1]], [["│", 1], ...content, ["│", 1]], [["╰" + "─".repeat(inner) + "╯", 1]]];
  const style: CSSProperties = { margin: 0, padding: 0, border: 0, background: "transparent", textAlign: "left", whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", fontSize: "inherit", color, cursor: state === "loading" ? "progress" : "pointer", ...styleProp };

  return (
    <button
      type={type}
      className={className}
      style={style}
      aria-busy={state === "loading"}
      aria-label={state === "loading" ? loadingLabel : state === "done" ? doneLabel : label}
      onClick={(e) => {
        onClick?.(e);
        if (loading !== undefined || phase !== "idle") return;
        setPhase("loading");
        setStart(tick);
        timers.current.push(window.setTimeout(() => setPhase("done"), duration), window.setTimeout(() => setPhase("idle"), duration + 1600));
      }}
      {...rest}
    >
      <span aria-hidden="true" style={{ display: "block" }}>{paint(rows)}</span>
    </button>
  );
}
