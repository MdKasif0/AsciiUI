"use client";
// AsciiUI · Page ruler · https://asciiui.site/components/page-ruler
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";

export type PageRulerProps = {
  /** How many pages there are. */
  pages?: number;
  /** The page shown, from 1, if you keep it yourself. */
  page?: number;
  defaultPage?: number;
  /** Called once a page is settled on, not for every one passed on the way. */
  onChange?: (page: number) => void;
  /** The address of a page, so the links work in a new tab and for search engines: (n) => `/posts/${n}`. */
  href?: (page: number) => string;
  /** How many things there are in all, to say "41 to 50 of 1,204". */
  total?: number;
  /** How many things are on a page. */
  perPage?: number;
  label?: string;
  /** Width in characters, or "auto" to fill the container, up to 96. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: accent, good, warning, danger. */
  palette?: string[];
  /** How fast the tape settles: 2 is twice as fast. */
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
const BUTTON: CSSProperties = { fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", lineHeight: 1, letterSpacing: 0, color: "inherit", textAlign: "left", whiteSpace: "pre", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", position: "relative" };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const GAP = 2;

/** Pages as a tape measure: drag it, throw it, or press a mark. The page you are on stays under the pointer, and the ends are always one press away. */
export default function PageRuler({ pages = 1, page, defaultPage = 1, onChange, href, total, perPage = 10, label = "Pages", width = "auto", palette, speed = 1, paused = false, color, className }: PageRulerProps) {
  const box = useRef<HTMLElement>(null), probe = useRef<HTMLSpanElement>(null), tape = useRef<HTMLDivElement>(null), drag = useRef({ x: 0, from: 0, moved: 0, v: 0, t: 0 });
  const [autoCols, setAutoCols] = useState(72), [own, setOwn] = useState(defaultPage), [pos, setPos] = useState<number | null>(null), [held, setHeld] = useState(false), [typed, setTyped] = useState<string | null>(null);
  const W = Math.min(96, width === "auto" ? autoCols : Math.max(28, Math.round(width))), N = Math.max(1, Math.round(pages)), clamp = (n: number) => Math.max(1, Math.min(N, n)), here = clamp(Math.round(page ?? own));

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(28, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  // The tape glides to the page it is on.
  const gliding = pos !== null && !held;
  useEffect(() => {
    if (!gliding) return;
    const now = paused || matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = 0;
    const tick = (t: number) => { const dt = last ? Math.min(t - last, 50) : 0; last = t; setPos((p) => { if (p === null || now || Math.abs(p - here) < 0.02) return null; return p + (here - p) * (1 - Math.exp((-dt * speed) / 60)); }); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [gliding, here, paused, speed]);

  const go = (n: number, from?: number) => { const to = clamp(Math.round(n)); setPos(from ?? pos ?? here); if (to === here) return; if (page === undefined) setOwn(to); onChange?.(to); };
  // A short list lies still and the marker moves along it; a long one runs under a marker that stays put.
  const span = (N - 1) * GAP, fits = span <= W - 5, look = pos ?? here, mid = Math.floor(W / 2), shift = fits ? Math.floor((W - span) / 2) : mid - (look - 1) * GAP, xOf = (n: number) => shift + (n - 1) * GAP, mark = xOf(look);
  const near = clamp(Math.round(look)), first = Math.max(1, Math.ceil((1 - shift) / GAP) + 1), lastSeen = Math.min(N, Math.floor((W - 2 - shift) / GAP) + 1), marks = Array.from({ length: Math.max(0, lastSeen - first + 1) }, (_, i) => first + i), every = 5;
  const ch = () => tape.current!.getBoundingClientRect().width / W;
  const down = (e: PointerEvent<HTMLDivElement>) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, from: look, moved: 0, v: 0, t: e.timeStamp }; setHeld(true); setPos(look); };
  const move = (e: PointerEvent) => {
    if (!held) return;
    const d = drag.current, by = (e.clientX - d.x) / ch(), dt = e.timeStamp - d.t, next = Math.max(0.6, Math.min(N + 0.4, d.from + (fits ? by : -by) / GAP));
    if (dt > 0) { d.v = d.v * 0.6 + ((next - look) / dt) * 0.4; d.t = e.timeStamp; }
    d.moved = Math.max(d.moved, Math.abs(by));
    if (d.moved > 0.6) setPos(next);
  };
  const lift = (e: PointerEvent) => {
    if (!held) return;
    setHeld(false);
    const d = drag.current;
    // A press goes to the mark under it; a drag settles where it was let go, a throw a little further on.
    if (d.moved <= 0.6) { const x = (e.clientX - tape.current!.getBoundingClientRect().left) / ch(); go((x - 0.5 - shift) / GAP + 1); } else go(look + (e.timeStamp - d.t < 60 ? d.v * 130 : 0), look);
  };
  const key = (e: KeyboardEvent) => { const to = { ArrowLeft: here - 1, ArrowDown: here - 1, ArrowRight: here + 1, ArrowUp: here + 1, PageUp: here + 10, PageDown: here - 10, Home: 1, End: N }[e.key]; if (to === undefined) return; e.preventDefault(); go(to); };

  const things = total === undefined ? `Page ${near} of ${N.toLocaleString("en-US")}` : `${((near - 1) * perPage + 1).toLocaleString("en-US")} to ${Math.min(total, near * perPage).toLocaleString("en-US")} of ${total.toLocaleString("en-US")}`, small = W < 52;
  const step = (to: number, text: string, name: string, x: number) => {
    const off = to < 1 || to > N, style: CSSProperties = { ...BUTTON, ...at(x, 5.25), textDecoration: "none", ...(off ? { opacity: 0.35, cursor: "default" } : null) }, inner = <><span aria-hidden="true" style={{ position: "absolute", inset: "-0.8em -1ch" }} /><span aria-hidden="true">{text}</span></>;
    // Real links when there is an address. A plain press is handled here; with a key held the browser does what it always does.
    const press = (e: MouseEvent) => { if (off) return e.preventDefault(); if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; if (onChange) e.preventDefault(); go(to); };
    return href && !off ? <a href={href(to)} aria-label={name} rel={to < here ? "prev" : "next"} onClick={press} style={style}>{inner}</a> : <button type="button" aria-label={name} disabled={off} onClick={press} style={style}>{inner}</button>;
  };
  const jump = () => { const n = parseInt(typed ?? "", 10); setTyped(null); if (n) go(n); };
  const badge = String(near), bw = badge.length + 2, prev = small ? "‹ prev" : "‹ previous", nxt = "next ›", field = Math.max(3, String(N).length + 1);
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <nav ref={box} aria-label={label} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div style={{ position: "relative", width: `${W}ch`, height: "6.5em", marginBlock: 4 }}>
        <div
          ref={tape} role="slider" tabIndex={0} aria-label={`${label}. Arrow keys turn one page, Page Up and Page Down ten`} aria-valuemin={1} aria-valuemax={N} aria-valuenow={here} aria-valuetext={`Page ${here} of ${N}`}
          onPointerDown={down} onPointerMove={move} onPointerUp={lift} onPointerCancel={() => setHeld(false)} onKeyDown={key}
          style={{ position: "absolute", left: 0, top: 0, width: `${W}ch`, height: "4.5em", overflow: "hidden", touchAction: "pan-y", cursor: held ? "grabbing" : "grab", userSelect: "none", WebkitUserSelect: "none", outlineOffset: 4 }}
        >
          <span aria-hidden="true" style={{ position: "absolute", inset: 0, ...(fits ? null : { maskImage: "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)", WebkitMaskImage: "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)" }) }}>
            {marks.map((n) => {
              const tall = n === 1 || n === N || n % every === 0, d = Math.abs(n - look), num = String(n), named = tall && !(n === N && N > every && n % every !== 0 && n % every < 3);
              return (
                <span key={n} style={at(xOf(n), 1.5, { opacity: d < 0.5 ? 0 : 1 })}>
                  <span style={{ ...DIM, ...(tall ? { color: "inherit" } : null) }}>{tall ? "│" : "╵"}</span>
                  {named && d * GAP > 0.5 ? <span style={{ ...DIM, position: "absolute", left: `${0.5 - num.length / 2}ch`, top: "1.4em" }}>{num}</span> : null}
                </span>
              );
            })}
          </span>
          {/* The marker: the page number, on a stem down to its place. */}
          <span aria-hidden="true" style={at(mark + 0.5 - bw / 2, 0, { width: `${bw}ch`, textAlign: "center", fontWeight: 700, color: "#fff", background: "color-mix(in srgb, var(--ascii-1, #2F81F7) 82%, #000)", padding: "0.2em 0", borderRadius: 3 })}>{badge}</span>
          <span aria-hidden="true" style={at(mark, 1.5, { ...HOT, fontWeight: 700, clipPath: "inset(-0.4px 0)" })}>{"┃\n╹"}</span>
        </div>
        {step(here - 1, prev, "Previous page", 0)}
        <span style={at(mid - Math.floor(things.length / 2) - (small ? 0 : Math.ceil(field / 2) + 3), 5.25, DIM)} aria-hidden="true">{things}</span>
        {small ? null : (
          <label style={at(mid + Math.ceil(things.length / 2) - Math.floor(field / 2) - 1, 5.25, DIM)}>go to <input
            aria-label="Go to page" inputMode="numeric" value={typed ?? ""} placeholder={String(here)} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ""))} onKeyDown={(e) => { if (e.key === "Enter") jump(); else if (e.key === "Escape") setTyped(null); }} onBlur={jump}
            style={{ font: "inherit", color: "inherit", letterSpacing: 0, width: `${field}ch`, height: "1.4em", margin: "-0.2em 0 0", padding: 0, textAlign: "center", border: 0, borderBottom: "1px solid color-mix(in srgb, currentColor 55%, transparent)", background: "none", borderRadius: 0, verticalAlign: "top", outlineColor: "var(--ascii-1, #2F81F7)", outlineOffset: 3 }}
          /></label>
        )}
        {step(here + 1, nxt, "Next page", W - nxt.length)}
      </div>
    </nav>
  );
}
