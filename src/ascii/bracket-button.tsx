"use client";
// AsciiUI · Bracket button · https://asciiui.site/components/bracket-button
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties } from "react";

const FPS = 15;
const TAU = 6.283185307179586;
const SHADES = " ░▒▓█";

/** Sine from + - * / only, so every engine draws the same frame. */
function sin(x: number) {
  const a = x - TAU * Math.floor(x / TAU + 0.5);
  const q = a * a;
  return a * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - q / 110)))));
}

/** Frame counter on rAF at FPS, scaled by speed. Runs only while `running` and motion is allowed. */
function useTick(speed: number, running: boolean) {
  const [tick, setTick] = useState(0);
  const reduce = useRef(false);
  useEffect(() => {
    reduce.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!running || reduce.current) return;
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
  }, [speed, running]);
  return tick;
}

export type BracketButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "color"> & {
  label?: string;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

/**
 * A real <button> framed by tall block brackets, quiet at rest. On hover or
 * keyboard focus, shaded ramps fill in and a light ripple runs toward the label.
 */
export default function BracketButton({ label = "Continue", color = "currentColor", className, speed = 1, paused = false, type = "button", style: styleProp, onMouseEnter, onMouseLeave, onFocus, onBlur, ...rest }: BracketButtonProps) {
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const active = (hover || focus) && !rest.disabled;
  const tick = useTick(speed, active && !paused);

  const PAD = 6;
  const pad = (side: -1 | 1) =>
    Array.from({ length: PAD }, (_, i) => {
      const near = side < 0 ? i : PAD - 1 - i; // 0 far from label, PAD-1 next to it
      const base = near / (PAD - 1);
      const wave = active ? 0.5 + 0.5 * sin(near * 0.9 - tick * 0.7) : 0;
      const v = active ? 0.35 + 0.65 * Math.max(base, wave) : 0; // at rest: brackets and label only
      return near === PAD - 1 ? " " : SHADES[Math.min(4, Math.round(v * 4))];
    }).join("");

  const inner = `${pad(-1)}${label}${pad(1)}`;
  const gap = " ".repeat(Math.max(0, inner.length - 4));
  const art = [`▛▀▀${gap}▀▀▜`, `▌${inner}▐`, `▙▄▄${gap}▄▄▟`].join("\n");

  const style: CSSProperties = { margin: 0, padding: 0, border: 0, background: "transparent", textAlign: "left", whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", fontSize: "inherit", color, cursor: rest.disabled ? "not-allowed" : "pointer", opacity: rest.disabled ? 0.4 : 1, outline: focus ? "1px solid currentColor" : "none", outlineOffset: 4, ...styleProp };

  return (
    <button
      type={type}
      className={className}
      style={style}
      aria-label={label}
      onMouseEnter={(e) => (setHover(true), onMouseEnter?.(e))}
      onMouseLeave={(e) => (setHover(false), onMouseLeave?.(e))}
      onFocus={(e) => (setFocus(e.currentTarget.matches(":focus-visible")), onFocus?.(e))}
      onBlur={(e) => (setFocus(false), onBlur?.(e))}
      {...rest}
    >
      <span aria-hidden="true" style={{ display: "block" }}>{art}</span>
    </button>
  );
}
