"use client";
// AsciiUI · Display title · https://asciiui.site/components/display-title
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";

export type DisplayTitleProps = {
  /** The headline. Letters A–Z, digits and . , ! ? - & : / ' are drawn; accents are dropped, anything else is a space. */
  text?: string;
  /** dot: ● pixels with a · halo. block: solid █ at half-row resolution. outline: the letter shapes traced in box lines. */
  face?: "dot" | "block" | "outline";
  /** How it appears on first view, then it stays still. */
  reveal?: "decode" | "print" | "burn" | "rise" | "none";
  /** Line alignment. */
  align?: "left" | "center" | "right";
  /** Largest pixel scale to try (1 to 3); it steps down until the words fit. */
  maxScale?: number;
  /** The element that holds the real text for screen readers and search. */
  as?: "h1" | "h2" | "h3" | "p";
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-3 is the burn's embers. */
  palette?: string[];
  /** Frames per second at most. */
  fps?: number;
  /** Playback speed: 2 is twice as fast. */
  speed?: number;
  /** Stop where it is (before it starts: show the finished title). */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim" | "hot";
type Grid = { ch: string[]; tn: Tone[] }[];
type Px = (Tone | null)[][];
const FONT_CSS = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT_CSS };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const ROW: Partial<CSSStyleDeclaration> = { display: "inline-block", height: "1em", overflow: "clip", verticalAlign: "top" };
const CSS: Record<Tone, string> = { fg: "", dim: "color:var(--ascii-dim,currentColor);opacity:var(--ascii-dim,0.45)", hot: "color:var(--ascii-3,#BF8700)" };
// U1 R2 D4 L8, with rounded corners.
const LINES: Record<number, string> = { 3: "╰", 5: "│", 6: "╭", 7: "├", 9: "╯", 10: "─", 11: "┴", 12: "╮", 13: "┤", 14: "┬", 15: "┼" };

// An original 5×7 font: seven rows of five, "#" on. Punctuation is trimmed to its inked columns.
const F: Record<string, string> = {
  A: ".###. #...# #...# ##### #...# #...# #...#", B: "####. #...# #...# ####. #...# #...# ####.", C: ".###. #...# #.... #.... #.... #...# .###.",
  D: "###.. #..#. #...# #...# #...# #..#. ###..", E: "##### #.... #.... ####. #.... #.... #####", F: "##### #.... #.... ####. #.... #.... #....",
  G: ".###. #...# #.... #.### #...# #...# .####", H: "#...# #...# #...# ##### #...# #...# #...#", I: ".###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.",
  J: "..### ...#. ...#. ...#. ...#. #..#. .##..", K: "#...# #..#. #.#.. ##... #.#.. #..#. #...#", L: "#.... #.... #.... #.... #.... #.... #####",
  M: "#...# ##.## #.#.# #.#.# #...# #...# #...#", N: "#...# #...# ##..# #.#.# #..## #...# #...#", O: ".###. #...# #...# #...# #...# #...# .###.",
  P: "####. #...# #...# ####. #.... #.... #....", Q: ".###. #...# #...# #...# #.#.# #..#. .##.#", R: "####. #...# #...# ####. #.#.. #..#. #...#",
  S: ".###. #...# #.... .###. ....# #...# .###.", T: "##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..", U: "#...# #...# #...# #...# #...# #...# .###.",
  V: "#...# #...# #...# #...# #...# .#.#. ..#..", W: "#...# #...# #...# #.#.# #.#.# #.#.# .#.#.", X: "#...# #...# .#.#. ..#.. .#.#. #...# #...#",
  Y: "#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..", Z: "##### ....# ...#. ..#.. .#... #.... #####",
  "0": ".###. #...# #..## #.#.# ##..# #...# .###.", "1": "..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.", "2": ".###. #...# ....# ...#. ..#.. .#... #####",
  "3": "##### ...#. ..#.. ...#. ....# #...# .###.", "4": "...#. ..##. .#.#. #..#. ##### ...#. ...#.", "5": "##### #.... ####. ....# ....# #...# .###.",
  "6": "..##. .#... #.... ####. #...# #...# .###.", "7": "##### ....# ...#. ..#.. .#... .#... .#...", "8": ".###. #...# #...# .###. #...# #...# .###.",
  "9": ".###. #...# #...# .#### ....# ...#. .##..",
  ".": "..... ..... ..... ..... ..... .##.. .##..", ",": "..... ..... ..... ..... .##.. ..#.. .#...", "!": "..#.. ..#.. ..#.. ..#.. ..#.. ..... ..#..",
  "?": ".###. #...# ....# ...#. ..#.. ..... ..#..", "-": "..... ..... ..... .###. ..... ..... .....", "&": ".##.. #..#. #.#.. .#... #.#.# #..#. .##.#",
  ":": "..... .##.. .##.. ..... .##.. .##.. .....", "/": "....# ....# ...#. ..#.. .#... #.... #....", "'": "..#.. ..#.. .#... ..... ..... ..... .....",
};
const LETTERS = Object.keys(F).filter((k) => /[A-Z]/.test(k));
function bitmap(ch: string): boolean[][] {
  if (!F[ch]) return Array.from({ length: 7 }, () => [false, false, false]);
  const rows = F[ch].split(" ").map((r) => [...r].map((c) => c === "#"));
  if (/[A-Z0-9]/.test(ch)) return rows;
  const cols = [0, 1, 2, 3, 4].filter((x) => rows.some((r) => r[x]));
  return rows.map((r) => r.slice(cols[0], cols[cols.length - 1] + 1));
}

