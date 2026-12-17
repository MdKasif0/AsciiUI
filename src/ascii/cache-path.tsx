"use client";
// AsciiUI · Cache path · https://asciiui.site/components/cache-path
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from "react";

export type CachePathProps = {
  /** Where requests come from, one box each. */
  regions?: string[];
  /** What the edge caches, each with how long it stays fresh, in seconds. */
  paths?: { path: string; ttl: number }[];
  /** The requests to play, in order. Leave out for a seeded mix (popular paths more often). */
  requests?: { region: string; path: string }[];
  /** How long a trip to origin takes, in ms (shown on misses). */
  originMs?: number;
  /** How long the edge takes to answer from cache, in ms (shown on hits). */
  edgeMs?: number;
  /** Simulated seconds per real second, so a 60 s TTL can expire while you watch. */
  timeScale?: number;
  /** How many requests one run plays before it starts again with an empty cache. */
  runLength?: number;
  /** Seed for the request mix. */
  seed?: number;
  /** Controlled story step: show the cache after this many requests. */
  step?: number;
  /** Play requests one after another. */
  autoplay?: boolean;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** What the diagram shows, for screen readers and the hidden table. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-2 hits and fresh, --ascii-3 misses and stale. */
  palette?: string[];
  /** Frames per second at most. */
  fps?: number;
  /** Playback speed: 2 is twice as fast. */
  speed?: number;
  /** Stop where it is. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim" | "hit" | "miss";
type Grid = { ch: string[]; tn: Tone[] }[];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const ROW: Partial<CSSStyleDeclaration> = { display: "inline-block", height: "1em", overflow: "clip", verticalAlign: "top" };
// Dim is your --ascii-dim, or the text at 45% opacity applied to a run as a whole (a colour in --ascii-dim makes the
// opacity invalid, so it falls back to 1).
const CSS: Record<Tone, string> = { fg: "", dim: "color:var(--ascii-dim,currentColor);opacity:var(--ascii-dim,0.45)", hit: "color:var(--ascii-2,#2DA44E)", miss: "color:var(--ascii-3,#BF8700)" };
const LINES: Record<number, string> = { 1: "│", 2: "─", 3: "└", 4: "│", 5: "│", 6: "┌", 7: "├", 8: "─", 9: "┘", 10: "─", 11: "┴", 12: "┐", 13: "┤", 14: "┬", 15: "┼" };
const EVERY = 750, HIT_TRIP = 700, MISS_TRIP = 1500, HOLD = 3000;

const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
function mulberry32(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const blank = (w: number, h: number): Grid => Array.from({ length: h }, () => ({ ch: Array(w).fill(" "), tn: Array(w).fill("fg") }));
function put(g: Grid, y: number, x: number, text: string, tone: Tone) {
  const r = g[y];
  if (r) [...text].forEach((c, i) => { if (x + i >= 0 && x + i < r.ch.length) { r.ch[x + i] = c; r.tn[x + i] = tone; } });
}
function frame(g: Grid, x: number, y: number, w: number, h: number, tone: Tone) {
  put(g, y, x, "┌" + "─".repeat(w - 2) + "┐", tone);
  for (let r = 1; r < h - 1; r++) { put(g, y + r, x, "│", tone); put(g, y + r, x + w - 1, "│", tone); }
  put(g, y + h - 1, x, "└" + "─".repeat(w - 2) + "┘", tone);
}
/** Writes the grid into the <pre>: a clipped inline-block per row, a span per run of a tone, a newline between rows. */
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

/** Requests from regions to an edge cache and on to origin when they miss: per-path freshness, TTLs draining, and the hit ratio. */
export default function CachePath({ regions = [], paths = [], requests, originMs = 180, edgeMs = 12, timeScale = 10, runLength = 36, seed = 1, step, autoplay = true, width = "auto", title = "How the edge cache serves requests", palette, fps = 20, speed = 1, paused = false, color, className }: CachePathProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null);
  const [autoCols, setAutoCols] = useState(72);
  const [clock] = useState(createClock);
  const W = width === "auto" ? autoCols : Math.max(40, Math.round(width));
  const R = regions.length, P = paths.length, N = R && P ? Math.max(1, runLength) : 0;

  // The run: each request's region, path and whether the edge had it fresh, replayed from an empty cache.
  const run = useMemo(() => {
    const rnd = mulberry32(seed), weights = paths.map((_, k) => 1 / (k + 1)), sum = weights.reduce((a, b) => a + b, 0);
    const cachedAt = paths.map(() => -Infinity);
    return Array.from({ length: N }, (_, k) => {
      const given = requests?.length ? requests[k % requests.length] : null;
      let p = given ? paths.findIndex((q) => q.path === given.path) : 0;
      if (!given) { let r = rnd() * sum; while (p < P - 1 && (r -= weights[p]) > 0) p++; }
      const region = given ? Math.max(0, regions.indexOf(given.region)) : Math.floor(rnd() * R);
      const at = ((k * EVERY) / 1000) * timeScale, hit = p >= 0 && at - cachedAt[p] < paths[p].ttl;
      if (p >= 0 && !hit) cachedAt[p] = at;
      return { region, p, hit, at };
    });
  }, [regions, paths, requests, seed, N, P, R, timeScale]);
  const total = N * EVERY + MISS_TRIP + HOLD;

  // Layout: regions on the left, the edge and its table in the middle, origin on the right, wires between.
  const narrow = W < 60, rw = Math.min(narrow ? 10 : 14, Math.max(8, ...regions.map((r) => r.length + 4))), ow = narrow ? 9 : 10;
  const ew = Math.max(14, Math.min(40, W - rw - ow - (narrow ? 4 : 12))), gap1 = Math.max(2, Math.floor((W - rw - ew - ow) / 2)), ex = rw + gap1, ox = W - ow;
  const eh = P + 4, H = Math.max(R * 3, eh, 4), ey = Math.floor((H - eh) / 2), my = ey + Math.floor(eh / 2), oy = my - 1;
  const ry = (i: number) => Math.floor((H - R * 3) / 2) + i * 3;
  const trunk = rw + Math.floor(gap1 / 2);
  const wires = regions.map((_, i) => {
    const pts: [number, number][] = [], y = ry(i) + 1;
    for (let x = rw; x <= trunk; x++) pts.push([x, y]);
    for (let yy = y; yy !== my; ) { yy += Math.sign(my - yy); pts.push([trunk, yy]); }
    for (let x = trunk + 1; x < ex; x++) pts.push([x, my]);
    return pts;
  });
  const toOrigin = Array.from({ length: Math.max(0, ox - ex - ew) }, (_, k): [number, number] => [ex + ew + k, my]);

  const draw = useEffectEvent(() => {
    const el = pre.current;
    if (!el) return;
    const g = blank(W, N ? H + 3 : 1), t = clock.t;
    if (!N) { put(g, 0, 0, "┆ no regions or paths", "dim"); paint(el, g); return; }
    const started = Math.min(N, Math.floor(t / EVERY) + 1), simNow = ((t / 1000) * timeScale);
    // Wires, joined into one trunk.
    const bits = new Map<string, number>();
    const join = (pts: [number, number][]) => pts.forEach(([x, y], k) => { const nb = (p?: [number, number]) => (!p ? 0 : p[0] > x ? 2 : p[0] < x ? 8 : p[1] > y ? 4 : 1); bits.set(`${x},${y}`, (bits.get(`${x},${y}`) ?? 0) | nb(pts[k - 1]) | nb(pts[k + 1]) | (k === 0 ? 8 : 0) | (k === pts.length - 1 ? 2 : 0)); });
    wires.forEach(join); join(toOrigin);
    bits.forEach((b, key) => { const [x, y] = key.split(",").map(Number); put(g, y, x, LINES[b] ?? "─", "dim"); });
    regions.forEach((r, i) => { frame(g, 0, ry(i), rw, 3, "fg"); put(g, ry(i) + 1, 2, cut(r, rw - 4), "fg"); });
    frame(g, ox, oy, ow, 4, "fg"); put(g, oy + 1, ox + 2, "origin", "fg"); put(g, oy + 2, ox + 2, `${originMs} ms`.slice(0, ow - 3), "dim");
    // The edge and its table: path, state, TTL left as ●○, hits.
    frame(g, ex, ey, ew, eh, "fg");
    put(g, ey + 1, ex + 2, "edge", "fg");
    // Narrow: no state word (the dots carry it: green fresh, amber stale, dim empty) and four dots instead of six.
    const D = narrow ? 4 : 6, sw = narrow ? 0 : 7, pw = ew - 4 - sw - (D + 1) - 4;
    put(g, ey + 2, ex + 2, "path", "dim"); if (sw) put(g, ey + 2, ex + 3 + pw, "state", "dim"); put(g, ey + 2, ex + 3 + pw + sw, "ttl", "dim"); put(g, ey + 2, ex + ew - 6, "hits", "dim");
    paths.forEach((q, k) => {
      const past = run.slice(0, started).filter((rq) => rq.p === k), lastFill = [...past].reverse().find((rq) => !rq.hit);
      const age = lastFill ? simNow - lastFill.at : Infinity, state = !lastFill ? "empty" : age < q.ttl ? "fresh" : "stale";
      const left = state === "fresh" ? Math.ceil((1 - age / q.ttl) * D) : 0, y = ey + 3 + k;
      put(g, y, ex + 2, cut(q.path, pw), "fg");
      if (sw) put(g, y, ex + 3 + pw, state.padEnd(6), state === "fresh" ? "hit" : state === "stale" ? "miss" : "dim");
      put(g, y, ex + 3 + pw + sw, "●".repeat(left), "hit"); put(g, y, ex + 3 + pw + sw + left, "○".repeat(D - left), state === "stale" ? "miss" : "dim");
      const hits = String(past.filter((rq) => rq.hit).length);
      put(g, y, ex + ew - 2 - hits.length, hits, "fg");
    });
    // Requests in flight: a hit goes to the edge and back; a miss goes on to origin and back, slower.
    let latest = -1;
    run.forEach((rq, k) => {
      const age = t - k * EVERY, trip = rq.hit ? HIT_TRIP : MISS_TRIP;
      if (age < 0) return;
      if (age >= trip) { latest = k; return; }
      const route = rq.hit ? [...wires[rq.region], ...[...wires[rq.region]].reverse()] : [...wires[rq.region], ...toOrigin, ...[...toOrigin].reverse(), ...[...wires[rq.region]].reverse()];
      const [x, y] = route[Math.min(route.length - 1, Math.floor(ease(age / trip) * route.length))];
      put(g, y, x, "•", rq.hit ? "hit" : "miss");
    });
    // The hit ratio so far, and the last answer.
    const done = run.slice(0, latest + 1), hits = done.filter((rq) => rq.hit).length, ratio = done.length ? hits / done.length : 0;
    const tail = `${Math.round(ratio * 100)}%  ${hits} hit${hits === 1 ? "" : "s"} · ${done.length - hits} miss${done.length - hits === 1 ? "" : "es"}`;
    const mw = Math.max(6, W - 11 - tail.length - 2), fill = Math.round(ratio * mw);
    put(g, H + 1, 0, "hit ratio", "dim"); put(g, H + 1, 10, "█".repeat(fill), "hit"); put(g, H + 1, 10 + fill, "░".repeat(mw - fill), "dim"); put(g, H + 1, W - tail.length, tail, "fg");
    if (latest >= 0) {
      const rq = run[latest], tag = rq.hit ? `HIT ${edgeMs} ms` : `MISS ${originMs} ms`, what = `${regions[rq.region]}  ${paths[rq.p]?.path ?? "?"}`;
      put(g, H + 2, 0, cut(what, W - tag.length - 2), "dim"); put(g, H + 2, W - tag.length, tag, rq.hit ? "hit" : "miss");
    }
    paint(el, g);
  });

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(40, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // Plays while on screen and the tab is visible; holds on hover or focus. Reduced motion, step or no autoplay: a still.
  const still = step !== undefined ? Math.max(0, Math.min(N, step)) * EVERY - EVERY + MISS_TRIP : N * EVERY + MISS_TRIP;
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (step !== undefined || !autoplay || matchMedia("(prefers-reduced-motion: reduce)").matches) { clock.set(Math.max(0, still)); draw(); return; }
    if (paused) { draw(); return; }
    let raf = 0, lastT = 0, seen = true;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (lastT && now - lastT < 1000 / fps - 2) return;
      clock.tick(lastT ? Math.min(now - lastT, 100) * speed : 0, total);
      lastT = now;
      draw();
    };
    const go = () => { cancelAnimationFrame(raf); raf = 0; lastT = 0; if (seen && !document.hidden) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); });
    const on = () => clock.holding(true), off = () => clock.holding(el.matches(":hover") || el.contains(document.activeElement));
    io.observe(el);
    document.addEventListener("visibilitychange", go);
    el.addEventListener("pointerenter", on); el.addEventListener("pointerleave", off); el.addEventListener("focusin", on); el.addEventListener("focusout", off);
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", go); el.removeEventListener("pointerenter", on); el.removeEventListener("pointerleave", off); el.removeEventListener("focusin", on); el.removeEventListener("focusout", off); };
  }, [clock, step, still, autoplay, paused, total, fps, speed]);

  useEffect(() => draw(), [run, W]);

  const hits = run.filter((rq) => rq.hit).length;
  const summary = !N ? `${title}: no regions or paths` : `${title}: ${hits} of ${N} requests served from the edge (${Math.round((hits / N) * 100)}%) in ${edgeMs} ms; misses go to origin and take ${originMs} ms.`;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} className={className} tabIndex={autoplay && step === undefined ? 0 : undefined} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div role="img" aria-label={summary}>
        <pre ref={pre} aria-hidden="true" style={{ ...PRE, minHeight: `${N ? H + 3 : 1}em` }} />
      </div>
      <table style={HIDDEN}>
        <caption>{title}</caption>
        <thead><tr>{["Path", "Fresh for", "Hits", "Misses"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{paths.map((q, k) => <tr key={k}><th scope="row">{q.path}</th><td>{q.ttl} s</td><td>{run.filter((rq) => rq.p === k && rq.hit).length}</td><td>{run.filter((rq) => rq.p === k && !rq.hit).length}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
