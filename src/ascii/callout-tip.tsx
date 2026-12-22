"use client";
// AsciiUI · Callout tip · https://asciiui.site/components/callout-tip
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type CalloutTipProps = {
  /** The word or thing that gets a note. Words are underlined with dots. */
  children?: ReactNode;
  /** The heading, set into the border. */
  title?: string;
  /** The note itself. */
  note?: string;
  /** Pairs under the note, a name and a value: [["Now", "180 ms"]]. */
  facts?: [name: string, value: string][];
  /** A link at the foot of the note. */
  link?: { label: string; href: string };
  /** Where it would like to be. It turns over when there is no room. */
  side?: "top" | "bottom";
  /** Open or not, if you decide that yourself. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Milliseconds to wait before a pointer opens it. */
  delay?: number;
  /** Width of the note in characters. */
  width?: number;
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the line and the frame. */
  palette?: string[];
  /** Speed of the drawing: 2 is twice as fast. */
  speed?: number;
  /** Open at once, with no drawing. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
/** The colour really behind an element, so what is laid over the page hides what is under it. */
function behind(el: Element | null): string {
  for (let e = el; e; e = e.parentElement ?? (e.getRootNode() as ShadowRoot).host ?? null) {
    const c = getComputedStyle(e).backgroundColor;
    if (c && c !== "transparent" && !/^rgba\(.*, 0\)$|\/ 0\)$/.test(c)) return c;
  }
  return "Canvas";
}
const STEM = 1.5;

/** Words broken into lines of at most n characters. */
const wrap = (s: string, n: number) => s.split(/\s+/).reduce<string[]>((out, w) => { const p = out[out.length - 1]; if (p !== undefined && (p + " " + w).length <= n) out[out.length - 1] = p + " " + w; else out.push(w); return out; }, []);

