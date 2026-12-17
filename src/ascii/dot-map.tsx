"use client";
// AsciiUI · Dot map · https://asciiui.site/components/dot-map
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from "react";

export type MapPoint = { lat: number; lon: number; label?: string; weight?: number };

export type DotMapProps = {
  /** The places to mark, in degrees. weight sizes the mark (users, requests, servers). */
  points?: MapPoint[];
  /** Connections between points, by their index in points, drawn as great-circle paths. */
  arcs?: { from: number; to: number }[];
  /** A ring that grows from each point in turn. */
  ping?: boolean;
  /** Width in characters, or "auto" to fill the container. The height follows the map's shape. */
  width?: number | "auto";
  /** What the map shows, for screen readers and the hidden table. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 marks the points and their paths. */
  palette?: string[];
  /** Frames per second at most. */
  fps?: number;
  /** Playback speed: 2 is twice as fast. */
  speed?: number;
  /** Stop the pings and the travelling dots. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim" | "pt";
type Grid = { ch: string[]; tn: Tone[] }[];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const ROW: Partial<CSSStyleDeclaration> = { display: "inline-block", height: "1em", overflow: "clip", verticalAlign: "top" };
// Dim is your --ascii-dim, or the text at 45% opacity; opacity fades a run as one, so box lines that overlap at
// their joins don't bead (a colour given in --ascii-dim makes the opacity invalid, so it falls back to 1).
const CSS: Record<Tone, string> = { fg: "", dim: "color:var(--ascii-dim,currentColor);opacity:var(--ascii-dim,0.45)", pt: "color:var(--ascii-1,#2F81F7)" };
const NORTH = 75, SOUTH = -58, MASK_W = 120, MASK_H = 50, CH = 0.6; // a character is about 0.6 of its height wide
const PING = 1600, TRIP = 2400, REST = 900;

// LAND:start (written by scripts/land-mask.ts from Natural Earth 110m land, public domain)
const LAND =
  "00003e3bc07ff800000311fffe0000" +
  "03e03febf87ff8001c063fffffff80" +
  "87ffffffbc3fe0007f8fffffffffff" +
  "efffffff3e3f0e00ffffffffffffff" +
  "07fffffdbc1c0403dfffffffffffff" +
  "07fffff8380c0007dfffffffffff78" +
  "0183fffc3f000022dfffffffffe0c0" +
  "0000ffffbf8000717fffffffffc0c0" +
  "00007fffffc0007ffffffffffff080" +
  "00003fffffc0003ffffffffffff000" +
  "00003ffffe40001ffffffffffff000" +
  "00003ffffe00001ffdf7ffffffd000" +
  "00003ffff8000078fff3ffffff3000" +
  "00001fffe000007057fbfffff62000" +
  "00001fffe000007f17fffffffa6000" +
  "00000fffc000007f00fffffff1c000" +
  "000007ff8000007ffffffffff80000" +
  "000003f0800000fffff7fffff80000" +
  "000003f0400001fffff9fffff00000" +
  "000000f0400003ffff7f1fffe80000" +
  "00000072200003ffffff0f9f800000" +
  "0000003e080003ffffbe0f1f080000" +
  "00000007000003fffff8060f080000" +
  "00000001000003ffffe00607840000" +
  "00000001ff0001fffff80601000000" +
  "000000003f8000fffff80204040000" +
  "000000003fe00073fff0000e300000" +
  "000000007fe00001ffe00006700000" +
  "000000007ff80001ffc00006e88000" +
  "000000007ffe0001ffc0000368f000" +
  "000000007fff8000ff800001803800" +
  "000000003fff0000ff800000503400" +
  "000000003fff0000ffc00000008000" +
  "000000003ffe0000ffc80000039000" +
  "000000001ffe0000ff98000007f800" +
  "000000000ffe0000ff3800000ff800" +
  "000000000ffc0000ff3000003ffc00" +
  "000000000ff800007f1000003ffe00" +
  "000000000ff000007e0000003ffe00" +
  "000000000fe000003e0000003ffe00" +
  "000000000fe000003c0000003efe00" +
  "000000000fc0000000000000003c00" +
  "000000001f80000000000000001c02" +
  "000000001e00000000000000000006" +
  "000000001e0000000000000000080c" +
  "000000001c00000000000000000008" +
  "000000001c00000000000000000000" +
  "000000001800000000000000000000" +
  "000000000c00000000000000000000" +
  "000000000000000000000000000000";
// LAND:end

const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const landAt = (x: number, y: number) => (parseInt(LAND[y * (MASK_W / 4) + (x >> 2)] ?? "0", 16) >> (3 - (x & 3))) & 1;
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
/** The cells a great circle from a to b passes through, in order, inside the map's crop. */
function greatCircle(a: MapPoint, b: MapPoint, cell: (lat: number, lon: number) => [number, number] | null) {
  const v = (p: MapPoint) => { const la = (p.lat * Math.PI) / 180, lo = (p.lon * Math.PI) / 180; return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]; };
  const A = v(a), B = v(b), d = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])));
  const out: [number, number][] = [];
  if (d < 1e-6) return out;
  for (let i = 0; i <= 240; i++) {
    const f = i / 240, s = Math.sin(d), wa = Math.sin((1 - f) * d) / s, wb = Math.sin(f * d) / s;
    const [x, y, z] = [0, 1, 2].map((k) => wa * A[k] + wb * B[k]);
    const c = cell((Math.asin(z) * 180) / Math.PI, (Math.atan2(y, x) * 180) / Math.PI);
    if (c && (!out.length || out[out.length - 1][0] !== c[0] || out[out.length - 1][1] !== c[1])) out.push(c);
  }
  return out;
}
function createClock() {
  const c = { t: 0, hold: false, tick(dt: number) { if (!c.hold) c.t += dt; }, holding(h: boolean) { c.hold = h; } };
  return c;
}

