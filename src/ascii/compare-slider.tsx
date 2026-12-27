"use client";
// AsciiUI · Compare slider · https://asciiui.site/components/compare-slider
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

export type CompareSliderProps = {
  /** The first one: the address of a picture, art or code as text, or anything else you can render. */
  before?: ReactNode;
  /** The second one, the same size as the first. */
  after?: ReactNode;
  beforeLabel?: string;
  afterLabel?: string;
  /** What the pictures show, for people who can't see them. */
  alt?: string;
  /** Where the seam is, 0 to 100, if you keep it yourself. */
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  /** Width in characters for pictures, or "auto" to fill the container. Text keeps its own width, and shrinks to fit. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: accent, good, warning, danger. */
  palette?: string[];
  /** How fast the seam glides after a press: 2 is twice as fast. */
  speed?: number;
  /** Move at once. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const SHEET: CSSProperties = { position: "relative", minWidth: 0, fontFamily: FONT, lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none" };
/** A place on the grid, in characters and rows. */
const at = (x: number, y: number, more?: CSSProperties): CSSProperties => ({ position: "absolute", left: `${x}ch`, top: `${y}em`, whiteSpace: "pre", ...more });
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const isPicture = (v: ReactNode) => typeof v === "string" && !v.includes("\n") && (/^(https?:\/\/|\/|\.\.?\/|data:image\/|blob:)/.test(v) || /\.(png|jpe?g|webp|avif|gif|svg)(\?.*)?$/i.test(v));

/** Two versions of one thing under a seam you drag. The seam moves a whole character at a time, so it never cuts a letter in half. */
export default function CompareSlider({ before = "", after = "", beforeLabel = "Before", afterLabel = "After", alt = "", value, defaultValue = 50, onChange, width = "auto", palette, speed = 1, paused = false, color, className }: CompareSliderProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), stage = useRef<HTMLDivElement>(null);
  const [autoCols, setAutoCols] = useState(72), [own, setOwn] = useState(defaultValue), [held, setHeld] = useState(false), [glide, setGlide] = useState<number | null>(null);
  const text = typeof before === "string" && typeof after === "string" && !isPicture(before) && !isPicture(after), rows = text ? [before.split("\n"), after.split("\n")] : [];
  const cols = Math.max(1, ...rows.flat().map((l) => [...l].length)), W = width === "auto" ? autoCols : Math.max(16, Math.round(width)), C = text ? cols : W, fit = Math.min(1, W / C), H = Math.max(0, ...rows.map((r) => r.length)), none = before === "" && after === "";

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(16, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const v = Math.max(0, Math.min(100, value ?? own)), x = Math.round(((glide ?? v) / 100) * C);
  const set = (n: number) => { const to = Math.max(0, Math.min(100, n)); if (to === v) return; if (value === undefined) setOwn(to); onChange?.(to); };
  // A press glides there; a drag follows the hand.
  const gliding = glide !== null;
  useEffect(() => {
    if (!gliding) return;
    let raf = 0, last = 0;
    const tick = (now: number) => { const dt = last ? Math.min(now - last, 50) : 0; last = now; setGlide((g) => (g === null || Math.abs(g - v) < 0.4 ? null : g + (v - g) * (1 - Math.exp((-dt * speed) / 45)))); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [gliding, v, speed]);
  const where = (e: PointerEvent) => { const r = stage.current!.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; };
  const down = (e: PointerEvent<HTMLDivElement>) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); setHeld(true); const to = where(e); if (!paused && Math.abs(to - v) > 4 && !matchMedia("(prefers-reduced-motion: reduce)").matches) setGlide(glide ?? v); set(to); };
  const key = (e: KeyboardEvent) => { const one = 100 / C, by = e.shiftKey ? 10 * one : one, to = { ArrowLeft: v - by, ArrowDown: v - by, ArrowRight: v + by, ArrowUp: v + by, PageDown: v - 20, PageUp: v + 20, Home: 0, End: 100 }[e.key]; if (to === undefined) return; e.preventDefault(); set(to); };

  if (none) return <div ref={box} className={className} style={{ ...SHEET, color: color ?? "var(--ascii-fg, currentColor)" }}><div style={{ ...DIM, padding: "4px 0" }}>Nothing to compare yet.</div></div>;

  const show = (c: ReactNode, k: number) => (isPicture(c) ? <img src={String(c)} alt="" draggable={false} style={{ display: "block", width: "100%", height: "auto", ...(k ? { position: "absolute", inset: 0, height: "100%", objectFit: "cover" } : null) }} /> : text ? <pre style={{ ...PRE, minHeight: `${H}em` }}>{c}</pre> : c);
  const seam: CSSProperties = { position: "absolute", left: `${x}ch`, top: 0, bottom: 0, width: 0 }, room = Math.floor(C * fit), mid = Math.round(x * fit), top = Math.min(W, Math.max(room, beforeLabel.length + afterLabel.length + 3)), a = cut(beforeLabel, Math.floor(top / 2) - 1), b = cut(afterLabel, Math.floor(top / 2) - 1);
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      {/* The names sit on a rule with a notch where the seam is; the one that shows more is the bright one. */}
      <div aria-hidden="true" style={{ position: "relative", width: `${top}ch`, height: "2.5em", marginTop: 4 }}>
        <span style={at(0, 0, v >= 50 ? { fontWeight: 700 } : DIM)}>{a}</span><span style={at(top - b.length, 0, v < 50 ? { fontWeight: 700 } : DIM)}>{b}</span>
        <span style={at(0, 1.25, { ...LINE, position: "absolute" })}>{"─".repeat(room)}</span>
        <span style={at(Math.max(0, Math.min(room - 1, mid - 0.5)), 1.25, { color: "var(--ascii-1, #2F81F7)", fontWeight: 700 })}>┳</span>
      </div>
      <div
        ref={stage} role="slider" tabIndex={0} aria-label={`${alt ? `${alt}. ` : ""}${beforeLabel} and ${afterLabel}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)} aria-valuetext={`${Math.round(v)}% ${beforeLabel}, ${100 - Math.round(v)}% ${afterLabel}`}
        onPointerDown={down} onPointerMove={(e) => { if (held) { setGlide((g) => (g === null ? null : g)); set(where(e)); } }} onPointerUp={() => setHeld(false)} onPointerCancel={() => setHeld(false)} onDoubleClick={() => set(50)} onKeyDown={key}
        style={{ position: "relative", width: `${C}ch`, fontSize: `${fit}em`, overflow: "hidden", cursor: held ? "grabbing" : "ew-resize", touchAction: "pan-y", userSelect: "none", WebkitUserSelect: "none", outlineOffset: 4, marginBottom: 4 }}
      >
        <div aria-hidden="true" style={{ clipPath: `inset(0 calc(100% - ${x}ch) 0 0)` }}>{show(before, 0)}</div>
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, clipPath: `inset(0 0 0 ${x}ch)` }}>{show(after, 1)}</div>
        <span aria-hidden="true" style={seam}>
          <span style={{ position: "absolute", left: -1, top: 0, bottom: 0, width: 2, background: "var(--ascii-1, #2F81F7)" }} />
          <span style={{ position: "absolute", left: "-2.5ch", top: "50%", width: "5ch", height: "2.2em", marginTop: "-1.1em", background: "color-mix(in srgb, var(--ascii-1, #2F81F7) 82%, #000)", color: "#fff", borderRadius: 4, fontSize: `${1 / fit}em`, boxShadow: held ? "0 0 0 3px color-mix(in srgb, var(--ascii-1, #2F81F7) 40%, transparent)" : undefined }}><span style={{ position: "absolute", left: 0, right: 0, top: "0.6em", textAlign: "center", fontWeight: 700, whiteSpace: "pre" }}>‹ ›</span></span>
        </span>
      </div>
    </div>
  );
}
