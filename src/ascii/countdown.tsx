"use client";
// AsciiUI · Countdown · https://asciiui.site/components/countdown
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";

export type CountdownProps = {
  /** When it ends: an ISO date with a time zone, like "2027-03-01T17:00:00Z" or "2027-03-01T18:00:00+01:00". */
  to?: string;
  /** The words under each group. */
  labels?: { d: string; h: string; m: string; s: string };
  /** What it says once the time is up. */
  doneText?: string;
  /** Show when it ends, in the reader's own time zone, under the digits. */
  showZone?: boolean;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** What it counts down to, for screen readers. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-3 is the done text's embers. */
  palette?: string[];
  /** Frames per second at most. */
  fps?: number;
  /** Speed of the digit roll: 2 is twice as fast. */
  speed?: number;
  /** Stop updating. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim" | "hot";
type Grid = { ch: string[]; tn: Tone[] }[];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const ROW: Partial<CSSStyleDeclaration> = { display: "inline-block", height: "1em", overflow: "clip", verticalAlign: "top" };
const CSS: Record<Tone, string> = { fg: "", dim: "color:var(--ascii-dim,currentColor);opacity:var(--ascii-dim,0.45)", hot: "color:var(--ascii-3,#BF8700)" };
// Original 5×7 digits (the same drawing as the Display title's), seven rows of five, "#" on.
const DIGITS = [
  ".###. #...# #..## #.#.# ##..# #...# .###.", "..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.", ".###. #...# ....# ...#. ..#.. .#... #####",
  "##### ...#. ..#.. ...#. ....# #...# .###.", "...#. ..##. .#.#. #..#. ##### ...#. ...#.", "##### #.... ####. ....# ....# #...# .###.",
  "..##. .#... #.... ####. #...# #...# .###.", "##### ....# ...#. ..#.. .#... .#... .#...", ".###. #...# #...# .###. #...# #...# .###.",
  ".###. #...# #...# .#### ....# ...#. .##..", "..... ..... ..... .###. ..... ..... .....",
].map((d) => d.split(" ").map((r) => [...r].map((c) => c === "#")));
const ROLL = 320;

const ease = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const hash = (a: number, b: number) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 15; return ((Math.imul(h, 0x2c1b3c6d) ^ (h >>> 12)) >>> 0) / 4294967296; };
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
/** One digit in a window of eight half rows: the old digit, a blank half row, then the new one; o slides from 0 to 8. */
function digit(g: Grid, x: number, y: number, from: number, to: number, o: number, tone: Tone) {
  const stack = [...DIGITS[from], [false, false, false, false, false], ...DIGITS[to]];
  const at = (h: number, c: number) => stack[h + o]?.[c] ?? false;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    const a = at(2 * r, c), b = at(2 * r + 1, c);
    if (a || b) put(g, y + r, x + c, a && b ? "█" : a ? "▀" : "▄", tone);
  }
}
const parts = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]; };
function createClock() {
  const c = { now: 0, prev: [-1, -1, -1, -1], changed: 0, rollT: 0, hold: false, doneAt: -1,
    set(now: number, p: number[]) { if (p.join() !== c.prev.join()) { if (c.prev[0] >= 0) { c.changed = p.reduce((m, v, i) => m | (v !== c.prev[i] ? 1 << i : 0), 0); c.rollT = 0; } c.prev = p; } c.now = now; },
    roll(dt: number) { c.rollT += dt; }, holding(h: boolean) { c.hold = h; }, finish(t: number) { if (c.doneAt < 0) c.doneAt = t; } };
  return c;
}

