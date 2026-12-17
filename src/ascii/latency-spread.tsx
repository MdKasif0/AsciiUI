"use client";
// AsciiUI · Latency spread · https://asciiui.site/components/latency-spread
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from "react";

export type LatencyService = { name: string; samples: number[] };
/** Call push(name, value) for each new response time; an unknown name adds a row. */
export type LatencySpreadHandle = { push: (name: string, value: number) => void };

export type LatencySpreadProps = {
  /** One row per service, with its recent response times. */
  services?: LatencyService[];
  /** The target for p99. Drawn as a dashed line; a p99 above it turns --ascii-4. */
  limit?: number;
  /** Written after times. */
  unit?: string;
  /** How many recent samples each service keeps. */
  window?: number;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** Digits after the point in printed times. */
  decimals?: number;
  /** What the chart shows, for screen readers and the hidden table. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4; --ascii-4 marks a p99 over the limit. */
  palette?: string[];
  /** Frames per second at most while new samples settle. */
  fps?: number;
  /** Playback speed of the settling dots. */
  speed?: number;
  /** Add new samples straight away, with no dots. */
  paused?: boolean;
  /** Gets { push } for live data. */
  ref?: Ref<LatencySpreadHandle>;
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim" | "over";
type Grid = { ch: string[]; tn: Tone[] }[];
type Stats = { n: number; p5: number; p25: number; p50: number; p75: number; p95: number; p99: number };
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const CSS: Record<Tone, string> = { fg: "", dim: "color:var(--ascii-dim,color-mix(in srgb,currentColor 45%,transparent))", over: "color:var(--ascii-4,#CF222E)" };
const SETTLE = 600;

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

type Dot = { name: string; v: number; age: number };
/** Live samples, kept outside React state: push drops a dot, settle ages the dots and moves settled ones into the samples. */
type Feed = {
  store: Map<string, number[]>; dots: Dot[]; keep: number; on: { kick: () => void; draw: () => void; later: () => void };
  reset(services: LatencyService[], keep: number): void; add(name: string, v: number): void; drop(name: string, v: number): void;
  settle(dt: number): boolean; bind(on: Partial<Feed["on"]>): void;
};
function createFeed(): Feed {
  const feed: Feed = {
    store: new Map<string, number[]>(), dots: [] as Dot[], keep: 1000,
    on: { kick: () => {}, draw: () => {}, later: () => {} },
    reset(services: LatencyService[], keep: number) { feed.keep = keep; feed.store = new Map(services.map((s) => [s.name, s.samples.slice(-keep)])); feed.dots = []; },
    add(name: string, v: number) { const a = feed.store.get(name) ?? []; a.push(v); feed.store.set(name, a.length > feed.keep ? a.slice(-feed.keep) : a); },
    drop(name: string, v: number) { feed.dots.push({ name, v, age: 0 }); },
    settle(dt: number) {
      let moved = false;
      feed.dots = feed.dots.filter((d) => { d.age += dt; if (d.age < SETTLE) return true; feed.add(d.name, d.v); moved = true; return false; });
      return moved;
    },
    bind(on) { Object.assign(feed.on, on); },
  };
  return feed;
}

/** Percentiles by linear interpolation between the two nearest samples. */
function stats(samples: number[]): Stats | null {
  const s = samples.filter(Number.isFinite).sort((a, b) => a - b), n = s.length;
  if (!n) return null;
  const q = (p: number) => { const i = p * (n - 1), lo = Math.floor(i); return s[lo] + (s[Math.min(n - 1, lo + 1)] - s[lo]) * (i - lo); };
  return { n, p5: q(0.05), p25: q(0.25), p50: q(0.5), p75: q(0.75), p95: q(0.95), p99: q(0.99) };
}
/** A round step (1, 2 or 5 times a power of ten) that gives about `count` ticks up to max. */
function niceStep(max: number, count: number) {
  const raw = max / Math.max(1, count), mag = 10 ** Math.floor(Math.log10(raw)), f = raw / mag;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag;
}

/** Response-time spread per service: p5–p95 whiskers, a p25–p75 box, the median, p99 against a limit. */
export default function LatencySpread({ services = [], limit, unit = "ms", window: keep = 1000, width = "auto", decimals = 0, title = "Response times by service", palette, fps = 20, speed = 1, paused = false, ref, color, className }: LatencySpreadProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null);
  const [feed] = useState(createFeed);
  const [autoCols, setAutoCols] = useState(72);
  const [extra, setExtra] = useState<string[]>([]);
  const [live, setLive] = useState<{ from: LatencyService[]; rows: Map<string, Stats | null> } | null>(null);
  const names = [...services.map((s) => s.name), ...extra.filter((n) => !services.some((s) => s.name === n))], key = names.join("\n");
  const W = width === "auto" ? autoCols : Math.max(32, Math.round(width));
  const fmt = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const withUnit = (v: number) => `${fmt(v)}${unit ? " " + unit : ""}`;

  useEffect(() => feed.reset(services, keep), [feed, services, keep]);

  // The label and hidden table follow the live samples at most once a second.
  const refresh = useEffectEvent(() => {
    setLive({ from: services, rows: new Map([...feed.store].map(([n, a]) => [n, stats(a)])) });
  });

  const draw = useEffectEvent((dt: number) => {
    const el = pre.current;
    if (!el) return false;
    // A dot that has settled joins its service's samples, and the box and whiskers move to take it in.
    if (feed.settle(dt)) feed.on.later();
    const all = names.map((name) => ({ name, s: stats(feed.store.get(name) ?? []) }));
    // One row per service with a blank row between, so boxes on neighbouring rows never touch.
    const g = blank(W, names.length * 2 + 1), Y = (i: number) => i * 2;
    if (!all.some((r) => r.s)) { put(g, 0, 0, "┆ no samples yet", "dim"); paint(el, g.slice(0, 1)); return feed.dots.length > 0; }
    const L = Math.min(Math.max(...names.map((n) => n.length)), Math.max(6, Math.floor(W * 0.2)));
    const tags = all.map((r) => (r.s ? withUnit(r.s.p99) : "–")), R = Math.max(...tags.map((t) => t.length));
    const P = W - L - R - 6;
    const top = Math.max(...all.map((r) => r.s?.p99 ?? 0), limit ?? 0) * 1.05 || 1;
    const step = niceStep(top, Math.max(2, Math.floor(P / 12))), max = Math.ceil(top / step) * step;
    const x = (v: number) => Math.max(0, Math.min(P - 1, Math.round((v / max) * (P - 1))));
    all.forEach(({ name, s }, i) => {
      const y = Y(i);
      put(g, y, 0, name.length > L ? name.slice(0, L - 1) + "…" : name, "fg");
      const o = L + 1;
      if (s) {
        const over = limit !== undefined && s.p99 > limit, a = x(s.p5), b = x(s.p95);
        put(g, y, o + a, "─".repeat(b - a + 1), "dim");
        put(g, y, o + a, "├", "dim");
        put(g, y, o + b, "┤", "dim");
        put(g, y, o + x(s.p25), "▓".repeat(x(s.p75) - x(s.p25) + 1), "dim");
        put(g, y, o + x(s.p50), "│", "fg");
        put(g, y, o + x(s.p99), "▸", over ? "over" : "fg", x(s.p99) <= b);
      }
      if (s) put(g, y, W - R - 4, "p99", "dim");
      put(g, y, W - tags[i].length, tags[i], s && limit !== undefined && s.p99 > limit ? "over" : "fg");
    });
    for (const d of feed.dots) { const y = names.indexOf(d.name); if (y >= 0) put(g, Y(y), L + 1 + x(d.v), "·", d.age < SETTLE / 2 ? "fg" : "dim"); }
    // Axis: a rule with round ticks, their values under them, the unit after the last one.
    const axis = names.length * 2 - 1, o = L + 1;
    put(g, axis, o, "─".repeat(P), "dim");
    // The limit's label is placed first; a tick label that would touch it is left out.
    let free = 0, lo = Infinity, hi = -Infinity;
    if (limit !== undefined) {
      const lx = x(limit), text = `limit ${withUnit(limit)}`, right = lx + 2 + text.length <= P;
      lo = right ? lx : lx - text.length - 1; hi = lo + text.length + 2;
      for (let y = 0; y < axis; y++) put(g, y, o + lx, "╎", "dim", true);
      put(g, axis + 1, o + lo, right ? `╰ ${text}` : `${text} ╯`, "fg");
    }
    for (let v = 0; v <= max + 1e-9; v += step) {
      const tx = x(v), text = v === max && unit ? `${fmt(v)} ${unit}` : fmt(v), at = Math.max(0, Math.min(P - text.length, tx - Math.floor(text.length / 2)));
      put(g, axis, o + tx, "┴", "dim");
      if (at >= free && (at + text.length < lo - 1 || at > hi)) { put(g, axis + 1, o + at, text, "dim"); free = at + text.length + 1; }
    }
    if (limit !== undefined) put(g, axis, o + x(limit), "┼", "dim");
    paint(el, g);
    return feed.dots.length > 0;
  });

  useImperativeHandle(ref, () => ({
    push(name: string, value: number) {
      if (!Number.isFinite(value)) return;
      if (!feed.store.has(name)) { feed.store.set(name, []); setExtra((n) => (n.includes(name) ? n : [...n, name])); }
      if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) { feed.add(name, value); feed.on.draw(); }
      else { feed.drop(name, value); feed.on.kick(); }
      feed.on.later();
    },
  }), [feed, paused]);

  useEffect(() => {
    let t = 0;
    feed.bind({ draw: () => draw(0), later: () => { if (!t) t = globalThis.setTimeout(() => { t = 0; refresh(); }, 1000) as unknown as number; } });
    return () => clearTimeout(t);
  }, [feed]);

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(32, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // The loop runs only while dots are settling, on screen and in a visible tab; at rest nothing is drawn.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    draw(0);
    let raf = 0, last = 0, seen = true;
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      if (!draw(dt * speed)) stop();
    };
    const go = () => { if (!raf && seen && !document.hidden && feed.dots.length) { last = 0; raf = requestAnimationFrame(tick); } };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); else { stop(); draw(SETTLE); } });
    const vis = () => (document.hidden ? (stop(), draw(SETTLE)) : go());
    feed.bind({ kick: go });
    io.observe(el);
    document.addEventListener("visibilitychange", vis);
    return () => { stop(); io.disconnect(); document.removeEventListener("visibilitychange", vis); feed.bind({ kick: () => {} }); };
  }, [feed, W, key, limit, unit, decimals, fps, speed]);

  const rows = names.map((name) => ({ name, s: live && live.from === services ? (live.rows.get(name) ?? null) : stats(services.find((s) => s.name === name)?.samples ?? []) }));
  const over = rows.filter((r) => r.s && limit !== undefined && r.s.p99 > limit);
  const worst = rows.filter((r) => r.s).sort((a, b) => b.s!.p99 - a.s!.p99)[0];
  const summary = !worst ? `${title}: no samples yet` : limit === undefined ? `${title}: slowest p99 is ${worst.name} at ${withUnit(worst.s!.p99)}.`
    : over.length ? `${title}: ${over.length} of ${rows.length} over the ${withUnit(limit)} p99 limit, worst ${worst.name} at ${withUnit(worst.s!.p99)}.`
    : `${title}: all ${rows.length} within the ${withUnit(limit)} p99 limit; slowest ${worst.name} at ${withUnit(worst.s!.p99)}.`;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} className={className} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div role="img" aria-label={summary}>
        <pre ref={pre} aria-hidden="true" style={{ ...PRE, minHeight: `${names.length ? names.length * 2 + 1 : 1}em` }} />
      </div>
      <table style={HIDDEN}>
        <caption>{title} ({unit})</caption>
        <thead><tr>{["Service", "p5", "p25", "Median", "p75", "p95", "p99", "Samples"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map(({ name, s }) => <tr key={name}><th scope="row">{name}</th>{s ? [s.p5, s.p25, s.p50, s.p75, s.p95, s.p99].map((v, i) => <td key={i}>{fmt(v)}</td>) : <td colSpan={6}>No samples</td>}<td>{s?.n ?? 0}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
