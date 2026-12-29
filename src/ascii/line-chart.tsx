"use client";
// AsciiUI · Line chart · https://asciiui.site/components/line-chart
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

export type LineSeries = { name: string; values: (number | null)[] };

export type LineChartProps = {
  /** One to four lines, oldest value first. null leaves a gap. Each line has its own colour and its own stroke. */
  series?: LineSeries[];
  /** The name of each point along the bottom: "Mon", "Jan 4". */
  labels?: string[];
  /** Printed after each value: "%", " ms". */
  unit?: string;
  /** Digits after the point. Default: as many as your numbers have (up to 2). */
  decimals?: number;
  /** Bottom of the scale. Defaults to 0 for a shaded chart, or when your values come near it; otherwise to a round number under them. */
  min?: number;
  /** Top of the scale. Defaults to a round number above the largest value. */
  max?: number;
  /** Shade under the first line. Default: only when it is the only one. */
  area?: boolean;
  /** Rows for the plot, not counting the key and the labels. */
  height?: number;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** What the chart shows: printed above it, and read out. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4, one per line. */
  palette?: string[];
  /** Speed of the first drawing and the pulse: 2 is twice as fast. */
  speed?: number;
  /** Hold still, fully drawn. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Cell = [glyph: string, style: CSSProperties | undefined];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
const GRID: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.3)" as unknown as number };
const CROSS: CSSProperties = { color: "color-mix(in srgb, currentColor 62%, transparent)" };
// Tells the four lines apart for colour-blind readers on black and on white, and each has its own stroke as well.
const INK: CSSProperties[] = ["--ascii-1, #2F81F7", "--ascii-2, #BF8700", "--ascii-3, #C2489B", "--ascii-4, #2DA44E"].map((v) => ({ color: `var(${v})` }));
const FAINT: CSSProperties = { color: "color-mix(in srgb, var(--ascii-1, #2F81F7) 55%, transparent)" };
// Across, up, then the corners: down-right, down-left, up-right, up-left.
const STROKES = ["━┃┏┓┗┛", "─│╭╮╰╯", "═║╔╗╚╝", "╌┆╭╮╰╯"];

const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
/** A round step (1, 2, 2.5 or 5 times a power of ten) giving about `count` steps over the span. */
function niceStep(span: number, count: number) {
  const raw = span / count, mag = 10 ** Math.floor(Math.log10(raw)), f = raw / mag;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
}
const short = (v: number) => { const a = Math.abs(v), t = (x: number, s: string) => `${+x.toFixed(x < 10 && x % 1 ? 1 : 0)}${s}`; return a >= 1e9 ? t(v / 1e9, "B") : a >= 1e6 ? t(v / 1e6, "M") : a >= 1e4 ? t(v / 1e3, "k") : `${+v.toFixed(2)}`; };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);

