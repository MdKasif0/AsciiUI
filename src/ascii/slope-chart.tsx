"use client";
// AsciiUI · Slope chart · https://asciiui.site/components/slope-chart
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

export type SlopeItem = { name: string; /** One number for each column. null where there was none. */ values: (number | null)[]; note?: string };
export type SlopeChartProps = {
  items?: SlopeItem[];
  /** What the numbers are from: ["2024", "2026"]. Two for a slope, more for a race. */
  columns?: string[];
  title?: string;
  /** "value" places each by its number, "rank" by its place in the order. */
  by?: "value" | "rank";
  /** Less is better: a fall is green, and the smallest ranks first. */
  lessIsBetter?: boolean;
  /** How to write a number. */
  format?: (n: number) => string;
  /** Text before and after each number, for when you can't pass a function: "$", "%". */
  prefix?: string;
  suffix?: string;
  /** The one to look at, by name, if you decide that yourself. */
  active?: string | null;
  onActiveChange?: (name: string | null) => void;
  /** Rows the lines may take. */
  height?: number;
  /** Width in characters, or "auto" to fill the container, up to 110. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-2 is better, --ascii-4 is worse. */
  palette?: string[];
  /** How fast it is drawn the first time it is seen: 2 is twice as fast. */
  speed?: number;
  /** Show it whole at once. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const SHEET: CSSProperties = { position: "relative", minWidth: 0, fontFamily: FONT, lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none" };
/** A place on the grid, in characters and rows. */
const at = (x: number, y: number, more?: CSSProperties): CSSProperties => ({ position: "absolute", left: `${x}ch`, top: `${y}em`, whiteSpace: "pre", ...more });
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const NONE: SlopeItem[] = [], COLUMNS = ["Before", "After"];
/** Labels moved apart until none touch, each as near its own place as it can be. */
function apart(ys: number[], gap: number, max: number) {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y), out = [...ys];
  let floor = -Infinity;
  for (const o of order) { floor = Math.max(o.y, floor + gap); out[o.i] = floor; }
  let roof = Math.max(max, (order.length - 1) * gap);
  for (const o of [...order].reverse()) { out[o.i] = Math.min(out[o.i], roof); roof = out[o.i] - gap; }
  return out;
}

