// The fonts of the Text to ASCII tool. Each takes one line of text and returns rows of characters. The letters come
// from the four alphabets in letters.ts; what makes a font is how it draws them. The typefaces (any language) are drawn
// from the visitor's own fonts by typeface.ts.
import { BRAILLE_BLANK } from "./art.ts";
import { LINE, MORSE, SEGMENT, SHORT, TALL } from "./letters.ts";

export const GROUPS = {
  keyboard: { name: "Keyboard", note: "Only characters you can type, so they survive anywhere: code comments, emails, old terminals." },
  block: { name: "Blocks", note: "Solid letters from block characters." },
  line: { name: "Lines", note: "Thin letters from box-drawing lines." },
  depth: { name: "Depth", note: "Shadows, sides and reflections." },
  dots: { name: "Dots", note: "Letters made of points." },
  type: { name: "Typefaces", note: "Real typefaces redrawn in characters, in any language." },
  code: { name: "Codes", note: "The text itself, written in another code." },
} as const;
export type GroupId = keyof typeof GROUPS;

export type DrawOptions = {
  /** Blank pixels between letters. */
  gap: number;
  /** The character the fill fonts draw with. */
  fill: string;
};
export type Font = {
  id: string;
  name: string;
  group: GroupId;
  /** Draws with a character of the visitor's choice: this one until they pick. */
  fill?: string;
  /** Letter spacing does something. */
  spaced: boolean;
  blank?: string;
  /** Every character it can draw, or null for any at all. */
  has: (c: string) => boolean;
  draw: (line: string, o: DrawOptions) => string[];
  /** A typeface: the CSS family and weight that typeface.ts draws. */
  type?: { family: string; weight: number; test?: string };
};

// ── Letters as pixels ───────────────────────────────────────────────────────

type Px = boolean[][];
/** A line of text as pixels, with the character that owns each column. */
type Mask = { w: number; h: number; on: (x: number, y: number) => boolean; own: string[] };

const cache = new Map<string, Px>();
/** One letter, trimmed to its inked columns and filled to `rows` rows. */
function letter(set: Record<string, string>, rows: number, c: string): Px {
  const key = rows + c, hit = cache.get(key);
  if (hit) return hit;
  const src = (set[c] ?? set[c.toUpperCase()] ?? "").split(" ").map((r) => [...r].map((v) => v === "#"));
  const cols = src[0].map((_, x) => x).filter((x) => src.some((r) => r[x])), a = cols[0] ?? 0, b = (cols[cols.length - 1] ?? 0) + 1;
  const px = Array.from({ length: rows }, (_, y) => Array.from({ length: b - a }, (_, x) => !!src[y]?.[a + x]));
  cache.set(key, px);
  return px;
}

const bold = (g: Px): Px => g.map((r) => [...r, false].map((v, x) => v || !!r[x - 1]));
/** Twice the size with the steps of a diagonal smoothed (each corner pixel follows its two neighbours). */
function smooth(g: Px): Px {
  const at = (x: number, y: number) => !!g[y]?.[x], out: Px = [];
  for (let y = 0; y < g.length; y++) {
    const top: boolean[] = [], low: boolean[] = [];
    for (let x = 0; x < g[0].length; x++) {
      const p = at(x, y), u = at(x, y - 1), r = at(x + 1, y), d = at(x, y + 1), l = at(x - 1, y);
      top.push(l === u && l !== d && u !== r ? u : p, u === r && u !== l && r !== d ? r : p);
      low.push(d === l && d !== r && l !== u ? l : p, r === d && r !== u && d !== l ? d : p);
    }
    out.push(top, low);
  }
  return out;
}

function mask(line: string, set: Record<string, string>, rows: number, gap: number, change: (g: Px) => Px = (g) => g, word = 3): Mask {
  const cols: boolean[][] = [], own: string[] = [];
  let h = rows, first = true;
  for (const c of line) {
    if (c === " ") { for (let i = 0; i < word; i++) { cols.push([]); own.push(" "); } first = true; continue; }
    const g = change(letter(set, rows, c));
    h = g.length;
    if (!first) for (let i = 0; i < gap; i++) { cols.push([]); own.push(" "); }
    first = false;
    for (let x = 0; x < g[0].length; x++) { cols.push(g.map((r) => r[x])); own.push(c); }
  }
  // Rows nothing reaches (no g or y, or no capitals) are dropped.
  let top = 0, end = h;
  const inked = (y: number) => cols.some((c) => c[y]);
  while (end > top + 1 && !inked(end - 1)) end--;
  while (top < end - 1 && !inked(top)) top++;
  return { w: cols.length, h: end - top, on: (x, y) => !!cols[x]?.[y + top], own };
}
const tall = (l: string, o: DrawOptions, change?: (g: Px) => Px, word?: number) => mask(l, TALL, 9, o.gap, change, word);
const short = (l: string, o: DrawOptions, change?: (g: Px) => Px) => mask(l, SHORT, 5, o.gap, change);

