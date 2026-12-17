"use client";
// AsciiUI · Status ticker · https://asciiui.site/components/status-ticker
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type FocusEvent as ReactFocusEvent, type ReactNode } from "react";

export type TickerItem = { label?: string; text: string; tone?: "info" | "good" | "warn" | "bad"; href?: string };

export type StatusTickerProps = {
  /** The items, in order. A label is set before the text in its tone's colour. */
  items?: TickerItem[];
  /** How fast the strip moves, in pixels per second. */
  speed?: number;
  /** Show a blinking ● LIVE badge at the start. */
  live?: boolean;
  /** What the strip is, for screen readers. */
  title?: string;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: info, good, warn, bad. */
  palette?: string[];
  /** Frames per second at most (a marquee needs more than the usual 20 to look smooth). */
  fps?: number;
  /** Stop where it is. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const LINE: CSSProperties = { whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT, margin: 0, padding: 0, listStyle: "none" };
const TONE = { info: "var(--ascii-1,#2F81F7)", good: "var(--ascii-2,#2DA44E)", warn: "var(--ascii-3,#BF8700)", bad: "var(--ascii-4,#CF222E)" };
const DIM: CSSProperties = { color: "var(--ascii-dim, currentColor)", opacity: "var(--ascii-dim, 0.45)" as unknown as number };
const LINK: CSSProperties = { color: "inherit", textDecoration: "underline", textUnderlineOffset: "0.2em", textDecorationThickness: 1, outlineOffset: 2 };
// A visible focus ring, set inline since inline styles cannot reach :focus-visible.
const ring = (e: ReactFocusEvent<HTMLElement>) => { e.currentTarget.style.outline = e.type === "focus" ? "1px solid currentColor" : ""; };

/** One pass of the items with ◆ between them. The copy used for the seamless loop is hidden and out of the tab order. */
function Run({ items, copy }: { items: TickerItem[]; copy?: boolean }): ReactNode {
  return items.map((it, i) => {
    const body = (
      <>
        {it.label ? <span style={{ color: it.tone ? TONE[it.tone] : undefined }}>{it.label}</span> : it.tone ? <span style={{ color: TONE[it.tone] }}>●</span> : null}
        {it.label || it.tone ? " " : ""}
        {it.text}
      </>
    );
    return (
      <li key={i} style={{ display: "inline" }}>
        {it.href ? <a href={it.href} tabIndex={copy ? -1 : undefined} style={LINK} onFocus={ring} onBlur={ring}>{body}</a> : body}
        <span aria-hidden="true" style={DIM}>{"   ◆   "}</span>
      </li>
    );
  });
}

/** A strip that moves at a constant speed and loops without a seam; it eases to a stop on hover or focus. */
export default function StatusTicker({ items = [], speed = 40, live = false, title = "Latest", width = "auto", palette, fps = 60, paused = false, color, className }: StatusTickerProps) {
  const box = useRef<HTMLElement>(null), view = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null), first = useRef<HTMLUListElement>(null), dot = useRef<HTMLSpanElement>(null);
  const [still, setStill] = useState(false);
  const [copies, setCopies] = useState(1);

  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => setStill(m.matches);
    set();
    m.addEventListener("change", set);
    return () => m.removeEventListener("change", set);
  }, []);

  // Enough hidden copies to fill the view behind the first pass, however short the items are.
  useEffect(() => {
    const vw = view.current, one = first.current;
    if (!vw || !one) return;
    const ro = new ResizeObserver(() => { if (one.offsetWidth) setCopies(Math.max(1, Math.ceil(vw.clientWidth / one.offsetWidth))); });
    ro.observe(vw); ro.observe(one);
    return () => ro.disconnect();
  }, [still, items]);

  // The loop: offset moves at speed px/s, wraps at one pass's width; velocity eases to 0 on hover or focus and back.
  useEffect(() => {
    const el = box.current, tr = track.current, one = first.current, vw = view.current;
    if (!el || !tr || !one || !vw || still || !items.length) return;
    let raf = 0, last = 0, seen = true, off = 0, v = paused ? 0 : speed, hold = false, blink = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      v += ((hold || paused ? 0 : speed) - v) * Math.min(1, dt / 120);
      const w = one.offsetWidth;
      if (w > 0) off = (off + (v * dt) / 1000) % w;
      tr.style.transform = `translate3d(${-off}px,0,0)`;
      if (dot.current) { blink = hold || paused ? 0 : (blink + dt) % 1200; dot.current.style.opacity = blink < 700 ? "1" : "0.25"; }
    };
    const go = () => { cancelAnimationFrame(raf); raf = 0; last = 0; if (seen && !document.hidden) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); });
    const on = () => { hold = true; }, off_ = () => { hold = el.matches(":hover") || el.contains(document.activeElement); };
    // A link that takes focus while out of view slides in to just inside the left edge.
    const focus = (e: FocusEvent) => {
      on();
      const a = e.target as HTMLElement;
      if (!tr.contains(a)) return;
      const x = a.getBoundingClientRect().left - vw.getBoundingClientRect().left;
      if (x < 0 || x > vw.clientWidth - 40) off = Math.max(0, off + x - 16) % Math.max(1, one.offsetWidth);
    };
    io.observe(el);
    document.addEventListener("visibilitychange", go);
    el.addEventListener("pointerenter", on); el.addEventListener("pointerleave", off_); el.addEventListener("focusin", focus); el.addEventListener("focusout", off_);
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", go); el.removeEventListener("pointerenter", on); el.removeEventListener("pointerleave", off_); el.removeEventListener("focusin", focus); el.removeEventListener("focusout", off_); };
  }, [still, items, speed, fps, paused]);

  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  const fade = "linear-gradient(90deg, transparent 0, #000 2ch, #000 calc(100% - 4ch), transparent 100%)";
  return (
    <section ref={box} aria-label={title} className={className} style={{ ...LINE, display: "flex", alignItems: "baseline", gap: "1ch", width: width === "auto" ? "100%" : `${Math.max(20, width)}ch`, color: color ?? "var(--ascii-fg, currentColor)", padding: "8px 0", ...vars }}>
      {live ? (
        <span style={{ flex: "none" }}>
          <span ref={dot} aria-hidden="true" style={{ color: TONE.bad }}>●</span> LIVE
        </span>
      ) : null}
      {!items.length ? (
        <span style={DIM}>┆ nothing to show</span>
      ) : still ? (
        <ul style={{ ...LINE, whiteSpace: "normal", lineHeight: 1.5 }}><Run items={items} /></ul>
      ) : (
        <div ref={view} style={{ overflow: "hidden", flex: 1, minWidth: 0, padding: "4px 0 4px 2ch", maskImage: fade, WebkitMaskImage: fade }}>
          <div ref={track} style={{ display: "flex", width: "max-content", willChange: "transform" }}>
            <ul ref={first} style={{ ...LINE, flex: "none" }}><Run items={items} /></ul>
            {Array.from({ length: copies }, (_, k) => <ul key={k} aria-hidden="true" style={{ ...LINE, flex: "none" }}><Run items={items} copy /></ul>)}
          </div>
        </div>
      )}
    </section>
  );
}
