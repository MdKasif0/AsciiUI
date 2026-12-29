"use client";
// AsciiUI · Hold button · https://asciiui.site/components/hold-button
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties } from "react";

export type HoldButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color"> & {
  /** What holding it does: "Hold to delete". */
  label?: string;
  /** What it says once done. */
  doneLabel?: string;
  /** Called once the frame has filled. */
  onConfirm?: () => void;
  /** How long to hold, in milliseconds. */
  duration?: number;
  /** "danger" fills in --ascii-4, "accent" in --ascii-1. */
  tone?: "danger" | "accent";
  /** Hold it from your own code, for a gamepad or a demo. */
  held?: boolean;
  /** Width in characters. Default: to fit the words. */
  width?: number;
  /** Colours for --ascii-1 to --ascii-4: accent, done, warning, danger. */
  palette?: string[];
  /** How fast the frame fills: 2 is twice as fast. */
  speed?: number;
  /** Stop the frame where it is. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const DONE_MS = 1600;

/** Cells of the frame in the order they fill: clockwise from the top left. */
function ring(w: number, h: number) {
  const out: [number, number][] = [];
  for (let x = 0; x < w; x++) out.push([x, 0]);
  for (let y = 1; y < h; y++) out.push([w - 1, y]);
  for (let x = w - 2; x >= 0; x--) out.push([x, h - 1]);
  for (let y = h - 2; y > 0; y--) out.push([0, y]);
  return out;
}

