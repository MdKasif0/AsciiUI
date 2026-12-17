"use client";
// AsciiUI · Stat strip · https://asciiui.site/components/stat-strip
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";

export type StatMetric = { label: string; value: number | null; unit?: string; delta?: number | null; series?: (number | null)[]; lowerIsBetter?: boolean };

export type StatStripProps = {
  /** One tile per metric. delta is the change in percent; lowerIsBetter turns its colours round (churn, latency). */
  metrics?: StatMetric[];
  /** "compact" shows 12.4k and 3.1M; "full" shows 12,400. */
  format?: "compact" | "full";
  /** Width in characters, or "auto" to fill the container. Tiles wrap to two columns, then one. */
  width?: number | "auto";
  /** What the numbers are, for screen readers and the hidden table. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-2 is a change for the better, --ascii-4 one for the worse. */
  palette?: string[];
  /** How long the values take to count up on first view, in ms. */
  duration?: number;
  /** Frames per second at most while counting up. */
  fps?: number;
  /** Playback speed of the count. */
  speed?: number;
  /** Show the final values at once. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim" | "good" | "poor";
type Grid = { ch: string[]; tn: Tone[] }[];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const ROW: Partial<CSSStyleDeclaration> = { display: "inline-block", height: "1em", overflow: "clip", verticalAlign: "top" };
// Dim is your --ascii-dim, or the text at 45% opacity; opacity fades a run as one, so box lines that overlap at
// their joins don't bead (a colour given in --ascii-dim makes the opacity invalid, so it falls back to 1).
const CSS: Record<Tone, string> = { fg: "", dim: "color:var(--ascii-dim,currentColor);opacity:var(--ascii-dim,0.45)", good: "color:var(--ascii-2,#2DA44E)", poor: "color:var(--ascii-4,#CF222E)" };
const SPARK = "▁▂▃▄▅▆▇█";
const TILE_H = 8;
// A 5-pixel-tall font, two pixel rows to a character (▀ ▄ █), so a value stands three rows high.
const BIG: Record<string, string[]> = {
  "0": ["111", "101", "101", "101", "111"], "1": ["110", "010", "010", "010", "111"], "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "011", "001", "111"], "4": ["101", "101", "111", "001", "001"], "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"], "7": ["111", "001", "010", "010", "010"], "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"], ".": ["0", "0", "0", "0", "1"], ",": ["0", "0", "0", "1", "1"], "-": ["000", "000", "111", "000", "000"],
  k: ["100", "101", "110", "101", "101"], M: ["10001", "11011", "10101", "10001", "10001"], B: ["110", "101", "110", "101", "110"], T: ["111", "010", "010", "010", "010"],
};

const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const easeOut = (p: number) => 1 - (1 - p) ** 3;
const blank = (w: number, h: number): Grid => Array.from({ length: h }, () => ({ ch: Array(w).fill(" "), tn: Array(w).fill("fg") }));
function put(g: Grid, y: number, x: number, text: string, tone: Tone) {
  const r = g[y];
  if (r) [...text].forEach((c, i) => { if (x + i >= 0 && x + i < r.ch.length) { r.ch[x + i] = c; r.tn[x + i] = tone; } });
}
/** Writes the grid into the <pre>: a clipped inline-block per row (block glyphs reach past their row, so bars would cut
 *  into the rows around them), a span per run of a tone, a newline between rows. Only changed text is touched. */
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
/** The value as three rows of block characters, or null when a character has no glyph. */
function big(text: string): string[] | null {
  if (![...text].every((c) => c in BIG)) return null;
  return [0, 1, 2].map((r) => [...text].map((c) => [...BIG[c][0]].map((_, x) => {
    const top = BIG[c][r * 2]?.[x] === "1", bot = BIG[c][r * 2 + 1]?.[x] === "1";
    return top && bot ? "█" : top ? "▀" : bot ? "▄" : " ";
  }).join("")).join(" "));
}
/** Formats every step of the count with the final value's scale and digits, so the width never jumps. */
function formatter(final: number, format: "compact" | "full") {
  const abs = Math.abs(final), d = Math.min(2, (String(final).split(".")[1] ?? "").length);
  const [div, suf] = format === "full" ? [1, ""] : abs >= 1e12 ? [1e12, "T"] : abs >= 1e9 ? [1e9, "B"] : abs >= 1e6 ? [1e6, "M"] : abs >= 1e4 ? [1e3, "k"] : [1, ""];
  const places = div === 1 ? d : abs / div >= 100 ? 0 : 1;
  return (v: number) => (v / div).toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places, useGrouping: format === "full" }) + suf;
}
function createCount() {
  const c = { p: 0, seen: false, to(p: number) { c.p = p; if (p >= 1) c.seen = true; } };
  return c;
}

