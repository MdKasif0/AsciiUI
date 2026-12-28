"use client";
// AsciiUI · Bookshelf · https://asciiui.site/animations/bookshelf
// MIT licence. Free for personal and commercial use. No credit needed.

import { useMemo, useRef, useState, useEffect, type MouseEvent, type RefObject } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "bookshelf",
  name: "Bookshelf",
  job: "Brand and content",
  use: "Your posts, docs or projects, as books on a shelf",
  description: "A page of links people want to browse. Every link is a cloth-bound book under a warm lamp: point at one, or tab to it, and it slides up while a line about it appears below. They are real links, so they open in a new tab, copy and get found by search engines like any other. Somebody small and green lives behind the books. For blogs, documentation, case studies, reading lists and link pages.",
  tags: ["links", "books", "blog", "index", "navigation", "docs", "reading", "library", "resources", "menu"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5.6,
  loopSeconds: null,
  fps: 60,
  layers: ["Shelf and books", "Labels"],
} as const;

export type BookshelfProps = PieceProps & {
  /** The books, divided by "|": "Title — a line about it /address". The address comes last, and starts with /, # or http. Up to twelve. */
  books?: string;
  /** The heading, and the line below the shelf until a book is picked out. */
  title?: string;
  hint?: string;
  /** Called when a book is opened, with its address. Prevent the event's default to use your own router. */
  onPick?: (address: string, event: MouseEvent) => void;
  /** The books' colours in order, divided by commas; then the shelf, and the lettering. */
  spines?: string;
  wood?: string;
  gilt?: string;
  /** Takes the books down one after another, by itself, until somebody points at one. */
  demo?: boolean;
  ariaLabel?: string;
};

export const defaults = {
  books: "Start here — What this is, and who it is for #start | The long way — How we got to version two #story | Small tools — Things we made for ourselves first #tools | Slow colour — Notes on choosing fewer #colour | Mistakes — The ones worth keeping #mistakes | Letters home — One a month, no tracking #letters | Field notes — Talking with people who use it #notes | What's next — Plans, in pencil #next",
  title: "From the shelf", hint: "Take one down", spines: "#C4523A, #E3A83F, #3C7D6C, #35609A, #8A4F96, #D67F62, #2D7A83, #B23B52", wood: "#A9683C", gilt: "#FFDF9A", demo: false,
};

type Live = BookshelfProps & typeof defaults;

/** Under the default look the shelf is Round dots, and the label on each spine is solid cells, so its lettering stays sharp. */
const LAYER_STYLES: StyleSpec[] = ["dots", { style: "dither", shape: "block" }];
const TAU = Math.PI * 2;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** As many cells as divide the stage evenly, so the picture reaches both edges at any width: about 5px each, smaller on a phone. */
function useCells(box: RefObject<HTMLElement | null>) {
  const [cols, setCols] = useState(0);
  useEffect(() => {
    const look = new ResizeObserver(() => {
      const css = box.current?.clientWidth ?? 0, w = Math.round(css * Math.min(2, devicePixelRatio || 1)); if (!w) return;
      const small = Math.max(1, Math.floor(w / Math.min(240, Math.max(120, css / 5))));
      setCols(Math.floor(w / (w % small <= w % (small + 1) ? small : small + 1)));
    });
    if (box.current) look.observe(box.current);
    return () => look.disconnect();
  }, [box]);
  return cols || ("auto" as const);
}
/** On a light page: things keep their real colours, with ink wherever they aren't white. The backdrop (depth 1) is only as strong as its light. */
function onPaper(c: FieldContext) {
  c.trueColour = true;
  const { lum, r, g, b, alpha, depth } = c;
  for (let i = 0; i < lum.length; i++) {
    const l = Math.min(1, lum[i]), back = depth[i] === 1, k = back ? 0.62 : 0.34 + 0.5 * Math.min(1, l * 1.7);
    if (back) { alpha[i] *= Math.min(1, l * 1.6); lum[i] = Math.min(1, l * 1.2); } else lum[i] = 1 - (l * Math.min(r[i], g[i], b[i]) * 0.95) / 255;
    r[i] *= k; g[i] *= k; b[i] *= k;
  }
}
/** Dots too dark to see are left out, thinning away rather than stopping at an edge: every dot costs the same to paint. */
function trim(c: FieldContext) {
  const { lum, r, g, b } = c;
  for (let i = 0; i < lum.length; i++) { const seen = lum[i] * Math.max(r[i], g[i], b[i]); if (seen < 20 && seen < 5 + 15 * c.hash(i, 5)) lum[i] = 0; }
}

