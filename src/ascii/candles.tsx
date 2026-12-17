"use client";
// AsciiUI · Candles · https://asciiui.site/components/candles
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties } from "react";

export type Candle = { t: number | string; o: number; h: number; l: number; c: number; v?: number };

export type CandlesProps = {
  /** Price bars, oldest first. t is a label ("Mon") or a time in ms since 1970, shown in UTC. */
  ohlc?: Candle[];
  /** Shown first in the header: "ACME". */
  symbol?: string;
  /** A live price: it moves only the last candle and the price tag. */
  tick?: number;
  /** Digits after the point. Default: as many as your prices have (up to 4). */
  decimals?: number;
  /** Rows for the price chart, not counting the header, volume and time rows. */
  height?: number;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** What the chart shows, for screen readers and the hidden table. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-2 is a rise, --ascii-4 a fall. */
  palette?: string[];
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim" | "up" | "down";
type Grid = { ch: string[]; tn: Tone[] }[];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const TONE: Record<Tone, CSSProperties | undefined> = { fg: undefined, dim: { color: "var(--ascii-dim, color-mix(in srgb, currentColor 45%, transparent))" }, up: { color: "var(--ascii-2, #2DA44E)" }, down: { color: "var(--ascii-4, #CF222E)" } };
const LEVELS = " ▁▂▃▄▅▆▇";
const CLIP: CSSProperties = { display: "inline-block", height: "1em", overflow: "clip", overflowClipMargin: "0.05em", verticalAlign: "top" };

const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const blank = (w: number, h: number): Grid => Array.from({ length: h }, () => ({ ch: Array(w).fill(" "), tn: Array(w).fill("fg") }));
function put(g: Grid, y: number, x: number, text: string, tone: Tone, under = false) {
  const r = g[y];
  if (!r) return;
  [...text].forEach((c, i) => {
    const k = x + i;
    if (k < 0 || k >= r.ch.length || (under && r.ch[k] !== " ")) return;
    r.ch[k] = c;
    r.tn[k] = tone;
  });
}
/** A round step (1, 2 or 5 times a power of ten) that gives about `count` ticks over the span. */
function niceStep(span: number, count: number) {
  const raw = span / Math.max(1, count), mag = 10 ** Math.floor(Math.log10(raw)), f = raw / mag;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag;
}
function when(t: number | string, long: boolean) {
  if (typeof t === "string") return t;
  const d = new Date(t < 1e11 ? t * 1000 : t);
  return long ? d.toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" }) : d.toLocaleTimeString("en-US", { timeZone: "UTC", hour: "2-digit", minute: "2-digit", hour12: false });
}
const stampFull = (t: number | string) => (typeof t === "string" ? t : new Date(t < 1e11 ? t * 1000 : t).toISOString().slice(0, 16).replace("T", " ") + " UTC");

/** An OHLC price chart: │ wicks, █ rising and ▒ falling bodies, a price axis, the last price as a dashed line and tag. */
export default function Candles({ ohlc = [], symbol = "", tick, decimals, height = 12, width = "auto", title = "Price chart", palette, color, className }: CandlesProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null);
  const [autoCols, setAutoCols] = useState(72);
  const W = width === "auto" ? autoCols : Math.max(32, Math.round(width)), H = Math.max(4, Math.round(height));

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(32, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // A live tick replaces the last close and stretches its high or low; nothing else moves.
  const all = ohlc.filter((k) => [k.o, k.h, k.l, k.c].every(ok));
  const data = ok(tick) && all.length ? [...all.slice(0, -1), { ...all[all.length - 1], c: tick, h: Math.max(all[all.length - 1].h, tick), l: Math.min(all[all.length - 1].l, tick) }] : all;
  const places = decimals ?? Math.min(4, Math.max(0, ...data.flatMap((k) => [k.o, k.h, k.l, k.c].map((v) => (String(v).split(".")[1] ?? "").length))));
  const fmt = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places });
  const last = data[data.length - 1], prev = data[data.length - 2];
  const base = prev ? prev.c : last?.o, change = last && base ? ((last.c - base) / base) * 100 : 0;
  const dir: Tone = change >= 0 ? "up" : "down";
  const pct = `${change >= 0 ? "+" : "−"}${Math.abs(change).toFixed(2)}%`;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  const shell: CSSProperties = { position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars };

  if (!last) {
    return (
      <div ref={box} className={className} style={shell} role="img" aria-label={`${title}: no prices`}>
        <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
        <pre aria-hidden="true" style={{ ...PRE, ...TONE.dim }}>{`${symbol ? symbol + "  " : ""}┆ no prices`}</pre>
      </div>
    );
  }

  const vol = data.some((k) => ok(k.v));
  const g = blank(W, 1 + H + (vol ? 1 : 0) + 1);
  // Header: symbol, the last candle's O H L C and the change on the previous close. O, H and L go first when space is short.
  const parts: [string, Tone][] = [[symbol, "fg"], ["O ", "dim"], [fmt(last.o), "fg"], ["H ", "dim"], [fmt(last.h), "fg"], ["L ", "dim"], [fmt(last.l), "fg"], ["C ", "dim"], [fmt(last.c), "fg"], [pct, dir]];
  let keep = parts;
  const len = (p: [string, Tone][]) => p.reduce((n, [s], i) => n + s.length + (i && p[i - 1][1] === "fg" ? 2 : 0), 0);
  while (len(keep) > W && keep.length > 4) keep = [keep[0], ...keep.slice(3)];
  let hx = 0;
  keep.forEach(([s, tone], i) => { if (!s) return; if (i && keep[i - 1][1] === "fg" && keep[i - 1][0]) hx += 2; put(g, 0, hx, s, tone); hx += s.length; });

  // The price axis on the right, with round ticks; the candles fill the rest from the right, one column and a gap each.
  const step0 = niceStep(Math.max(...data.map((k) => k.h)) - Math.min(...data.map((k) => k.l)) || Math.abs(last.c) || 1, Math.max(2, Math.floor(H / 3)));
  const labelW = Math.max(fmt(Math.max(...data.map((k) => k.h)) + step0).length, fmt(last.c).length + 1);
  const PW = W - labelW - 2;
  const n = Math.min(data.length, Math.max(1, Math.floor(PW / 2)));
  const view = data.slice(-n);
  let lo = Math.min(...view.map((k) => k.l)), hi = Math.max(...view.map((k) => k.h));
  if (hi === lo) { hi += Math.abs(hi) * 0.01 || 1; lo -= Math.abs(lo) * 0.01 || 1; }
  const pad = (hi - lo) * 0.04;
  lo -= pad; hi += pad;
  const row = (p: number) => 1 + Math.max(0, Math.min(H - 1, Math.round(((hi - p) / (hi - lo)) * (H - 1))));
  const step = niceStep(hi - lo, Math.max(2, Math.floor(H / 3)));
  for (let y = 1; y <= H; y++) put(g, y, PW, "│", "dim");
  const tickPlaces = Math.min(4, Math.max(0, -Math.floor(Math.log10(step) + 1e-9)));
  let prevTick = "";
  for (let p = Math.ceil(lo / step) * step; p <= hi; p += step) {
    const text = p.toLocaleString("en-US", { minimumFractionDigits: tickPlaces, maximumFractionDigits: tickPlaces });
    if (text === prevTick || text.length > labelW) continue;
    prevTick = text;
    put(g, row(p), PW, "┤", "dim");
    put(g, row(p), PW + 2, text, "dim");
  }
  const xOf = (i: number) => PW - 2 - (n - 1 - i) * 2;
  view.forEach((k, i) => {
    const tone: Tone = k.c >= k.o ? "up" : "down", top = row(Math.max(k.o, k.c)), bottom = row(Math.min(k.o, k.c));
    for (let y = row(k.h); y <= row(k.l); y++) put(g, y, xOf(i), y >= top && y <= bottom ? (tone === "up" ? "█" : "▒") : "│", tone);
  });
  // The last price: a dashed line through the empty cells and a tag on the axis in the direction's colour.
  const ly = row(last.c);
  for (let x = 0; x < PW; x++) put(g, ly, x, "╌", "dim", true);
  put(g, ly, PW, " ".repeat(labelW + 2), "fg");
  put(g, ly, PW, `◀${fmt(last.c)}`.padEnd(labelW + 2), dir);
  if (vol) {
    const vmax = Math.max(...view.map((k) => k.v ?? 0));
    view.forEach((k, i) => ok(k.v) && vmax > 0 && put(g, H + 1, xOf(i), LEVELS[Math.max(1, Math.round((k.v / vmax) * 7))], k.c >= k.o ? "up" : "down"));
  }
  // Time: the first and last visible candle, and the middle one when it fits.
  const numeric = view.every((k) => typeof k.t === "number");
  const span = numeric ? Math.abs((view[n - 1].t as number) - (view[0].t as number)) * ((view[0].t as number) < 1e11 ? 1000 : 1) : 0;
  const stamp = (i: number) => when(view[i].t, span >= 2 * 86_400_000), ty = g.length - 1;
  const a = stamp(0), b = stamp(n - 1), m = stamp(n >> 1);
  put(g, ty, Math.max(0, xOf(0)), a, "dim");
  if (n > 1) put(g, ty, Math.max(0, xOf(n - 1) + 1 - b.length), b, "dim", true);
  const mx = xOf(n >> 1) - (m.length >> 1);
  if (n > 2 && mx > xOf(0) + a.length + 1 && mx + m.length < xOf(n - 1) - b.length) put(g, ty, mx, m, "dim");

  const range = `${fmt(Math.min(...view.map((k) => k.l)))} to ${fmt(Math.max(...view.map((k) => k.h)))}`;
  const summary = `${title}${symbol ? ` for ${symbol}` : ""}: last ${fmt(last.c)}, ${change >= 0 ? "up" : "down"} ${Math.abs(change).toFixed(2)}% on the previous close; range ${range} over ${n} candle${n === 1 ? "" : "s"}.`;

  return (
    <div ref={box} className={className} style={shell}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <pre role="img" aria-label={summary} style={PRE}>
        <span aria-hidden="true">
          {g.map((r, y) => {
            const runs: [string, Tone][] = [];
            r.ch.forEach((c, x) => (runs.length && runs[runs.length - 1][1] === r.tn[x] ? (runs[runs.length - 1][0] += c) : runs.push([c, r.tn[x]])));
            // Chart rows are clipped to their cell: shaded bodies and the axis would otherwise overlap the next row.
            const clip = y > 0 && y < g.length - 1;
            return <span key={y}><span style={clip ? CLIP : undefined}>{runs.map(([s, tone], i) => <span key={i} style={TONE[tone]}>{s}</span>)}</span>{y < g.length - 1 ? "\n" : null}</span>;
          })}
        </span>
      </pre>
      <table style={HIDDEN}>
        <caption>{title}{symbol ? ` (${symbol})` : ""}</caption>
        <thead><tr>{["Time", "Open", "High", "Low", "Close", ...(vol ? ["Volume"] : [])].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{data.map((k, i) => <tr key={i}><th scope="row">{stampFull(k.t)}</th>{[k.o, k.h, k.l, k.c].map((v, j) => <td key={j}>{fmt(v)}</td>)}{vol && <td>{ok(k.v) ? k.v.toLocaleString("en-US") : "–"}</td>}</tr>)}</tbody>
      </table>
    </div>
  );
}
