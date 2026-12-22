"use client";
// AsciiUI · Treemap · https://asciiui.site/components/treemap
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

export type TreemapItem = { name: string; /** Leave it out when there are items inside: it is their sum. */ value?: number; items?: TreemapItem[]; note?: string };
export type TreemapProps = {
  items?: TreemapItem[];
  title?: string;
  /** Write values as bytes: 48200 is 48.2 kB. */
  bytes?: boolean;
  /** Text before and after each number: "$", " h". */
  prefix?: string;
  suffix?: string;
  /** Names of the items gone into, if you decide that yourself: ["Photos", "2026"]. */
  path?: string[];
  onPathChange?: (path: string[]) => void;
  onSelect?: (item: TreemapItem, path: string[]) => void;
  /** Rows the map takes. */
  height?: number;
  /** Width in characters, or "auto" to fill the container, up to 110. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: the largest four get one each, the rest stay plain. */
  palette?: string[];
  /** Speed of going in and out: 2 is twice as fast. */
  speed?: number;
  /** Go in and out at once. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const SHEET: CSSProperties = { position: "relative", minWidth: 0, fontFamily: FONT, lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none" };
/** A place on the grid, in characters and rows. */
const at = (x: number, y: number, more?: CSSProperties): CSSProperties => ({ position: "absolute", left: `${x}ch`, top: `${y}em`, whiteSpace: "pre", ...more });
const BUTTON: CSSProperties = { fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", lineHeight: 1, letterSpacing: 0, color: "inherit", textAlign: "left", whiteSpace: "pre", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", position: "relative" };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const TONES = ["var(--ascii-1, #2F81F7)", "var(--ascii-2, #2DA44E)", "var(--ascii-3, #BF8700)", "var(--ascii-4, #CF222E)"], HATCH = ["░", "╱", "·", "╲"], PLAIN = "color-mix(in srgb, currentColor 60%, transparent)";
type Tile = { item: TreemapItem; size: number; tone: number; x: number; y: number; w: number; h: number; rest?: number };
const sizeOf = (v: TreemapItem): number => (v.items?.length ? v.items.reduce((a, c) => a + sizeOf(c), 0) : Math.max(0, v.value ?? 0));

/** Fills a rectangle with tiles as near to square as they go, largest first. Units are rows, so a character counts 0.6 across. */
function lay(sizes: number[], w: number, h: number) {
  const all = sizes.reduce((a, b) => a + b, 0), area = sizes.map((s) => (s / all) * w * h), out: { x: number; y: number; w: number; h: number }[] = [];
  let x = 0, y = 0, W = w, H = h, i = 0;
  const worst = (row: number[], side: number) => { const s = row.reduce((a, b) => a + b, 0); return Math.max(...row.map((a) => Math.max((side * side * a) / (s * s), (s * s) / (side * side * a)))); };
  while (i < area.length) {
    const side = Math.min(W, H), row = [area[i]];
    while (i + row.length < area.length && worst([...row, area[i + row.length]], side) <= worst(row, side)) row.push(area[i + row.length]);
    const thick = row.reduce((a, b) => a + b, 0) / side;
    let at = 0;
    for (const a of row) { const len = a / thick; out.push(W >= H ? { x, y: y + at, w: thick, h: len } : { x: x + at, y, w: len, h: thick }); at += len; }
    if (W >= H) { x += thick; W -= thick; } else { y += thick; H -= thick; }
    i += row.length;
  }
  return out;
}

/** What takes up the room: every tile as large as its share, hatched as well as coloured. Press one to go inside it, and the trail above leads back out. */
export default function Treemap({ items = [], title = "All", bytes = false, prefix = "", suffix = "", path, onPathChange, onSelect, height = 18, width = "auto", palette, speed = 1, paused = false, color, className }: TreemapProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), map = useRef<HTMLDivElement>(null), from = useRef<{ x: number; y: number; w: number; h: number; out: boolean } | null>(null);
  const [autoCols, setAutoCols] = useState(72), [own, setOwn] = useState<string[]>([]), [on, setOn] = useState<number | null>(null), [say, setSay] = useState("");
  const W = Math.min(110, width === "auto" ? autoCols : Math.max(28, Math.round(width))), H = Math.max(8, Math.round(height)), trail = path ?? own;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(28, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // The first four in size keep their colour all the way down, so what is inside a blue tile is blue.
  const top = useMemo(() => [...items].sort((a, b) => sizeOf(b) - sizeOf(a)), [items]);
  const level = trail.reduce<{ list: TreemapItem[]; tone: number }>((at, name) => { const v = at.list.find((c) => c.name === name); return v?.items ? { list: v.items, tone: at.list === items ? top.indexOf(v) : at.tone } : at; }, { list: items, tone: -1 });
  const total = level.list.reduce((a, v) => a + sizeOf(v), 0), whole = items.reduce((a, v) => a + sizeOf(v), 0);
  const tiles = (() => {
    const sorted = level.list.map((item) => ({ item, size: sizeOf(item) })).filter((v) => v.size > 0).sort((a, b) => b.size - a.size), all = sorted.reduce((a, v) => a + v.size, 0);
    // What would be too small to press is gathered into one tile.
    const least = (40 / (W * H)) * all, big = sorted.filter((v) => v.size >= least), small = sorted.slice(big.length), rest = small.length > 1 ? small.reduce((a, v) => a + v.size, 0) : 0, list = rest ? [...big, { item: { name: `${small.length} smaller`, items: small.map((v) => v.item) }, size: Math.max(rest, least), rest: small.length }] : sorted;
    if (!list.length) return [];
    // Edges are rounded to whole characters and rows, all the same way, so tiles meet exactly.
    return lay(list.map((v) => v.size), W * 0.6, H).map((r, i): Tile => { const x0 = Math.round(r.x / 0.6), x1 = Math.round((r.x + r.w) / 0.6), y0 = Math.round(r.y), y1 = Math.round(r.y + r.h); return { ...list[i], x: x0, y: y0, w: x1 - x0, h: y1 - y0, tone: "rest" in list[i] ? -1 : level.tone >= 0 ? level.tone : top.indexOf(list[i].item) }; }).filter((t) => t.w > 0 && t.h > 0);
  })();

  // Going in, the tile you pressed grows to the whole map. Coming out, the map shrinks back.
  const where = trail.join("/");
  useEffect(() => {
    const el = map.current, r = from.current;
    from.current = null;
    if (!el || !r || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const a = `inset(${(r.y / H) * 100}% ${(1 - (r.x + r.w) / W) * 100}% ${(1 - (r.y + r.h) / H) * 100}% ${(r.x / W) * 100}%)`;
    const run = el.animate(r.out ? [{ transform: "scale(1.06)", opacity: 0.2 }, { transform: "none", opacity: 1 }] : [{ clipPath: a, opacity: 0.5 }, { clipPath: "inset(0)", opacity: 1 }], { duration: 190 / Math.max(0.1, speed), easing: "cubic-bezier(.2,.7,.2,1)" });
    return () => run.cancel();
  }, [where, paused, speed, W, H]);

  const num = (v: number) => { if (!bytes) return `${prefix}${v.toLocaleString("en-US", { maximumFractionDigits: 1 })}${suffix}`; const k = v < 1e3 ? 0 : v < 1e6 ? 1 : v < 1e9 ? 2 : 3; return `${+(v / 1e3 ** k).toFixed(v / 1e3 ** k < 10 && k ? 1 : 0)} ${["B", "kB", "MB", "GB"][k]}`; }, pct = (v: number, of = total) => { const p = (v / (of || 1)) * 100; return `${p >= 10 || p === 0 ? Math.round(p) : +p.toFixed(1)}%`; };
  const go = (next: string[], tile?: Tile) => { from.current = tile ? { ...tile, out: false } : { x: 0, y: 0, w: W, h: H, out: true }; setOn(null); if (path === undefined) setOwn(next); setSay(`${next[next.length - 1] ?? title}`); onPathChange?.(next); requestAnimationFrame(() => map.current?.querySelector<HTMLElement>("[data-tile]")?.focus({ preventScroll: true })); };
  const enter = (t: Tile) => { if (t.rest) return; onSelect?.(t.item, [...trail, t.item.name]); if (t.item.items?.length) go([...trail, t.item.name], t); };
  const key = (e: KeyboardEvent, i: number) => {
    if ((e.key === "Escape" || e.key === "Backspace") && trail.length) { e.preventDefault(); e.stopPropagation(); return go(trail.slice(0, -1)); }
    const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (!dir) return;
    e.preventDefault();
    // The nearest tile that way, measured from middle to middle.
    const c = (t: Tile) => [(t.x + t.w / 2) * 0.6, t.y + t.h / 2], [x, y] = c(tiles[i]);
    const best = tiles.map((t, k) => { const [a, b] = c(t), along = (a - x) * dir[0] + (b - y) * dir[1], side = Math.abs((a - x) * dir[1]) + Math.abs((b - y) * dir[0]); return { k, d: k !== i && along > 0.3 ? along + side * 2 : Infinity }; }).reduce((a, b) => (b.d < a.d ? b : a));
    if (best.d < Infinity) map.current?.querySelector<HTMLElement>(`[data-tile="${best.k}"]`)?.focus();
  };

  const here = on !== null ? tiles[on] : undefined, sum = num(total), crumbs = [title, ...trail], realSize = (t: Tile) => (t.rest ? sizeOf(t.item) : t.size);
  // A long trail keeps its start and its end.
  const shown = crumbs.join(" / ").length + sum.length + 4 > W && crumbs.length > 2 ? [0, crumbs.length - 1] : crumbs.map((_, i) => i);
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} role="group" aria-label={title} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div style={{ position: "relative", display: "flex", width: `${W}ch`, height: "2.25em", marginTop: 4, whiteSpace: "pre" }}>
        {shown.map((c, k) => <span key={c}>{k ? <span aria-hidden="true" style={DIM}>{c - shown[k - 1] > 1 ? " / … / " : " / "}</span> : null}{c < crumbs.length - 1 ? <button type="button" onClick={() => go(trail.slice(0, c))} style={{ ...BUTTON, textDecoration: "underline", textUnderlineOffset: 3 }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.6em 0" }} />{cut(crumbs[c], W < 58 ? 18 : 30)}</button> : <b>{cut(crumbs[c], crumbs.length < 2 ? W - sum.length - 3 : Math.max(8, Math.min(30, W - sum.length - 20)))}</b>}</span>)}
        <span style={{ ...DIM, marginLeft: "auto" }}>{sum}</span>
      </div>
      {tiles.length ? (
        <div ref={map} onPointerLeave={() => setOn(null)} style={{ position: "relative", width: `${W}ch`, height: `${H}em`, overflow: "hidden" }}>
          {tiles.map((t, i) => {
            const hue = t.tone >= 0 && t.tone < 4 ? TONES[t.tone] : PLAIN, me = on === i, deep = !!t.item.items?.length && !t.rest, name = cut(t.item.name, t.w - 3), value = num(realSize(t)), part = pct(realSize(t)), room = t.w >= 6 && t.h >= 2, second = t.h >= 4, line = second && t.w >= value.length + part.length + 6 ? `${value}  ${part}` : value.length <= t.w - 3 ? value : part;
            const mark = t.tone >= 0 && t.tone < 4 ? HATCH[t.tone] : " ";
            return (
              <button
                key={`${where}/${t.item.name}`} type="button" data-tile={i} aria-label={`${t.item.name}: ${value}, ${part}${deep ? ". Press to go inside" : ""}`} onClick={() => enter(t)} onKeyDown={(e) => key(e, i)} onFocus={() => setOn(i)} onBlur={() => setOn((v) => (v === i ? null : v))} onPointerEnter={() => setOn(i)}
                style={{ ...BUTTON, position: "absolute", left: `${t.x}ch`, top: `${t.y}em`, width: `calc(${t.w}ch - 3px)`, height: `calc(${t.h}em - 3px)`, overflow: "hidden", cursor: deep ? "pointer" : "default", outline: "none", borderRadius: 2, background: `color-mix(in srgb, ${hue} ${me ? 40 : 22}%, transparent)`, boxShadow: me ? "inset 0 0 0 1.5px currentColor" : `inset 0 0 0 1px color-mix(in srgb, ${hue} 70%, transparent)` }}
              >
                {/* The hatching leaves the words clear. */}
                <span aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, color: hue, opacity: 0.6 }}>{Array.from({ length: t.h }, (_, y) => <span key={y} style={{ display: "block", height: "1em" }}>{(room && y < (second ? 4 : 2) ? " " : mark).repeat(t.w)}</span>)}</span>
                {room ? <span aria-hidden="true" style={at(1.25, second ? 0.75 : 0.5, { fontWeight: 700 })}>{name}{deep && t.w > name.length + 5 ? <span style={{ fontWeight: 400 }}> ›</span> : null}</span> : null}
                {second && t.w >= 6 ? <span aria-hidden="true" style={at(1.25, 2, DIM)}>{line}</span> : null}
              </button>
            );
          })}
        </div>
      ) : <div style={{ ...DIM, padding: "1em 0 2em" }}>Nothing in here.</div>}
      <pre aria-hidden="true" hidden={!tiles.length} style={{ ...PRE, paddingTop: "0.5em" }}><span style={LINE}>{"─".repeat(W)}</span></pre>
      <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: "2em", marginBottom: 4 }}>
        {here ? <span style={at(0, 0.5)}><b>{cut(here.item.name, W - 24)}</b><span style={DIM}>{`  ${num(realSize(here))}, ${pct(realSize(here))}${trail.length && W >= 58 ? `, ${pct(realSize(here), whole)} of everything` : ""}${here.item.note && W >= 58 ? `. ${here.item.note}` : ""}`}</span></span>
          : tiles.length ? <span style={at(0, 0.5, DIM)}>{trail.length ? "Backspace goes back out" : tiles.some((t) => t.item.items?.length && !t.rest) ? "Press a tile marked › to go inside" : `${level.list.length} items`}</span> : null}
      </div>
      <span role="status" style={HIDE}>{say}</span>
    </div>
  );
}