/** A real button for things you can't undo. Hold it and the frame fills clockwise; let go early and it drains away. */
export default function HoldButton({ label = "Hold to delete", doneLabel = "Deleted", onConfirm, duration = 1400, tone = "danger", held, width, palette, speed = 1, paused = false, color, className, disabled, style: own, onKeyDown, onKeyUp, onBlur, onPointerDown, onPointerUp, onPointerLeave, onPointerCancel, onClick, ...rest }: HoldButtonProps) {
  const [down, setDown] = useState(false);
  const [p, setP] = useState(0);
  // "ask": someone clicked without holding, or can't hold. The next click within four seconds confirms.
  const [phase, setPhase] = useState<"idle" | "ask" | "done">("idle");
  const physical = useRef(false), confirm = useRef(onConfirm);
  const holding = (down || !!held) && !disabled, W = Math.max(width ?? 0, Math.max(label.length, doneLabel.length + 2, 20) + 8), H = 5;
  useEffect(() => { confirm.current = onConfirm; });

  // Fills while held and drains three times as fast when let go; the loop stops at either end.
  const moving = !paused && phase !== "done" && (holding || p > 0);
  useEffect(() => {
    if (!moving) return;
    let raf = 0, last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      setP((v) => Math.max(0, Math.min(1, v + (dt / Math.max(1, duration)) * speed * (holding ? 1 : -3))));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [moving, holding, duration, speed]);

  const full = p >= 1 && phase !== "done";
  useEffect(() => {
    if (!full) return;
    const id = requestAnimationFrame(() => { setPhase("done"); setDown(false); confirm.current?.(); });
    return () => cancelAnimationFrame(id);
  }, [full]);
  useEffect(() => {
    if (phase === "idle") return;
    const id = window.setTimeout(() => { setPhase("idle"); setP(0); }, phase === "done" ? DONE_MS : 4000);
    return () => window.clearTimeout(id);
  }, [phase]);

  const press = () => { if (!disabled && phase !== "done") { physical.current = true; setDown(true); } };
  const lift = () => setDown(false);
  const done = phase === "done", hot = done ? "var(--ascii-2, #2DA44E)" : tone === "danger" ? "var(--ascii-4, #CF222E)" : "var(--ascii-1, #2F81F7)";
  const cells = ring(W, H), lit = Math.round((done ? 1 : p) * cells.length), at = new Map(cells.map(([x, y], i) => [y * W + x, i]));
  const text = done ? `✓ ${doneLabel}` : phase === "ask" && !holding && p === 0 ? "Click again to confirm" : label;
  const say = text.slice(0, W - 4), from = Math.floor((W - say.length) / 2);

  /** One row of the frame and the words, as runs of lit and unlit cells, each keyed by where it starts (a span that slid along the row would count as layout shift). The newest lit cell is a spark. */
  const row = (y: number) => {
    const runs: [string, "hot" | "line" | "text", number][] = [];
    for (let x = 0; x < W; x++) {
      const i = at.get(y * W + x), on = i !== undefined && i < lit, spark = i !== undefined && i === lit - 1 && !done && p > 0;
      const c = i === undefined ? (y === 2 && x >= from && x < from + say.length ? say[x - from] : " ")
        : spark ? "█" : y === 0 ? (x === 0 ? (on ? "┏" : "╭") : x === W - 1 ? (on ? "┓" : "╮") : on ? "━" : "─")
        : y === H - 1 ? (x === 0 ? (on ? "┗" : "╰") : x === W - 1 ? (on ? "┛" : "╯") : on ? "━" : "─") : on ? "┃" : "│";
      const kind = i === undefined ? "text" : on ? "hot" : "line", last = runs[runs.length - 1];
      if (last && last[1] === kind) last[0] += c; else runs.push([c, kind, x]);
    }
    return runs.map(([s, k, x]) => <span key={x} style={k === "hot" ? { color: hot } : k === "line" ? LINE : done ? { color: hot } : undefined}>{s}</span>);
  };
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <>
    <button
      type="button" {...rest} disabled={disabled} className={className} aria-label={phase === "idle" ? label : text}
      title={rest.title ?? "Press and hold, or click twice"}
      onPointerDown={(e) => { onPointerDown?.(e); if (e.button === 0) { e.currentTarget.setPointerCapture?.(e.pointerId); press(); } }}
      onPointerUp={(e) => { onPointerUp?.(e); lift(); }} onPointerCancel={(e) => { onPointerCancel?.(e); lift(); }} onPointerLeave={(e) => { onPointerLeave?.(e); lift(); }}
      onKeyDown={(e) => { onKeyDown?.(e); if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!e.repeat) press(); } else if (e.key === "Escape") lift(); }}
      onKeyUp={(e) => { onKeyUp?.(e); if (e.key === " " || e.key === "Enter") { e.preventDefault(); lift(); if (p < 1 && p > 0 && phase === "idle") setPhase("ask"); } }}
      onBlur={(e) => { onBlur?.(e); lift(); }}
      onContextMenu={(e) => { if (physical.current) e.preventDefault(); }}
      onClick={(e) => {
        onClick?.(e);
        // A click with no press behind it comes from a screen reader, a switch or voice control.
        physical.current = false;
        if (done || disabled || p >= 1) return;
        if (phase === "ask") { setPhase("done"); setDown(false); confirm.current?.(); } else setPhase("ask");
      }}
      style={{
        position: "relative", display: "inline-block", margin: 0, padding: "4px 0", border: 0, background: "transparent", textAlign: "left", whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: FONT, fontVariantLigatures: "none", fontSize: "inherit",
        color: color ?? "var(--ascii-fg, currentColor)", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.45 : undefined, touchAction: "manipulation", userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none", ...vars, ...own,
      } as CSSProperties}
    >
      {/* The tint fills one character at a time, behind the words. */}
      <span aria-hidden="true" style={{ position: "absolute", left: "1ch", top: "calc(4px + 1em)", height: `${H - 2}em`, width: `${Math.round((done ? 1 : p) * (W - 2))}ch`, background: `color-mix(in srgb, ${hot} 30%, transparent)` }} />
      <span aria-hidden="true" style={{ position: "relative", display: "block" }}>
        {Array.from({ length: H }, (_, y) => <span key={y}>{row(y)}{y < H - 1 ? "\n" : ""}</span>)}
      </span>
    </button>
    <span role="status" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{done ? doneLabel : ""}</span>
    </>
  );
}