/** Who rose and who fell. One line each from then to now: up is solid and green, down is dashed and red, and the names never sit on top of each other. */
export default function SlopeChart({ items = NONE, columns = COLUMNS, title = "Then and now", by = "value", lessIsBetter = false, format, prefix = "", suffix = "", active, onActiveChange, height, width = "auto", palette, speed = 1, paused = false, color, className }: SlopeChartProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), plot = useRef<HTMLDivElement>(null);
  const [autoCols, setAutoCols] = useState(72), [ratio, setRatio] = useState(0.6), [own, setOwn] = useState<string | null>(null), [drawn, setDrawn] = useState(1);
  const W = Math.min(110, width === "auto" ? autoCols : Math.max(32, Math.round(width))), C = columns.length, on = active === undefined ? own : active;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(32, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  // How wide a character is for its height: a slanted line needs to know.
  useEffect(() => { const p = probe.current; if (!p) return; const t = setTimeout(() => { const k = p.getBoundingClientRect().width / 10 / parseFloat(getComputedStyle(p).fontSize); if (k > 0) setRatio(+k.toFixed(4)); }, 0); return () => clearTimeout(t); }, []);
  useEffect(() => {
    const el = box.current;
    if (!el || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, p = 0, last = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const tick = (now: number) => { p += last ? (Math.min(now - last, 60) * speed) / 900 : 0; last = now; setDrawn(Math.min(1, p)); if (p < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.3 });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); setDrawn(1); };
  }, [paused, speed]);

  const say = (v: number) => format?.(v) ?? `${v < 0 ? "−" : ""}${prefix}${Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: 1 })}${suffix}`;
  const good = items.filter((v) => v.values.filter((n) => n !== null && Number.isFinite(n)).length > 0), all = good.flatMap((v) => v.values.filter((n): n is number => n !== null)), lo = Math.min(...all), hi = Math.max(...all, lo + 1e-9), n = good.length;
  const rank = (c: number) => { const o = good.map((v, i) => ({ i, v: v.values[c] })).filter((v): v is { i: number; v: number } => v.v !== null && v.v !== undefined).sort((a, b) => (lessIsBetter ? a.v - b.v : b.v - a.v) || a.i - b.i); return Object.fromEntries(o.map((v, k) => [v.i, k])) as Record<number, number>; }, ranks = columns.map((_, c) => rank(c));
  const GAP = 1.35, H = Math.max((n - 1) * GAP, height ?? Math.min(18, Math.max(8, n * 1.9))), yOf = (i: number, c: number) => { const v = good[i].values[c]; return v === null || v === undefined ? null : by === "rank" ? (ranks[c][i] / Math.max(1, n - 1)) * H : ((hi - v) / (hi - lo)) * H; };
  const numbers = Math.max(1, ...all.map((v) => say(v).length)), names = Math.max(4, ...good.map((v) => v.name.length)), side = W < 56, lw = Math.min(names, side ? 10 : 20), LX = side ? numbers + 1 : lw + numbers + 2, RX = numbers + lw + 2, LEAD = 2, x0 = LX + LEAD, x1 = W - RX - LEAD, xOf = (c: number) => x0 + ((x1 - x0) * c) / Math.max(1, C - 1);
  const ends = (c: number) => { const have = good.map((_, i) => ({ i, y: yOf(i, c) })).filter((v): v is { i: number; y: number } => v.y !== null), ys = apart(have.map((v) => v.y), GAP, H); return Object.fromEntries(have.map((v, k) => [v.i, ys[k]])) as Record<number, number>; }, left = ends(0), right = ends(C - 1);
  const change = (i: number) => { const v = good[i].values.filter((k): k is number => k !== null); return v.length < 2 ? 0 : v[v.length - 1] - v[0]; }, moves = (i: number) => { if (by === "value") return Math.sign(change(i)) * (lessIsBetter ? -1 : 1); const a = ranks.map((r) => r[i]).filter((v) => v !== undefined); return Math.sign(a[0] - a[a.length - 1]); };
  const ink = (m: number) => (m > 0 ? "var(--ascii-2, #2DA44E)" : m < 0 ? "var(--ascii-4, #CF222E)" : "color-mix(in srgb, currentColor 60%, transparent)"), here = good.findIndex((v) => v.name === on), faded = (i: number) => (here >= 0 && here !== i ? 0.3 : 1);
  const up = good.filter((_, i) => moves(i) > 0).length, down = good.filter((_, i) => moves(i) < 0).length, sum = `${up} ${lessIsBetter ? "better" : "up"}, ${down} ${lessIsBetter ? "worse" : "down"}`;

  /** A straight run of characters from one place to another, turned to its angle. */
  const line = (k: string, xa: number, ya: number, xb: number, yb: number, style: CSSProperties, dashed: boolean, part = 1) => {
    const dx = (xb - xa) * ratio, dy = yb - ya, len = Math.hypot(dx, dy) * part;
    return <span key={k} style={{ position: "absolute", left: `${xa.toFixed(3)}ch`, top: `${ya.toFixed(3)}em`, width: `${len.toFixed(3)}em`, height: "1em", marginTop: "0", overflow: "hidden", whiteSpace: "pre", transformOrigin: "0 50%", transform: `rotate(${((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(3)}deg)`, ...style }}>{(dashed ? "╌" : "─").repeat(Math.ceil(len / ratio) + 1)}</span>;
  };
  const focus = (i: number | null) => { const name = i === null ? null : good[i]?.name ?? null; if (name === on) return; if (active === undefined) setOwn(name); onActiveChange?.(name); };
  const find = (e: PointerEvent) => {
    const r = plot.current!.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * (H + 1) - 0.5, c = Math.max(0, Math.min(C - 2, Math.floor(((x - x0) / (x1 - x0)) * (C - 1)))), k = Math.max(0, Math.min(1, (x - xOf(c)) / (xOf(c + 1) - xOf(c))));
    const far = good.map((_, i) => { const a = x < x0 - 1 ? left[i] : yOf(i, c), b = x > x1 + 1 ? right[i] : yOf(i, c + 1); return a === undefined || a === null ? (b === undefined || b === null ? 99 : Math.abs(y - b)) : b === undefined || b === null ? Math.abs(y - a) : Math.abs(y - (a + (b - a) * k)); }), best = far.indexOf(Math.min(...far));
    focus(far[best] < 1.5 ? best : null);
  };
  const order = good.map((_, i) => i).sort((a, b) => (right[a] ?? 99) - (right[b] ?? 99));
  const key = (e: KeyboardEvent) => { if (e.key === "Escape") return focus(null); const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], k = order.indexOf(here), to = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : by ? (here < 0 ? (by > 0 ? 0 : n - 1) : k + by) : undefined; if (to === undefined) return; e.preventDefault(); focus(order[Math.max(0, Math.min(n - 1, to))]); };
  const tell = (i: number) => { const v = good[i].values.map((k, c) => ({ k, c })).filter((q): q is { k: number; c: number } => q.k !== null), a = v[0], z = v[v.length - 1], d = z.k - a.k; if (v.length < 2) return `${say(a.k)} in ${columns[a.c]}`; const pc = a.k ? `, ${d === 0 ? "no change" : `${d > 0 ? "up" : "down"} ${Math.abs((d / a.k) * 100).toFixed(0)}%`}` : ""; return `${say(a.k)} to ${say(z.k)}${pc}${by === "rank" ? `, ${ranks[a.c][i] + 1} to ${ranks[z.c][i] + 1} in order` : ""}`; };
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: "4em", marginTop: 4 }}>
        <span style={at(0, 0, { fontWeight: 700 })}>{cut(title, W - sum.length - 2)}</span><span style={at(W - sum.length, 0, DIM)}>{n ? sum : ""}</span>
        {n ? columns.map((c, i) => <span key={i} style={at(xOf(i) - (i === 0 ? c.length - 1 : i === C - 1 ? 0 : c.length / 2), 2.25, DIM)}>{c}</span>) : null}
      </div>
      {n && C > 1 ? (
        <div
          ref={plot} role="slider" tabIndex={0} aria-label={`${title}. Arrow keys move over the lines`} aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={here < 0 ? 0 : order.indexOf(here)} aria-valuetext={here < 0 ? sum : `${good[here].name}: ${tell(here)}`}
          onPointerMove={find} onPointerDown={find} onPointerLeave={(e) => { if (e.pointerType !== "touch") focus(null); }} onBlur={() => focus(null)} onKeyDown={key}
          style={{ position: "relative", width: `${W}ch`, height: `${H + 1}em`, outlineOffset: 6 }}
        >
          <div aria-hidden="true">
            {columns.map((_, c) => <span key={c} style={{ position: "absolute", left: `${xOf(c).toFixed(3)}ch`, top: "-0.25em", height: `${H + 1.5}em`, borderLeft: "1px solid color-mix(in srgb, currentColor 22%, transparent)" }} />)}
            {[...good.keys()].sort((a, b) => +(a === here) - +(b === here)).map((i) => {
              const m = moves(i), style: CSSProperties = { color: ink(m), opacity: faded(i), fontWeight: here === i ? 700 : undefined }, bold = here === i ? 700 : undefined, v = good[i].values, pts = v.map((_, c) => ({ c, y: yOf(i, c) })).filter((p): p is { c: number; y: number } => p.y !== null);
              const reach = drawn * (C - 1), lead: CSSProperties = { color: "color-mix(in srgb, currentColor 40%, transparent)", opacity: faded(i) }, a = v[0], z = v[C - 1];
              return (
                <span key={i}>
                  {pts.slice(1).map((p, k) => { const q = pts[k], part = Math.max(0, Math.min(1, (reach - q.c) / (p.c - q.c))); return part > 0 ? line(`${k}`, xOf(q.c), q.y, xOf(p.c), p.y, style, m < 0, part) : null; })}
                  {pts.filter((p) => p.c <= reach + 1e-6).map((p) => <span key={p.c} style={{ position: "absolute", left: `calc(${xOf(p.c).toFixed(3)}ch - 0.22em)`, top: `${(p.y + 0.28).toFixed(3)}em`, width: "0.44em", height: "0.44em", borderRadius: "50%", background: ink(m), opacity: faded(i) }} />)}
                  {left[i] !== undefined ? <>{line("l", LX + 0.25, left[i], x0 - 0.75, pts[0].y, lead, false)}<span style={at(0, +left[i].toFixed(3), { width: `${LX}ch`, textAlign: "right", opacity: faded(i), fontWeight: bold })}>{side ? null : <>{cut(good[i].name, lw)}  </>}<span style={DIM}>{say(a!)}</span></span></> : null}
                  {right[i] !== undefined && drawn > 0.9 ? <>{line("r", x1 + 0.75, pts[pts.length - 1].y, W - RX - 0.25, right[i], lead, false)}<span style={at(W - RX, +right[i].toFixed(3), { opacity: faded(i), fontWeight: bold })}><span style={here === i ? undefined : { fontWeight: 700 }}>{say(z!).padStart(numbers)}</span>  {cut(good[i].name, lw)}</span></> : null}
                </span>
              );
            })}
          </div>
        </div>
      ) : <div style={{ ...DIM, padding: "0 0 2em" }}>Nothing to compare yet.</div>}
      <pre aria-hidden="true" hidden={!n} style={{ ...PRE, paddingTop: "0.75em" }}><span style={LINE}>{"─".repeat(W)}</span></pre>
      <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: side ? "3.25em" : "2em", marginBottom: 4 }}>
        {here >= 0 ? <><span style={at(0, 0.5, { fontWeight: 700 })}>{cut(good[here].name, 24)}</span><span style={at(side ? 0 : Math.min(24, good[here].name.length) + 2, side ? 1.75 : 0.5, DIM)}>{cut(`${tell(here)}${good[here].note ? `. ${good[here].note}` : ""}`, side ? W : W - Math.min(24, good[here].name.length) - 2)}</span></> : n ? <span style={at(0, 0.5, DIM)}><span style={{ color: ink(1) }}>──</span> {lessIsBetter ? "better" : "up"}   <span style={{ color: ink(-1) }}>╌╌</span> {lessIsBetter ? "worse" : "down"}</span> : null}
      </div>
      <div style={HIDE}><table><caption>{title}</caption><thead><tr><th scope="col">Name</th>{columns.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr></thead><tbody>{good.map((v, i) => <tr key={i}><th scope="row">{v.name}</th>{columns.map((_, c) => { const k = v.values[c]; return <td key={c}>{k === null || k === undefined ? "none" : say(k)}</td>; })}</tr>)}</tbody></table></div>
    </div>
  );
}
