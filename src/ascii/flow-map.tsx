"use client";
// AsciiUI · Flow map · https://asciiui.site/components/flow-map
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from "react";

export type FlowNode = { id: string; label: string; sub?: string; status?: "ok" | "warn" | "down"; column?: number };
export type FlowEdge = { from: string; to: string; rps?: number };

export type FlowMapProps = {
  /** The boxes. column places one by hand; without it, a node goes one column right of its furthest source. */
  nodes?: FlowNode[];
  /** The connections, from one node id to another. rps sets how fast packets travel. */
  edges?: FlowEdge[];
  /** A node id whose path upstream and downstream stays bright while the rest dims. */
  highlight?: string;
  /** Controlled story step: traffic reaches column step (0 = nothing yet). Leave out to show everything. */
  step?: number;
  /** Send packets along the edges. */
  autoplay?: boolean;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** What the diagram shows, for screen readers and the hidden table. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-2 ok, --ascii-3 warn, --ascii-4 down. */
  palette?: string[];
  /** Frames per second at most. */
  fps?: number;
  /** Playback speed: 2 is twice as fast. */
  speed?: number;
  /** Stop the packets. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim" | "ok" | "warn" | "down";
type Grid = { ch: string[]; tn: Tone[] }[];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const ROW: Partial<CSSStyleDeclaration> = { display: "inline-block", height: "1em", overflow: "clip", verticalAlign: "top" };
// Dim is your --ascii-dim, or the text at 45% opacity applied to a run as a whole (a colour in --ascii-dim makes the
// opacity invalid, so it falls back to 1).
const CSS: Record<Tone, string> = { fg: "", dim: "color:var(--ascii-dim,currentColor);opacity:var(--ascii-dim,0.45)", ok: "color:var(--ascii-2,#2DA44E)", warn: "color:var(--ascii-3,#BF8700)", down: "color:var(--ascii-4,#CF222E)" };
// Line glyphs by the sides they connect: up 1, right 2, down 4, left 8.
const LINES: Record<number, string> = { 1: "│", 2: "─", 3: "└", 4: "│", 5: "│", 6: "┌", 7: "├", 8: "─", 9: "┘", 10: "─", 11: "┴", 12: "┐", 13: "┤", 14: "┬", 15: "┼" };
const BOX_H = 4;

const blank = (w: number, h: number): Grid => Array.from({ length: h }, () => ({ ch: Array(w).fill(" "), tn: Array(w).fill("fg") }));
function put(g: Grid, y: number, x: number, text: string, tone: Tone) {
  const r = g[y];
  if (r) [...text].forEach((c, i) => { if (x + i >= 0 && x + i < r.ch.length) { r.ch[x + i] = c; r.tn[x + i] = tone; } });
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
const cut = (s: string, n: number) => (n <= 0 ? "" : s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);

/** Columns, boxes and edge routes for the nodes at width W. Edges never run through a box: an edge that skips columns
 *  takes the free row nearest its ends through the columns in between. */
function layout(nodes: FlowNode[], edges: FlowEdge[], W: number) {
  const byId = new Map(nodes.map((n, i) => [n.id, i]));
  const ins = nodes.map(() => [] as number[]);
  edges.forEach((e) => { const a = byId.get(e.from), b = byId.get(e.to); if (a !== undefined && b !== undefined && a !== b) ins[b].push(a); });
  const depth: number[] = [], seen = new Set<number>();
  const d = (i: number): number => {
    if (depth[i] !== undefined) return depth[i];
    if (seen.has(i)) return 0; // a cycle: break it here
    seen.add(i);
    return (depth[i] = nodes[i].column ?? Math.max(-1, ...ins[i].map(d)) + 1);
  };
  nodes.forEach((_, i) => d(i));
  const C = Math.max(1, ...depth.map((v) => v + 1)), cols = Array.from({ length: C }, (_, c) => nodes.map((_, i) => i).filter((i) => depth[i] === c));
  const gap = W >= C * 18 + (C - 1) * 7 ? 7 : W >= C * 10 + (C - 1) * 5 ? 5 : 3;
  const bw = Math.max(7, Math.floor((W - (C - 1) * gap) / C)), tall = Math.max(...cols.map((c) => c.length * (BOX_H + 1) - 1));
  const H = tall + 2, box = nodes.map(() => ({ x: 0, y: 0 }));
  cols.forEach((c, k) => { const top = 1 + Math.floor((tall - (c.length * (BOX_H + 1) - 1)) / 2); c.forEach((i, j) => (box[i] = { x: k * (bw + gap), y: top + j * (BOX_H + 1) })); });
  const busy = (x: number, y: number) => nodes.some((_, i) => x >= box[i].x && x < box[i].x + bw && y >= box[i].y && y < box[i].y + BOX_H);
  // One vertical lane per source in each gap (so a fan-out shares a trunk), and one per target for long edges.
  const lanes = new Map<string, number>(), used = new Map<number, number>();
  const lane = (k: number, key: string) => {
    if (!lanes.has(key)) { const n = used.get(k) ?? 0; used.set(k, n + 1); lanes.set(key, k * (bw + gap) + bw + 1 + Math.min(n, Math.max(0, gap - 3))); }
    return lanes.get(key)!;
  };
  const routes = edges.map((e) => {
    const a = byId.get(e.from), b = byId.get(e.to);
    if (a === undefined || b === undefined || depth[b] <= depth[a]) return null;
    const sy = box[a].y + 1, ty = box[b].y + 1, m1 = lane(depth[a], `s${a}`), m2 = depth[b] - depth[a] > 1 ? lane(depth[b] - 1, `t${b}`) : m1;
    let r = sy;
    if (m2 !== m1) {
      const free = (y: number) => { for (let x = m1; x <= m2; x++) if (busy(x, y)) return false; return true; };
      r = Array.from({ length: H }, (_, y) => y).filter(free).sort((p, q) => Math.abs(p - (sy + ty) / 2) - Math.abs(q - (sy + ty) / 2))[0] ?? H - 1;
    }
    const pts: [number, number][] = [];
    const seg = (x: number, y: number) => { const [px, py] = pts[pts.length - 1]; for (let cx = px; cx !== x; cx += Math.sign(x - cx)) pts.push([cx + Math.sign(x - cx), py]); for (let cy = py; cy !== y; cy += Math.sign(y - cy)) pts.push([x, cy + Math.sign(y - cy)]); };
    pts.push([box[a].x + bw, sy]);
    seg(m1, sy); seg(m1, r); seg(m2, r); seg(m2, ty); seg(box[b].x - 1, ty);
    return { a, b, pts, rps: e.rps };
  });
  return { box, bw, H, depth, routes, C };
}
function createClock() {
  const c = {
    t: 0, hold: false, flash: new Map<string, number>(), last: new Map<string, string>(),
    tick(dt: number) { if (!c.hold) c.t += dt; },
    holding(h: boolean) { c.hold = h; },
    mark(id: string, status: string) { const was = c.last.get(id); if (was !== undefined && was !== status) c.flash.set(id, c.t); c.last.set(id, status); },
    flashing: () => [...c.flash.values()].some((f) => c.t - f < 800),
  };
  return c;
}

/** Services in columns with routed edges, packets travelling at their traffic's pace, and a path that lights up on click or focus. */
export default function FlowMap({ nodes = [], edges = [], highlight, step, autoplay = true, width = "auto", title = "How a request flows", palette, fps = 20, speed = 1, paused = false, color, className }: FlowMapProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null);
  const [autoCols, setAutoCols] = useState(72);
  const [picked, setPicked] = useState<string | null>(null);
  const [clock] = useState(createClock);
  const W = width === "auto" ? autoCols : Math.max(40, Math.round(width));
  const L = useMemo(() => layout(nodes, edges, W), [nodes, edges, W]);
  const focusId = picked ?? highlight ?? null;
  // The lit path: everything upstream and downstream of the focused node.
  const lit = useMemo(() => {
    const at = nodes.findIndex((n) => n.id === focusId);
    if (at < 0) return null;
    const on = new Set([at]), walk = (i: number, dir: "a" | "b") => L.routes.forEach((r) => { if (r && r[dir === "a" ? "b" : "a"] === i && !on.has(r[dir])) { on.add(r[dir]); walk(r[dir], dir); } });
    walk(at, "a"); walk(at, "b");
    return on;
  }, [nodes, focusId, L]);
  const maxRps = Math.max(1, ...edges.map((e) => e.rps ?? 0));
  const moving = autoplay && !paused && L.routes.some(Boolean);

  const draw = useEffectEvent((still: boolean) => {
    const el = pre.current;
    if (!el) return;
    const g = blank(W, nodes.length ? L.H : 1), t = clock.t;
    if (!nodes.length) { put(g, 0, 0, "┆ no nodes", "dim"); paint(el, g); return; }
    const reached = (i: number) => step === undefined || L.depth[i] < step;
    const bright = (i: number) => (!lit || lit.has(i)) && reached(i);
    // Edges: connection bits per cell, then one glyph per cell, so joins and merges come out right.
    const bits = new Map<string, number>(), tone = new Map<string, Tone>();
    L.routes.forEach((r) => {
      if (!r) return;
      const on = bright(r.a) && bright(r.b) && (step === undefined || L.depth[r.a] < step - 1);
      r.pts.forEach(([x, y], k) => {
        const key = `${x},${y}`, nb = (p?: [number, number]) => (!p ? 0 : p[0] > x ? 2 : p[0] < x ? 8 : p[1] > y ? 4 : 1);
        bits.set(key, (bits.get(key) ?? 0) | nb(r.pts[k - 1]) | nb(r.pts[k + 1]) | (k === 0 ? 8 : 0));
        if (on || !tone.has(key)) tone.set(key, on ? "fg" : "dim");
      });
      const [ex, ey] = r.pts[r.pts.length - 1];
      bits.set(`${ex},${ey}`, -1);
    });
    bits.forEach((b, key) => { const [x, y] = key.split(",").map(Number); put(g, y, x, b < 0 ? "─" : LINES[b] ?? "─", tone.get(key)!); });
    // Boxes: border (flashing twice on a status change), status dot, label and sub-line.
    nodes.forEach((n, i) => {
      const { x, y } = L.box[i], on = bright(i), st = n.status ?? "ok", f = t - (clock.flash.get(n.id) ?? -1e9);
      const border: Tone = !on ? "dim" : f >= 0 && f < 800 && Math.floor(f / 200) % 2 === 0 ? st : "fg";
      put(g, y, x, "┌" + "─".repeat(L.bw - 2) + "┐", border);
      put(g, y + 1, x, "│", border); put(g, y + 1, x + L.bw - 1, "│", border);
      put(g, y + 2, x, "│", border); put(g, y + 2, x + L.bw - 1, "│", border);
      put(g, y + 3, x, "└" + "─".repeat(L.bw - 2) + "┘", border);
      put(g, y + 1, x + 2, "●", on ? st : "dim");
      put(g, y + 1, x + 4, cut(n.label, L.bw - 5), on ? "fg" : "dim");
      if (n.sub) put(g, y + 2, x + 2, cut(n.sub, L.bw - 4), "dim");
    });
    // Packets: two per edge, at a pace set by its traffic. Into a node that is down they turn red.
    if (!still) L.routes.forEach((r, k) => {
      if (!r || !bright(r.a) || !bright(r.b) || (step !== undefined && L.depth[r.a] >= step - 1)) return;
      const pace = 4 + 16 * ((r.rps ?? maxRps / 2) / maxRps), n = r.pts.length;
      for (const off of [0, 0.5]) { const [x, y] = r.pts[Math.floor((((t / 1000) * pace) / n + off + k * 0.17) % 1 * n)]; put(g, y, x, "•", nodes[r.b].status === "down" ? "down" : "fg"); }
    });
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

  // A node whose status changes flashes its border twice.
  useEffect(() => nodes.forEach((n) => clock.mark(n.id, n.status ?? "ok")), [nodes, clock]);

  // Packets run while on screen and the tab is visible; they hold on hover or focus. Reduced motion: no packets.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!moving || reduced) { draw(true); if (reduced || !clock.flashing()) return; }
    let raf = 0, last = 0, seen = true;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      clock.tick(last ? Math.min(now - last, 100) * speed : 0);
      last = now;
      draw(!moving);
      if (!moving && !clock.flashing()) { cancelAnimationFrame(raf); raf = 0; }
    };
    const run = () => { cancelAnimationFrame(raf); raf = 0; last = 0; if (seen && !document.hidden) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
    const on = () => clock.holding(true), off = () => clock.holding(el.matches(":hover") || el.contains(document.activeElement));
    io.observe(el);
    document.addEventListener("visibilitychange", run);
    el.addEventListener("pointerenter", on); el.addEventListener("pointerleave", off); el.addEventListener("focusin", on); el.addEventListener("focusout", off);
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", run); el.removeEventListener("pointerenter", on); el.removeEventListener("pointerleave", off); el.removeEventListener("focusin", on); el.removeEventListener("focusout", off); };
  }, [clock, moving, fps, speed, nodes]);

  useEffect(() => draw(!moving), [L, lit, step, moving]);

  const down = nodes.filter((n) => n.status === "down"), warn = nodes.filter((n) => n.status === "warn");
  const main = nodes.length ? L.routes.filter(Boolean).length : 0;
  const summary = !nodes.length ? `${title}: no nodes` : `${title}: ${nodes.length} services, ${main} connections. ${down.length ? `Down: ${down.map((n) => n.label).join(", ")}. ` : ""}${warn.length ? `Warning: ${warn.map((n) => n.label).join(", ")}. ` : ""}${!down.length && !warn.length ? "All healthy." : ""}`.trim();
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} className={className} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div role="img" aria-label={summary}>
        <pre ref={pre} aria-hidden="true" style={{ ...PRE, minHeight: `${nodes.length ? L.H : 1}em` }} />
      </div>
      {nodes.map((n, i) => (
        <button key={n.id} type="button" aria-pressed={focusId === n.id} aria-label={`${n.label}, ${n.status ?? "ok"}: show its path`}
          onClick={() => setPicked((p) => (p === n.id ? null : n.id))} onFocus={() => setPicked(n.id)} onBlur={() => setPicked(null)}
          style={{ ...PRE, position: "absolute", left: `${L.box[i].x}ch`, top: `${L.box[i].y}em`, width: `${L.bw}ch`, height: `${BOX_H}em`, padding: 0, border: 0, background: "transparent", color: "inherit", cursor: "pointer" }} />
      ))}
      <table style={HIDDEN}>
        <caption>{title}</caption>
        <thead><tr>{["Service", "Status", "Receives from", "Sends to"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{nodes.map((n) => <tr key={n.id}><th scope="row">{n.label}{n.sub ? ` (${n.sub})` : ""}</th><td>{n.status ?? "ok"}</td><td>{edges.filter((e) => e.to === n.id).map((e) => `${nodes.find((m) => m.id === e.from)?.label ?? e.from}${e.rps ? ` at ${e.rps} rps` : ""}`).join(", ") || "–"}</td><td>{edges.filter((e) => e.from === n.id).map((e) => nodes.find((m) => m.id === e.to)?.label ?? e.to).join(", ") || "–"}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