const hash = (a: number, b: number) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 15; return ((Math.imul(h, 0x2c1b3c6d) ^ (h >>> 12)) >>> 0) / 4294967296; };
const ease = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const blank = (w: number, h: number): Grid => Array.from({ length: h }, () => ({ ch: Array(w).fill(" "), tn: Array(w).fill("fg") }));
function put(g: Grid, y: number, x: number, c: string, tone: Tone) { const r = g[y]; if (r && x >= 0 && x < r.ch.length) { r.ch[x] = c; r.tn[x] = tone; } }
/** Writes the grid into the <pre>: a clipped inline-block per row, a span per run of a tone, a newline between rows. A span
 *  stays only while a run starts at its character: one that slid along its row would count as layout shift. */
function paint(pre: HTMLElement, g: Grid) {
  while (pre.childElementCount > g.length) { const last = pre.lastElementChild!; if (last.previousSibling?.nodeType === 3) last.previousSibling.remove(); last.remove(); }
  g.forEach((r, y) => {
    const runs: [string, Tone, number][] = [];
    r.ch.forEach((c, x) => (runs.length && runs[runs.length - 1][1] === r.tn[x] ? (runs[runs.length - 1][0] += c) : runs.push([c, r.tn[x], x])));
    let row = pre.children[y] as HTMLElement | undefined;
    if (!row) { if (y) pre.append("\n"); row = pre.appendChild(document.createElement("span")); Object.assign(row.style, ROW); }
    let at = row.firstElementChild as HTMLElement | null;
    const drop = () => { const old = at!; at = old.nextElementSibling as HTMLElement | null; old.remove(); };
    runs.forEach(([text, tone, x]) => {
      while (at && Number(at.dataset.x) < x) drop();
      let s = at;
      if (s && s.dataset.x === `${x}`) at = s.nextElementSibling as HTMLElement | null;
      else { s = row.insertBefore(document.createElement("span"), at); s.dataset.x = `${x}`; }
      if (s.textContent !== text) s.textContent = text;
      if (s.dataset.t !== tone) { s.dataset.t = tone; s.style.cssText = CSS[tone]; }
    });
    while (at) drop();
  });
}

