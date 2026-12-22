"use client";
// AsciiUI · Sankey chart · https://asciiui.site/components/sankey-chart
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

export type Flow = { from: string; to: string; value: number };
export type SankeyChartProps = {
  /** What goes where, and how much. The columns, sizes and order are worked out from these. */
  flows?: Flow[];
  title?: string;
  /** Text before and after each number: "$", "k", " kWh". */
  prefix?: string;
  suffix?: string;
  /** Which of the four colours a place has, by name. Without it the first four that only give or only receive get one each. */
  tones?: Record<string, 1 | 2 | 3 | 4>;
  /** The place to follow, if you decide that yourself. */
  active?: string | null;
  onActiveChange?: (place: string | null) => void;
  /** Rows the drawing takes. */
  height?: number;
  /** Width in characters, or "auto" to fill the container, up to 120. When the columns need more, it scrolls sideways. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: they tell the places apart. */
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
const TONES = ["var(--ascii-1, #2F81F7)", "var(--ascii-2, #2DA44E)", "var(--ascii-3, #BF8700)", "var(--ascii-4, #CF222E)"], PLAIN = "color-mix(in srgb, currentColor 70%, transparent)", GAP = 1.75;
type Place = { name: string; col: number; in: number; out: number; size: number; y: number; h: number; hue: string; lane?: boolean };
type Band = Flow & { i: number; /** Its top edge at each column it touches. */ knots: { col: number; y: number }[]; h: number; hue: string };

/** Lays the places out in columns: each stands right of everything that feeds it, and the order in a column follows what it is joined to, so bands cross as little as they can. */
function plan(flows: Flow[], H: number, tones?: Record<string, number>) {
  const good = flows.filter((f) => f.value > 0 && f.from !== f.to), names = [...new Set(good.flatMap((f) => [f.from, f.to]))];
  const col = Object.fromEntries(names.map((n) => [n, 0]));
  // A few passes are enough, and stop a loop in the data from running on for ever.
  for (let k = 0; k < names.length; k++) for (const f of good) if (col[f.to] <= col[f.from] && col[f.from] + 1 < names.length) col[f.to] = col[f.from] + 1;
  const last = Math.max(0, ...Object.values(col));
  let next = 0;
  const places: Place[] = names.map((name) => {
    const into = good.filter((f) => f.to === name).reduce((a, f) => a + f.value, 0), out = good.filter((f) => f.from === name).reduce((a, f) => a + f.value, 0), t = tones ? tones[name] : (!into || !out) && next < 4 ? ++next : undefined;
    return { name, col: out ? col[name] : last, in: into, out, size: Math.max(into, out), y: 0, h: 0, hue: t ? TONES[t - 1] : PLAIN };
  });
  // A band that passes a column without stopping keeps a lane there, so nothing is drawn through anything else.
  const colOf = Object.fromEntries(places.map((p) => [p.name, p.col])), legs = good.flatMap((f, i) => {
    const stops = [f.from, ...Array.from({ length: Math.max(0, colOf[f.to] - colOf[f.from] - 1) }, (_, k) => `${i}\n${colOf[f.from] + k + 1}`), f.to];
    stops.slice(1, -1).forEach((name) => places.push({ name, col: +name.split("\n")[1], in: f.value, out: f.value, size: f.value, y: 0, h: 0, hue: PLAIN, lane: true }));
    return stops.slice(1).map((to, k) => ({ from: stops[k], to, value: f.value, i, y0: 0, y1: 0, h: 0 }));
  });
  const by = Object.fromEntries(places.map((p) => [p.name, p])), cols = Array.from({ length: last + 1 }, (_, c) => places.filter((p) => p.col === c));
  const scale = Math.max(0, Math.min(...cols.filter((c) => c.length).map((c) => (H - GAP * c.length) / c.reduce((a, p) => a + p.size, 0))));
  places.forEach((p) => { p.h = Math.max(0.3, p.size * scale); });
  const pack = (c: Place[]) => {
    // As near to where it wants to be as its neighbours allow, then back inside the drawing.
    let y = GAP;
    c.forEach((p) => { p.y = Math.max(p.y, y); y = p.y + p.h + GAP; });
    let floor = H;
    [...c].reverse().forEach((p) => { p.y = Math.min(p.y, floor - p.h); floor = p.y - GAP; });
  };
  cols.forEach((c) => { const all = c.reduce((a, p) => a + p.h + GAP, 0); let y = GAP + (H - all) / 2; c.forEach((p) => { p.y = y; y += p.h + GAP; }); });
  const pull = (p: Place, back: boolean) => { const to = legs.filter((f) => (back ? f.to : f.from) === p.name), sum = to.reduce((a, f) => a + f.value, 0); return sum ? to.reduce((a, f) => { const q = by[back ? f.from : f.to]; return a + (q.y + q.h / 2) * f.value; }, 0) / sum - p.h / 2 : p.y; };
  for (let k = 0; k < 6; k++) (k % 2 ? [...cols].reverse() : cols).forEach((c) => { c.forEach((p) => { p.y = pull(p, k % 2 === 0); }); c.sort((a, b) => a.y - b.y); pack(c); });
  // Bands leave and arrive in the order of the places at their other end.
  const used = Object.fromEntries(places.map((p) => [p.name, [0, 0]]));
  legs.forEach((b) => { b.h = Math.max(0.12, b.value * scale); });
  [...legs].sort((a, b) => by[a.to].y - by[b.to].y).forEach((b) => { b.y0 = by[b.from].y + used[b.from][0]; used[b.from][0] += b.h; });
  [...legs].sort((a, b) => by[a.from].y - by[b.from].y).forEach((b) => { b.y1 = by[b.to].y + used[b.to][1]; used[b.to][1] += b.h; });
  const bands: Band[] = good.map((f, i) => { const own = legs.filter((b) => b.i === i); return { ...f, i, h: own[0].h, hue: by[f.from].hue !== PLAIN ? by[f.from].hue : by[f.to].hue, knots: [{ col: by[f.from].col, y: own[0].y0 }, ...own.map((b) => ({ col: by[b.to].col, y: b.y1 }))] }; });
  return { places, bands, by, cols };
}

/** Where something comes from and where it ends up, as bands as wide as the amounts. Point at a place and everything that passes through it lights up, both ways. */
export default function SankeyChart({ flows = [], title = "What goes where", prefix = "", suffix = "", tones, active, onActiveChange, height = 20, width = "auto", palette, speed = 1, paused = false, color, className }: SankeyChartProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pane = useRef<HTMLDivElement>(null);
  const [autoCols, setAutoCols] = useState(84), [own, setOwn] = useState<string | null>(null), [drawn, setDrawn] = useState(1), [focused, setFocused] = useState(false);
  const W = Math.min(120, width === "auto" ? autoCols : Math.max(28, Math.round(width))), H = Math.max(8, Math.round(height)), on = active === undefined ? own : active, some = flows.length > 0;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(28, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  useEffect(() => {
    const el = box.current;
    if (!el || !some || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, p = 0, last = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const tick = (now: number) => { p = Math.min(1, p + (last ? (Math.min(now - last, 60) * speed) / 1100 : 0)); last = now; setDrawn(p); if (p < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.25 });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); setDrawn(1); };
  }, [some, paused, speed]);

  const { places, bands, by, cols } = useMemo(() => plan(flows, H, tones), [flows, H, tones]), last = cols.length - 1;
  const say = (v: number) => `${prefix}${v.toLocaleString("en-US", { maximumFractionDigits: 1 })}${suffix}`, longest = (c: number) => Math.max(0, ...(cols[c] ?? []).filter((p) => !p.lane).map((p) => Math.min(16, Math.max(p.name.length, say(p.size).length))));
  // Names stand outside at both ends, and over their place in between.
  const L = longest(0) + 2, R = last ? longest(last) + 2 : 0, D = Math.max(W, L + R + last * 17), B = 1.5, x = (c: number) => L + (last ? (c * (D - L - R - B)) / last : 0);

  const real = places.filter((p) => !p.lane);
  /** Everything joined to a place, up and down the stream. */
  const lit = useMemo(() => {
    if (!on || !by[on]) return null;
    const out = new Set<number>(), go = (name: string, down: boolean) => { for (const b of bands) if ((down ? b.from : b.to) === name && !out.has(b.i)) { out.add(b.i); go(down ? b.to : b.from, down); } };
    go(on, true);
    const seen = new Set(out);
    out.clear();
    go(on, false);
    return new Set([...seen, ...out]);
  }, [on, by, bands]);
  const near = new Set(lit ? bands.filter((b) => lit.has(b.i)).flatMap((b) => [b.from, b.to]) : []);

  /** The top edge of a band, at a place across the whole drawing. */
  const curve = (b: Band, X: number) => {
    const i = Math.max(1, b.knots.findIndex((n, k) => k > 0 && (X <= x(n.col) || k === b.knots.length - 1))), p = b.knots[i - 1], q = b.knots[i], x0 = x(p.col) + (i === 1 ? B : 0), k = Math.max(0, Math.min(1, (X - x0) / (x(q.col) - x0)));
    return p.y + (q.y - p.y) * k * k * (3 - 2 * k);
  };
  const drawings = useMemo(() => bands.map((b) => {
    const x0 = x(by[b.from].col) + B, w = x(by[b.to].col) - x0, ys = b.knots.map((n) => n.y), top = Math.min(...ys), h = Math.max(...ys) + b.h - top, y0 = Math.floor(top), rows = Math.ceil(top + h) - y0, n = (b.knots.length - 1) * 24, pts = Array.from({ length: n + 1 }, (_, i) => i / n), pc = (y: number) => `${(((y - y0) / rows) * 100).toFixed(2)}%`;
    // Characters only where the band passes, and then cut along its real edge.
    const art = Array.from({ length: rows }, (_, r) => Array.from({ length: Math.ceil(w) }, (_, c) => { const a = curve(b, x0 + c), z = curve(b, x0 + c + 1), mid = y0 + r; return mid + 1 > Math.min(a, z) && mid < Math.max(a, z) + b.h ? "░" : " "; }).join("")).join("\n");
    return { b, x0, y0, w, rows, art, clip: `polygon(${[...pts.map((k) => `${(k * 100).toFixed(2)}% ${pc(curve(b, x0 + k * w))}`), ...[...pts].reverse().map((k) => `${(k * 100).toFixed(2)}% ${pc(curve(b, x0 + k * w) + b.h)}`)].join(",")})` };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [bands, by, D, L, R, last]);

  const follow = (name: string | null) => { if (name === on) return; if (active === undefined) setOwn(name); onActiveChange?.(name); };
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape") return follow(null);
    const p = on ? by[on] : undefined, step = { ArrowDown: 1, ArrowUp: -1 }[e.key], side = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step && !side) return;
    e.preventDefault();
    let to: Place | undefined = real.filter((v) => v.col === 0)[0];
    if (p && step) { const c = cols[p.col].filter((v) => !v.lane); to = c[Math.max(0, Math.min(c.length - 1, c.indexOf(p) + step))]; }
    // Sideways goes along the widest band.
    if (p && side) { const b = bands.filter((v) => (side > 0 ? v.from : v.to) === p.name).sort((a, z) => z.value - a.value)[0]; to = b ? by[side > 0 ? b.to : b.from] : p; }
    if (!to) return;
    follow(to.name);
    const el = pane.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = (x(to.col) / D) * el.scrollWidth - el.clientWidth / 2;
  };

  const me = on ? by[on] : undefined, all = real.filter((p) => !p.in).reduce((a, p) => a + p.out, 0), parts = me ? bands.filter((b) => (me.out ? b.from : b.to) === me.name).sort((a, b) => b.value - a.value) : [], pct = (v: number, of: number) => `${Math.round((v / of) * 100)}%`;
  const read = me ? `${say(me.size)}, ${pct(me.size, all)} of all` : "", kept = me && me.in && me.out && me.in !== me.out ? `, ${say(Math.abs(me.in - me.out))} ${me.in > me.out ? "stays" : "more goes out"}` : "", split = me ? `${me.out ? "to" : "from"} ${parts.map((b) => `${me.out ? b.to : b.from} ${pct(b.value, me.size)}`).join(", ")}${kept}` : "";
  const sum = some ? `${say(all)} in all` : "", low = W < 72;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: "1.75em", marginTop: 4 }}><span style={at(0, 0, { fontWeight: 700 })}>{cut(title, W - sum.length - 2)}</span><span style={at(W - sum.length, 0, DIM)}>{sum}</span></div>
      {places.length ? (
        <div ref={pane} style={{ width: `${W}ch`, overflowX: D > W ? "auto" : undefined, overflowY: "hidden", overscrollBehaviorX: "contain" }}>
          <div
            role="slider" tabIndex={0} aria-label={`${title}. Arrow keys move from place to place`} aria-valuemin={0} aria-valuemax={real.length - 1} aria-valuenow={me ? real.indexOf(me) : 0} aria-valuetext={me ? `${me.name}: ${read}, ${split}` : sum} onKeyDown={key} onPointerLeave={(e) => { if (e.pointerType !== "touch") follow(null); }} onFocus={(e) => setFocused(e.currentTarget.matches(":focus-visible"))} onBlur={() => { setFocused(false); follow(null); }}
            style={{ position: "relative", width: `${D}ch`, height: `${H + 1}em`, outline: focused && !me ? "1px solid currentColor" : "none", outlineOffset: -1 }}
          >
            <div aria-hidden="true" style={{ position: "absolute", inset: 0, clipPath: drawn < 1 ? `inset(0 ${(1 - drawn) * 100}% 0 0)` : undefined }}>
              {drawings.map(({ b, x0, y0, w, rows, art, clip }) => (
                <pre key={b.i} onPointerEnter={() => follow(by[b.from].in ? b.to : b.from)} style={{ ...PRE, ...at(x0, y0), width: `${w}ch`, height: `${rows}em`, overflow: "hidden", clipPath: clip, color: b.hue, background: `color-mix(in srgb, ${b.hue} ${lit?.has(b.i) ? 48 : 20}%, transparent)`, opacity: lit && !lit.has(b.i) ? 0.3 : 1 }}>{art}</pre>
              ))}
              {real.map((p) => <span key={p.name} style={{ ...at(x(p.col), p.y), width: `${B}ch`, height: `${p.h}em`, overflow: "hidden", color: p.hue, background: p.hue, opacity: lit && !near.has(p.name) ? 0.35 : 1 }}>{Array.from({ length: Math.ceil(p.h) }, (_, i) => <span key={i} style={{ display: "block", height: "1em", opacity: p.hue === PLAIN ? 0 : 1 }}>██</span>)}</span>)}
            </div>
            {real.map((p) => {
              const end = p.col === last && last > 0, start = p.col === 0, tall = p.h >= 1.9, name = cut(p.name, 16), v = say(p.size), off = lit && !near.has(p.name), y = p.y + p.h / 2, seen = drawn >= (p.col / Math.max(1, last)) * 0.96, bold = on === p.name ? { fontWeight: 700 } : undefined;
              const spot: CSSProperties = start ? { ...at(0, y - (tall || !end ? 1.05 : 0.5)), width: `${L - 1}ch`, textAlign: "right" } : end ? at(x(p.col) + B + 1, y - 1.05) : at(x(p.col), p.y - 1.25);
              return <span key={p.name} aria-hidden="true" onPointerEnter={() => follow(p.name)} onPointerDown={() => follow(p.name)} style={{ ...spot, opacity: !seen ? 0 : off ? 0.45 : 1, lineHeight: 1.05, cursor: "default" }}>{start || end ? <><span style={bold}>{name}</span>{"\n"}<span style={DIM}>{v}</span></> : <><span style={bold}>{name}</span><span style={DIM}>{` ${v}`}</span></>}</span>;
            })}
          </div>
        </div>
      ) : <div style={{ ...DIM, padding: "1em 0 2em" }}>Nothing flows yet.</div>}
      <pre aria-hidden="true" hidden={!places.length} style={PRE}><span style={LINE}>{"─".repeat(W)}</span></pre>
      <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: low ? "3.25em" : "2em", marginBottom: 4 }}>
        {me ? <><span style={at(0, 0.5)}><b>{cut(me.name, 16)}</b>{`  ${read}`}</span><span style={at(low ? 0 : Math.min(16, me.name.length) + read.length + 5, low ? 1.75 : 0.5, DIM)}>{cut(split, low ? W : W - me.name.length - read.length - 6)}</span></> : places.length ? <span style={at(0, 0.5, DIM)}>{D > W ? "Slide sideways for the rest" : "Point at a place to follow it"}</span> : null}
      </div>
      <div style={HIDE}><table><caption>{title}</caption><thead><tr><th scope="col">From</th><th scope="col">To</th><th scope="col">Amount</th></tr></thead><tbody>{bands.map((b) => <tr key={b.i}><td>{b.from}</td><td>{b.to}</td><td>{say(b.value)}</td></tr>)}</tbody></table></div>
    </div>
  );
}
