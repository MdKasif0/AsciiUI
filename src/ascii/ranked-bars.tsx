"use client";
// AsciiUI · Ranked bars · https://asciiui.site/components/ranked-bars
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";

export type RankedSeries = { label: string; values: (number | null)[] };

export type RankedBarsProps = {
  /** One entry per item, with one value per period (null when it has none). */
  data?: RankedSeries[];
  /** Names of the periods, in order: ["2019", "2020"]. */
  periods?: string[];
  /** Written after each value as given: "%", " users". */
  unit?: string;
  /** How many ranks to show. */
  top?: number;
  /** Time each period stays on screen, in ms; bars move during the first 70% of it. */
  periodMs?: number;
  /** Start again after holding the last period for 3 seconds. */
  loop?: boolean;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** Digits after the point. Default: as many as your numbers have (up to 2). */
  decimals?: number;
  /** What the chart shows, for screen readers and the hidden table. */
  title?: string;
  /** Frames per second at most. */
  fps?: number;
  /** Playback speed: 2 is twice as fast. */
  speed?: number;
  /** Stop on the current frame. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim" | "big";
type Grid = { ch: string[]; tn: Tone[] }[];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const CSS: Record<Tone, string> = { fg: "", dim: "color:var(--ascii-dim,color-mix(in srgb,currentColor 45%,transparent))", big: "" };
const EIGHTHS = " ▏▎▍▌▋▊▉";
const HOLD = 3000;
/** A 3 × 5 pixel font for the period, each pixel two cells wide. */
const BIG: Record<string, string> = {
  "0": "111101101101111", "1": "010110010010111", "2": "111001111100111", "3": "111001011001111", "4": "101101111001001",
  "5": "111100111001111", "6": "111100111101111", "7": "111001010010010", "8": "111101111101111", "9": "111101111001111",
  "-": "000000111000000", ".": "000000000000010", "/": "001001010100100", ":": "000010000010000", " ": "000000000000000",
};

const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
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
/** Writes the grid into the <pre>: one span per row, one per run of a tone. Only changed text is touched. */
function paint(pre: HTMLElement, g: Grid) {
  while (pre.childElementCount > g.length) pre.lastElementChild!.remove();
  g.forEach((r, y) => {
    const runs: [string, Tone][] = [];
    r.ch.forEach((c, x) => (runs.length && runs[runs.length - 1][1] === r.tn[x] ? (runs[runs.length - 1][0] += c) : runs.push([c, r.tn[x]])));
    if (y < g.length - 1) runs[runs.length - 1][0] += "\n";
    const row = (pre.children[y] as HTMLElement) ?? pre.appendChild(document.createElement("span"));
    while (row.childElementCount > runs.length) row.lastElementChild!.remove();
    runs.forEach(([text, tone], i) => {
      const s = (row.children[i] as HTMLElement) ?? row.appendChild(document.createElement("span"));
      if (s.textContent !== text) s.textContent = text;
      if (s.dataset.t !== tone) { s.dataset.t = tone; s.style.cssText = CSS[tone]; }
    });
  });
}

/** Ranks in one period: highest first, ties in data order, missing values last. */
function ranks(data: RankedSeries[], p: number) {
  const order = data.map((_, i) => i).sort((a, b) => (data[b].values[p] ?? -Infinity) - (data[a].values[p] ?? -Infinity) || a - b);
  const out: number[] = [];
  order.forEach((item, r) => (out[item] = r));
  return out;
}

/** A bar chart race: each period the bars ease to their new values and rows that change rank slide past each other. */
export default function RankedBars({ data = [], periods = [], unit = "", top = 10, periodMs = 1600, loop = true, width = "auto", decimals, title = "Ranking over time", fps = 20, speed = 1, paused = false, color, className }: RankedBarsProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null), layer = useRef<HTMLPreElement>(null);
  const clock = useRef(0), hold = useRef(false);
  const [autoCols, setAutoCols] = useState(60);
  const W = width === "auto" ? autoCols : Math.max(30, Math.round(width));
  const P = Math.max(periods.length, ...data.map((d) => d.values.length), 0);
  const N = Math.min(Math.max(1, Math.round(top)), data.length);
  const places = decimals ?? Math.min(2, Math.max(0, ...data.flatMap((d) => d.values.filter(ok).map((v) => (String(v).split(".")[1] ?? "").length))));
  const fmt = (v: number | null | undefined) => (ok(v) ? v.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places }) + unit : "–");
  const label = (p: number) => periods[p] ?? String(p + 1);
  const big = W >= 56 && N >= 5 && P > 0 && [...label(P - 1)].every((c) => c in BIG) && periods.every((s) => [...s].every((c) => c in BIG));
  const rows = N + (big ? 0 : 1);

  /** The frame at time t (ms): period k shown, easing from k - 1 to k over the first 70% of the period. */
  const frame = useEffectEvent((t: number) => {
    const g = blank(W, rows);
    if (!N || !P) { put(g, 0, 0, "┆ no data", "dim"); return g; }
    const k = Math.min(P - 1, Math.floor(t / periodMs)), from = Math.max(0, k - 1);
    const p = k === 0 ? 1 : ease(Math.min(1, (t - k * periodMs) / (periodMs * 0.7)));
    const rA = ranks(data, from), rB = ranks(data, k);
    const val = (d: RankedSeries, q: number) => (ok(d.values[q]) ? (d.values[q] as number) : 0);
    const items = data.map((d, i) => ({ d, i, y: rA[i] + (rB[i] - rA[i]) * p, v: val(d, from) + (val(d, k) - val(d, from)) * p, down: p < 1 && rB[i] > rA[i] }));
    const peak = (q: number) => Math.max(0, ...data.map((d) => val(d, q)));
    const max = peak(from) + (peak(k) - peak(from)) * p;
    const RW = String(N).length, V = Math.max(...data.flatMap((d) => d.values.map((v) => fmt(v).length)));
    const L = Math.min(Math.max(...data.map((d) => d.label.length)), Math.max(6, Math.floor(W * 0.24)));
    const B = Math.max(4, W - RW - L - 3 - V);
    // Rows go in order of where each item is now, so a climber takes each line it passes one at a time.
    items.sort((a, b) => a.y - b.y || rB[a.i] - rB[b.i]).slice(0, N).forEach((it, y) => {
      const tone: Tone = it.down ? "dim" : "fg";
      const name = it.d.label.length > L ? it.d.label.slice(0, L - 1) + "…" : it.d.label;
      const e = max > 0 ? Math.round((Math.max(0, it.v) / max) * B * 8) : 0;
      // A row sliding down is shaded ▒ while it moves: solid enough to stay a bar, light enough to step back.
      const bar = it.down ? "▒".repeat(Math.round(e / 8)) : "█".repeat(e >> 3) + (e & 7 ? EIGHTHS[e & 7] : "");
      const shown = ok(it.d.values[k]) || ok(it.d.values[from]) ? fmt(p < 1 ? it.v : it.d.values[k]) : "–";
      put(g, y, 0, String(y + 1).padStart(RW), "dim");
      put(g, y, RW + 1, name.padStart(L), tone);
      put(g, y, RW + L + 2, bar, "fg");
      put(g, y, RW + L + 2 + bar.length + 1, shown, tone);
    });
    const name = label(k);
    if (big) {
      const x0 = W - (name.length * 7 - 1);
      [...name].forEach((c, n) => [...BIG[c]].forEach((bit, b) => bit === "1" && put(g, N - 5 + Math.floor(b / 3), x0 + n * 7 + (b % 3) * 2, "██", "big", true)));
    } else put(g, N, W - name.length, name, "dim");
    return g;
  });

  const end = (P - 1) * periodMs + periodMs + HOLD;
  const draw = useEffectEvent((dt: number) => {
    if (!pre.current) return false;
    if (!hold.current) clock.current += dt;
    if (clock.current >= end) clock.current = loop ? 0 : end;
    // The big period goes on its own layer, faded as a whole: translucent blocks on adjacent rows would stripe.
    const g = frame(clock.current), back = g.map((r) => ({ ch: r.ch.map((c, x) => (r.tn[x] === "big" ? c : " ")), tn: r.tn.map((): Tone => "fg") }));
    g.forEach((r) => r.ch.forEach((_, x) => r.tn[x] === "big" && ((r.ch[x] = " "), (r.tn[x] = "fg"))));
    paint(pre.current, g);
    if (layer.current) paint(layer.current, back);
    return loop || clock.current < end;
  });

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(30, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { clock.current = (P - 1) * periodMs + periodMs; draw(0); return; }
    draw(0);
    if (paused) return;
    let raf = 0, last = 0, seen = false;
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      if (!draw(dt * speed)) stop();
    };
    const go = () => { if (!raf && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); else stop(); });
    const vis = () => (document.hidden ? stop() : go());
    io.observe(el);
    document.addEventListener("visibilitychange", vis);
    return () => { stop(); io.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, [paused, fps, speed, W, data, periods, P, periodMs]);

  const last = P - 1, order = P ? data.map((_, i) => i).sort((a, b) => ranks(data, last)[a] - ranks(data, last)[b]) : [];
  const lead = order.filter((i) => ok(data[i].values[last])).slice(0, 3).map((i) => `${data[i].label} (${fmt(data[i].values[last])})`);
  const summary = !lead.length ? `${title}: no data` : `${title}: in ${label(last)}, ${lead[0]} leads${lead.length > 1 ? `, then ${lead.slice(1).join(" and ")}` : ""}.`;

  return (
    <div
      ref={box}
      className={className}
      tabIndex={0}
      onPointerEnter={() => (hold.current = true)}
      onPointerLeave={() => (hold.current = false)}
      onFocus={() => (hold.current = true)}
      onBlur={() => (hold.current = false)}
      style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)" }}
    >
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div role="img" aria-label={summary} style={{ position: "relative" }}>
        <pre ref={layer} aria-hidden="true" style={{ ...PRE, position: "absolute", inset: 0, color: "var(--ascii-dim, currentColor)", opacity: 0.45 }} />
        <pre ref={pre} aria-hidden="true" style={{ ...PRE, position: "relative", height: `${rows}em` }} />
      </div>
      <table style={HIDDEN}>
        <caption>{title}</caption>
        <thead><tr><th scope="col">Item</th>{Array.from({ length: P }, (_, p) => <th key={p} scope="col">{label(p)}</th>)}</tr></thead>
        <tbody>{data.map((d, i) => <tr key={i}><th scope="row">{d.label}</th>{Array.from({ length: P }, (_, p) => <td key={p}>{fmt(d.values[p])}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