type Book = { name: string; line: string; href: string };
const booksOf = (s: string): Book[] => s.split("|").map((q) => q.trim()).filter(Boolean).slice(0, 12).map((q) => {
  const last = q.split(/\s+/).pop() ?? "", href = /^(\/|#|https?:)/.test(last) ? last : "", words = (href ? q.slice(0, q.lastIndexOf(last)) : q).trim(), at = words.indexOf("—"); return { name: (at < 0 ? words : words.slice(0, at)).trim(), line: at < 0 ? "" : words.slice(at + 1).trim(), href };
});

/** The demo: seconds each book is out for. The bookworm: how long it stays in one place. */
const TURN = 2.2, STAY = 8;
/** One book: where it stands (its left foot, or right when it leans), its size, and how it is bound. */
type Spine = { x: number; w: number; h: number; lean: number; bound: number };

function createField() {
  let key = "", spines: Spine[] = [], shown = -2; const out: number[] = [], last: string[] = [];
  return (c: FieldContext, o: Live, books: Book[], pick: { over: number; alone: boolean; still: boolean }, tell: (k: number) => void, place: (k: number, x: number, y: number, w: number, h: number, lift: number, turn: number) => void, frame: (shape: { tall: boolean; long: boolean }, board: number) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, alpha, layer, depth, pointer } = c, dt = Math.min(0.05, c.dt || 0), wide = aspect * (cols / rows), tall = wide < 1.2, one = 1 / rows, n = books.length, long = wide > 2.3, board = tall ? 0.78 : 0.8, room = tall ? 0 : 0.37, left = -wide / 2 + (tall ? 0.022 : long ? 0.27 * wide : 0.075);
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    /** Light falling on what is already there: brighter, and tinted by the lamp's colour. */
    const light = (i: number, l: number, C: readonly number[], tint = 0.6) => { if (l <= 0.004) return; const k = Math.min(1, l * tint * 1.6); lum[i] = Math.min(1, lum[i] + l); r[i] += (C[0] - r[i]) * k; g[i] += (C[1] - g[i]) * k; b[i] += (C[2] - b[i]) * k; };
    const each = (u0: number, u1: number, v0: number, v1: number, draw: (i: number, u: number, v: number) => void) => {
      const x0 = Math.max(0, Math.floor((u0 / wide + 0.5) * cols)), x1 = Math.min(cols - 1, Math.ceil((u1 / wide + 0.5) * cols)), y0 = Math.max(0, Math.floor(v0 * rows)), y1 = Math.min(rows - 1, Math.ceil(v1 * rows));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) draw(y * cols + x, ((x + 0.5) / cols - 0.5) * wide, (y + 0.5) / rows);
    };

    // Sizes come from the titles, so the same list always makes the same shelf. The last book leans if there is room.
    const now = `${wide.toFixed(3)}|${books.map((q) => q.name).join()}`;
    if (now !== key) {
      key = now; last.length = 0; frame({ tall, long }, board); const raw = books.map((q, k) => 0.07 + 0.028 * c.hash(q.name.length, k, 3)), sum = raw.reduce((a, q) => a + q, 0), avail = wide / 2 - left - (tall ? 0.022 : 0.075) - room, fit = Math.min(long ? 2.3 : n < 6 ? 2.15 : 1.65, avail / sum), lean = !tall && n > 2 && avail - sum * fit > 0.1 ? 0.17 : 0; let x = left;
      spines = books.map((q, k) => { const w = raw[k] * fit, h = Math.min(0.56, 0.4 + 0.135 * c.hash(k, q.name.length, 8) + 0.004 * q.name.length), tip = k === n - 1 ? lean : 0, s = { x: tip ? x + h * Math.sin(tip) : x, w, h, lean: tip, bound: Math.floor(c.hash(k, 5) * 4) }; x += w; return s; });
    }
    const over = pick.alone ? (t % (TURN * (n + 1)) < TURN * 0.6 ? -1 : Math.floor((t - TURN * 0.6) / TURN) % (n + 1)) : pick.over, up = over >= n ? -1 : over; if (up !== shown) { shown = up; tell(up); }
    const outOf = (k: number) => { if (pick.still) { const q = (t - TURN * 0.6) % (TURN * (n + 1)) - k * TURN; return q < 0 || q > TURN + 0.3 ? 0 : c.smoothstep(0, 0.35, q) * (1 - c.smoothstep(TURN, TURN + 0.3, q)); } const to = k === up ? 1 : 0; return dt ? (out[k] ?? 0) + (to - (out[k] ?? 0)) * Math.min(1, dt * 11) : to; }; for (let k = 0; k < n; k++) out[k] = outOf(k);
    const W = rgb(o.wood), G = rgb(o.gilt), colours = o.spines.split(",").map((q) => rgb(q.trim())), lampX = tall ? 0.02 : -0.2, glow = 1 + 0.02 * c.noise2(t * 1.4, 1), lamp = (u: number, v: number) => (0.34 + 0.92 * Math.exp(-(((u - lampX) / (tall ? 0.42 : 0.72)) ** 2) - ((v - 0.12) / 0.86) ** 2)) * glow;

    // The back of the bookcase, in boards, with the lamp's pool of light on it; then the shelf.
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows, plank = Math.abs(((((u / 0.2) % 1) + 1) % 1) - 0.5) > 0.5 - 0.013, l = lamp(u, v); if (v > board + 0.05) { put(i, 0.1 * l * (1 - c.smoothstep(board + 0.05, board + 0.16, v)) + 0.02, W, 0.7, 1); continue; }
      if (c.paper) { put(i, 0.06, W, 1.2, 1); continue; }
      put(i, (0.23 + 0.045 * c.noise2(u * 46 + 9 * Math.floor(u / 0.2 + 0.5), v * 2.4)) * l * (plank ? 0.42 : 1) + 0.2 * Math.exp(-(((u - lampX) / 0.4) ** 2) - (v / 0.22) ** 2), [W[0], W[1] * 0.92, W[2] * 0.86], 0.95, 1);
    }
    each(-wide, wide, board, board + 0.052, (i, u, v) => { const y = v - board, top = y < Math.max(0.011, one * 1.2); if (y < 0 || y > 0.05) return; put(i, (top ? 1 : 0.55 + 0.13 * Math.sin(v * 230 + 5 * c.noise2(u * 3.2, v * 8))) * (0.35 + 0.65 * lamp(u, 0.45)), W, top ? 1.35 : 1.05, 0.5); });

    // The bookworm, up for a look behind the books. It ducks if you take the book in front of it.
    const lap = Math.floor(t / STAY), spot = n ? Math.floor(c.hash(lap, 2) * n) : -1, B = spines[spot]; if (B && !B.lean) {
      const q = t % STAY, rise = c.smoothstep(0.5, 1.3, q) * (1 - c.smoothstep(STAY - 1.4, STAY - 0.7, q)) * (1 - out[spot]), hx = B.x + B.w / 2, top = board - B.h, z = Math.min(1, B.w / 0.1), hy = top + 0.06 * z - rise * 0.132 * z, aim = pointer.inside && !pick.alone ? c.clamp(((pointer.x / cols - 0.5) * wide - hx) * 2.5, -1, 1) : up >= 0 ? Math.sign(spines[up].x - B.x) * 0.9 : Math.sin(t * 1.1);
      if (rise > 0.01) for (let k = 5; k >= 0; k--) { const x = hx + 0.012 * z * Math.sin(t * 1.6 - k * 0.8) * (k ? 1 : 0.6), y = hy + k * 0.031 * z, s = (k ? 0.03 : 0.041) * z; each(x - s * 1.9, x + s * 1.9, y - s * 2, y + s, (i, u, v) => {
        const X = (u - x) / s, Y = (v - y) / s, d = Math.hypot(X, Y); if (d < 1) put(i, 0.92 - 0.24 * X - 0.22 * Y - 0.2 * d * d, k % 2 ? [128, 190, 84] : [156, 216, 104], 1, 0.7); if (k) return;
        const wire = Math.min(Math.abs(X - 0.42 - 0.12 * (-Y - 1)), Math.abs(X + 0.42 + 0.12 * (-Y - 1))) < Math.max(0.07, (one * 0.6) / s) && Y < -0.8 && Y > -1.55, ball = Math.hypot(Math.abs(X) - 0.5, Y + 1.62) < 0.2; if (ball) put(i, 0.95, [255, 176, 86], 1, 0.7); else if (wire) put(i, 0.7, [128, 190, 84], 1, 0.7);
        const e = Math.hypot(Math.abs(X - aim * 0.1) - 0.43, Y + 0.12), px = X - aim * 0.1 - Math.sign(X - aim * 0.1) * 0.43 - aim * 0.12, blink = t % 4.1 < 0.12; if (e < 0.44) put(i, e > 0.31 ? 0.14 : 1, e > 0.31 ? [60, 34, 30] : [255, 252, 244], 1, 0.68); if (e < 0.31 && (blink ? Math.abs(Y + 0.12) < 0.1 : Math.hypot(px, Y + 0.1) < 0.17)) put(i, 0.12, [40, 26, 28], 1, 0.67);
        if (Math.abs(X - aim * 0.1) < 0.26 && Math.abs(Y - 0.5 - 0.16 * (1 - ((X - aim * 0.1) / 0.26) ** 2)) < 0.09 && d < 1) put(i, 0.2, [70, 50, 30], 1, 0.67);
      }); }
    }

    // The books. Cloth, a dark panel for the title, gilt lines, and a gap of shadow either side.
    spines.forEach((s, k) => {
      const lift = out[k] * 0.05, near = (out[k - 1] ?? 0) * 0.007 - (out[k + 1] ?? 0) * 0.007, x0 = s.x + near, y0 = board - lift * Math.cos(s.lean), cs = Math.cos(s.lean), sn = Math.sin(s.lean), C = colours[k % colours.length] ?? W, reach = s.h * sn + 0.01, glowing = out[k];
      each(x0 - reach, x0 + s.w * cs + 0.02, y0 - s.h - s.w * sn, y0 + s.w * sn, (i, u, v) => {
        const dx = u - x0 + lift * sn, dy = y0 - v, x = dx * cs + dy * sn, y = dy * cs - dx * sn; if (x < 0 || x > s.w || y < 0 || y > s.h || v > board) return; const e = (x / s.w) * 2 - 1, f = y / s.h, a = Math.abs(e), side = Math.min(x, s.w - x), l = lamp(u, v) * (1 + 0.28 * glowing);
        const round = 0.86 - 0.34 * e * e + 0.24 * Math.exp(-(((e + 0.5) / 0.17) ** 2)), panel = f > 0.17 && f < 0.875 && a < 0.8, ruled = [0.055, 0.08, 0.925, 0.95].some((q) => Math.abs(f - q) < Math.max(0.0042, one * (s.lean ? 0.85 : 0.55)) / s.h), frame1 = panel && (a > 0.8 - (2.1 * one) / s.w || f < 0.17 + (1.05 * one) / s.h || f > 0.875 - (1.05 * one) / s.h), hub = s.bound === 1 && Math.abs(f - 0.125) < 0.016, gem = s.bound === 2 && Math.abs(e) * 0.5 * s.w + Math.abs(f - 0.125) * s.h < 0.017, dots = s.bound === 3 && Math.abs(f - 0.125) * s.h < 0.0055 && Math.floor((e + 1) * 4) % 2 === 1 && a < 0.7;
        if (side < one * 0.8) put(i, 0.12, C, 0.6, 0.3); else if (ruled || gem || dots) put(i, 0.95 * l * round, G, 1, 0.2); else if (frame1) put(i, 0.62 * l * round, G, 0.9, 0.2); else if (panel) put(i, 1, C, (0.17 + 0.05 * glowing) * (0.5 + 0.5 * l), 0.2, 1);
        else put(i, c.clamp(round * l * (0.96 + 0.08 * c.hash(i, 7)) + (hub ? 0.2 : 0) - (f > 0.985 ? 0.25 : 0)), C, 1, 0.2);
      });
      const at = [x0, lift, s.w, s.h].map((q) => q.toFixed(4)).join(); if (at !== last[k]) { last[k] = at; place(k, x0 / wide + 0.5, board - s.h - lift, s.w / wide, s.h, lift, -s.lean); }
    });

    // A globe at the end, turning, where there is room for it.
    if (!tall) { const R = 0.105, end = spines[n - 1], gx = Math.min(wide / 2 - 0.215, end ? end.x + end.w + 0.34 : 0), gy = board - 0.185, turn = t * 0.24; each(gx - 0.16, gx + 0.16, gy - 0.15, board, (i, u, v) => {
      const X = (u - gx) / R, Y = (v - gy) / R, d = Math.hypot(X, Y), l = lamp(u, v) + 0.25, tilt = 0.41, ring = Math.abs(d - 1.17) < 0.055 && X * Math.cos(tilt) - Y * Math.sin(tilt) > -0.2, stem = Math.abs(u - gx) < 0.009 && v > gy + R * 1.15, foot = Math.abs(u - gx) < 0.07 * c.clamp((v - board + 0.035) / 0.02) && v > board - 0.034;
      if (d < 1) { const Z = Math.sqrt(1 - d * d), x = X * Math.cos(tilt) - Y * Math.sin(tilt), y = X * Math.sin(tilt) + Y * Math.cos(tilt), lon = Math.atan2(x, Z) + turn, land = c.noise3(Math.cos(lon) * Math.sqrt(1 - y * y) * 1.6 + 4, y * 1.9, Math.sin(lon) * Math.sqrt(1 - y * y) * 1.6) + 0.35 * c.noise3(Math.cos(lon) * 4, y * 4, Math.sin(lon) * 4) > 0.06, grid = Math.abs((((lon / (TAU / 12)) % 1) + 1) % 1 - 0.5) > 0.47; put(i, c.clamp(0.72 - 0.42 * X - 0.36 * Y - 0.2 * d * d + 0.5 * Math.exp(-(((X + 0.42) ** 2 + (Y + 0.46) ** 2) / 0.03))) * Math.min(1, l) + (grid && !land ? 0.06 : 0), land ? [226, 188, 110] : [70, 138, 158], 1, 0.35); }
      else if (ring || stem || foot) put(i, (0.86 - 0.3 * (u - gx) / R) * Math.min(1, l), [232, 178, 88], 0.95, 0.4);
    }); }
    // Everything throws a shadow on the boards behind it; then dust, drifting through the light.
    const sx = Math.max(1, Math.round((0.022 * rows) / aspect)), sy = Math.max(1, Math.round(0.014 * rows)); for (let y = Math.floor(board * rows) - 1; y >= sy; y--) for (let x = cols - 1; x >= sx; x--) { const i = y * cols + x; if (depth[i] === 1 && depth[i - sy * cols - sx] !== 1) lum[i] *= c.paper ? 0 : 0.4; }
    if (!c.paper) for (let k = 0; k < 34; k++) { const h = (j: number) => c.hash(k, j), u = lampX + (h(1) - 0.5) * (tall ? 0.5 : 1.3) + 0.03 * Math.sin(t * 0.4 + k), v = ((((h(2) - t * 0.012 * (0.5 + h(3))) % 1) + 1) % 1) * (board - 0.02), i = Math.floor(v * rows) * cols + Math.floor((u / wide + 0.5) * cols); if (depth[i] === 1 || (layer[i] === 0 && h(4) > 0.7)) light(i, 0.5 * lamp(u, v) * Math.sin(t * (0.5 + h(5)) + k) ** 2, G, 0.9); }
    if (c.paper) onPaper(c); else trim(c);
    for (let i = 0; i < lum.length; i++) if (layer[i] === 1) lum[i] = alpha[i] = 1;
  };
}

