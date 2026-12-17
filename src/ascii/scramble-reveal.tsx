"use client";
// AsciiUI · Scramble reveal · https://asciiui.site/components/scramble-reveal
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";

const FPS = 15;
const NOISE = String.raw`ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&@$*+=<>/\?`;
const REDUCE = "(prefers-reduced-motion: reduce)";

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

export type ScrambleRevealProps = {
  text?: string;
  loop?: boolean;
  /** Decoder strip under the text: a dotted rule that turns solid as each letter locks. */
  strip?: boolean;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

/** Letters spin through noise and lock in from left to right, with a decoder strip that settles underneath. */
export default function ScrambleReveal({ text = "DECRYPTING ASCIIUI", loop = true, strip = true, color = "currentColor", className, speed = 1, paused = false }: ScrambleRevealProps) {
  const [ref, tick] = useTick<HTMLPreElement>(speed, paused);
  const still = useSyncExternalStore(subscribe, () => matchMedia(REDUCE).matches, () => false);
  const chars = [...text];
  const lockAt = chars.map((_, i) => 6 + i * 1.6 + hash(i, 3) * 8); // frame each letter settles
  const reveal = Math.max(...lockAt) + 1, hold = 45, cycle = reveal + hold;
  const f = still ? reveal : loop ? tick % cycle : Math.min(tick, reveal);
  const beat = Math.floor(tick / 2); // noise changes every other frame

  const top = chars.map((ch, i) => (ch === " " || f >= lockAt[i] ? ch : NOISE[Math.floor(hash(i * 31, beat) * NOISE.length)]));
  const bottom = chars.map((ch, i) => {
    const since = f - lockAt[i];
    return ch === " " ? " " : since < 0 ? "·" : since < 3 ? "━" : "─"; // waiting, just locked, settled
  });
  const locked = chars.filter((ch, i) => ch !== " " && f >= lockAt[i]).length;

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre ref={ref} className={className} style={style} role="img" aria-label={text}>
      <span aria-hidden="true">
        {top.map((ch, i) => (
          <span key={i} style={f >= lockAt[i] ? undefined : { opacity: 0.45 }}>{ch}</span>
        ))}
        {strip && (
          <>
            {"\n"}
            <span style={{ opacity: 0.4 }}>{bottom.join("")}</span>
            {"\n"}
            <span style={{ opacity: 0.55 }}>{`${String(locked).padStart(2, "0")}/${String(chars.filter((c) => c !== " ").length).padStart(2, "0")} LOCKED`.padEnd(chars.length)}</span>
          </>
        )}
      </span>
    </pre>
  );
}