/** Cell size of one font pixel per face at scale k, and the letter box height in rows. */
const pxW = (face: string, k: number) => (face === "block" ? k : 2 * k);
const boxH = (face: string, k: number) => (face === "block" ? Math.ceil((7 * k) / 2) : face === "dot" ? 7 * k : 6 * k + 1);
/** Draws one letter's pixels (each with a tone, or null when off) at (x, y). */
function drawLetter(g: Grid, px: Px, face: string, k: number, x0: number, y0: number) {
  const w = px[0]?.length ?? 0, on = (c: number, r: number) => (r >= 0 && r < 7 && c >= 0 && c < w ? px[r][c] : null);
  if (face === "dot") {
    // A dot-matrix sign: every pixel of the letter's box is a ● when lit and a · when not.
    for (let r = 0; r < 7; r++) for (let c = 0; c < w; c++) {
      const t = on(c, r);
      for (let sy = 0; sy < k; sy++) for (let sx = 0; sx < k; sx++) put(g, y0 + r * k + sy, x0 + (c * k + sx) * 2, t ? "●" : "·", t ?? "dim");
    }
  } else if (face === "block") {
    // Each text row holds two half rows: █ both, ▀ top, ▄ bottom.
    for (let y = 0; y < boxH(face, k); y++) for (let x = 0; x < w * k; x++) {
      const a = on(Math.floor(x / k), Math.floor((2 * y) / k)), b = on(Math.floor(x / k), Math.floor((2 * y + 1) / k));
      if (a || b) put(g, y0 + y, x0 + x, a && b ? "█" : a ? "▀" : "▄", a === "hot" || b === "hot" ? "hot" : (a ?? b)!);
    }
  } else {
    // Outline: one box-line stroke through the lit pixels; a diagonal step turns at its empty corner that faces outside.
    const S = 2 * k, bits = new Map<string, { b: number; t: Tone }>();
    const mark = (c: number, r: number, b: number, t: Tone) => { const o = bits.get(`${c},${r}`) ?? { b: 0, t }; o.b |= b; if (t === "hot") o.t = t; bits.set(`${c},${r}`, o); };
    const link = (c1: number, r1: number, c2: number, r2: number, t: Tone) => {
      if (r1 === r2) { mark(c1, r1, c2 > c1 ? 2 : 8, t); mark(c2, r2, c2 > c1 ? 8 : 2, t); for (let x = Math.min(c1, c2) * S + 1; x < Math.max(c1, c2) * S; x++) put(g, y0 + r1 * k, x0 + x, "─", t); }
      else { mark(c1, r1, 4, t); mark(c2, r2, 1, t); for (let y = r1 * k + 1; y < r2 * k; y++) put(g, y0 + y, x0 + c1 * S, "│", t); }
    };
    for (let r = 0; r < 7; r++) for (let c = 0; c < w; c++) {
      const t = on(c, r);
      if (!t) continue;
      mark(c, r, 0, t);
      if (on(c + 1, r)) link(c, r, c + 1, r, t === "hot" || on(c + 1, r) === "hot" ? "hot" : t);
      if (on(c, r + 1)) link(c, r, c, r + 1, t === "hot" || on(c, r + 1) === "hot" ? "hot" : t);
      for (const dc of [-1, 1]) {
        if (!on(c + dc, r + 1) || on(c + dc, r) || on(c, r + 1)) continue;
        // Round the step so the stroke keeps its direction: arriving sideways, turn beside; leaving sideways, turn below.
        const side = on(c - dc, r) ? true : on(c + 2 * dc, r + 1) ? false : !outside(px, c, r + 1) && outside(px, c + dc, r);
        const [cx, cy] = side ? [c + dc, r] : [c, r + 1];
        mark(cx, cy, 0, t);
        if (cy === r) { link(Math.min(c, cx), r, Math.max(c, cx), r, t); link(cx, r, cx, r + 1, t); }
        else { link(c, r, c, r + 1, t); link(Math.min(cx, c + dc), cy, Math.max(cx, c + dc), cy, t); }
      }
    }
    bits.forEach(({ b, t }, key) => {
      const [c, r] = key.split(",").map(Number);
      put(g, y0 + r * k, x0 + c * S, b === 0 ? "•" : b === 1 || b === 4 ? "│" : b === 2 || b === 8 ? "─" : LINES[b] ?? "┼", t);
    });
  }
}