/** A note on a word, drawn the way an engineer marks up a plan: a ring on the thing, a line out of it, and a box that opens from where the line lands. */
export default function CalloutTip({ children, title, note = "", facts = [], link, side = "top", open, onOpenChange, delay = 120, width = 34, palette, speed = 1, paused = false, color, className }: CalloutTipProps) {
  const box = useRef<HTMLSpanElement>(null), tip = useRef<HTMLSpanElement>(null), wait = useRef(0), id = useId();
  const [own, setOwn] = useState(false), [ground, setGround] = useState("Canvas"), [spot, setSpot] = useState({ x: 0, up: side === "top", w: width });
  const shown = open ?? own;

  const go = (to: boolean, after = 0) => { clearTimeout(wait.current); wait.current = window.setTimeout(() => { if (to === shown) return; if (open === undefined) setOwn(to); onOpenChange?.(to); }, after); };
  useEffect(() => () => clearTimeout(wait.current), []);

  const W = Math.max(18, Math.min(spot.w, Math.round(width))), text = wrap(note, W - 4), names = Math.max(0, ...facts.map(([k]) => k.length));
  // Everything inside, row by row: the note at one and a quarter, then the pairs, then the link.
  const y1 = 1.15 + text.length * 1.25, y2 = y1 + (facts.length ? 0.75 + facts.length * 1.25 : 0), H = Math.ceil(y2 + (link ? 1.75 : 0) + 1);

  // It stays on the page: above or below by the room there is, and slid sideways at an edge while the line keeps its place.
  useLayoutEffect(() => {
    const el = box.current, t = tip.current;
    if (!shown || !el || !t) return;
    const place = () => {
      const r = el.getClientRects()[0] ?? el.getBoundingClientRect(), em = parseFloat(getComputedStyle(t).fontSize), ch = t.getBoundingClientRect().width / W || em * 0.6, room = document.documentElement.clientWidth, w = Math.min(width, Math.floor((room - 16) / ch)), mid = r.left + r.width / 2, need = (H + STEM + 0.5) * em;
      const left = Math.max(8, Math.min(room - 8 - w * ch, mid - (w * ch) / 2)), up = side === "top" ? r.top > need || innerHeight - r.bottom < need : innerHeight - r.bottom < need && r.top > need;
      // A whole number of characters from the line, so the joint sits exactly on it.
      const next = { x: Math.max(2, Math.min(w - 3, Math.round((mid - left) / ch - 0.5))), up, w };
      setGround(behind(el));
      setSpot((s) => (s.x === next.x && s.up === next.up && s.w === next.w ? s : next));
    };
    place();
    addEventListener("resize", place);
    addEventListener("scroll", place, { passive: true });
    // The page may turn light or dark while the note is open.
    const theme = new MutationObserver(place);
    for (let e: Element | null = el.parentElement; e; e = e.parentElement) theme.observe(e, { attributes: true });
    // Colours may fade over, so it looks once more when they have settled.
    document.addEventListener("transitionend", place);
    return () => { theme.disconnect(); document.removeEventListener("transitionend", place); removeEventListener("resize", place); removeEventListener("scroll", place); };
  }, [shown, side, width, W, H]);

  // The line grows out of the ring, then the box opens from the joint.
  useLayoutEffect(() => {
    const el = tip.current;
    if (!shown || !el || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const k = 1 / Math.max(0.1, speed), from = `${((spot.x + 0.5) / W) * 100}%`, rest = `${100 - ((spot.x + 0.5) / W) * 100}%`;
    const line = el.querySelector("[data-line]")?.animate([{ clipPath: spot.up ? "inset(100% -1ch 0 -1ch)" : "inset(0 -1ch 100% -1ch)" }, { clipPath: "inset(0 -1ch 0 -1ch)" }], { duration: 70 * k, easing: "linear" });
    const body = el.querySelector("[data-body]")?.animate([{ clipPath: `inset(${spot.up ? "calc(100% - 1em)" : 0} ${rest} ${spot.up ? 0 : "calc(100% - 1em)"} ${from})` }, { clipPath: `inset(${spot.up ? "calc(100% - 1em)" : 0} 0 ${spot.up ? 0 : "calc(100% - 1em)"} 0)`, offset: 0.55 }, { clipPath: "inset(0)" }], { duration: 170 * k, delay: 55 * k, fill: "backwards", easing: "cubic-bezier(.2,.7,.2,1)" });
    return () => { line?.cancel(); body?.cancel(); };
  }, [shown, paused, speed, spot.up, spot.x, W]);

  useEffect(() => {
    if (!shown || open !== undefined) return;
    const off = (e: globalThis.KeyboardEvent | globalThis.PointerEvent) => { if ("key" in e ? e.key === "Escape" : !e.composedPath().includes(box.current!)) { clearTimeout(wait.current); setOwn(false); onOpenChange?.(false); } };
    addEventListener("keydown", off);
    addEventListener("pointerdown", off);
    return () => { removeEventListener("keydown", off); removeEventListener("pointerdown", off); };
  }, [shown, open, onOpenChange]);

  const head = title ? cut(title, W - 8) : "", row = (y: number) => { const edge = y === 0 ? "╭╮" : "╰╯", r = [...(edge[0] + "─".repeat(W - 2) + edge[1])]; if (y === 0 && head) [...` ${head} `].forEach((_, i) => { r[2 + i] = " "; }); if ((y === 0) !== spot.up) r[spot.x] = r[spot.x] === " " ? " " : spot.up ? "┬" : "┴"; return r.join(""); };
  const put = (x: number, y: number, more?: CSSProperties): CSSProperties => ({ position: "absolute", left: `${x}ch`, top: `${y}em`, whiteSpace: "pre", ...more });
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <span
      ref={box} className={className} onPointerEnter={(e) => { if (e.pointerType !== "touch") go(true, delay); }} onPointerLeave={(e) => { if (e.pointerType !== "touch") go(false, 140); }} onFocus={() => go(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) go(false); }}
      style={{ position: "relative", display: "inline-block", color, ...vars }}
    >
      {/* A real button, so it is reached with Tab and opened with a tap. */}
      <button type="button" aria-describedby={shown ? id : undefined} aria-expanded={shown} onClick={() => go(true)} style={{ all: "unset", cursor: "help", borderBottom: `1.5px ${shown ? "solid" : "dotted"} ${shown ? "var(--ascii-1, #2F81F7)" : "currentColor"}`, outline: undefined }}>{children ?? title ?? "What is this?"}</button>
      {shown ? (
        <span ref={tip} data-copy="grid" style={{ ...PRE, position: "absolute", zIndex: 30, left: "50%", [spot.up ? "bottom" : "top"]: "100%", width: `${W}ch`, height: `${H + STEM}em`, marginLeft: `${-spot.x - 0.5}ch`, fontWeight: 400, textAlign: "left", fontSize: "max(12px, 0.875em)" }}>
          <span data-line="" aria-hidden="true" style={{ ...put(spot.x, spot.up ? H - 0.5 : 0), width: "1ch", height: `${STEM + 0.5}em` }}>
            <span style={{ position: "absolute", left: "calc(50% - 0.75px)", width: 1.5, [spot.up ? "top" : "bottom"]: 0, height: `${STEM}em`, background: "var(--ascii-1, #2F81F7)" }} />
            <span style={{ position: "absolute", left: "calc(50% - 3.5px)", [spot.up ? "bottom" : "top"]: 0, width: 7, height: 7, boxSizing: "border-box", border: "1.5px solid var(--ascii-1, #2F81F7)", borderRadius: 4, background: ground }} />
          </span>
          <span data-body="" id={id} role="tooltip" style={{ position: "absolute", left: 0, [spot.up ? "top" : "bottom"]: 0, width: `${W}ch`, height: `${H}em`, background: `linear-gradient(${ground}, ${ground}) 50% / calc(100% - 1ch) calc(100% - 1em) no-repeat` }}>
            <span aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, ...HOT }}>{Array.from({ length: H }, (_, y) => <span key={y} style={{ display: "block", height: "1em", overflowX: "visible", overflowY: "clip" }}>{y === 0 || y === H - 1 ? row(y) : "│" + " ".repeat(W - 2) + "│"}</span>)}</span>
            {head ? <span style={put(2, 0, { fontWeight: 700, background: ground })}>{` ${head} `}</span> : null}
            <span style={put(2, 1.15, { lineHeight: 1.25 })}>{text.join("\n")}</span>
            {facts.map(([k, v], i) => <span key={k} style={put(2, y1 + 0.75 + i * 1.25)}><span style={DIM}>{k.padEnd(names)}</span>{`  ${cut(v, W - names - 6)}`}</span>)}
            {link ? <a href={link.href} style={{ ...put(2, y2 + 0.75), color: "inherit", textDecoration: "underline", textUnderlineOffset: 3 }}>{cut(link.label, W - 4)}</a> : null}
          </span>
          {/* Keeps the note open while the pointer crosses the gap to it. */}
          <span aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, [spot.up ? "bottom" : "top"]: 0, height: `${STEM}em` }} />
        </span>
      ) : null}
    </span>
  );
}