/** A row of KPI tiles: each value three rows tall, its change as ▲ or ▼ in its sign's colour, and a sparkline of its history. */
export default function StatStrip({ metrics = [], format = "compact", width = "auto", title = "Key numbers", palette, duration = 900, fps = 20, speed = 1, paused = false, color, className }: StatStripProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null);
  const [autoCols, setAutoCols] = useState(72);
  const [count] = useState(createCount);
  const W = width === "auto" ? autoCols : Math.max(24, Math.round(width));
  const n = metrics.length;
  // One row of tiles if they all fit at 24 columns, else two columns, else one.
  const perRow = !n ? 1 : n * 24 + n - 1 <= W ? n : W >= 49 ? Math.min(2, n) : 1;
  const tileW = Math.floor((W - (perRow - 1)) / perRow), rowsOfTiles = Math.ceil(n / perRow);
  const H = n ? rowsOfTiles * TILE_H : 1;

  const draw = useEffectEvent(() => {
    const el = pre.current;
    if (!el) return;
    const g = blank(W, H);
    if (!n) { put(g, 0, 0, "┆ no data", "dim"); paint(el, g); return; }
    metrics.forEach((m, i) => {
      const x = (i % perRow) * (tileW + 1), y = Math.floor(i / perRow) * TILE_H, inner = tileW - 4;
      put(g, y, x, "┌" + "─".repeat(tileW - 2) + "┐", "dim");
      for (let r = 1; r < TILE_H - 1; r++) { put(g, y + r, x, "│", "dim"); put(g, y + r, x + tileW - 1, "│", "dim"); }
      put(g, y + TILE_H - 1, x, "└" + "─".repeat(tileW - 2) + "┘", "dim");
      put(g, y + 1, x + 2, m.label.length > inner ? m.label.slice(0, inner - 1) + "…" : m.label, "dim");
      // The value: three rows high when it fits with its unit, else one row of plain text.
      if (ok(m.value)) {
        const text = formatter(m.value, format)(m.value * count.p), unit = m.unit ? " " + m.unit : "";
        const art = big(text);
        if (art && art[0].length + unit.length <= inner) {
          art.forEach((line, r) => put(g, y + 2 + r, x + 2, line, "fg"));
          put(g, y + 4, x + 2 + art[0].length, unit, "dim");
        } else put(g, y + 3, x + 2, (text + unit).slice(0, inner), "fg");
      } else put(g, y + 3, x + 2, "–", "dim");
      if (ok(m.delta)) {
        const up = m.delta > 0, flat = m.delta === 0, better = up !== !!m.lowerIsBetter;
        const d = `${flat ? "▬" : up ? "▲" : "▼"} ${Math.abs(m.delta).toFixed(Math.abs(m.delta) < 10 ? 1 : 0)}%`;
        put(g, y + 5, x + 2, d, flat ? "dim" : better ? "good" : "poor");
      }
      const s = (m.series ?? []).slice(-inner), vals = s.filter(ok);
      if (vals.length > 1) {
        const lo = Math.min(...vals), hi = Math.max(...vals);
        s.forEach((v, k) => ok(v) && put(g, y + 6, x + 2 + k, SPARK[hi === lo ? 3 : Math.round(((v - lo) / (hi - lo)) * 7)], k === s.length - 1 ? "fg" : "dim"));
      }
    });
    paint(el, g);
  });

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(24, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // The values count up once, the first time the strip comes into view.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (paused || count.seen || matchMedia("(prefers-reduced-motion: reduce)").matches) { count.to(1); draw(); return; }
    draw();
    let raf = 0, t = 0, last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      t += last ? Math.min(now - last, 100) * speed : 0;
      last = now;
      count.to(easeOut(Math.min(1, t / duration)));
      draw();
      if (count.seen) cancelAnimationFrame(raf);
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !raf) { raf = requestAnimationFrame(tick); io.disconnect(); } });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [count, paused, duration, fps, speed]);

  useEffect(() => draw(), [metrics, W, format]);

  const say = (m: StatMetric) => `${m.label} ${ok(m.value) ? formatter(m.value, format)(m.value) + (m.unit ? " " + m.unit : "") : "no value"}${ok(m.delta) && m.delta !== 0 ? `, ${m.delta > 0 ? "up" : "down"} ${Math.abs(m.delta)}%` : ""}`;
  const summary = n ? `${title}: ${metrics.map(say).join("; ")}.` : `${title}: no data`;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} className={className} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div role="img" aria-label={summary}>
        <pre ref={pre} aria-hidden="true" style={{ ...PRE, minHeight: `${H}em` }} />
      </div>
      <table style={HIDDEN}>
        <caption>{title}</caption>
        <thead><tr>{["Metric", "Value", "Change", "History"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{metrics.map((m, i) => <tr key={i}><th scope="row">{m.label}</th><td>{ok(m.value) ? `${m.value}${m.unit ? " " + m.unit : ""}` : "No value"}</td><td>{ok(m.delta) ? `${m.delta > 0 ? "+" : ""}${m.delta}%` : "–"}</td><td>{(m.series ?? []).map((v) => (ok(v) ? v : "–")).join(", ")}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