/** Whether an unlit pixel connects to the space around the letter (flood fill over unlit pixels). */
function outside(px: Px, c: number, r: number) {
  const w = px[0].length, seen = new Set<number>(), stack = [[c, r]];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    if (x < 0 || y < 0 || x >= w || y >= 7) return true;
    if (px[y][x] || seen.has(y * w + x)) continue;
    seen.add(y * w + x);
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return false;
}

/** Words onto lines at scale k: greedy, breaking inside a word only when it can't fit alone. */
function lay(text: string, face: string, k: number, W: number) {
  const pw = pxW(face, k), line = face === "outline", gap = line ? pw + 1 : pw;
  const adv = (ch: string) => bitmap(ch)[0].length * pw - (line ? pw - 1 : 0) + gap, width = (s: string) => [...s].reduce((a, c) => a + adv(c), 0) - gap;
  const lines: string[] = [];
  let broke = false;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const cur = lines[lines.length - 1];
    if (cur !== undefined && width(cur + " " + word) <= W) { lines[lines.length - 1] = cur + " " + word; continue; }
    let rest = word;
    while (width(rest) > W && rest.length > 1) { broke = true; let n = rest.length - 1; while (n > 1 && width(rest.slice(0, n)) > W) n--; lines.push(rest.slice(0, n)); rest = rest.slice(n); }
    lines.push(rest);
  }
  return { lines, width, adv, fits: !broke && lines.every((l) => width(l) <= W) };
}
function createClock() {
  const c = { t: 0, ran: false, tick(dt: number) { c.t += dt; }, set(t: number) { c.t = t; }, start() { c.ran = true; c.t = 0; }, reset() { c.ran = false; } };
  return c;
}