/** A launch countdown in big block digits; each changing digit rolls up, and at zero the done text burns in. */
export default function Countdown({ to = "", labels = { d: "days", h: "hours", m: "minutes", s: "seconds" }, doneText = "It's live", showZone = true, width = "auto", title = "Countdown", palette, fps = 20, speed = 1, paused = false, color, className }: CountdownProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null), ssr = useRef<HTMLSpanElement>(null), said = useRef<HTMLSpanElement>(null);
  const [autoCols, setAutoCols] = useState(72);
  const [clock] = useState(createClock);
  const W = width === "auto" ? autoCols : Math.max(26, Math.round(width));
  const end = Date.parse(to), valid = Number.isFinite(end);

  const draw = useEffectEvent((reduce: boolean) => {
    const el = pre.current;
    if (!el) return;
    const left = end - clock.now, [d, h, m, s] = clock.prev;
    const values = [d, h, m, s].map((v, i) => String(v).padStart(i === 0 ? Math.max(2, String(v).length) : 2, "0"));
    const names = [labels.d, labels.h, labels.m, labels.s];
    // Groups of digits, two per line when four don't fit.
    const gw = values.map((v) => v.length * 6 - 1), all = gw.reduce((a, b) => a + b, 0) + 3 * 3, perLine = all <= W ? 4 : 2;
    const lines = perLine === 4 ? [[0, 1, 2, 3]] : [[0, 1], [2, 3]], lineH = 6;
    const zone = showZone && valid ? `${new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short" }).format(end)}` : "";
    const done = valid && left <= 0, rows = done ? 5 : lines.length * lineH + (zone ? 1 : 0) - 1;
    const g = blank(W, Math.max(1, rows));
    if (!valid) { put(g, 0, 0, "┆ no date to count down to", "dim"); paint(el, g); return; }
    if (done) {
      // The done text burns in: each letter ignites hot, then cools; embers rise off it.
      const t = reduce ? 1e9 : clock.now - clock.doneAt, text = doneText.slice(0, W), x0 = Math.max(0, Math.floor((W - text.length) / 2));
      [...text].forEach((c, i) => {
        const age = t - i * 70;
        if (age < 0) return;
        put(g, 4, x0 + i, c, age < 700 ? "hot" : "fg");
        for (let e = 0; e < 2 && c !== " "; e++) {
          const a = age - hash(i, e) * 400;
          if (a > 0 && a < 900) put(g, 3 - Math.floor(a / 260), x0 + i, a < 300 ? "•" : a < 600 ? "·" : "˙", "hot");
        }
      });
      paint(el, g); return;
    }
    const lineW = (idx: number[]) => idx.reduce((a, i) => a + gw[i], 0) + (idx.length - 1) * 3;
    lines.forEach((idx, li) => {
      let x = Math.max(0, Math.floor((W - lineW(idx)) / 2));
      const y = li * lineH;
      idx.forEach((gi, k) => {
        const prevVal = String(clock.changed & (1 << gi) ? (gi === 3 ? (s + 1) % 60 : gi === 2 ? (m + 1) % 60 : gi === 1 ? (h + 1) % 24 : d + 1) : clock.prev[gi]).padStart(values[gi].length, "0");
        [...values[gi]].forEach((ch, j) => {
          const old = prevVal[j] ?? ch, rolling = !reduce && !clock.hold && clock.changed & (1 << gi) && old !== ch && clock.rollT < ROLL;
          digit(g, x + j * 6, y, +old, +ch, rolling ? Math.round(ease(clock.rollT / ROLL) * 8) : 8, "fg");
        });
        put(g, y + 4, x + Math.floor((gw[gi] - names[gi].length) / 2), names[gi], "dim");
        x += gw[gi];
        if (k < idx.length - 1) { put(g, y + 1, x + 1, "▀", "dim"); put(g, y + 2, x + 1, "▀", "dim"); x += 3; }
      });
    });
    if (zone) put(g, rows - 1, Math.max(0, Math.floor((W - zone.length) / 2)), zone.slice(0, W), "dim");
    paint(el, g);
    if (said.current) said.current.textContent = `${d} ${labels.d}, ${h} ${labels.h}, ${m} ${labels.m} and ${s} ${labels.s} left${zone ? `, ${zone}` : ""}.`;
  });

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(26, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // Reads the clock only here, after mount (the server render shows dashes). Ticks while on screen; the roll stops on hover or focus.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const read = () => { const now = Date.now(); clock.set(now, parts(end - now)); if (valid && end - now <= 0) clock.finish(now); };
    if (ssr.current) ssr.current.style.display = "none";
    read(); draw(reduce);
    if (paused) return;
    let raf = 0, last = 0, seen = true;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      clock.roll(last ? (now - last) * speed : 0);
      last = now;
      read(); draw(reduce);
      // Once the done text has burned in, nothing changes again: stop.
      if (clock.doneAt >= 0 && clock.now - clock.doneAt > doneText.length * 70 + 1500) cancelAnimationFrame(raf);
    };
    const go = () => { cancelAnimationFrame(raf); raf = 0; last = 0; if (seen && !document.hidden) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); });
    const on = () => clock.holding(true), off = () => clock.holding(el.matches(":hover") || el.contains(document.activeElement));
    io.observe(el);
    document.addEventListener("visibilitychange", go);
    el.addEventListener("pointerenter", on); el.addEventListener("pointerleave", off); el.addEventListener("focusin", on); el.addEventListener("focusout", off);
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", go); el.removeEventListener("pointerenter", on); el.removeEventListener("pointerleave", off); el.removeEventListener("focusin", on); el.removeEventListener("focusout", off); };
  }, [clock, end, valid, paused, fps, speed, W, doneText, showZone]);

  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  return (
    <div ref={box} className={className} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div role="timer" aria-label={title}><span ref={said} style={HIDDEN}>{valid ? "" : "No date set."}</span></div>
      <span ref={ssr} aria-hidden="true" style={{ ...PRE, display: "block" }}>{"-- : -- : -- : --"}</span>
      <pre ref={pre} aria-hidden="true" style={PRE} />
    </div>
  );
}
