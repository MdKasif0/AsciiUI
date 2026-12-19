// Block, box-drawing and braille characters as plain shapes, for the PNG and SVG exports and the canvas preview. Fonts
// draw them with gaps, at odd widths or not at all; drawn as shapes they always meet, at any size.

/**
 * Positions are fractions of the character's cell (0 to 1 each way); line widths and dot sizes are fractions of the
 * font size. r: rectangle, c: dot, l: line, q: curve with one control point.
 */
export type Shape =
  | ["r", x: number, y: number, w: number, h: number]
  | ["c", x: number, y: number, r: number]
  | ["l", x1: number, y1: number, x2: number, y2: number, width: number]
  | ["q", x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, width: number];
export type Drawn = { shapes: Shape[]; alpha: number };

const LIGHT = 0.07, HEAVY = 0.15, GAP = 0.075;
// Arms of each line character: up, right, down, left. 1 light, 2 heavy, 3 double.
const ARMS: Record<string, [number, number, number, number]> = {};
const arms = (chars: string, weight: number) => [..."╵╶└╷│┌├╴┘─┴┐┤┬┼"].forEach((_, i) => { const n = i + 1; ARMS[[...chars][i]] = [n & 1, (n >> 1) & 1, (n >> 2) & 1, (n >> 3) & 1].map((v) => v * weight) as [number, number, number, number]; });
arms("╵╶└╷│┌├╴┘─┴┐┤┬┼", 1);
arms("╹╺┗╻┃┏┣╸┛━┻┓┫┳╋", 2);
const DOUBLE: Record<string, [number, number, number, number]> = { "║": [3, 0, 3, 0], "═": [0, 3, 0, 3], "╔": [0, 3, 3, 0], "╗": [0, 0, 3, 3], "╚": [3, 3, 0, 0], "╝": [3, 0, 0, 3], "╠": [3, 3, 3, 0], "╣": [3, 0, 3, 3], "╦": [0, 3, 3, 3], "╩": [3, 3, 0, 3], "╬": [3, 3, 3, 3] };
const ROUND: Record<string, [number, number]> = { "╭": [1, 1], "╮": [0, 1], "╰": [1, 0], "╯": [0, 0] };
const QUADRANTS: Record<string, number> = { "▘": 1, "▝": 2, "▖": 4, "▗": 8, "▚": 9, "▞": 6, "▛": 7, "▜": 11, "▙": 13, "▟": 14 };

const cache = new Map<string, Drawn | null>();

/** The shapes of a character, or null for one that is drawn with a font. `aspect` is the cell's width over its height. */
export function drawn(c: string, aspect: number): Drawn | null {
  const key = c + aspect, hit = cache.get(key);
  if (hit !== undefined) return hit;
  const made = make(c, aspect);
  cache.set(key, made);
  return made;
}

function make(c: string, aspect: number): Drawn | null {
  const code = c.codePointAt(0)!, solid = (shapes: Shape[], alpha = 1): Drawn => ({ shapes, alpha });
  if (c === "█") return solid([["r", 0, 0, 1, 1]]);
  if (c === "▀") return solid([["r", 0, 0, 1, 0.5]]);
  if (c === "▐") return solid([["r", 0.5, 0, 0.5, 1]]);
  if (code >= 0x2581 && code <= 0x2587) { const h = (code - 0x2580) / 8; return solid([["r", 0, 1 - h, 1, h]]); }
  if (code >= 0x2589 && code <= 0x258f) return solid([["r", 0, 0, (0x2590 - code) / 8, 1]]);
  if (c in QUADRANTS) return solid([0, 1, 2, 3].filter((i) => QUADRANTS[c] & (1 << i)).map((i): Shape => ["r", (i & 1) / 2, (i >> 1) / 2, 0.5, 0.5]));
  if (code >= 0x2591 && code <= 0x2593) return solid([["r", 0, 0, 1, 1]], (code - 0x2590) / 4);
  if (code > 0x2800 && code <= 0x28ff) {
    const dots: Shape[] = [], bits = code - 0x2800;
    [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [0, 3], [1, 3]].forEach(([x, y], i) => { if (bits & (1 << i)) dots.push(["c", 0.25 + x * 0.5, 0.125 + y * 0.25, 0.105]); });
    return solid(dots);
  }
  if (c in ROUND) {
    const [right, down] = ROUND[c], ex = right ? 1 : 0, ey = down ? 1 : 0, ry = Math.min(0.5, 0.5 * aspect);
    return solid([["l", 0.5, ey, 0.5, 0.5 + (ey - 0.5) * 2 * ry, LIGHT], ["q", 0.5, 0.5 + (ey - 0.5) * 2 * ry, 0.5, 0.5, ex, 0.5, LIGHT]]);
  }
  if (c in ARMS) {
    const [u, r, d, l] = ARMS[c], w = Math.max(u, r, d, l) > 1 ? HEAVY : LIGHT, half = w / 2, hx = half / aspect, out: Shape[] = [];
    // Each arm runs a little past the middle, so corners are square.
    if (u && d) out.push(["l", 0.5, 0, 0.5, 1, w]); else if (u) out.push(["l", 0.5, 0, 0.5, l || r ? 0.5 + half : 0.5, w]); else if (d) out.push(["l", 0.5, l || r ? 0.5 - half : 0.5, 0.5, 1, w]);
    if (l && r) out.push(["l", 0, 0.5, 1, 0.5, w]); else if (l) out.push(["l", 0, 0.5, u || d ? 0.5 + hx : 0.5, 0.5, w]); else if (r) out.push(["l", u || d ? 0.5 - hx : 0.5, 0.5, 1, 0.5, w]);
    return solid(out);
  }
  if (c in DOUBLE) {
    // Two thin lines an equal step either side of the middle; each stops where a crossing pair opens for it.
    const [u, r, d, l] = DOUBLE[c], w = LIGHT, gy = GAP + w / 2, gx = gy / aspect, e = w / 2, ex = e / aspect, out: Shape[] = [];
    const v = (x: number, a: number, b: number) => out.push(["l", x, a, x, b, w]), h = (y: number, a: number, b: number) => out.push(["l", a, y, b, y, w]);
    for (const s of [-1, 1]) {
      const side = s < 0 ? l : r, other = s < 0 ? r : l, x = 0.5 + s * gx;
      if (u && d) { if (side) { v(x, 0, 0.5 - gy + e); v(x, 0.5 + gy - e, 1); } else v(x, 0, 1); }
      else if (u) v(x, 0, side ? 0.5 - gy + e : other ? 0.5 + gy + e : 1);
      else if (d) v(x, side ? 0.5 + gy - e : other ? 0.5 - gy - e : 0, 1);
    }
    for (const s of [-1, 1]) {
      const side = s < 0 ? u : d, other = s < 0 ? d : u, y = 0.5 + s * gy;
      if (l && r) { if (side) { h(y, 0, 0.5 - gx + ex); h(y, 0.5 + gx - ex, 1); } else h(y, 0, 1); }
      else if (l) h(y, 0, side ? 0.5 - gx + ex : other ? 0.5 + gx + ex : 1);
      else if (r) h(y, side ? 0.5 + gx - ex : other ? 0.5 - gx - ex : 0, 1);
    }
    return solid(out);
  }
  return null;
}
