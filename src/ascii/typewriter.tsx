"use client";
// AsciiUI · Typewriter · https://asciiui.site/components/typewriter
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";

const FPS = 15;
const HOLD = 26; // frames a finished line stays up
const DELETE = 0.4; // frames per deleted character
const GAP = 6; // frames of empty line before the next one
const REDUCE = "(prefers-reduced-motion: reduce)";

/** Deterministic 0..1 hash, so server and client agree on the typing rhythm. */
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
    if (!el || paused || matchMedia(REDUCE).matches) return;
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

const subscribe = (cb: () => void) => {
  const mq = matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export type TypewriterProps = {
  /** One line, or several typed in turn. */
  text?: string | string[];
  loop?: boolean;
  /** Show the untyped rest of the line faintly, like carbon paper. */
  ghost?: boolean;
  cursorColor?: string;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

/** Types with a human rhythm, holds, erases and moves on; a faint ghost shows what is coming. */
export default function Typewriter({ text = ["Build it in ASCII.", "Copy the prompt.", "Ship it tonight."], loop = true, ghost = true, cursorColor = "currentColor", color = "currentColor", className, speed = 1, paused = false }: TypewriterProps) {
  const [ref, tick] = useTick<HTMLPreElement>(speed, paused);
  const still = useSyncExternalStore(subscribe, () => matchMedia(REDUCE).matches, () => false);
  const lines = typeof text === "string" ? [text] : text;
  const width = Math.max(...lines.map((l) => l.length)) + 1;

  // Per-line timeline: cumulative frame at which each character lands.
  const plans = lines.map((line, j) => {
    let at = 0;
    const lands = [...line].map((ch, i) => (at += (0.7 + hash(j * 131 + i, 7) * 1.1) * (/[ ,.!?]/.test(ch) ? 1.8 : 1)));
    return { line, lands, typed: at, total: at + HOLD + line.length * DELETE + GAP };
  });
  const cycle = plans.reduce((s, p) => s + p.total, 0);
  let t = still ? plans[0].typed : loop ? tick % cycle : Math.min(tick, cycle - plans.at(-1)!.total + plans.at(-1)!.typed + HOLD);
  let k = 0;
  while (k < plans.length - 1 && t >= plans[k].total) t -= plans[k++].total;
  const { line, lands, typed } = plans[k];

  let shown = lands.filter((f) => f <= t).length;
  const busy = t < typed || (t > typed + HOLD && shown > 0);
  if (t >= typed + HOLD) shown = Math.max(0, line.length - Math.floor((t - typed - HOLD) / DELETE));
  const cursorOn = busy || still || Math.floor(tick / 7) % 2 === 0;

  // Three stacked layers of the same width (typed text, cursor, ghost), so the
  // cursor moves by changing text, not by pushing spans: no layout shift.
  const typedText = line.slice(0, shown).padEnd(width);
  const cursor = " ".repeat(shown) + "▌"; // a half-width caret: it marks the spot without hiding the next letter
  const ghostText = (" ".repeat(shown + 1) + line.slice(shown + 1)).padEnd(width);
  const layer: CSSProperties = { gridArea: "1 / 1" };
  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre ref={ref} className={className} style={style} role="img" aria-label={lines.join(" ")}>
      <span aria-hidden="true" style={{ display: "grid" }}>
        <span data-layer="" style={{ ...layer, opacity: ghost ? 0.14 : 0 }}>{ghostText}</span>
        <span data-layer="" style={layer}>{typedText}</span>
        <span data-layer="" style={{ ...layer, color: cursorColor, opacity: cursorOn ? 1 : 0 }}>{cursor}</span>
      </span>
    </pre>
  );
}
