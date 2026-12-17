"use client";
// AsciiUI · Funnel · https://asciiui.site/components/funnel
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";

export type FunnelStage = { label: string; count: number | null };

export type FunnelProps = {
  /** The stages in order, first to last, each with how many got that far. */
  stages?: FunnelStage[];
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** What the funnel measures, for screen readers and the hidden table. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-4 marks the biggest drop. */
  palette?: string[];
  /** Time between one bar starting to fill and the next, in ms. */
  stagger?: number;
  /** Frames per second at most while the bars fill. */
  fps?: number;
  /** Playback speed of the fill. */
  speed?: number;
  /** Show the full funnel at once. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim" | "poor";
type Grid = { ch: string[]; tn: Tone[] }[];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const ROW: Partial<CSSStyleDeclaration> = { display: "inline-block", height: "1em", overflow: "clip", verticalAlign: "top" };
// Dim is your --ascii-dim, or the text at 45% opacity; opacity fades a run as one, so box lines that overlap at
// their joins don't bead (a colour given in --ascii-dim makes the opacity invalid, so it falls back to 1).
const CSS: Record<Tone, string> = { fg: "", dim: "color:var(--ascii-dim,currentColor);opacity:var(--ascii-dim,0.45)", poor: "color:var(--ascii-4,#CF222E)" };
const GROW = 520;

const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const easeOut = (p: number) => 1 - (1 - p) ** 3;
const num = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 0 });
const pc = (v: number) => (v < 0.1 && v > 0 ? v.toFixed(1) : v.toFixed(0));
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
/** A bar of `cells` whole characters centred in `track`, placed to the half character with ▌ and ▐ so it sits dead centre. */
function centred(track: number, cells: number) {
  const m = track - cells; // left margin in half characters
  return Array.from({ length: track }, (_, c) => {
    const l = 2 * c >= m && 2 * c < m + cells * 2, r = 2 * c + 1 >= m && 2 * c + 1 < m + cells * 2;
    return l && r ? "█" : l ? "▌" : r ? "▐" : " ";
  }).join("");
}
function createClock() {
  const c = { t: 0, done: false, set(t: number, end: number) { c.t = t; c.done = t >= end; } };
  return c;
}

/** Conversion stages as centred bars that narrow by count, with the drop between each pair and the biggest one marked. */
export default function Funnel({ stages = [], width = "auto", title = "Conversion funnel", palette, stagger = 120, fps = 20, speed = 1, paused = false, color, className }: FunnelProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null);
  const [autoCols, setAutoCols] = useState(72);
  const [clock] = useState(createClock);
  const W = width === "auto" ? autoCols : Math.max(32, Math.round(width));
  const n = stages.length, H = n ? n * 2 - 1 : 1, end = (n - 1) * stagger + GROW;
  const counts = stages.map((s) => (ok(s.count) ? Math.max(0, s.count) : null));
  const top = Math.max(0, ...counts.filter(ok));
  const drops = stages.slice(1).map((_, i) => { const a = counts[i], b = counts[i + 1]; return ok(a) && ok(b) && a > 0 ? 1 - b / a : null; });
  const worst = drops.reduce<number>((w, d, i) => (ok(d) && d > 0 && (w < 0 || d > (drops[w] as number)) ? i : w), -1);

  const draw = useEffectEvent(() => {
    const el = pre.current;
    if (!el) return;
    const g = blank(W, H);
    if (!n) { put(g, 0, 0, "┆ no data", "dim"); paint(el, g); return; }
    // Columns: label, the centred track, the count and (when wide) its share of the first stage, numbers right-aligned.
    const wide = W >= 56, first = counts[0];
    const cnt = counts.map((c) => (ok(c) ? num(c) : "–")), share = counts.map((c, i) => (wide && i > 0 && ok(c) && ok(first) && first > 0 ? pc((c / first) * 100) + "%" : ""));
    const C = Math.max(...cnt.map((s) => s.length)), S = Math.max(0, ...share.map((s) => s.length));
    const L = Math.min(Math.max(...stages.map((s) => s.label.length)), Math.max(6, Math.floor(W * 0.24)));
    const T = Math.max(8, W - L - C - (S ? S + 2 : 0) - 2), o = L + 1;
    stages.forEach((s, i) => {
      const y = i * 2, c = counts[i];
      put(g, y, 0, s.label.length > L ? s.label.slice(0, L - 1) + "…" : s.label, "fg");
      const p = easeOut(Math.max(0, Math.min(1, (clock.t - i * stagger) / GROW)));
      if (ok(c) && top > 0) {
        const cells = c > 0 ? Math.max(1, Math.round((c / top) * T * p)) : 0;
        put(g, y, o, cells ? centred(T, cells) : " ".repeat(Math.floor(T / 2)) + "·", cells ? "fg" : "dim");
      }
      put(g, y, o + T + 1 + C - cnt[i].length, cnt[i], ok(c) ? "fg" : "dim");
      if (S) put(g, y, W - share[i].length, share[i], "dim");
      // The drop to the next stage, centred under this bar once the next one starts to fill.
      const d = drops[i];
      if (i < n - 1 && ok(d) && clock.t >= (i + 1) * stagger) {
        const text = d >= 0 ? `↓ ${pc(d * 100)}% drop` : `↑ ${pc(-d * 100)}% more`;
        put(g, y + 1, o + Math.floor((T - text.length) / 2), text, i === worst ? "poor" : "dim");
      }
    });
    paint(el, g);
  });

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(32, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // The bars fill once, top to bottom, the first time the funnel comes into view.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (paused || clock.done || matchMedia("(prefers-reduced-motion: reduce)").matches) { clock.set(end, end); draw(); return; }
    draw();
    let raf = 0, t = 0, last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      t += last ? Math.min(now - last, 100) * speed : 0;
      last = now;
      clock.set(Math.min(t, end), end);
      draw();
      if (clock.done) cancelAnimationFrame(raf);
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !raf) { raf = requestAnimationFrame(tick); io.disconnect(); } });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [clock, paused, end, fps, speed]);

  useEffect(() => draw(), [stages, W]);

  const first = counts[0], last = counts[n - 1];
  const summary = !n ? `${title}: no data`
    : `${title}: ${stages[0].label} ${ok(first) ? num(first) : "no count"}${n > 1 ? `, ${stages[n - 1].label} ${ok(last) ? num(last) : "no count"}${ok(first) && ok(last) && first > 0 ? ` (${pc((last / first) * 100)}% overall)` : ""}` : ""}.${worst >= 0 ? ` Biggest drop: ${stages[worst].label} to ${stages[worst + 1].label}, ${pc((drops[worst] as number) * 100)}%.` : ""}`;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} className={className} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div role="img" aria-label={summary}>
        <pre ref={pre} aria-hidden="true" style={{ ...PRE, minHeight: `${H}em` }} />
      </div>
      <table style={HIDDEN}>
        <caption>{title}</caption>
        <thead><tr>{["Stage", "Count", "Of first stage", "Drop from previous"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{stages.map((s, i) => <tr key={i}><th scope="row">{s.label}</th><td>{ok(counts[i]) ? num(counts[i] as number) : "No count"}</td><td>{ok(counts[i]) && ok(first) && first > 0 ? `${pc(((counts[i] as number) / first) * 100)}%` : "–"}</td><td>{i && ok(drops[i - 1]) ? `${pc((drops[i - 1] as number) * 100)}%` : "–"}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
