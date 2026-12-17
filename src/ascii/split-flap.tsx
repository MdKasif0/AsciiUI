"use client";
// AsciiUI · Split-flap board · https://asciiui.site/components/split-flap
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";

export type SplitFlapProps = {
  /** What the board shows, in turn: one string per message, or an array of rows per message. */
  messages?: (string | string[])[];
  /** Cells per row; on a narrow screen long rows wrap onto more rows instead. */
  cols?: number;
  /** How long each message stays once its flaps have landed, in ms. */
  holdMs?: number;
  /** The flap order: every cell steps through these, in order, to reach its letter. */
  charset?: string;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** What the board is for, read before the messages. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4 (not used by default; set color for the letters). */
  palette?: string[];
  /** Frames per second at most. */
  fps?: number;
  /** Playback speed: 2 is twice as fast. */
  speed?: number;
  /** Stop on the current message. */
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
const DIM: CSSProperties = { backgroundColor: "var(--ascii-dim, currentColor)", opacity: "var(--ascii-dim, 0.45)" as unknown as number };
const STEP = 45, STAGGER = 30;
const FLAPS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:;!?-+&/'\"#%@()";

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
/** A message's rows, words wrapped to the cells per row, each row padded to full width. */
function fit(msg: string | string[], C: number) {
  const out: string[] = [];
  for (const row of Array.isArray(msg) ? msg : [msg]) {
    let line = "";
    for (const word of row.toUpperCase().split(/\s+/).filter(Boolean)) {
      for (let w = word; w; ) {
        const next = line ? `${line} ${w}` : w;
        if (next.length <= C) { line = next; w = ""; continue; }
        if (line) { out.push(line); line = ""; continue; }
        out.push(w.slice(0, C)); w = w.slice(C);
      }
    }
    out.push(line);
  }
  return out;
}
function createClock() {
  const c = { t: 0, hold: false, tick(dt: number) { if (!c.hold) c.t += dt; }, set(t: number) { c.t = t; }, holding(h: boolean) { c.hold = h; } };
  return c;
}

/** A departure-board sign: every cell flips through the charset in order to the next message, column by column. */
export default function SplitFlap({ messages = [], cols = 16, holdMs = 4000, charset = FLAPS, width = "auto", title = "Announcements", palette, fps = 30, speed = 1, paused = false, color, className }: SplitFlapProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null);
  const [autoCols, setAutoCols] = useState(72);
  const [clock] = useState(createClock);
  const W = width === "auto" ? autoCols : Math.max(12, Math.round(width));
  const cw = Math.max(1, cols) * 5 <= W ? 5 : 3, C = Math.max(1, Math.min(Math.round(cols), Math.floor(W / cw)));
  const fitted = messages.map((m) => fit(m, C)), R = Math.max(1, ...fitted.map((f) => f.length));
  const boards = fitted.map((f) => Array.from({ length: R }, (_, r) => (f[r] ?? "").padEnd(C).slice(0, C)));
  const N = charset.length, idx = (c: string) => { const i = charset.indexOf(c); return i < 0 ? -1 : i; };
  // How long the flaps take to reach message m from m - 1: the furthest cell's steps, plus its stagger.
  const flipMs = boards.map((b, m) => {
    const prev = boards[(m - 1 + boards.length) % boards.length];
    let most = 0;
    b.forEach((row, r) => [...row].forEach((ch, c) => { const a = idx(prev[r][c]), z = idx(ch); most = Math.max(most, c * STAGGER + (a < 0 || z < 0 ? 1 : (z - a + N) % N) * STEP); }));
    return most + STEP;
  });
  const span = boards.map((_, m) => (boards.length > 1 ? flipMs[m] : 0) + holdMs), cycle = span.reduce((a, b) => a + b, 0) || 1;

  /** The board at time t: each cell's letter, and whether it is still flipping. */
  const at = (t: number) => {
    let m = 0, local = boards.length > 1 ? t % cycle : Infinity;
    while (boards.length > 1 && local >= span[m]) { local -= span[m]; m++; }
    const from = boards[(m - 1 + boards.length) % boards.length], to = boards[m];
    return to.map((row, r) => [...row].map((ch, c) => {
      const a = idx(from[r][c]), z = idx(ch), steps = Math.floor((local - c * STAGGER) / STEP);
      if (steps < 0) return { ch: from[r][c], moving: false };
      if (a < 0 || z < 0) return { ch, moving: false };
      const dist = (z - a + N) % N;
      return { ch: charset[(a + Math.min(steps, dist)) % N], moving: steps < dist };
    }));
  };

  const draw = useEffectEvent(() => {
    const el = pre.current;
    if (!el) return;
    if (!boards.length) { const g = blank(W, 1); put(g, 0, 0, "┆ no messages", "dim"); paint(el, g); return; }
    const g = blank(C * cw, R * 3), cells = at(clock.t);
    cells.forEach((row, r) => row.forEach((cell, c) => {
      const x = c * cw, y = r * 3;
      put(g, y, x, "┌" + "─".repeat(cw - 2) + "┐", "dim");
      put(g, y + 1, x, "│", "dim"); put(g, y + 1, x + Math.floor(cw / 2), cell.ch, cell.moving ? "dim" : "fg"); put(g, y + 1, x + cw - 1, "│", "dim");
      put(g, y + 2, x, "└" + "─".repeat(cw - 2) + "┘", "dim");
    }));
    paint(el, g);
  });

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(12, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  /** Moves the clock on; under reduced motion it skips each message's flips so the letters change in place. */
  const advance = useEffectEvent((dt: number, reduce: boolean) => {
    clock.tick(dt);
    if (!reduce) return;
    let m = 0, local = clock.t % cycle;
    while (local >= span[m]) { local -= span[m]; m++; }
    if (local < flipMs[m]) clock.set(clock.t - local + flipMs[m]);
  });
  const key = JSON.stringify(boards);

  // Runs while on screen and the tab is visible; holds on hover or focus. Reduced motion: messages change in place, no flips.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, many = JSON.parse(key).length > 1;
    if (!many || paused) { if (!many) clock.set(0); else advance(0, true); draw(); return; }
    let raf = 0, last = 0, seen = true;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / (reduce ? 4 : fps) - 2) return;
      advance(last ? Math.min(now - last, 250) * speed : 0, reduce);
      last = now;
      draw();
    };
    const go = () => { cancelAnimationFrame(raf); raf = 0; last = 0; if (seen && !document.hidden) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); });
    const on = () => clock.holding(true), off = () => clock.holding(el.matches(":hover") || el.contains(document.activeElement));
    io.observe(el);
    document.addEventListener("visibilitychange", go);
    el.addEventListener("pointerenter", on); el.addEventListener("pointerleave", off); el.addEventListener("focusin", on); el.addEventListener("focusout", off);
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", go); el.removeEventListener("pointerenter", on); el.removeEventListener("pointerleave", off); el.removeEventListener("focusin", on); el.removeEventListener("focusout", off); };
  }, [clock, paused, key, fps, speed]);

  useEffect(() => draw(), [W, C, cw, R, messages, charset]);

  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  const hinges = boards.length ? Array.from({ length: R * C }, (_, k) => ({ r: Math.floor(k / C), c: k % C })) : [];
  return (
    <div ref={box} className={className} tabIndex={boards.length > 1 ? 0 : undefined} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div style={HIDDEN}>
        <p>{title}</p>
        <ul>{messages.map((m, i) => <li key={i}>{Array.isArray(m) ? m.join(" / ") : m}</li>)}</ul>
      </div>
      <div aria-hidden="true" style={{ position: "relative", width: "fit-content", fontFamily: FONT }}>
        <pre ref={pre} style={{ ...PRE, minHeight: `${boards.length ? R * 3 : 1}em` }} />
        {/* The hinge: a hairline across the middle of every flap. */}
        {hinges.map(({ r, c }) => <span key={`${r}-${c}`} style={{ ...DIM, position: "absolute", height: 1, top: `calc(${r * 3 + 1.5}em - 0.5px)`, left: `${c * cw + 1}ch`, width: `${cw - 2}ch` }} />)}
      </div>
    </div>
  );
}