// ── Ways to draw them ───────────────────────────────────────────────────────

type Cell = (x: number, y: number) => string;
const build = (w: number, h: number, cell: Cell) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => cell(x, y)).join(""));
const hash = (x: number, y: number) => { let h = Math.imul(x + 1, 0x9e3779b1) ^ Math.imul(y + 1, 0x85ebca6b); h = Math.imul(h ^ (h >>> 15), 0xc2b2ae35); return (h ^ (h >>> 13)) >>> 0; };

/** Each pixel as two characters, so it comes out square. */
const pixels = (m: Mask, glyph: (x: number, y: number, right: boolean) => string, off = " ") => build(m.w * 2, m.h, (x, y) => (m.on(x >> 1, y) ? glyph(x >> 1, y, !!(x & 1)) : off));
/** Two pixels to a character, one above the other. */
const halves = (m: Mask) => build(m.w, Math.ceil(m.h / 2), (x, y) => " ▀▄█"[Number(m.on(x, y * 2)) + Number(m.on(x, y * 2 + 1)) * 2]);
const QUAD = [..." ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█"];
/** Four pixels to a character. */
const quads = (m: Mask) => build(Math.ceil(m.w / 2), Math.ceil(m.h / 2), (x, y) => QUAD[Number(m.on(x * 2, y * 2)) + Number(m.on(x * 2 + 1, y * 2)) * 2 + Number(m.on(x * 2, y * 2 + 1)) * 4 + Number(m.on(x * 2 + 1, y * 2 + 1)) * 8]);
const DOT = [[1, 8], [2, 16], [4, 32], [64, 128]];
/** Eight pixels to a character. */
const braille = (m: Mask) => build(Math.ceil(m.w / 2), Math.ceil(m.h / 4), (x, y) => {
  let bits = 0;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) if (m.on(x * 2 + i, y * 4 + j)) bits |= DOT[j][i];
  return String.fromCharCode(0x2800 + bits);
});

// Up 1, right 2, down 4, left 8.
const BOX = { light: " ╵╶└╷│┌├╴┘─┴┐┤┬┼", rounded: " ╵╶╰╷│╭├╴╯─┴╮┤┬┼", heavy: " ╹╺┗╻┃┏┣╸┛━┻┓┫┳╋", double: " ║═╚║║╔╠═╝═╩╗╣╦╬" };
type Weight = keyof typeof BOX;
/** The outline of every shape, in joined box lines. */
const outline = (m: Mask, weight: Weight) => build(m.w * 2 + 1, m.h + 1, (cx, y) => {
  const x = cx >> 1;
  if (cx & 1) return m.on(x, y - 1) !== m.on(x, y) ? BOX[weight][10] : " ";
  const ul = m.on(x - 1, y - 1), ur = m.on(x, y - 1), dl = m.on(x - 1, y), dr = m.on(x, y);
  return BOX[weight][Number(ul !== ur) + Number(ur !== dr) * 2 + Number(dl !== dr) * 4 + Number(ul !== dl) * 8];
});
/** The same outline in keyboard characters: "_" along the bottom of a row, "|" down its sides, or rounded ends. */
const typed = (m: Mask, side: (solidRight: boolean, top: boolean, foot: boolean) => string) => build(m.w * 2 + 1, m.h + 1, (cx, y) => {
  const x = cx >> 1, level = (i: number) => m.on(i, y - 1) !== m.on(i, y);
  if (cx & 1) return level(x) ? "_" : " ";
  const left = m.on(x - 1, y - 1), right = m.on(x, y - 1);
  if (left !== right) {
    const s = right ? x : x - 1; // the pixel that is on; a corner is rounded where nothing meets it
    const top = !m.on(x - 1, y - 2) && !m.on(x, y - 2), foot = !m.on(x - 1, y) && !m.on(x, y);
    return m.on(s, y - 1) ? side(right, top, foot) : " ";
  }
  return level(x - 1) && level(x) ? "_" : " ";
});
const slant = (rows: string[]) => rows.map((r, y) => " ".repeat(rows.length - 1 - y) + r + " ".repeat(y));