/** A world map in dots with your places marked, a ping ring from each in turn, and great-circle paths with a dot travelling along them. */
export default function DotMap({ points = [], arcs = [], ping = true, width = "auto", title = "Locations", palette, fps = 20, speed = 1, paused = false, color, className }: DotMapProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null);
  const [autoCols, setAutoCols] = useState(72);
  const [clock] = useState(createClock);
  const W = width === "auto" ? autoCols : Math.max(32, Math.round(width));
  const H = Math.max(6, Math.round((W * CH * (NORTH - SOUTH)) / 360));
  const cell = (lat: number, lon: number): [number, number] | null =>
    lat > NORTH || lat < SOUTH ? null : [Math.min(W - 1, Math.floor(((((lon + 540) % 360) - 180 + 180) / 360) * W)), Math.min(H - 1, Math.floor(((NORTH - lat) / (NORTH - SOUTH)) * H))];

  // Land at this size: a cell is land when a third or more of the mask cells under it are.
  const land = useMemo(() => Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => {
    const x0 = Math.floor((x * MASK_W) / W), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * MASK_W) / W)), y0 = Math.floor((y * MASK_H) / H), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * MASK_H) / H));
    let n = 0;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) n += landAt(i, j);
    return n * 3 >= (x1 - x0) * (y1 - y0);
  })), [W, H]);
  const valid = points.map((p) => ok(p.lat) && ok(p.lon) && cell(p.lat, p.lon) !== null);
  const shown = points.map((p, i) => ({ p, i, at: valid[i] ? cell(p.lat, p.lon)! : null })).filter((s) => s.at);
  const maxW = Math.max(0, ...points.map((p) => (ok(p.weight) ? p.weight : 0)));
  const paths = arcs.filter((a) => valid[a.from] && valid[a.to]).map((a) => greatCircle(points[a.from], points[a.to], cell));
  const moving = !paused && (ping && shown.length > 0 || paths.length > 0);

  const draw = useEffectEvent((still: boolean) => {
    const el = pre.current;
    if (!el) return;
    const g = blank(W, H), t = clock.t;
    land.forEach((r, y) => r.forEach((l, x) => l && put(g, y, x, "·", "dim")));
    // Paths dotted every other cell, with a bright dot easing along each one in turn.
    paths.forEach((path, i) => {
      path.forEach(([x, y], k) => k % 2 === 0 && put(g, y, x, "·", "pt"));
      const phase = (t + i * 700) % (TRIP + REST);
      if (!still && path.length > 1 && phase < TRIP) { const [x, y] = path[Math.round(ease(phase / TRIP) * (path.length - 1))]; put(g, y, x, "•", "fg"); }
    });
    // A ring from one point at a time: it grows and fades over PING ms.
    if (!still && ping && shown.length) {
      const { at } = shown[Math.floor(t / PING) % shown.length], f = (t % PING) / PING, r = 0.6 + f * (W >= 72 ? 1.6 : 1.1);
      const [cx, cy] = at!;
      for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++)
        for (let x = Math.floor(cx - r / CH - 1); x <= cx + r / CH + 1; x++)
          if (Math.abs(Math.hypot((x - cx) * CH, y - cy) - r) < 0.3) put(g, y, x, "○", f < 0.55 ? "pt" : "dim");
    }
    // Points by weight: a bullet for the light ones, a disc for the rest.
    const marks = shown.slice().sort((a, b) => (a.p.weight ?? 0) - (b.p.weight ?? 0));
    marks.forEach(({ p, at }) => {
      const w = maxW > 0 && ok(p.weight) ? p.weight / maxW : 1, [x, y] = at!;
      put(g, y, x, w < 0.3 ? "•" : "●", "pt");
    });
    // Labels for the five heaviest, right of the mark (or left), where they don't cover another mark or label.
    const taken = new Set(marks.flatMap(({ at }) => [-1, 0, 1].map((d) => `${at![0] + d},${at![1]}`)));
    if (W >= 72) marks.slice().reverse().filter(({ p }) => p.label).slice(0, 5).forEach(({ p, at }) => {
      const t = p.label!.length > 14 ? p.label!.slice(0, 13) + "…" : p.label!, [x, y] = at!;
      const spot = [x + 2, x - 1 - t.length].find((sx) => sx >= 0 && sx + t.length <= W && [...t].every((_, i) => !taken.has(`${sx + i},${y}`)));
      if (spot !== undefined) { put(g, y, spot, t, "fg"); [...t].forEach((_, i) => taken.add(`${spot + i},${y}`)); }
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

  // Runs while on screen and the tab is visible; holds on hover or focus. Reduced motion shows the map with no pings.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (!moving || matchMedia("(prefers-reduced-motion: reduce)").matches) { draw(true); return; }
    draw(false);
    let raf = 0, last = 0, seen = true;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      clock.tick(last ? Math.min(now - last, 100) * speed : 0);
      last = now;
      draw(false);
    };
    const run = () => { cancelAnimationFrame(raf); raf = 0; last = 0; if (seen && !document.hidden) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
    const on = () => clock.holding(true), off = () => clock.holding(el.matches(":hover") || el.contains(document.activeElement));
    io.observe(el);
    document.addEventListener("visibilitychange", run);
    el.addEventListener("pointerenter", on); el.addEventListener("pointerleave", off); el.addEventListener("focusin", on); el.addEventListener("focusout", off);
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", run); el.removeEventListener("pointerenter", on); el.removeEventListener("pointerleave", off); el.removeEventListener("focusin", on); el.removeEventListener("focusout", off); };
  }, [clock, moving, fps, speed]);

  useEffect(() => { if (!moving) draw(true); }, [points, arcs, W, moving]);

  const named = points.filter((p, i) => valid[i]).sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0)).map((p) => p.label).filter(Boolean).slice(0, 3);
  const summary = !shown.length ? `${title}: no locations on the map`
    : `${title}: ${shown.length} location${shown.length === 1 ? "" : "s"}${named.length ? `${maxW > 0 ? ", largest" : ", including"} ${named.join(", ")}` : ""}${paths.length ? `; ${paths.length} connection${paths.length === 1 ? "" : "s"}` : ""}.`;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} className={className} tabIndex={moving ? 0 : undefined} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div role="img" aria-label={summary}>
        <pre ref={pre} aria-hidden="true" style={{ ...PRE, minHeight: `${H}em` }} />
      </div>
      <table style={HIDDEN}>
        <caption>{title}</caption>
        <thead><tr>{["Place", "Latitude", "Longitude", "Weight", "Connected to"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{points.map((p, i) => <tr key={i}><th scope="row">{p.label ?? `Point ${i + 1}`}{valid[i] ? "" : " (off the map)"}</th><td>{p.lat}</td><td>{p.lon}</td><td>{ok(p.weight) ? p.weight : "–"}</td><td>{arcs.filter((a) => a.from === i || a.to === i).map((a) => points[a.from === i ? a.to : a.from]?.label ?? `Point ${(a.from === i ? a.to : a.from) + 1}`).join(", ") || "–"}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