/** A headline drawn in an original 5×7 pixel font: dots, blocks or outlines, scaled to fit, revealed once. */
export default function DisplayTitle({ text = "", face = "block", reveal = "decode", align = "left", maxScale = 3, as: Tag = "h2", width = "auto", palette, fps = 20, speed = 1, paused = false, color, className }: DisplayTitleProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null);
  const [autoCols, setAutoCols] = useState(80);
  const [clock] = useState(createClock);
  const W = width === "auto" ? autoCols : Math.max(10, Math.round(width));
  const clean = text.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9.,!?\-&:/' ]/g, " ").trim();

  // The largest scale that keeps whole words on lines and needs at most one more line than 1× does.
  const L = (() => {
    const one = lay(clean, face, 1, W);
    for (let k = Math.max(1, Math.min(3, Math.round(maxScale))); k > 1; k--) { const l = lay(clean, face, k, W); if (l.fits && l.lines.length <= one.lines.length + 1) return { ...l, k }; }
    return { ...one, k: 1 };
  })();
  const lh = boxH(face, L.k), gapRows = face === "block" ? 1 : L.k, rows = clean ? L.lines.length * (lh + gapRows) - gapRows : 1;
  // Every letter's place, in reading order.
  const glyphs = L.lines.flatMap((line, li) => {
    const w = L.width(line), off = align === "center" ? Math.floor((W - w) / 2) : align === "right" ? W - w : 0;
    let x = Math.max(0, off);
    return [...line].map((ch) => { const gl = { ch, x, y: li * (lh + gapRows), line: li }; x += L.adv(ch); return gl; });
  }).map((gl, i) => ({ ...gl, i }));
  const n = glyphs.length, ink = glyphs.filter((gl) => gl.ch !== " ");
  const total = reveal === "decode" ? 350 + n * 45 : reveal === "print" ? L.lines.length * 7 * 70 : reveal === "burn" ? n * 60 + 7 * 50 + 1400 : reveal === "rise" ? n * 50 + 420 : 0;

  const draw = useEffectEvent(() => {
    const el = pre.current;
    if (!el) return;
    const g = blank(W, rows), t = clock.t;
    if (!clean) { paint(el, g); return; }
    for (const gl of ink) {
      let bits = bitmap(gl.ch), dy = 0;
      const px: Px = bits.map((r) => r.map((b) => (b ? "fg" : null)));
      if (reveal === "decode" && t < 350 + gl.i * 45) {
        // Unsettled: another letter, changing every 60 ms, dim.
        const sub = bitmap(LETTERS[Math.floor(hash(gl.i, Math.floor(t / 60)) * LETTERS.length)]), w = bits[0].length;
        bits = sub.map((r) => Array.from({ length: w }, (_, c) => r[c] ?? false));
        bits.forEach((r, y) => r.forEach((b, x) => (px[y][x] = b ? "dim" : null)));
      } else if (reveal === "print") {
        px.forEach((r, y) => { const at = (gl.line * 7 + y) * 70; r.forEach((v, x) => (px[y][x] = !v || t < at ? null : t < at + 70 ? "dim" : v)); });
      } else if (reveal === "burn") {
        // Each letter ignites from the bottom row up, hot, then cools.
        const t0 = gl.i * 60;
        px.forEach((r, y) => { const at = t0 + (6 - y) * 50; r.forEach((v, x) => (px[y][x] = !v || t < at ? null : t < at + 700 ? "hot" : v)); });
      } else if (reveal === "rise") {
        const p = (t - gl.i * 50) / 420;
        if (p <= 0) continue;
        dy = Math.round(2 * (1 - ease(p)));
        if (p < 1) px.forEach((r, y) => r.forEach((v, x) => (px[y][x] = v ? "dim" : null)));
      }
      drawLetter(g, px, face, L.k, gl.x, gl.y + dy);
      // Embers: a few sparks rising off a burning letter.
      if (reveal === "burn") for (let e = 0; e < 3; e++) {
        const age = t - gl.i * 60 - 150 - hash(gl.i, e) * 300, life = 900;
        if (age < 0 || age > life) continue;
        const ex = gl.x + Math.floor(hash(e, gl.i) * bits[0].length * pxW(face, L.k)), ey = gl.y + lh - 1 - Math.floor((age / 1000) * 9);
        if (g[ey]?.ch[ex] === " ") put(g, ey, ex, age < 300 ? "•" : age < 600 ? "·" : "˙", "hot");
      }
    }
    paint(el, g);
  });

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(10, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // A new text, face or reveal plays again.
  useEffect(() => clock.reset(), [clock, clean, face, reveal]);
  // Reveals once, the first time it is on screen (again when the text, face or reveal changes), then stops.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (reveal === "none" || !total || matchMedia("(prefers-reduced-motion: reduce)").matches || (paused && !clock.ran)) { clock.set(total); draw(); return; }
    if (paused) { draw(); return; }
    let raf = 0, last = 0, seen = false;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      clock.tick(last ? Math.min(now - last, 100) * speed : 0);
      last = now;
      draw();
      if (clock.t >= total) cancelAnimationFrame(raf);
    };
    const go = () => { cancelAnimationFrame(raf); raf = 0; last = 0; if (seen && !document.hidden && clock.t < total) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !clock.ran) clock.start(); go(); });
    clock.set(clock.ran ? clock.t : 0); draw();
    io.observe(el);
    document.addEventListener("visibilitychange", go);
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", go); };
  }, [clock, clean, face, reveal, total, paused, fps, speed]);

  useEffect(() => draw(), [clean, face, align, L.k, rows, W]);

  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  return (
    <div ref={box} className={className} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <Tag style={HIDDEN}>{text}</Tag>
      <pre ref={pre} aria-hidden="true" style={{ ...PRE, minHeight: `${rows}em` }} />
    </div>
  );
}