const convertLine = (rows: string[], weight: Weight) => {
  const from = [...BOX.light], to = [...BOX[weight]];
  return rows.map((r) => [...r].map((c) => (c === " " ? c : to[from.indexOf(c)] ?? c)).join(""));
};
/** Letters that are already rows of characters, side by side. */
function glyphs(line: string, set: Record<string, string>, sep: string, gap: number): string[] {
  const rows = ["", "", ""];
  let first = true;
  for (const c of line) {
    const g = c === " " ? ["  ", "  ", "  "] : (set[c] ?? set[c.toUpperCase()]).split(sep);
    for (let y = 0; y < 3; y++) rows[y] += (first || c === " " ? "" : " ".repeat(gap)) + g[y];
    first = c === " ";
  }
  return rows;
}
/** Every character in a box of its own. */
function keys(line: string, gap: number, [tl, hz, tr, vt, bl, br]: string[]): string[] {
  const rows = ["", "", ""];
  [...line].forEach((c, i) => {
    const pad = i ? " ".repeat(gap) : "";
    const g = c === " " ? ["  ", "  ", "  "] : [tl + hz.repeat(3) + tr, `${vt} ${c} ${vt}`, bl + hz.repeat(3) + br];
    g.forEach((r, y) => (rows[y] += pad + r));
  });
  return rows;
}

const bytes = (line: string, f: (b: number) => string) => [[...new TextEncoder().encode(line)].map(f).join(" ")];

// ── The list ────────────────────────────────────────────────────────────────

const inSet = (set: Record<string, string>) => (c: string) => c === " " || c in set || c.toUpperCase() in set;
const TALL_HAS = inSet(TALL), SHORT_HAS = inSet(SHORT);
type Draw = Font["draw"];
const T = (id: string, name: string, group: GroupId, draw: Draw, more: Partial<Font> = {}): Font => ({ id, name, group, spaced: true, has: TALL_HAS, draw, ...more });
const S = (id: string, name: string, group: GroupId, draw: Draw, more: Partial<Font> = {}): Font => T(id, name, group, draw, { has: SHORT_HAS, ...more });
const F = (id: string, name: string, family: string, weight: number, test?: string): Font => ({ id, name, group: "type", spaced: false, has: () => true, draw: () => [], type: { family, weight, test } });
const oneCell = (c: string) => !/[\p{M}\p{C}\p{Extended_Pictographic}\u1100-\u11ff\u2e80-\uffdc]/u.test(c) && c.codePointAt(0)! < 0x10000;

