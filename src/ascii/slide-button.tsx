"use client";
// AsciiUI · Slide button · https://asciiui.site/components/slide-button
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

export type SlideButtonProps = {
  /** What sliding it does: "Slide to send €40". */
  label?: string;
  /** While your promise is on its way. */
  busyLabel?: string;
  /** Once it is done. */
  doneLabel?: string;
  /** Called at the end of the track. Return a promise and the button waits for it; if that fails, the handle goes back and says why. */
  onConfirm?: () => unknown;
  /** Seconds to stay done before it can be used again. 0 stays done. */
  reset?: number;
  /** Where the handle is, 0 to 1, if you move it yourself. */
  position?: number;
  /** "accent", "good" or "danger". */
  tone?: "accent" | "good" | "danger";
  disabled?: boolean;
  /** Width in characters, or "auto" to fill the container, up to 56. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: accent, good, warning, danger. */
  palette?: string[];
  /** How fast it moves by itself: 2 is twice as fast. */
  speed?: number;
  /** Hold the arrows still. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const SHEET: CSSProperties = { position: "relative", minWidth: 0, fontFamily: FONT, lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none" };
/** A place on the grid, in characters and rows. */
const at = (x: number, y: number, more?: CSSProperties): CSSProperties => ({ position: "absolute", left: `${x}ch`, top: `${y}em`, whiteSpace: "pre", ...more });
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
/** A rounded box of w by h characters. */
const frame = (w: number, h: number) => Array.from({ length: h }, (_, y) => <span key={y} style={{ ...LINE, display: "block" }}>{y === 0 ? `╭${"─".repeat(w - 2)}╮` : y === h - 1 ? `╰${"─".repeat(w - 2)}╯` : `│${" ".repeat(w - 2)}│`}</span>);
const SPIN = ["▖", "▘", "▝", "▗"], GRIP = 7, H = 5;

/** Slide to confirm, for what should not happen by accident. The handle wipes the words as it goes, waits for your answer, and comes back with the reason if it failed. */
export default function SlideButton({ label = "Slide to confirm", busyLabel = "One moment", doneLabel = "Done", onConfirm, reset = 2.5, position, tone = "accent", disabled = false, width = "auto", palette, speed = 1, paused = false, color, className }: SlideButtonProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), track = useRef<HTMLDivElement>(null), alive = useRef(true), grab = useRef(0);
  const [autoCols, setAutoCols] = useState(44), [p, setP] = useState(0), [held, setHeld] = useState(false), [phase, setPhase] = useState<"idle" | "busy" | "done">("idle"), [why, setWhy] = useState(""), [beat, setBeat] = useState(0);
  const W = Math.min(56, width === "auto" ? autoCols : Math.max(24, Math.round(width))), room = W - 2 - GRIP, still = paused || disabled;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(24, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  // Arrows drift along the track, and the handle turns while it waits.
  useEffect(() => {
    if (still || phase === "done" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setBeat((b) => b + 1), (phase === "busy" ? 110 : 150) / Math.max(0.1, speed));
    return () => clearInterval(t);
  }, [still, phase, speed]);
  // Let go early and it slides home.
  const back = !held && phase === "idle" && p > 0 && position === undefined;
  useEffect(() => {
    if (!back) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { const t = setTimeout(() => setP(0), 0); return () => clearTimeout(t); }
    let raf = 0, last = 0;
    const tick = (now: number) => { const dt = last ? Math.min(now - last, 50) : 0; last = now; setP((v) => (v < 0.01 ? 0 : v * Math.exp((-dt * speed) / 70))); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [back, speed]);
  useEffect(() => { if (phase !== "done" || !reset) return; const t = setTimeout(() => { setPhase("idle"); setP(0); }, reset * 1000); return () => clearTimeout(t); }, [phase, reset]);

  const go = async () => {
    if (disabled || phase !== "idle") return;
    setHeld(false); setP(1); setWhy("");
    try {
      const r = onConfirm?.();
      if (r instanceof Promise) { setPhase("busy"); await r; }
      if (alive.current) setPhase("done");
    } catch (e) {
      if (!alive.current) return;
      setWhy(e instanceof Error && e.message ? e.message : "That didn't work. Try again");
      setPhase("idle");
    }
  };
  const where = (e: PointerEvent) => { const r = track.current!.getBoundingClientRect(), ch = r.width / W; return Math.max(0, Math.min(1, ((e.clientX - r.left) / ch - 1 - grab.current) / room)); };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button || disabled || phase !== "idle") return;
    const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / (r.width / W) - 1 - k * room;
    // Only the handle moves it: a press further along would confirm by accident.
    if (x < -1 || x > GRIP + 1) return;
    grab.current = x;
    e.currentTarget.setPointerCapture(e.pointerId);
    setHeld(true); setWhy("");
  };
  const lift = () => { if (!held) return; if (p > 0.94) void go(); else setHeld(false); };
  // From the keyboard: the right arrow walks it along, End or a second Enter takes it the whole way.
  const key = (e: KeyboardEvent) => {
    if (disabled || phase !== "idle") return;
    const to = { ArrowRight: p + 0.2, ArrowUp: p + 0.2, ArrowLeft: p - 0.2, ArrowDown: p - 0.2, Home: 0, End: 1, Enter: held ? 1 : 0.5, " ": held ? 1 : 0.5, Escape: 0 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (e.repeat && (e.key === "Enter" || e.key === " ")) return;
    if (to >= 0.99) void go(); else { setWhy(""); setHeld(to > 0); setP(Math.max(0, to)); }
  };

  const k = phase !== "idle" ? 1 : Math.max(0, Math.min(1, position ?? p)), x = 1 + k * room, hue = phase === "done" || tone === "good" ? "var(--ascii-2, #2DA44E)" : tone === "danger" ? "var(--ascii-4, #CF222E)" : "var(--ascii-1, #2F81F7)";
  const text = cut(phase === "busy" ? busyLabel : phase === "done" ? doneLabel : label, room - 4), free = phase === "idle", from = free ? 1 + GRIP + 2 : Math.max(2, 1 + Math.floor((room - text.length) / 2)), end = from + text.length;
  // Arrows in the empty part of the track, one lit after another towards the end.
  const arrows = Array.from({ length: Math.max(0, Math.floor((W - 2 - end) / 2)) }, (_, i) => ({ x: W - 3 - i * 2, i })).reverse(), n = arrows.length;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", opacity: disabled ? 0.45 : undefined, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div
        ref={track} role="slider" tabIndex={disabled ? -1 : 0} aria-label={label} aria-disabled={disabled || undefined} aria-busy={phase === "busy" || undefined} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(k * 100)} aria-valuetext={phase === "busy" ? busyLabel : phase === "done" ? doneLabel : held ? "Press Enter again to confirm, Escape to go back" : "Press Enter twice to confirm"}
        onPointerDown={down} onPointerMove={(e) => { if (held && e.currentTarget.hasPointerCapture(e.pointerId)) setP(where(e)); }} onPointerUp={lift} onPointerCancel={() => setHeld(false)} onKeyDown={key} onBlur={() => setHeld(false)}
        style={{ position: "relative", width: `${W}ch`, height: `${H}em`, marginBlock: 4, touchAction: "pan-y", userSelect: "none", WebkitUserSelect: "none", outlineOffset: 3, cursor: disabled ? "not-allowed" : held ? "grabbing" : "default" }}
      >
        <pre aria-hidden="true" style={{ ...PRE, ...(why ? { "--ascii-line": "var(--ascii-4, #CF222E)" } : null) } as CSSProperties}>{frame(W, H)}</pre>
        {/* What has been slid over is filled in. */}
        <span aria-hidden="true" style={{ position: "absolute", left: "0.75ch", top: "0.75em", width: `${x - 0.75 + (free ? 0 : GRIP + 0.25)}ch`, height: `${H - 1.5}em`, background: `color-mix(in srgb, ${hue} ${free ? 20 : 26}%, transparent)`, borderRadius: 2 }} />
        <span aria-hidden="true" style={at(from, 2, { fontWeight: free ? undefined : 700, clipPath: free ? `inset(-2px 0 -2px ${Math.max(0, x + GRIP + 0.5 - from)}ch)` : undefined })}>{text}</span>
        {free ? arrows.map(({ x: ax }, i) => <span key={i} style={at(ax, 2, { opacity: ax < x + GRIP + 0.5 ? 0 : still ? 0.4 : 0.22 + 0.6 * Math.max(0, 1 - ((beat - i + n * 9) % (n + 6)) / 4) })} aria-hidden="true">›</span>) : null}
        <span aria-hidden="true" style={{ position: "absolute", left: `${x}ch`, top: "0.75em", width: `${GRIP}ch`, height: `${H - 1.5}em`, background: `color-mix(in srgb, ${hue} 82%, #000)`, color: "#fff", borderRadius: 2, cursor: disabled ? "inherit" : free ? (held ? "grabbing" : "grab") : "default", boxShadow: held ? `0 0 0 2px color-mix(in srgb, ${hue} 45%, transparent)` : undefined }}>
          <span style={{ position: "absolute", left: "2ch", top: "1.25em", whiteSpace: "pre", fontWeight: 700 }}>{phase === "done" ? " ✓ " : phase === "busy" ? ` ${SPIN[beat % 4]} ` : "› ›"}</span>
        </span>
      </div>
      <div role="alert" style={{ minHeight: "1.5em", padding: "0 0 4px 1ch", whiteSpace: "normal", lineHeight: 1.25 }}>{why ? <><span aria-hidden="true" style={{ color: "var(--ascii-4, #CF222E)" }}>× </span>{why}</> : null}</div>
      <span role="status" style={HIDE}>{phase === "busy" ? busyLabel : phase === "done" ? doneLabel : ""}</span>
    </div>
  );
}
