"use client";
// AsciiUI · Range slider · https://asciiui.site/components/range-slider
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

export type RangeSliderProps = {
  /** One number for one handle, or a pair for a from and a to, if you keep it yourself. */
  value?: number | [number, number];
  /** Where it starts. A pair gives it two handles. */
  defaultValue?: number | [number, number];
  onChange?: (value: number | [number, number]) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  /** Put before and after each number: "$", " GB". */
  prefix?: string;
  suffix?: string;
  /** Writes a number your own way, in place of prefix and suffix. */
  format?: (value: number) => string;
  /** How many things fall in each equal part from min to max, drawn as bars over the track: prices of rooms, sizes of files. */
  counts?: number[];
  /** The name it is sent under in a form; a pair is sent as two values. */
  name?: string;
  disabled?: boolean;
  /** Width in characters, or "auto" to fill the container, up to 90. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the chosen part. */
  palette?: string[];
  /** How fast the bars rise when they first show: 2 is twice as fast. */
  speed?: number;
  /** Draw the bars at once. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
// Marks the bars outside the range: they are drawn as one layer, so see-through blocks never overlap into bands.
const GHOST: CSSProperties = {};
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const BARS = " ▁▂▃▄▅▆▇█", TALL = 5;

type Cell = [string, CSSProperties | undefined];
/** A row of characters as few spans as it takes, each keyed by where it starts: a span that slid along the row would count as layout shift. */
const runs = (cells: Cell[]) => cells.reduce<[...Cell, number][]>((out, [c, s], x) => { const p = out[out.length - 1]; if (p && p[1] === s) p[0] += c; else out.push([c, s, x]); return out; }, []).map(([c, s, x]) => <span key={x} style={s}>{c}</span>);

/** A slider with real handles to grab, one or two, and the spread of what you are choosing from drawn above the track. */
export default function RangeSlider({ value, defaultValue = [25, 75], onChange, min = 0, max = 100, step = 1, label = "Range", prefix = "", suffix = "", format, counts = [], name, disabled = false, width = "auto", palette, speed = 1, paused = false, color, className }: RangeSliderProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), area = useRef<HTMLDivElement>(null);
  const [autoCols, setAutoCols] = useState(48);
  const [own, setOwn] = useState(defaultValue), [held, setHeld] = useState<number | null>(null), [focus, setFocus] = useState<number | null>(null);
  const [rise, setRise] = useState(1);
  const W = Math.min(90, width === "auto" ? autoCols : Math.max(20, Math.round(width))), span = max > min ? max - min : 1;
  const raw = value ?? own, pair = Array.isArray(raw), decimals = (String(step).split(".")[1] ?? "").length;
  const snap = (v: number) => +Math.max(min, Math.min(max, min + Math.round((v - min) / step) * step)).toFixed(decimals);
  const vals = (pair ? [...raw].sort((a, b) => a - b) : [raw]).map((v) => Math.max(min, Math.min(max, v)));
  const write = format ?? ((v: number) => `${prefix}${v.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(v) ? 0 : decimals, maximumFractionDigits: Math.max(decimals, 2) })}${suffix}`);

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(20, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // The bars rise once, the first time they are seen.
  const bars = counts.length > 0;
  useEffect(() => {
    const el = box.current;
    if (!el || !bars || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, p = 0, last = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const tick = (now: number) => {
        p = Math.min(1, p + (last ? (Math.min(now - last, 60) * speed) / 700 : 0));
        last = now;
        setRise(p);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); setRise(1); };
  }, [bars, paused, speed]);

  const set = (i: number, v: number) => {
    const next = snap(v), lo = i === 1 ? vals[0] : min, hi = pair && i === 0 ? vals[1] : max, kept = Math.max(lo, Math.min(hi, next));
    if (kept === vals[i]) return;
    const all = pair ? (i === 0 ? [kept, vals[1]] : [vals[0], kept]) as [number, number] : kept;
    if (value === undefined) setOwn(all);
    onChange?.(all);
  };
  // A handle is three characters wide, so its middle goes from the second column to the last but one.
  const X = (v: number) => 1 + Math.round(((v - min) / span) * (W - 3));
  const point = (e: PointerEvent) => { const r = area.current!.getBoundingClientRect(); return min + (((e.clientX - r.left) / r.width) * W - 1.5) / (W - 3) * span; };
  const down = (e: PointerEvent) => {
    if (disabled || e.button) return;
    const v = point(e), i = pair && (Math.abs(v - vals[1]) < Math.abs(v - vals[0]) || (vals[0] === vals[1] && v > vals[1])) ? 1 : 0;
    e.currentTarget.setPointerCapture(e.pointerId);
    setHeld(i);
    set(i, v);
    area.current?.querySelectorAll<HTMLElement>("[role=slider]")[i]?.focus({ preventScroll: true });
    e.preventDefault();
  };
  const key = (i: number) => (e: KeyboardEvent) => {
    const big = e.shiftKey ? 10 : 1, v = vals[i];
    const to = { ArrowLeft: v - step * big, ArrowDown: v - step * big, ArrowRight: v + step * big, ArrowUp: v + step * big, PageDown: v - step * 10, PageUp: v + step * 10, Home: min, End: max }[e.key];
    if (to === undefined || disabled) return;
    e.preventDefault();
    set(i, to);
  };

  const a = pair ? X(vals[0]) : 0, b = X(vals[pair ? 1 : 0]), knobs = pair ? [a, b] : [b], most = Math.max(...counts, 1), wide = (W - 2) / Math.max(1, counts.length);
  const rows: Cell[][] = [];
  if (bars) for (let r = TALL - 1; r >= 0; r--) rows.push(Array.from({ length: W }, (_, x): Cell => {
    if (x < 1 || x > W - 2) return [" ", undefined];
    const i = Math.min(counts.length - 1, Math.floor((x - 1) / wide));
    // A gap between bars, once they are wide enough to spare one.
    if (wide >= 3 && Math.floor(x / wide) !== i && i < counts.length - 1) return [" ", undefined];
    const up = Math.min(1, Math.max(0, rise * 1.6 - (i / counts.length) * 0.6)), eighths = counts[i] > 0 ? Math.max(1, Math.round((counts[i] / most) * TALL * 8 * (1 - (1 - up) ** 3))) : 0;
    return [BARS[Math.max(0, Math.min(8, eighths - r * 8))], x >= a && x <= b ? HOT : GHOST];
  }));
  // Both handles on one spot still show as one; the one in use is drawn last, on top.
  const on = held ?? focus, order = knobs.map((_, i) => i).sort((i, j) => (i === on ? 1 : 0) - (j === on ? 1 : 0));
  const track: Cell[][] = [0, 1, 2].map((y) => Array.from({ length: W }, (_, x): Cell => (y !== 1 ? [" ", undefined] : x >= a && x <= b ? ["━", HOT] : ["─", LINE])));
  order.forEach((i) => {
    const hot = i === on;
    (hot ? ["┏━┓", "┫┃┣", "┗━┛"] : ["╭─╮", "┤┃├", "╰─╯"]).forEach((s, y) => [...s].forEach((c, k) => { track[y][knobs[i] - 1 + k] = [c, hot || k === 1 && y === 1 ? HOT : undefined]; }));
  });
  rows.push(...track);
  const said = vals.map(write).join(" – "), name1 = label.slice(0, Math.max(0, W - said.length - 2)), ends = [write(min), write(max)];
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} role="group" aria-label={label} className={className} style={{ position: "relative", minWidth: 0, width: width === "auto" ? "100%" : undefined, fontFamily: FONT, color: color ?? "var(--ascii-fg, currentColor)", opacity: disabled ? 0.45 : undefined, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      {name ? vals.map((v, i) => <input key={i} type="hidden" name={name} value={v} disabled={disabled} />) : null}
      <pre aria-hidden="true" style={{ ...PRE, paddingBlock: "4px 1em" }}>{name1}{" ".repeat(Math.max(1, W - name1.length - said.length))}<span style={{ fontWeight: 700 }}>{said}</span></pre>
      <div ref={area} onPointerDown={down} onPointerMove={(e) => { if (held !== null) set(held, point(e)); }} onPointerUp={() => setHeld(null)} onPointerCancel={() => setHeld(null)}
        style={{ position: "relative", width: `${W}ch`, touchAction: "pan-y", userSelect: "none", cursor: disabled ? "not-allowed" : held === null ? "grab" : "grabbing" }}>
        <div aria-hidden="true">
          {[true, false].map((ghost) => <pre key={String(ghost)} data-layer="" style={{ ...PRE, ...(ghost ? { opacity: 0.26, textShadow: "0.4px 0 currentColor, -0.4px 0 currentColor", position: "absolute", inset: 0 } : { textShadow: "0.4px 0 currentColor, -0.4px 0 currentColor", position: "relative" }) }}>{rows.map((r, y) => <span key={y}>{runs(r.map(([c, s]): Cell => ((s === GHOST) === ghost ? [c, ghost ? undefined : s] : [" ", undefined])))}{y < rows.length - 1 ? "\n" : ""}</span>)}</pre>)}
        </div>
        {vals.map((v, i) => (
          <span key={i} role="slider" tabIndex={disabled ? -1 : 0} aria-label={pair ? `${label}, ${i ? "to" : "from"}` : label} aria-valuemin={i === 1 ? vals[0] : min} aria-valuemax={pair && i === 0 ? vals[1] : max} aria-valuenow={v} aria-valuetext={write(v)} aria-disabled={disabled || undefined}
            onKeyDown={key(i)} onFocus={() => setFocus(i)} onBlur={() => setFocus(null)} style={{ position: "absolute", bottom: 0, left: `${knobs[i] - 1}ch`, width: "3ch", height: "3em", outlineOffset: 2 }} />
        ))}
      </div>
      <pre aria-hidden="true" style={{ ...PRE, ...DIM, paddingBlock: "0.25em 4px" }}>{ends[0]}{" ".repeat(Math.max(1, W - ends[0].length - ends[1].length))}{ends[1]}</pre>
    </div>
  );
}
