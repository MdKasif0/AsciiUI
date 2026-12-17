"use client";
// AsciiUI · Credits roll · https://asciiui.site/components/credits-roll
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type FocusEvent as ReactFocusEvent } from "react";

export type CreditsRollProps = {
  /** Who did what: a role and its names, in order. */
  sections?: { role: string; names: string[] }[];
  /** Scroll speed in rows per second. */
  speed?: number;
  /** Start again from the top after the last section, with no seam. */
  loop?: boolean;
  /** A line at the top, before the first section. */
  title?: string;
  /** How many rows the window shows. */
  rows?: number;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4 (not used by default; set color for the names). */
  palette?: string[];
  /** Frames per second at most (a smooth scroll needs more than the usual 20). */
  fps?: number;
  /** Stop where it is. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim";
type Grid = { ch: string[]; tn: Tone[] }[];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const ROW: Partial<CSSStyleDeclaration> = { display: "inline-block", height: "1em", overflow: "clip", verticalAlign: "top" };
const CSS: Record<Tone, string> = { fg: "", dim: "color:var(--ascii-dim,currentColor);opacity:var(--ascii-dim,0.45)" };
const ring = (e: ReactFocusEvent<HTMLElement>) => { e.currentTarget.style.outline = e.type === "focus" ? "1px solid currentColor" : ""; };

const cut = (s: string, n: number) => (n <= 0 ? "" : s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const blank = (w: number, h: number): Grid => Array.from({ length: h }, () => ({ ch: Array(w).fill(" "), tn: Array(w).fill("fg") }));
function put(g: Grid, y: number, x: number, text: string, tone: Tone) {
  const r = g[y];
  if (r) [...text].forEach((c, i) => { if (x + i >= 0 && x + i < r.ch.length) { r.ch[x + i] = c; r.tn[x + i] = tone; } });
}
/** Writes the grid into the <pre>: a clipped inline-block per row, a span per run of a tone, a newline between rows. */
function paint(pre: HTMLElement, g: Grid) {
  while (pre.childElementCount > g.length) { const last = pre.lastElementChild!; if (last.previousSibling?.nodeType === 3) last.previousSibling.remove(); last.remove(); }
  g.forEach((r, y) => {
    const runs: [string, Tone][] = [];
    r.ch.forEach((c, x) => (runs.length && runs[runs.length - 1][1] === r.tn[x] ? (runs[runs.length - 1][0] += c) : runs.push([c, r.tn[x]])));
    let row = pre.children[y] as HTMLElement | undefined;
    if (!row) { if (y) pre.append("\n"); row = pre.appendChild(document.createElement("span")); Object.assign(row.style, ROW); }
    while (row.childElementCount > runs.length) row.lastElementChild!.remove();
    runs.forEach(([text, tone], i) => {
      const s = (row.children[i] as HTMLElement) ?? row.appendChild(document.createElement("span"));
      if (s.textContent !== text) s.textContent = text;
      if (s.dataset.t !== tone) { s.dataset.t = tone; s.style.cssText = CSS[tone]; }
    });
  });
}
/** The roll as rows of [text, tone, x]: the title, then each role on the row of its first name, right-aligned to the gutter, and a ─── rule between. */
function layout(sections: CreditsRollProps["sections"] & object, title: string, W: number) {
  const gut = Math.floor(W / 2), rows: [string, Tone, number][][] = [];
  if (title) rows.push([[cut(title, W), "fg", Math.max(0, Math.floor((W - Math.min(W, title.length)) / 2))]], []);
  sections.forEach((s, i) => {
    if (i) rows.push([], [["───", "dim", gut - 1]]);
    const role = cut(s.role, gut - 2);
    (s.names.length ? s.names : [""]).forEach((n, k) => rows.push([[cut(n, W - gut - 1), "fg", gut + 1], ...(k ? [] : [[role, "dim", gut - 1 - role.length] as [string, Tone, number]])]));
  });
  return rows;
}
function createScroll() {
  const c = { y: 0, target: -1, hold: false, move(dy: number, max: number, loop: boolean) { c.y = loop ? ((c.y + dy) % max + max) % max : Math.max(0, Math.min(max, c.y + dy)); },
    aim(y: number) { c.target = y; }, settle(dt: number) { if (c.target < 0) return; c.y += (c.target - c.y) * Math.min(1, dt / 90); if (Math.abs(c.target - c.y) < 0.01) { c.y = c.target; c.target = -1; } },
    holding(h: boolean) { c.hold = h; } };
  return c;
}

/** Credits that scroll up under a fade: roles right-aligned in dim, names left, a short rule between sections. */
export default function CreditsRoll({ sections = [], speed = 1.2, loop = true, title = "", rows = 14, width = "auto", palette, fps = 60, paused = false, color, className }: CreditsRollProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null);
  const [autoCols, setAutoCols] = useState(56);
  const [still, setStill] = useState(false);
  const [scroll] = useState(createScroll);
  const W = width === "auto" ? autoCols : Math.max(24, Math.round(width));
  const lines = layout(sections, title, W), H = Math.max(1, Math.round(rows));
  // Looping: a window of blank rows, then the roll again, so the wrap has no seam. Not looping: blank rows before and after.
  const gap = Math.ceil(H / 2), period = lines.length + gap, total = still ? lines.length : loop ? period + H : H + lines.length + H, max = loop ? period : H + lines.length;

  const draw = useEffectEvent(() => {
    const el = pre.current;
    if (!el) return;
    const g = blank(W, Math.max(1, total)), at = (k: number) => (still ? k : loop ? k % period : k - H);
    for (let y = 0; y < total; y++) (lines[at(y)] ?? []).forEach(([text, tone, x]) => put(g, y, x, text, tone));
    if (!sections.length) put(g, 0, 0, "┆ no credits", "dim");
    paint(el, g);
  });

  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => setStill(m.matches);
    set();
    m.addEventListener("change", set);
    return () => m.removeEventListener("change", set);
  }, []);

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(24, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // Scrolls while on screen and the tab is visible; holds on hover or focus, where the arrow keys take over.
  useEffect(() => {
    const el = box.current, p = pre.current;
    if (!el || !p) return;
    draw();
    if (still) { p.style.transform = ""; return; }
    let raf = 0, last = 0, seen = true;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      if (!scroll.hold && !paused && scroll.target < 0) scroll.move((speed * dt) / 1000, max, loop);
      scroll.settle(dt);
      p.style.transform = `translate3d(0, ${-scroll.y}em, 0)`;
    };
    const go = () => { cancelAnimationFrame(raf); raf = 0; last = 0; if (seen && !document.hidden) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); });
    const on = () => scroll.holding(true), off = () => scroll.holding(el.matches(":hover") || el.contains(document.activeElement));
    const key = (e: KeyboardEvent) => {
      const step = { ArrowDown: 1, ArrowUp: -1, PageDown: H - 2, PageUp: 2 - H, Home: -1e6, End: 1e6 }[e.key];
      if (step === undefined) return;
      e.preventDefault();
      const from = scroll.target >= 0 ? scroll.target : Math.round(scroll.y);
      scroll.aim(Math.abs(step) > 1e5 ? (step < 0 ? 0 : max) : loop ? ((from + step) % max + max) % max : Math.max(0, Math.min(max, from + step)));
    };
    io.observe(el);
    document.addEventListener("visibilitychange", go);
    el.addEventListener("pointerenter", on); el.addEventListener("pointerleave", off); el.addEventListener("focusin", on); el.addEventListener("focusout", off); el.addEventListener("keydown", key);
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", go); el.removeEventListener("pointerenter", on); el.removeEventListener("pointerleave", off); el.removeEventListener("focusin", on); el.removeEventListener("focusout", off); el.removeEventListener("keydown", key); };
  }, [scroll, still, paused, speed, loop, max, H, fps, W, total]);

  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  const fade = "linear-gradient(180deg, transparent 0, #000 2.5em, #000 calc(100% - 2.5em), transparent 100%)";
  return (
    <div ref={box} className={className} tabIndex={still ? undefined : 0} aria-label={still ? undefined : `${title || "Credits"}: scrolling; hover or focus to pause, arrow keys to scroll`} onFocus={ring} onBlur={ring} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", outlineOffset: 4, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div style={HIDDEN}>
        {title ? <p>{title}</p> : null}
        <dl>{sections.map((s, i) => <div key={i}><dt>{s.role}</dt>{s.names.map((n, k) => <dd key={k}>{n}</dd>)}</div>)}</dl>
      </div>
      <div aria-hidden="true" style={still ? undefined : { height: `${H}em`, overflow: "hidden", maskImage: fade, WebkitMaskImage: fade }}>
        <pre ref={pre} style={{ ...PRE, willChange: still ? undefined : "transform" }} />
      </div>
    </div>
  );
}