export const FONTS: Font[] = [
  T("outline", "Outline", "keyboard", (l, o) => typed(tall(l, o), () => "|")),
  T("soft", "Soft", "keyboard", (l, o) => typed(tall(l, o), (right, top, foot) => (top && foot ? (right ? "(" : ")") : top ? (right ? "/" : "\\") : foot ? (right ? "\\" : "/") : "|"))),
  T("lean", "Lean", "keyboard", (l, o) => slant(typed(tall(l, o), () => "/"))),
  T("fill", "Fill", "keyboard", (l, o) => pixels(tall(l, o), () => o.fill), { fill: "#" }),
  T("echo", "Echo", "keyboard", (l, o) => { const m = tall(l, o); return pixels(m, (x) => m.own[x]); }),
  T("hatch", "Hatch", "keyboard", (l, o) => slant(pixels(tall(l, o), () => "/"))),
  S("relief", "Relief", "keyboard", (l, o) => { const m = short(l, o); return build(m.w * 2 + 1, m.h + 1, (x, y) => (m.on(x >> 1, y) ? "#" : m.on((x - 1) >> 1, y - 1) ? ":" : " ")); }),
  S("segment", "Segment", "keyboard", (l, o) => glyphs(l, SEGMENT, "\n", o.gap), { has: inSet(SEGMENT) }),
  T("tiles", "Tiles", "keyboard", (l, o) => keys(l, o.gap, [..."+-+|++"]), { has: oneCell }),

  S("solid", "Solid", "block", (l, o) => pixels(short(l, o), () => "█")),
  T("half", "Half", "block", (l, o) => halves(tall(l, o))),
  T("strong", "Strong", "block", (l, o) => halves(tall(l, o, bold))),
  T("poster", "Poster", "block", (l, o) => halves(tall(l, { ...o, gap: o.gap * 2 }, smooth, 6))),
  T("mini", "Mini", "block", (l, o) => quads(tall(l, o))),
  T("italic", "Italic", "block", (l, o) => { const m = tall(l, { ...o, gap: o.gap * 2 }, smooth, 6), k = Math.floor((m.h - 1) / 3); return halves({ ...m, w: m.w + k, on: (x, y) => m.on(x - Math.floor((m.h - 1 - y) / 3), y) }); }),
  T("stamp", "Stamp", "block", (l, o) => { const m = tall(l, o); return halves({ ...m, w: m.w + 4, h: m.h + 4 - (m.h % 2 ? 1 : 0), on: (x, y) => !m.on(x - 2, y - 2) || x < 2 }); }),
  T("wave", "Wave", "block", (l, o) => { const m = tall(l, { ...o, gap: o.gap * 2 }, smooth, 6), lift = (x: number) => Math.round(2.5 + 2.5 * Math.sin(x / 8)); return halves({ ...m, h: m.h + 5, on: (x, y) => m.on(x, y - lift(x)) }); }),
  T("glitch", "Glitch", "block", (l, o) => {
    const m = tall(l, o), shift = [0, 0, 1, 0, -1, -1, 0, 1, 0], on = (x: number, y: number) => m.on((x - 1 - shift[y]) >> 1, y);
    return build(m.w * 2 + 3, m.h, (x, y) => (on(x, y) ? "█" : shift[y] && on(x - shift[y], y) ? "░" : " "));
  }),

  S("line", "Line", "line", (l, o) => glyphs(l, LINE, "/", o.gap), { has: inSet(LINE) }),
  S("curve", "Curve", "line", (l, o) => convertLine(glyphs(l, LINE, "/", o.gap), "rounded"), { has: inSet(LINE) }),
  S("heavy", "Heavy", "line", (l, o) => convertLine(glyphs(l, LINE, "/", o.gap), "heavy"), { has: inSet(LINE) }),
  S("twin", "Twin", "line", (l, o) => convertLine(glyphs(l, LINE, "/", o.gap), "double"), { has: inSet(LINE) }),
  T("contour", "Contour", "line", (l, o) => outline(tall(l, o), "light")),
  T("bubble", "Bubble", "line", (l, o) => outline(tall(l, o), "rounded")),
  T("girder", "Girder", "line", (l, o) => outline(tall(l, o), "heavy")),
  T("marquee", "Marquee", "line", (l, o) => outline(tall(l, o), "double")),
  T("keycaps", "Keycaps", "line", (l, o) => keys(l, o.gap, [..."╭─╮│╰╯"]), { has: oneCell }),

  S("shadow", "Shadow", "depth", (l, o) => {
    // Solid letters, with a double line down the right and along the foot of every shape.
    const m = short(l, o), on = (x: number, y: number) => m.on(x >> 1, y);
    return build(m.w * 2 + 1, m.h + 1, (x, y) => {
      if (on(x, y)) return "█";
      const left = on(x - 1, y), up = on(x, y - 1), diagonal = on(x - 1, y - 1);
      return left && up ? "╔" : left ? (diagonal ? "║" : "╗") : up ? (diagonal ? "═" : "╚") : diagonal ? "╝" : " ";
    });
  }),
  S("drop", "Drop", "depth", (l, o) => { const m = short(l, o); return build(m.w * 2 + 2, m.h + 1, (x, y) => (m.on(x >> 1, y) ? "█" : m.on((x - 2) >> 1, y - 1) ? "░" : " ")); }),
  T("slab", "Slab", "depth", (l, o) => {
    const m = tall(l, { ...o, gap: o.gap + 1 }), D = 2;
    return build(m.w * 2 + D, m.h + D, (x, y) => { if (m.on(x >> 1, y)) return "█"; for (let d = 1; d <= D; d++) if (m.on((x - d) >> 1, y - d)) return " ▒░"[d]; return " "; });
  }),
  T("fade", "Fade", "depth", (l, o) => { const m = tall(l, o); return pixels(m, (_, y) => "██▓▓▒▒░░░"[Math.floor((y / Math.max(1, m.h - 1)) * 6)]); }),
  S("mirror", "Mirror", "depth", (l, o) => { const m = short(l, o), rows = pixels(m, () => "█"); return [...rows, " ".repeat(m.w * 2), ...[...rows].reverse().map((r, y) => r.replace(/█/g, "▒▒▒░░"[y]))]; }),
  T("stripe", "Stripe", "depth", (l, o) => pixels(tall(l, o), () => "▀")),

  T("matrix", "Matrix", "dots", (l, o) => { const m = tall(l, o); return build(m.w * 2 + 1, m.h + 2, (x, y) => (x & 1 ? " " : m.on(x >> 1, y - 1) ? "●" : "·")); }),
  T("beads", "Beads", "dots", (l, o) => pixels(tall(l, o), (_, __, right) => (right ? " " : "●"))),
  T("braille", "Braille small", "dots", (l, o) => braille(tall(l, o)), { blank: BRAILLE_BLANK }),
  T("braille-large", "Braille large", "dots", (l, o) => braille(tall(l, { ...o, gap: o.gap * 2 }, smooth, 6)), { blank: BRAILLE_BLANK }),
  T("bits", "Bits", "dots", (l, o) => pixels(tall(l, o), (x, y, right) => String(hash(x * 2 + Number(right), y) & 1))),
  T("static", "Static", "dots", (l, o) => pixels(tall(l, o), (x, y, right) => "▓▒█▒"[hash(x * 2 + Number(right), y) & 3])),

  F("type-mono", "Mono", "var(--font-jetbrains-mono)", 800),
  F("type-sans", "Sans", "var(--font-instrument-sans)", 700),
  F("type-terminal", "Terminal", "var(--font-vt323)", 400),
  F("type-serif", "Serif", "Georgia, 'Times New Roman', serif", 700),
  F("type-slab", "Typewriter", "'American Typewriter', Rockwell, 'Courier New', monospace", 700),
  F("type-impact", "Impact", "Impact, 'Haettenschweiler', 'Arial Narrow Bold', sans-serif", 400, "Impact"),
  F("type-script", "Script", "'Snell Roundhand', 'Segoe Script', 'Brush Script MT', cursive", 700),

  { id: "code-binary", name: "Binary", group: "code", spaced: false, has: () => true, draw: (l) => bytes(l, (b) => b.toString(2).padStart(8, "0")) },
  { id: "code-decimal", name: "Decimal", group: "code", spaced: false, has: () => true, draw: (l) => bytes(l, String) },
  { id: "code-hex", name: "Hex", group: "code", spaced: false, has: () => true, draw: (l) => bytes(l, (b) => b.toString(16).toUpperCase().padStart(2, "0")) },
  { id: "code-morse", name: "Morse", group: "code", spaced: false, has: (c) => c === " " || c.toUpperCase() in MORSE, draw: (l) => [[...l].map((c) => (c === " " ? "/" : MORSE[c.toUpperCase()])).join(" ")] },
];

