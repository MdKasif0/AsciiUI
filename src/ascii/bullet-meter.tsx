"use client";
// AsciiUI · Bullet meter · https://asciiui.site/components/bullet-meter
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";

export type BulletItem = { label: string; value: number | null; target?: number; ranges?: [poor: number, ok: number, good: number]; unit?: string };

export type BulletMeterProps = {
  /** One meter per item. ranges are the upper ends of the poor, ok and good bands, in the value's unit. */
  items?: BulletItem[];
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** Digits after the point. Default: as many as your values have (up to 2). */
  decimals?: number;
  /** What the meters show, for screen readers and the hidden table. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-2 marks a value on target, --ascii-4 one in the poor band. */
  palette?: string[];
  /** How long the bars take to fill on first view, in ms. */
  duration?: number;
  /** Frames per second at most while the bars fill. */
  fps?: number;
  /** Playback speed of the fill. */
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
const EIGHTHS = " ▏▎▍▌▋▊▉";
const BANDS = "░▒▓";

const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const easeOut = (p: number) => 1 - (1 - p) ** 3;
/** How far the bars have filled; `seen` stays true once they are full, so they fill only once. */
function createFill() {
  const f = { p: 0, seen: false, to(p: number) { f.p = p; if (p >= 1) f.seen = true; } };
  return f;
}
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

/** KPIs against their targets: ░ ▒ ▓ bands for poor, ok and good, the value as a █ bar, the target as a tall ┃. */
export default function BulletMeter({ items = [], width = "auto", decimals, title = "Progress against target", palette, duration = 900, fps = 20, speed = 1, paused = false, color, className }: BulletMeterProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null);
  const [autoCols, setAutoCols] = useState(64);
  const [fill] = useState(createFill);
  const W = width === "auto" ? autoCols : Math.max(32, Math.round(width));
  // Each meter keeps the digits its own numbers have (up to 2), so 1,240 and 38.5 sit side by side.
  const placesOf = (it: BulletItem) => decimals ?? Math.min(2, Math.max(0, ...[it.value, it.target].filter(ok).map((v) => (String(v).split(".")[1] ?? "").length)));
  const unitOf = (it: BulletItem) => (!it.unit ? "" : it.unit === "%" ? "%" : " " + it.unit);
  const fmt = (v: number, it: BulletItem) => v.toLocaleString("en-US", { minimumFractionDigits: placesOf(it), maximumFractionDigits: placesOf(it) });
  // Each meter is three rows of bands with the bar in the middle one, the target ┃ through all three.
  const H = items.length ? items.length * 4 - 1 : 1;
  const pct = (it: BulletItem) => (ok(it.value) && ok(it.target) && it.target !== 0 ? Math.round((it.value / it.target) * 100) : null);

  const draw = useEffectEvent(() => {
    const el = pre.current;
    if (!el) return;
    const g = blank(W, H);
    if (!items.length) { put(g, 0, 0, "┆ no data", "dim"); paint(el, g); return; }
    // Columns: label, track, then the value and the share of target, both right-aligned.
    const vals = items.map((it) => (ok(it.value) ? `${fmt(it.value, it)}${unitOf(it)}` : "–"));
    const wide = W >= 56, shares = items.map((it) => { const p = pct(it); return p === null ? "" : `${p}%${wide ? " of target" : ""}`; });
    const V = Math.max(...vals.map((v) => v.length)), S = Math.max(0, ...shares.map((s) => s.length));
    const L = Math.min(Math.max(...items.map((it) => it.label.length)), Math.max(6, Math.floor(W * 0.22)));
    const T = Math.max(8, W - L - V - S - (S ? 4 : 2));
    items.forEach((it, i) => {
      const y = i * 4 + 1, o = L + 1;
      const top = Math.max(...[it.value, it.target, ...(it.ranges ?? [])].filter(ok), 0) || 1;
      const x = (v: number) => Math.max(0, Math.min(T, (v / top) * T));
      put(g, y, 0, it.label.length > L ? it.label.slice(0, L - 1) + "…" : it.label, "fg");
      // Bands fill the track up to the good range's end; with no ranges there are no bands, rather than a false "poor".
      for (let c = 0; c < T; c++) {
        const mid = ((c + 0.5) / T) * top, r = it.ranges;
        const band = !r ? -1 : mid <= r[0] ? 0 : mid <= r[1] ? 1 : mid <= r[2] ? 2 : -1;
        if (band >= 0) for (const dy of [-1, 0, 1]) put(g, y + dy, o + c, BANDS[band], "dim");
      }
      if (ok(it.value) && it.value > 0) {
        const e = Math.round(x(it.value * fill.p) * 8), bar = "█".repeat(e >> 3) + (e & 7 ? EIGHTHS[e & 7] : "");
        put(g, y, o, bar, "fg");
      }
      if (ok(it.target)) {
        const tx = o + Math.min(T - 1, Math.round(x(it.target)));
        for (const dy of [-1, 0, 1]) put(g, y + dy, tx, "┃", "fg");
      }
      const p = pct(it), poor = ok(it.value) && it.ranges && it.value < it.ranges[0];
      put(g, y, W - S - (S ? 2 : 0) - vals[i].length, vals[i], "fg");
      if (S) put(g, y, W - shares[i].length, shares[i], p !== null && p >= 100 ? "good" : poor ? "poor" : "dim");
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

  // The bars fill once, the first time the meters come into view: ease-out over `duration`.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (paused || fill.seen || matchMedia("(prefers-reduced-motion: reduce)").matches) { fill.to(1); draw(); return; }
    draw();
    let raf = 0, t = 0, last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      t += last ? Math.min(now - last, 100) * speed : 0;
      last = now;
      fill.to(easeOut(Math.min(1, t / duration)));
      draw();
      if (fill.seen) cancelAnimationFrame(raf);
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !raf) { raf = requestAnimationFrame(tick); io.disconnect(); } });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [fill, paused, duration, fps, speed]);

  useEffect(() => draw(), [items, W, decimals]);

  const scored = items.filter((it) => pct(it) !== null);
  const met = scored.filter((it) => pct(it)! >= 100), worst = [...scored].sort((a, b) => pct(a)! - pct(b)!)[0];
  const summary = !items.length ? `${title}: no data`
    : !scored.length ? `${title}: ${items.map((it) => `${it.label} ${ok(it.value) ? fmt(it.value, it) : "no value"}`).join(", ")}.`
    : `${title}: ${met.length} of ${scored.length} on or above target${worst && pct(worst)! < 100 ? `; ${worst.label} furthest behind at ${pct(worst)}%` : ""}.`;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} className={className} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div role="img" aria-label={summary}>
        <pre ref={pre} aria-hidden="true" style={{ ...PRE, minHeight: `${H}em` }} />
      </div>
      <table style={HIDDEN}>
        <caption>{title}</caption>
        <thead><tr>{["Item", "Value", "Target", "Of target", "Poor up to", "OK up to", "Good up to"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{items.map((it, i) => <tr key={i}><th scope="row">{it.label}</th><td>{ok(it.value) ? `${fmt(it.value, it)}${unitOf(it)}` : "No value"}</td><td>{ok(it.target) ? fmt(it.target, it) : "–"}</td><td>{pct(it) === null ? "–" : `${pct(it)}%`}</td>{[0, 1, 2].map((k) => <td key={k}>{it.ranges ? fmt(it.ranges[k], it) : "–"}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
