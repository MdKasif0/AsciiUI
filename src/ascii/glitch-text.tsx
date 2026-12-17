"use client";
// AsciiUI · Glitch text · https://asciiui.site/components/glitch-text
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties } from "react";

const FPS = 15;
const NOISE = String.raw`▓▒░█#%&@$/\<>=*`;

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

export type GlitchTextProps = {
  text?: string;
  /** 0 to 1: how often and how hard it glitches. */
  intensity?: number;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

/**
 * Clean text that breaks up in short bursts: characters flip to noise and two
 * offset copies, clipped to horizontal slices, tear left and right.
 */
export default function GlitchText({ text = "SIGNAL LOST", intensity = 0.6, color = "currentColor", className, speed = 1, paused = false }: GlitchTextProps) {
  const [ref, tick] = useTick<HTMLSpanElement>(speed, paused);
  const f = Math.floor(tick);
  const beat = Math.floor(f / 3); // the glitch state changes every 3 frames
  const k = Math.max(0, Math.min(1, intensity));
  const burst = f > 0 && hash(Math.floor(f / 24), 1) < 0.35 + k * 0.5 && f % 24 < 4 + k * 6;

  const corrupt = (salt: number) =>
    [...text].map((ch, i) => (burst && ch !== " " && hash(i * 17 + salt, beat) < k * 0.35 ? NOISE[Math.floor(hash(i, beat + salt) * NOISE.length)] : ch)).join("");
  const shift = (salt: number) => (burst ? Math.round((hash(salt, beat) - 0.5) * 4 * k) : 0);
  const cut = 20 + Math.floor(hash(7, beat) * 50); // where the slice splits, in percent

  const base: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  const layer = (dx: number, clip: string, opacity: number): CSSProperties => ({ ...base, position: "absolute", inset: 0, transform: `translateX(${dx}ch)`, clipPath: clip, opacity, pointerEvents: "none" });

  return (
    <span ref={ref} className={className} style={{ position: "relative", display: "inline-block" }} role="img" aria-label={text}>
      <pre aria-hidden="true" style={base}>{corrupt(0)}</pre>
      {burst && (
        <>
          <pre aria-hidden="true" style={layer(shift(1) || 1, `inset(0 0 ${100 - cut}% 0)`, 0.55)}>{corrupt(5)}</pre>
          <pre aria-hidden="true" style={layer(shift(2) || -1, `inset(${cut}% 0 0 0)`, 0.4)}>{corrupt(9)}</pre>
        </>
      )}
    </span>
  );
}
