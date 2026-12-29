// Real typefaces as ASCII art: a line is set in the font on a canvas, shrunk to a few samples per character cell, and
// each cell gets the character that fits it. Any language the visitor's fonts cover works.
import type { Font } from "./fonts.ts";
import { paint } from "./export.ts";

/** Ways to draw the letters, the default first: a label, and how many samples a cell is read at. */
export const TYPE_STYLES = {
  sharp: { label: "Sharp", sub: [4, 8] },
  half: { label: "Pixels", sub: [1, 2] },
  quad: { label: "Fine pixels", sub: [2, 2] },
  braille: { label: "Braille", sub: [2, 4] },
  blocks: { label: "Shades", sub: [1, 1] },
  detailed: { label: "Every key", sub: [1, 1] },
} as const;
export type TypeStyle = keyof typeof TYPE_STYLES;
export type TypeOptions = { rows: number; style: TypeStyle; family: string };

const CW = 12, CH = 20; // a character's cell while drawing, 0.6 as wide as it is high
let measure: CanvasRenderingContext2D | null = null;
const measurer = () => (measure ??= document.createElement("canvas").getContext("2d")!);

/** "var(--x), serif" with the variable's value in place: a canvas can't read a CSS variable. */
export function resolveFamily(css: string): string {
  const root = getComputedStyle(document.documentElement);
  return css.replace(/var\((--[\w-]+)\)/g, (_, name: string) => root.getPropertyValue(name).trim() || "monospace");
}
/** Loads one of the site's fonts for a canvas. Only the first of its list: a stand-in this device lacks would fail them all. */
export const loadFont = (css: string, weight = 400): Promise<unknown> => document.fonts.load(`${weight} 40px ${resolveFamily(css).split(",")[0]}`).catch(() => {});
/** Whether this device has a named font (it measures differently from the fallback). */
export function hasFont(name: string): boolean {
  const g = measurer(), width = (f: string) => { g.font = `72px ${f}`; return g.measureText("mmmiiiWQ&").width; };
  return ["monospace", "serif"].some((f) => width(`'${name}', ${f}`) !== width(f));
}

/** The font size at which capitals, tails and accents fill `rows` rows, and where the baseline sits. */
function metrics(type: NonNullable<Font["type"]>, rows: number, line: string) {
  const g = measurer(), face = (px: number) => `${type.weight} ${px}px ${resolveFamily(type.family)}`;
  g.font = face(200);
  const ref = g.measureText("Hg"), own = g.measureText(line || "x");
  const up = Math.max(ref.actualBoundingBoxAscent, own.actualBoundingBoxAscent), down = Math.max(ref.actualBoundingBoxDescent, own.actualBoundingBoxDescent);
  const size = (200 * rows * CH) / (up + down);
  const k = size / 200, left = Math.max(0, own.actualBoundingBoxLeft) * k, right = Math.max(own.width, own.actualBoundingBoxRight) * k;
  return { font: face(size), base: up * k, left, cols: Math.max(1, Math.ceil((left + right) / CW)) };
}

export const typeWidth = (line: string, font: Font, o: TypeOptions) => (line ? metrics(font.type!, o.rows, line).cols : 0);

export function drawType(line: string, font: Font, o: TypeOptions): string[] {
  if (!line.trim()) return Array<string>(Math.max(1, Math.round(o.rows / 3))).fill("");
  const m = metrics(font.type!, o.rows, line), c = document.createElement("canvas");
  c.width = m.cols * CW; c.height = o.rows * CH;
  const g = c.getContext("2d")!;
  g.font = m.font; g.fillStyle = "#fff"; g.textBaseline = "alphabetic";
  g.fillText(line, m.left, m.base);
  return characters(shrink(c, m.cols * TYPE_STYLES[o.style].sub[0], o.rows * TYPE_STYLES[o.style].sub[1]), m.cols, o);
}