export default function Bookshelf(props: BookshelfProps) {
  const p = { ...defaults, ...props } as Live, root = useRef<HTMLDivElement>(null), [draw] = useState(createField), books = useMemo(() => booksOf(p.books), [p.books]), still = !!p.paused && p.seek !== undefined;
  const [over, setOver] = useState(-1), [shown, setShown] = useState(-1), alone = still || (!!p.demo && over < 0), out = books[alone ? shown : over];
  const field = (c: FieldContext) => draw(c, p, books, { over, alone, still }, setShown, (k, x, y, w, h, lift, turn) => {
    const el = root.current?.querySelectorAll<HTMLElement>("[data-book]")[k]; if (!el) return; const long = Math.max(4, books[k]?.name.length ?? 4), pc = (q: number) => `${q * 100}%`;
    Object.assign(el.style, { visibility: "visible", left: pc(x), top: pc(y), width: pc(w), height: pc(h + lift), padding: `${h * 13.5}cqh 0 ${h * 18 + lift * 100}cqh`, rotate: `${turn}rad`, fontSize: `max(10.5px, min(${w * 42}cqw, ${(h * 118) / long}cqh, 4cqh))` });
  }, ({ tall, long }, board) => { const below = root.current?.querySelector<HTMLElement>("[data-below]"); if (below) Object.assign(below.style, long ? { top: "30%", right: "75%", bottom: "24%", alignContent: "flex-start" } : { top: `${(board + 0.05) * 100}%`, right: tall ? "6%" : "max(86px, 12%)", bottom: tall ? "4%" : "0", alignContent: "center" }); });
  const stage = pieceStage(p, meta.defaultPreset), cells = useCells(root);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const pale = p.transparent, soft = pale ? "0 0 4px #fff, 0 0 2px #fff" : "0 0 6px rgb(14 6 2 / .95), 0 0 2px rgb(14 6 2 / .95)";
  return (
    <div ref={root} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} cols={p.cols === undefined || p.cols === "auto" ? cells : p.cols} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      <nav aria-label={p.title} style={{ position: "absolute", inset: 0, pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", lineHeight: 1.15, color: pale ? "#2A1A10" : "#FFF3DF" }}>
        {p.title && <h2 style={{ position: "absolute", left: "4.2%", right: "4.2%", top: "5.5%", margin: 0, fontSize: "clamp(15px, max(3cqw, 3.6cqh), 36px)", fontWeight: 600, letterSpacing: "-0.02em", textShadow: soft }}>{p.title}</h2>}
        <ul onPointerLeave={() => setOver(-1)} style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {books.map((q, k) => (
            <li key={k}><a data-book href={q.href || undefined} onClick={(e) => p.onPick?.(q.href, e)} onPointerEnter={() => setOver(k)} onFocus={() => setOver(k)} onBlur={() => setOver(-1)} style={{ visibility: "hidden", position: "absolute", display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box", transformOrigin: "0 100%", writingMode: "vertical-rl", pointerEvents: "auto", color: p.gilt, fontWeight: 600, letterSpacing: "0.01em", lineHeight: 1.25, textDecoration: "none", whiteSpace: "nowrap", outlineOffset: 2 }}>
              <span style={{ maxHeight: "100%", overflow: "hidden", textOverflow: "ellipsis" }}>{q.name}</span>{q.line && <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>. {q.line}</span>}
            </a></li>
          ))}
        </ul>
        <p data-below aria-hidden style={{ position: "absolute", left: "4.2%", right: "12%", top: "85%", bottom: 0, margin: 0, display: "flex", flexWrap: "wrap", alignContent: "center", alignItems: "baseline", gap: "0 0.7em", fontSize: "clamp(11.5px, max(1.9cqw, 2.3cqh), 22px)", textShadow: soft }}><b style={{ fontWeight: 650 }}>{out ? out.name : p.hint}</b>{out?.line && <span style={{ opacity: 0.86 }}>{out.line}</span>}</p>
      </nav>
    </div>
  );
}