export const fontById = (id: string) => FONTS.find((f) => f.id === id);

/** Text as a font can draw it: accents dropped where the plain letter is there, and what is missing listed. */
export function prepare(text: string, font: Font): { text: string; missing: string[] } {
  const missing = new Set<string>();
  let out = "";
  for (const c of text.replace(/\t/g, "  ").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...")) {
    if (c === "\n" || font.has(c)) { out += c; continue; }
    const plain = [...c.normalize("NFD")][0];
    if (plain !== c && font.has(plain)) out += plain;
    else if (c !== "\r") missing.add(c);
  }
  return { text: out, missing: [...missing] };
}

/** Breaks text into lines that stay within `max` characters once drawn: between words, or inside one too long to fit. */
export function wrap(text: string, max: number, width: (line: string) => number): string[] {
  const out: string[] = [];
  for (const line of text.split("\n")) {
    if (!max || width(line) <= max) { out.push(line); continue; }
    let cur = "";
    for (const word of line.split(" ")) {
      const next = cur ? `${cur} ${word}` : word;
      if (width(next) <= max) { cur = next; continue; }
      if (cur) out.push(cur);
      cur = "";
      for (const c of word) { if (cur && width(cur + c) > max) { out.push(cur); cur = ""; } cur += c; }
    }
    out.push(cur);
  }
  return out;
}