/** How much of each sample the letters cover, 0 to 1. Halved step by step first: one big jump would skip pixels. */
function shrink(src: HTMLCanvasElement, w: number, h: number): Float32Array {
  let cur = src;
  for (;;) {
    const c = document.createElement("canvas"), last = cur.width <= w * 2 && cur.height <= h * 2;
    c.width = last ? w : Math.max(w, Math.round(cur.width / 2));
    c.height = last ? h : Math.max(h, Math.round(cur.height / 2));
    const g = c.getContext("2d", { willReadFrequently: last })!;
    g.imageSmoothingQuality = "high";
    g.drawImage(cur, 0, 0, c.width, c.height);
    if (last) { const d = g.getImageData(0, 0, w, h).data; return Float32Array.from({ length: w * h }, (_, i) => d[i * 4 + 3] / 255); }
    cur = c;
  }
}

const QUAD = [..." ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█"], DOTS = [1, 8, 2, 16, 4, 32, 64, 128], SHADES = [..." ░▒▓█"];
const KEYS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), GX = 4, GY = 8;

function characters(v: Float32Array, cols: number, o: TypeOptions): string[] {
  const [sx, sy] = TYPE_STYLES[o.style].sub, w = cols * sx, set = o.style === "sharp" || o.style === "detailed" ? weigh(o.family) : [], most = set.length ? set[set.length - 1].v : 1;
  const pick = (x: number, y: number): string => {
    const at = (i: number, j: number) => v[(y * sy + j) * w + x * sx + i];
    if (o.style === "blocks") return SHADES[Math.round(at(0, 0) * 4)];
    if (o.style === "detailed") return set.reduce((a, b) => (Math.abs(b.v / most - at(0, 0)) < Math.abs(a.v / most - at(0, 0)) ? b : a)).c;
    if (o.style === "sharp") {
      let mean = 0, best = " ", score = Infinity;
      for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) mean += (at(i, j) * most * 1.12) / (GX * GY);
      if (mean < 0.004) return " ";
      for (const g of set) {
        // How far the character's shape is from this cell, and how far its overall weight is, which counts for more.
        let far = (g.v - mean) ** 2 * GX * GY * 14;
        for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) far += (g.parts[j * GX + i] - at(i, j) * most * 1.12) ** 2;
        if (far < score) { score = far; best = g.c; }
      }
      return best;
    }
    let bits = 0;
    for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) if (at(i, j) >= 0.5) bits |= o.style === "braille" ? DOTS[j * 2 + i] : 1 << (j * sx + i);
    return o.style === "braille" ? String.fromCharCode(0x2800 + bits) : o.style === "quad" ? QUAD[bits] : " ▀▄█"[bits];
  };
  return Array.from({ length: o.rows }, (_, y) => Array.from({ length: cols }, (_, x) => pick(x, y)).join(""));
}

type Glyph = { c: string; /** Ink, 0 to 1. */ v: number; /** Ink in each part of the cell. */ parts: Float32Array };
const weighed = new Map<string, Glyph[]>();

/** Draws every key once in this font and measures its ink, overall and in 4 × 8 parts. */
function weigh(family: string): Glyph[] {
  const hit = weighed.get(family);
  if (hit) return hit;
  const c = document.createElement("canvas");
  const out = KEYS.map((ch): Glyph => {
    paint(c, { w: 1, h: 1, ch: [ch], lh: 1, blank: " " }, { ink: "#ffffff", paper: null }, 40, 0, family);
    const { width: w, height: h } = c, d = c.getContext("2d")!.getImageData(0, 0, w, h).data, parts = new Float32Array(GX * GY);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) parts[Math.floor((y * GY) / h) * GX + Math.floor((x * GX) / w)] += (d[(y * w + x) * 4 + 3] / 255) * (parts.length / (w * h));
    return { c: ch, v: parts.reduce((a, b) => a + b) / parts.length, parts };
  }).sort((a, b) => a.v - b.v);
  weighed.set(family, out);
  return out;
}
