"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

const FPS = 12;

/** Deterministic 0..1 hash, so server and client render the same frame. */
function hash(a: number, b: number) {
  let h = Math.imul(a, 374761393) + Math.imul(b, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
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

export type ScissorsCutLineProps = {
  cols?: number;
  /** Words set into the dashed line, e.g. "cut here". */
  label?: string;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

/**
 * A dashed tear line. Scissors snip along it, leaving the two parted edges
 * of the cut (with a few loose fibres) behind them, then the sheet resets.
 */
export default function ScissorsCutLine({ cols = 64, label = "cut here", color = "currentColor", className, speed = 1, paused = false }: ScissorsCutLineProps) {
  const [ref, tick] = useTick<HTMLPreElement>(speed, paused);
  const travel = cols + 14; // run off the end, then pause before the next sheet
  const pos = Math.floor((tick * 0.55 + cols * 0.45) % travel); // frame 0: partway through a cut
  const open = Math.floor(tick / 2) % 2 === 0;

  let dashed = Array.from({ length: cols }, (_, x) => (x % 3 === 2 ? " " : "-")).join("");
  if (label) {
    const tag = ` ${label} `.slice(0, cols), at = Math.floor((cols - tag.length) / 2);
    dashed = dashed.slice(0, at) + tag + dashed.slice(at + tag.length);
  }
  const top: string[] = [], mid: string[] = [], low: string[] = [];
  for (let x = 0; x < cols; x++) {
    const cut = x < pos - 1;
    const fibre = cut && hash(x, 4) < 0.18;
    top.push(cut ? (fibre ? "'" : "_") : " ");
    mid.push(cut ? " " : x === pos - 1 || x === pos ? " " : dashed[x]);
    low.push(cut ? (hash(x, 9) < 0.12 ? "." : "▔") : " ");
  }
  if (pos - 1 >= 0 && pos - 1 < cols) mid[pos - 1] = "8";
  if (pos >= 0 && pos < cols) mid[pos] = open ? "<" : "-";

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <div role="separator" aria-label={label || undefined}>
      <pre ref={ref} className={className} style={style} aria-hidden="true">
        <span style={{ opacity: 0.5 }}>{top.join("")}</span>
        {"\n"}
        <span style={{ opacity: 0.2 }}>{mid.slice(0, Math.max(0, pos - 1)).join("")}</span>
        {mid.slice(Math.max(0, pos - 1), Math.max(0, pos + 1)).join("")}
        <span style={{ opacity: 0.55 }}>{mid.slice(Math.max(0, pos + 1)).join("")}</span>
        {"\n"}
        <span style={{ opacity: 0.5 }}>{low.join("")}</span>
      </pre>
    </div>
  );
}
