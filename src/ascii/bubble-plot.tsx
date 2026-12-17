"use client";
// AsciiUI · Bubble plot · https://asciiui.site/components/bubble-plot
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";

export type BubblePoint = { x: number | null; y: number | null; size?: number; group: string; label?: string };

export type BubblePlotProps = {
  /** The points to plot. size sets the bubble (by area); group sets its colour. */
  points?: BubblePoint[];
  /** Optional named sets of the same points to move between; points match by label, else by order. */
  frames?: { name: string; points: BubblePoint[] }[];
  /** Name of the horizontal axis. */
  xLabel?: string;
  /** Name of the vertical axis. */
  yLabel?: string;
  /** Use a log scale on x (ticks at 1, 10, 100, 1k…). Points at zero or below are left out. */
  xLog?: boolean;
  /** Use a log scale on y. */
  yLog?: boolean;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** Height of the plot area in rows. */
  height?: number;
  /** What the plot shows, for screen readers and the hidden table. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4, one per group (a fifth group reuses the first). */
  palette?: string[];
  /** How long each frame holds before moving to the next, in ms. */
  hold?: number;
  /** Frames per second at most while points move. */
  fps?: number;
  /** Playback speed of the frames. */
  speed?: number;
  /** Stop on the current frame. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim" | "g0" | "g1" | "g2" | "g3";
type Grid = { ch: string[]; tn: Tone[] }[];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const GROUP = ["var(--ascii-1,#2F81F7)", "var(--ascii-2,#2DA44E)", "var(--ascii-3,#BF8700)", "var(--ascii-4,#CF222E)"];
const ROW: Partial<CSSStyleDeclaration> = { display: "inline-block", height: "1em", overflow: "clip", verticalAlign: "top" };
// Dim is your --ascii-dim, or the text at 45% opacity; opacity fades a run as one, so box lines that overlap at
// their joins don't bead (a colour given in --ascii-dim makes the opacity invalid, so it falls back to 1).
const CSS: Record<Tone, string> = { fg: "", dim: "color:var(--ascii-dim,currentColor);opacity:var(--ascii-dim,0.45)", g0: `color:${GROUP[0]}`, g1: `color:${GROUP[1]}`, g2: `color:${GROUP[2]}`, g3: `color:${GROUP[3]}` };
// Bubbles by size: a dot, a bullet, a disc, and a disc with bullets either side.
const CLUSTERS: [dx: number, dy: number, ch: string][][] = [[[0, 0, "·"]], [[0, 0, "•"]], [[0, 0, "●"]], [[-1, 0, "•"], [0, 0, "●"], [1, 0, "•"]]];
const BIG: Record<string, string> = {
  "0": "111101101101111", "1": "010110010010111", "2": "111001111100111", "3": "111001011001111", "4": "101101111001001",
  "5": "111100111001111", "6": "111100111101111", "7": "111001010010010", "8": "111101111101111", "9": "111101111001111",
  "-": "000000111000000", ".": "000000000000010", "/": "001001010100100", ":": "000010000010000", " ": "000000000000000",
};
const MOVE = 1200, LAST = 3000;

const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const short = (v: number) => { const a = Math.abs(v); const [d, s] = a >= 1e9 ? [1e9, "B"] : a >= 1e6 ? [1e6, "M"] : a >= 1e3 ? [1e3, "k"] : [1, ""]; return `${Number((v / d).toFixed(a / d < 10 && d > 1 ? 1 : 2))}${s}`; };
function niceStep(span: number, count: number) {
  const raw = span / Math.max(1, count), mag = 10 ** Math.floor(Math.log10(raw)), f = raw / mag;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag;
}
/** An axis over the values: its ends, its ticks and where a value falls on it, from 0 to 1. */
function axis(vals: number[], log: boolean, count: number) {
  if (log) {
    const lo = Math.floor(Math.log10(Math.min(...vals))), hi = Math.max(lo + 1, Math.ceil(Math.log10(Math.max(...vals))));
    const every = Math.ceil((hi - lo) / Math.max(1, count));
    return { at: (v: number) => (Math.log10(v) - lo) / (hi - lo), ticks: Array.from({ length: hi - lo + 1 }, (_, i) => 10 ** (lo + i)).filter((_, i) => i % every === 0) };
  }
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (lo === hi) { lo -= Math.abs(lo) || 1; hi += Math.abs(hi) || 1; }
  const step = niceStep(hi - lo, count), a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step;
  return { at: (v: number) => (v - a) / (b - a), ticks: Array.from({ length: Math.round((b - a) / step) + 1 }, (_, i) => Number((a + i * step).toPrecision(12))) };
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
function createClock() {
  const c = { t: 0, hold: false, tick(dt: number, end: number) { if (!c.hold) c.t = (c.t + dt) % end; }, set(t: number) { c.t = t; }, holding(h: boolean) { c.hold = h; } };
  return c;
}

/** Points on two axes, sized and coloured by group, with labels that step aside for each other and optional frames to move between. */
export default function BubblePlot({ points, frames, xLabel = "x", yLabel = "y", xLog = false, yLog = false, width = "auto", height = 16, title = "Bubble plot", palette, hold = 1600, fps = 20, speed = 1, paused = false, color, className }: BubblePlotProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null), layer = useRef<HTMLPreElement>(null);
  const [autoCols, setAutoCols] = useState(72);
  const [clock] = useState(createClock);
  const W = width === "auto" ? autoCols : Math.max(32, Math.round(width));
  const sets = frames?.length ? frames : [{ name: "", points: points ?? [] }];
  const F = sets.length, cycle = F > 1 ? F * (hold + MOVE) - MOVE + LAST : 0;
  const usable = (p: BubblePoint) => ok(p.x) && ok(p.y) && (!xLog || p.x > 0) && (!yLog || p.y > 0);
  const all = sets.flatMap((s) => s.points.filter(usable));
  const groups = [...new Set(sets.flatMap((s) => s.points.map((p) => p.group)))];
  const maxSize = Math.max(0, ...all.map((p) => (ok(p.size) ? p.size : 0)));
  const PH = Math.max(6, Math.round(height)), rows = all.length ? PH + 4 : 1;

  const frame = useEffectEvent((t: number) => {
    const g = blank(W, rows), back = blank(W, rows);
    if (!all.length) { put(g, 0, 0, "┆ no data", "dim"); return { g, back }; }
    // Which frame, and how far into the move to the next one.
    const k = Math.min(F - 1, Math.floor(t / (hold + MOVE))), into = t - k * (hold + MOVE);
    const p = k < F - 1 && into > hold ? ease(Math.min(1, (into - hold) / MOVE)) : 0, next = sets[Math.min(F - 1, k + 1)];
    const ax = axis(all.map((q) => q.x as number), xLog, Math.max(2, Math.floor(W / 12))), ay = axis(all.map((q) => q.y as number), yLog, Math.max(2, Math.floor(PH / 4)));
    const yl = ay.ticks.map(short), YL = Math.max(...yl.map((s) => s.length)), ox = YL + 1, PW = W - ox - 2, top = 1;
    const col = (v: number) => ox + 1 + Math.round(ax.at(v) * (PW - 1)), row = (v: number) => top + PH - 1 - Math.round(ay.at(v) * (PH - 1));
    // Header: the y axis name on the left, the legend on the right.
    put(g, 0, 0, yLabel.slice(0, W), "dim");
    const legend = groups.map((name, i) => ({ name, i })), legendW = legend.reduce((w, l) => w + l.name.length + 4, -2);
    if (legendW + yLabel.length + 2 <= W) {
      let x = W - legendW;
      legend.forEach(({ name, i }) => { put(g, 0, x, "●", `g${i % 4}` as Tone); put(g, 0, x + 2, name, "dim"); x += name.length + 4; });
    }
    // Dotted gridlines at each tick, then the axes.
    ay.ticks.forEach((v, i) => { const y = row(v); for (let x = ox + 2; x <= ox + PW; x += 2) put(g, y, x, "·", "dim"); put(g, y, YL - yl[i].length, yl[i], "dim"); put(g, y, ox, "┤", "dim"); });
    ax.ticks.forEach((v) => { const x = col(v); for (let y = top; y < top + PH; y++) if (g[y].ch[x] === " ") put(g, y, x, (y - top) % 2 ? " " : "·", "dim"); });
    for (let y = top; y < top + PH; y++) if (g[y].ch[ox] === " ") put(g, y, ox, "│", "dim");
    put(g, top + PH, ox, "└" + "─".repeat(PW), "dim");
    let lastEnd = -1;
    ax.ticks.forEach((v) => {
      const x = col(v), s = short(v), at = Math.min(W - s.length, Math.max(0, x - Math.floor(s.length / 2)));
      put(g, top + PH, x, "┬", "dim");
      if (at > lastEnd + 1) { put(g, top + PH + 1, at, s, "dim"); lastEnd = at + s.length - 1; }
    });
    put(g, top + PH + 2, ox + 1 + Math.max(0, Math.floor((PW - xLabel.length) / 2)), xLabel.slice(0, PW), "dim");
    // The frame's name, large and faint behind the corner of the plot with the fewest points, or small in the header.
    const name = sets[p > 0.5 ? k + 1 : k].name;
    if (name && W >= 56 && PH >= 7 && [...name].every((c) => c in BIG)) {
      const corner = [0, 1, 2, 3].map((c) => ({ c, n: sets[k].points.filter((q) => usable(q) && (ax.at(q.x as number) > 0.5) === (c % 2 === 1) && (ay.at(q.y as number) < 0.5) === (c > 1)).length })).sort((a, b) => a.n - b.n)[0].c;
      const x0 = corner % 2 ? ox + PW - name.length * 7 + 1 : ox + 2, y0 = corner > 1 ? top + PH - 6 : top + 1;
      [...name].forEach((c, n) => [...BIG[c]].forEach((bit, b) => bit === "1" && put(back, y0 + Math.floor(b / 3), x0 + n * 7 + (b % 3) * 2, "██", "fg")));
    } else if (name) put(g, 0, Math.min(W - name.length, yLabel.length + 2), name, "fg");
    // Points where they are now, sliding between frames; a point only in one frame appears or goes at the midpoint.
    const key = (q: BubblePoint, i: number) => q.label ?? `${q.group}#${i}`;
    const nextBy = new Map(next.points.map((q, i) => [key(q, i), q]));
    const now = sets[k].points.map((q, i) => ({ a: q, b: nextBy.get(key(q, i)) })).filter(({ a, b }) => usable(a) && (p <= 0.5 || (b && usable(b))))
      .concat(p > 0.5 ? next.points.filter((q, i) => usable(q) && !sets[k].points.some((a, j) => key(a, j) === key(q, i))).map((q) => ({ a: q, b: q })) : []);
    const placed = now.map(({ a, b }) => {
      const to = b && usable(b) ? b : a, mix = (u: number, v: number) => u + (v - u) * p;
      const size = mix(ok(a.size) ? a.size : maxSize, ok(to.size) ? to.size : maxSize);
      const tier = !maxSize ? 2 : Math.min(3, Math.round(Math.sqrt(Math.max(0, size) / maxSize) * 3));
      return { q: a, x: Math.round(mix(col(a.x as number), col(to.x as number))), y: Math.round(mix(row(a.y as number), row(to.y as number))), tier };
    }).sort((u, v) => v.tier - u.tier);
    const taken = new Set<string>();
    placed.slice().reverse().forEach(({ q, x, y, tier }) => CLUSTERS[tier].forEach(([dx, dy, c]) => {
      if (y + dy >= top && y + dy < top + PH) { put(g, y + dy, x + dx, c, `g${groups.indexOf(q.group) % 4}` as Tone); taken.add(`${x + dx},${y + dy}`); }
    }));
    // Labels, biggest bubbles first: right, left, above, below; a label that fits nowhere is left out.
    placed.forEach(({ q, x, y, tier }) => {
      if (!q.label) return;
      const t = q.label.length > 16 ? q.label.slice(0, 15) + "…" : q.label, r = tier >= 3 ? 2 : 1;
      const spots = [[x + r + 1, y], [x - r - t.length, y], [x - Math.floor(t.length / 2), y - 1], [x - Math.floor(t.length / 2), y + 1]];
      const spot = spots.find(([sx, sy]) => sy >= top && sy < top + PH && sx > ox && sx + t.length <= W && [...t].every((_, i) => !taken.has(`${sx + i},${sy}`) && !taken.has(`${sx + i - 1},${sy}`) && !taken.has(`${sx + i + 1},${sy}`)));
      if (spot) { put(g, spot[1], spot[0], t, "fg"); [...t].forEach((_, i) => taken.add(`${spot[0] + i},${spot[1]}`)); }
    });
    return { g, back };
  });

  const draw = useEffectEvent(() => {
    if (!pre.current || !layer.current) return;
    const { g, back } = frame(clock.t);
    paint(pre.current, g);
    paint(layer.current, back);
  });

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(32, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // Frames play only when there are several: off screen, in a hidden tab, on hover or focus they hold.
  useEffect(() => {
    const el = box.current;
    if (!el || F < 2) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { clock.set((F - 1) * (hold + MOVE)); draw(); return; }
    if (paused) { draw(); return; }
    let raf = 0, last = 0, seen = true;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      clock.tick(last ? Math.min(now - last, 100) * speed : 0, cycle);
      last = now;
      draw();
    };
    const run = () => { cancelAnimationFrame(raf); raf = 0; last = 0; if (seen && !document.hidden) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
    const on = () => clock.holding(true), off = () => clock.holding(el.matches(":hover") || el.contains(document.activeElement));
    io.observe(el);
    document.addEventListener("visibilitychange", run);
    el.addEventListener("pointerenter", on); el.addEventListener("pointerleave", off); el.addEventListener("focusin", on); el.addEventListener("focusout", off);
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", run); el.removeEventListener("pointerenter", on); el.removeEventListener("pointerleave", off); el.removeEventListener("focusin", on); el.removeEventListener("focusout", off); };
  }, [clock, F, hold, cycle, paused, fps, speed]);

  useEffect(() => draw(), [points, frames, W, PH, xLog, yLog, xLabel, yLabel]);

  // The finding: how y moves with x (on the axes' own scales), over the last frame.
  const lastPts = sets[F - 1].points.filter(usable), tx = (v: number, log: boolean) => (log ? Math.log10(v) : v);
  const xs = lastPts.map((q) => tx(q.x as number, xLog)), ys = lastPts.map((q) => tx(q.y as number, yLog)), m = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  const cov = xs.reduce((s, v, i) => s + (v - m(xs)) * (ys[i] - m(ys)), 0), r = cov / Math.sqrt(xs.reduce((s, v) => s + (v - m(xs)) ** 2, 0) * ys.reduce((s, v) => s + (v - m(ys)) ** 2, 0));
  const trend = lastPts.length < 3 || !ok(r) ? "" : Math.abs(r) < 0.3 ? ` ${yLabel} shows little relation to ${xLabel}.` : ` ${yLabel} ${r > 0 ? "rises" : "falls"} as ${xLabel} grows (r = ${r.toFixed(2)}).`;
  const summary = !all.length ? `${title}: no data` : `${title}: ${lastPts.length} points in ${groups.length} group${groups.length === 1 ? "" : "s"}${F > 1 ? `, moving through ${F} frames from ${sets[0].name} to ${sets[F - 1].name}` : ""}.${trend}`;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} className={className} tabIndex={F > 1 ? 0 : undefined} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div role="img" aria-label={summary} style={{ position: "relative" }}>
        <pre ref={layer} aria-hidden="true" style={{ ...PRE, position: "absolute", inset: 0, color: "var(--ascii-dim, currentColor)", opacity: 0.3 }} />
        <pre ref={pre} aria-hidden="true" style={{ ...PRE, position: "relative", minHeight: `${rows}em` }} />
      </div>
      <table style={HIDDEN}>
        <caption>{title}</caption>
        <thead><tr>{[F > 1 ? "Frame" : "", "Label", "Group", xLabel, yLabel, "Size"].filter(Boolean).map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{sets.flatMap((s, f) => s.points.map((q, i) => <tr key={`${f}-${i}`}>{F > 1 && <td>{s.name}</td>}<th scope="row">{q.label ?? `Point ${i + 1}`}</th><td>{q.group}</td><td>{ok(q.x) ? q.x : "–"}</td><td>{ok(q.y) ? q.y : "–"}</td><td>{ok(q.size) ? q.size : "–"}</td></tr>))}</tbody>
      </table>
    </div>
  );
}