/** One to four lines over time in box strokes, with a round scale, names at the line ends and a crosshair you can move with the arrow keys. */
export default function LineChart({ series = [], labels = [], unit = "", decimals, min, max, area, height = 12, width = "auto", title = "Values over time", palette, speed = 1, paused = false, color, className }: LineChartProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null);
  const [autoCols, setAutoCols] = useState(60);
  const [at, setAt] = useState<number | null>(null);
  // ms since it came into view; null before that, and on the server, where the whole chart is drawn.
  const [t, setT] = useState<number | null>(null);
  const W = width === "auto" ? autoCols : Math.max(28, Math.round(width)), H = Math.max(4, Math.round(height));
  const list = series.slice(0, 4), count = Math.max(0, ...list.map((s) => s.values.length)), all = list.flatMap((s) => s.values.filter(ok));

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(28, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const any = all.length > 0;
  useEffect(() => {
    const el = box.current;
    if (!el || paused || !any || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, last = 0, seen = false;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!seen) { last = 0; return; }
      if (last && now - last < 31) return;
      const dt = last ? Math.min(now - last, 100) * speed : 0;
      last = now;
      setT((v) => (v ?? 0) + dt);
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    io.observe(el);
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [paused, speed, any]);

  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  const shell: CSSProperties = { position: "relative", minWidth: 0, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars };
  const measure = <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>;
  if (!any) {
    return (
      <div ref={box} className={className} style={shell}>
        {measure}
        <pre role="img" aria-label={`${title}: no data yet`} style={{ ...PRE, paddingBlock: 4 }}>
          <span aria-hidden="true">{title}{"\n\n"}<span style={DIM}>{`┆ no data yet\n╰${"╌".repeat(W - 1)}`}</span></span>
        </pre>
      </div>
    );
  }

  const places = decimals ?? Math.min(2, Math.max(0, ...all.map((v) => (String(v).split(".")[1] ?? "").length)));
  const fmt = (v: number | null | undefined) => (ok(v) ? v.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places }) + unit : "–");
  // The scale: from zero unless the values go below it, up to a round number, with a tick every few rows.
  const least = Math.min(...all), most = Math.max(...all), shaded = area ?? list.length === 1, low = min ?? (shaded || least < most * 0.25 ? Math.min(0, least) : least);
  const step = niceStep(Math.max(1e-9, (max ?? most) - low) || 1, Math.max(2, Math.floor(H / 3.2)));
  const lo = min ?? Math.floor((low / step) * 2 + 1e-9) * step / 2, hi = max ?? Math.max(lo + step, Math.ceil((most / step) * 2 - 1e-9) * step / 2);
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-6; v += step) ticks.push(+v.toFixed(10));
  const row = (v: number) => Math.round(((hi - Math.max(lo, Math.min(hi, v))) / (hi - lo)) * (H - 1));
  const axis = Math.max(...ticks.map((v) => short(v).length)) + 1, single = list.length === 1;
  const names = single ? 0 : Math.min(Math.floor(W * 0.28), Math.max(...list.map((s) => s.name.length))), P = Math.max(8, W - axis - names - (names ? 1 : 0));
  const X = (i: number) => (count < 2 ? 0 : Math.round((i / (count - 1)) * (P - 1)));
  const g: Cell[][] = Array.from({ length: H }, () => Array.from({ length: W }, (): Cell => [" ", undefined]));
  const put = (y: number, x: number, text: string, style?: CSSProperties) => [...text].forEach((c, i) => { if (g[y]?.[x + i]) g[y][x + i] = [c, style]; });
  ticks.forEach((v) => { const y = row(v); put(y, 0, short(v).padStart(axis - 1), DIM); for (let x = 0; x < P; x++) if (y < H - 1 && x % 2 === 0) put(y, axis + x, "·", GRID); });
  put(H - 1, axis, "─".repeat(P), GRID);

  // Each line as one row per column: straight between points, broken at a gap.
  const reveal = t === null ? 1 : 1 - (1 - Math.min(1, t / 1100)) ** 3, upTo = Math.ceil(reveal * P);
  const paths = list.map((s) => Array.from({ length: P }, (_, x): number | null => {
    const f = count < 2 ? 0 : (x / (P - 1)) * (count - 1), i = Math.min(Math.floor(f + 1e-9), Math.max(0, s.values.length - 1)), a = s.values[i], b = s.values[i + 1], k = f - i;
    if (!ok(a)) return null;
    return row(k < 1e-6 ? a : ok(b) ? a + (b - a) * k : k < 0.5 && i === count - 1 ? a : NaN);
  }).map((y) => (y === null || Number.isNaN(y) ? null : y)));
  if (shaded) for (let x = 0; x < upTo; x++) { const y = paths[0][x]; if (y !== null) for (let r = y + 1; r < H - (lo === 0 ? 1 : 0); r++) put(r, axis + x, r - y <= 1 ? "▒" : r - y <= 3 ? "░" : (r + x) % 2 ? "·" : " ", FAINT); }
  const focus = at === null ? null : Math.min(at, count - 1);
  if (focus !== null) for (let r = 0; r < H; r++) put(r, axis + X(focus), "┊", CROSS);
  // The first line is drawn last, so it stays on top where lines cross.
  [...list.keys()].reverse().forEach((n) => {
    const [across, up, dr, dl, ur, ul] = STROKES[n], path = paths[n];
    for (let x = 0; x < upTo; x++) {
      const y = path[x], prev = x ? path[x - 1] : null;
      if (y === null) continue;
      if (prev === null || prev === y) { put(y, axis + x, across, INK[n]); continue; }
      put(y, axis + x, y < prev ? dr : ur, INK[n]);
      put(prev, axis + x, y < prev ? ul : dl, INK[n]);
      for (let r = Math.min(y, prev) + 1; r < Math.max(y, prev); r++) put(r, axis + x, up, INK[n]);
    }
  });
  const lastOf = (s: LineSeries) => { for (let i = s.values.length - 1; i >= 0; i--) if (ok(s.values[i])) return i; return -1; };
  const beat = t !== null && t > 1100 && Math.floor((t - 1100) / 450) % 2 === 1;
  list.forEach((s, n) => {
    const i = focus ?? lastOf(s), v = s.values[i];
    if (ok(v) && X(i) < upTo) put(row(v), axis + X(i), focus === null && beat ? "○" : "●", INK[n]);
  });
  // Names at the line ends, moved apart where they would share a row.
  if (names) {
    const spots = list.map((s, n) => ({ n, y: row(s.values[lastOf(s)] ?? lo) })).sort((a, b) => a.y - b.y || a.n - b.n);
    spots.forEach((s, i) => { if (i) s.y = Math.max(s.y, spots[i - 1].y + 1); });
    for (let i = spots.length - 1, floor = H - 1; i >= 0; i--) { spots[i].y = Math.min(spots[i].y, floor); floor = spots[i].y - 1; }
    spots.forEach(({ n, y }) => put(y, axis + P + 1, cut(list[n].name, names), undefined));
  }

  // Under the plot: as many labels as fit, the same number of points apart.
  const foot: string[] = Array(W).fill(" ");
  const taken: [number, number][] = [], place = (i: number) => {
    const s = labels[i];
    if (!s) return;
    const x = Math.max(axis, Math.min(axis + P - s.length, axis + X(i) - Math.floor(s.length / 2)));
    if (x < 0 || taken.some(([a, b]) => x < b + 2 && x + s.length > a - 2)) return;
    taken.push([x, x + s.length]);
    [...s].forEach((c, k) => { foot[x + k] = c; });
  };
  const last = count - 1, fits = Math.max(2, Math.floor((P + 3) / (Math.max(...labels.map((s) => s.length), 1) + 3)));
  let every = Math.max(1, Math.ceil(last / (fits - 1)));
  if (every > 3) for (let k = 0; k < fits; k++) place(Math.round((k * last) / (fits - 1))); // so many points that a day either way doesn't show
  else {
    for (let k = every; k <= last / 2; k++) if (last % k === 0) { every = k; break; } // reach the last point when a step does
    for (let i = 0; i <= last; i += every) place(i);
  }

  const read = focus ?? count - 1, name = labels[read] ?? `Point ${read + 1}`;
  const said = `${name}: ${list.map((s) => `${s.name} ${fmt(s.values[read])}`).join(", ")}`;
  const point = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), ch = r.width / W, x = (e.clientX - r.left) / ch - axis - 0.5;
    setAt(Math.max(0, Math.min(count - 1, Math.round((x / Math.max(1, P - 1)) * (count - 1)))));
  };
  const key = (e: KeyboardEvent) => {
    const to = { ArrowLeft: read - 1, ArrowRight: read + 1, ArrowDown: read - 1, ArrowUp: read + 1, Home: 0, End: count - 1, PageUp: read + Math.ceil(count / 10), PageDown: read - Math.ceil(count / 10) }[e.key];
    if (to !== undefined) { e.preventDefault(); setAt(Math.max(0, Math.min(count - 1, to))); } else if (e.key === "Escape") setAt(null);
  };
  // Each run is keyed by where it starts: a span that slid along its row would count as layout shift.
  const merged = (cells: Cell[]) => cells.reduce<[...Cell, number][]>((out, [c, s], x) => { const p = out[out.length - 1]; if (p && p[1] === s) p[0] += c; else out.push([c, s, x]); return out; }, []);
  // The key doubles as the readout: the point under the crosshair, or the newest. It wraps between lines, never inside one.
  const keyed = list.map((s, n) => ({ n, text: `${single ? "" : s.name + " "}${fmt(s.values[read])}` }));
  const keyRows: (typeof keyed)[] = [[]];
  keyed.forEach((k) => { const r = keyRows[keyRows.length - 1], used = r.reduce((a, b) => a + b.text.length + 6, 0); if (r.length && used + k.text.length + 3 > W) keyRows.push([k]); else r.push(k); });

  return (
    <div ref={box} className={className} style={shell}>
      {measure}
      <pre aria-hidden="true" style={{ ...PRE, paddingTop: 4 }}>
        {cut(title, W - name.length - 2)}{" ".repeat(Math.max(2, W - Math.min(title.length, W - name.length - 2) - name.length))}<span style={DIM}>{name}</span>{"\n\n"}
        {keyRows.map((r, i) => <span key={i}>{r.map((k, j) => <span key={k.n}>{j ? "   " : ""}<span style={INK[k.n]}>{STROKES[k.n][0].repeat(2)}</span> {k.text}</span>)}{"\n"}</span>)}{"\n"}
      </pre>
      <pre
        role="slider" tabIndex={0} aria-label={`${title}. Arrow keys read each point`} aria-orientation="horizontal" aria-valuemin={1} aria-valuemax={count} aria-valuenow={read + 1} aria-valuetext={said}
        onPointerMove={point} onPointerDown={point} onPointerLeave={() => setAt(null)} onKeyDown={key} onBlur={() => setAt(null)}
        style={{ ...PRE, width: `${W}ch`, paddingBottom: 4, cursor: "crosshair", touchAction: "pan-y" }}
      >
        <span aria-hidden="true">
          {g.map((cells, y) => <span key={y}>{merged(cells).map(([c, s, x]) => <span key={x} style={s}>{c}</span>)}{"\n"}</span>)}
          {labels.length ? <span style={DIM}>{foot.join("")}</span> : null}
        </span>
      </pre>
      <div style={HIDDEN}><table>
        <caption>{title}</caption>
        <thead><tr><th scope="col">Point</th>{list.map((s) => <th key={s.name} scope="col">{s.name}</th>)}</tr></thead>
        <tbody>{Array.from({ length: count }, (_, i) => <tr key={i}><th scope="row">{labels[i] ?? i + 1}</th>{list.map((s) => <td key={s.name}>{ok(s.values[i]) ? fmt(s.values[i]) : "No value"}</td>)}</tr>)}</tbody>
      </table></div>
    </div>
  );
}
