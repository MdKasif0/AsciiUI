import { Fragment, type CSSProperties, type ReactNode } from "react";
// AsciiUI · Block-letter banner · https://asciiui.site/components/block-banner
// MIT licence. Free for personal and commercial use. No credit needed.

// Original 5x5 bitmap font. Rows are separated by spaces; "#" is filled.
const FONT: Record<string, string> = {
  A: ".###. #...# ##### #...# #...#", B: "####. #...# ####. #...# ####.",
  C: ".#### #.... #.... #.... .####", D: "####. #...# #...# #...# ####.",
  E: "##### #.... ####. #.... #####", F: "##### #.... ####. #.... #....",
  G: ".#### #.... #..## #...# .####", H: "#...# #...# ##### #...# #...#",
  I: "##### ..#.. ..#.. ..#.. #####", J: "..### ....# ....# #...# .###.",
  K: "#...# #..#. ###.. #..#. #...#", L: "#.... #.... #.... #.... #####",
  M: "#...# ##.## #.#.# #...# #...#", N: "#...# ##..# #.#.# #..## #...#",
  O: ".###. #...# #...# #...# .###.", P: "####. #...# ####. #.... #....",
  Q: ".###. #...# #.#.# #..#. .##.#", R: "####. #...# ####. #..#. #...#",
  S: ".#### #.... .###. ....# ####.", T: "##### ..#.. ..#.. ..#.. ..#..",
  U: "#...# #...# #...# #...# .###.", V: "#...# #...# #...# .#.#. ..#..",
  W: "#...# #...# #.#.# ##.## #...#", X: "#...# .#.#. ..#.. .#.#. #...#",
  Y: "#...# .#.#. ..#.. ..#.. ..#..", Z: "##### ...#. ..#.. .#... #####",
  "0": ".###. #..## #.#.# ##..# .###.", "1": "..#.. .##.. ..#.. ..#.. .###.",
  "2": ".###. #...# ..##. .#... #####", "3": "####. ....# .###. ....# ####.",
  "4": "#..#. #..#. ##### ...#. ...#.", "5": "##### #.... ####. ....# ####.",
  "6": ".###. #.... ####. #...# .###.", "7": "##### ....# ...#. ..#.. ..#..",
  "8": ".###. #...# .###. #...# .###.", "9": ".###. #...# .#### ....# .###.",
  "-": "..... ..... .###. ..... .....", ".": "... ... ... ... .#.",
  "!": ".#. .#. .#. ... .#.", " ": "... ... ... ... ...",
};

type Cell = [glyph: string, opacity: number];

export type BlockBannerProps = {
  /** A-Z, 0-9, space, "-", "." and "!". Other characters render as a space. */
  text?: string;
  /** Extrusion depth in cells (0 to 3). */
  depth?: number;
  /** A faint dotted ground line under the letters. */
  backdrop?: boolean;
  color?: string;
  className?: string;
};

/** Letters as a pixel mask: each font pixel is two cells wide so pixels come out square. */
function mask(text: string): boolean[][] {
  const glyphs = [...text.toUpperCase()].map((ch) => (FONT[ch] ?? FONT[" "]).split(" "));
  return [0, 1, 2, 3, 4].map((r) =>
    [...glyphs.map((g) => g[r]).join(".")].flatMap((p) => [p === "#", p === "#"]),
  );
}

/** Extruded block letters: a solid face, a dithered side that steps back, and a dotted ground. */
export default function BlockBanner({ text = "ASCII", depth = 1, backdrop = true, color = "currentColor", className }: BlockBannerProps) {
  const m = mask(text);
  const d = Math.max(0, Math.min(3, depth));
  const H = 5 + d + 1, W = m[0].length + d + 1;
  const on = (y: number, x: number) => y >= 0 && y < 5 && x >= 0 && x < m[0].length && m[y][x];
  // Opaque shade glyphs: stacked semi-transparent blocks would stripe where rows overlap.
  const SIDE: Cell[] = [["▒", 1], ["░", 1], ["░", 0.6]];

  const rows: Cell[][] = Array.from({ length: H }, (_, y) =>
    Array.from({ length: W }, (_, x): Cell => {
      if (on(y, x)) return ["█", 1];
      for (let s = 1; s <= d; s++) if (on(y - s, x - s)) return SIDE[s - 1];
      return backdrop && y === H - 1 && x % 2 === 0 ? ["·", 0.3] : [" ", 0.3]; // a dotted ground line under the letters
    }),
  );

  const lines: ReactNode[] = rows.map((row, y) => {
    const out: ReactNode[] = [];
    let run = "", op = -1;
    const flush = () => {
      if (run) out.push(<span key={out.length} style={{ opacity: op }}>{run}</span>);
      run = "";
    };
    for (const [ch, o] of row) {
      if (o !== op) flush();
      op = o;
      run += ch;
    }
    flush();
    return <Fragment key={y}>{out}{y < H - 1 ? "\n" : null}</Fragment>;
  });

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre className={className} style={style} role="img" aria-label={text}>
      <span aria-hidden="true">{lines}</span>
    </pre>
  );
}
