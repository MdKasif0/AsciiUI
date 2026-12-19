// A drawing made of characters: what Text to ASCII makes, and what src/tools/export.ts turns into files.

export type Art = {
  /** Size in characters. */
  w: number;
  h: number;
  /** One character per cell, row by row. */
  ch: string[];
  /** A colour per cell ("" for the page's own ink), or none when the whole piece is one colour. */
  fg?: string[];
  /** A background colour per cell ("" for none). */
  bg?: string[];
  /** The height of a row in ems: 1 joins blocks and lines; 1.2 is how most editors set text. */
  lh: number;
  /** The character that stands for nothing: a space, or U+2800 in braille art, whose width can differ from a space's. */
  blank: string;
};

export const BRAILLE_BLANK = "\u2800";

/** Rows of text as a drawing, padded to one width. */
export function fromLines(lines: string[], opts: { align?: "left" | "center" | "right"; blank?: string; lh?: number } = {}): Art {
  const { align = "left", blank = " ", lh = 1 } = opts;
  const rows = lines.map((l) => [...l]);
  const w = Math.max(0, ...rows.map((r) => r.length)), ch: string[] = [];
  for (const r of rows) {
    const free = w - r.length, left = align === "left" ? 0 : align === "right" ? free : Math.floor(free / 2);
    ch.push(...Array<string>(left).fill(blank), ...r, ...Array<string>(free - left).fill(blank));
  }
  return { w, h: rows.length, ch, lh, blank };
}

/** The drawing as lines of text. Blank cells at the end of a line are dropped. */
export function toLines(a: Art): string[] {
  const out: string[] = [];
  for (let y = 0; y < a.h; y++) out.push(a.ch.slice(y * a.w, (y + 1) * a.w).join("").replace(/[ \u2800]+$/, ""));
  return out;
}

const FRAMES = {
  light: "┌─┐│└┘", rounded: "╭─╮│╰╯", heavy: "┏━┓┃┗┛", double: "╔═╗║╚╝", ascii: "+-+|++", stars: "******",
} as const;
export type FrameName = keyof typeof FRAMES;
export const FRAME_LABELS: Record<FrameName | "none", string> = { none: "None", light: "Single", rounded: "Rounded", heavy: "Heavy", double: "Double", ascii: "Plus and minus", stars: "Stars" };

/** A frame around a drawing, with two characters of room at the sides and one row above and below. */
export function framed(a: Art, frame: FrameName): Art {
  const [tl, hz, tr, vt, bl, br] = [...FRAMES[frame]], w = a.w + 6, h = a.h + 4;
  const ch: string[] = [], fg: string[] | undefined = a.fg && [], bg: string[] | undefined = a.bg && [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const edgeX = x === 0 || x === w - 1, edgeY = y === 0 || y === h - 1, ix = x - 3, iy = y - 2, inside = ix >= 0 && iy >= 0 && ix < a.w && iy < a.h, i = iy * a.w + ix;
      ch.push(edgeX && edgeY ? (y ? (x ? br : bl) : x ? tr : tl) : edgeY ? hz : edgeX ? vt : inside ? a.ch[i] : " ");
      fg?.push(inside ? a.fg![i] : "");
      bg?.push(inside ? a.bg![i] : "");
    }
  return { ...a, w, h, ch, fg, bg, blank: " " };
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const toHex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");

export type Direction = "across" | "down" | "diagonal";
/** Colours a drawing from one colour to another, in 24 steps so files stay small. */
export function gradient(a: Art, from: string, to: string, dir: Direction): Art {
  const p = rgb(from), q = rgb(to), fg: string[] = [];
  for (let y = 0; y < a.h; y++)
    for (let x = 0; x < a.w; x++) {
      const u = a.w > 1 ? x / (a.w - 1) : 0, v = a.h > 1 ? y / (a.h - 1) : 0;
      const t = Math.round((dir === "across" ? u : dir === "down" ? v : (u + v) / 2) * 23) / 23;
      fg.push(toHex(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t));
    }
  return { ...a, fg };
}
/** The whole drawing in one colour. */
export const oneColour = (a: Art, colour: string): Art => ({ ...a, fg: Array<string>(a.w * a.h).fill(colour) });

export type Run = { text: string; fg: string; bg: string };
/** Each row as runs of one colour; blank cells with no background join whatever run they are in. */
export function runs(a: Art): Run[][] {
  const rows: Run[][] = [];
  for (let y = 0; y < a.h; y++) {
    const row: Run[] = [];
    let end = a.w;
    while (end > 0 && (a.ch[y * a.w + end - 1] === " " || a.ch[y * a.w + end - 1] === BRAILLE_BLANK) && !a.bg?.[y * a.w + end - 1]) end--;
    for (let x = 0; x < end; x++) {
      const i = y * a.w + x, c = a.ch[i], bg = a.bg?.[i] ?? "", last = row[row.length - 1], empty = (c === " " || c === BRAILLE_BLANK) && !bg;
      const fg = a.fg?.[i] ?? "";
      if (last && last.bg === bg && (empty || last.fg === fg)) last.text += c;
      else row.push({ text: c, fg, bg });
    }
    rows.push(row);
  }
  return rows;
}
