import { Fragment, type CSSProperties, type ReactNode } from "react";
// AsciiUI · Box card · https://asciiui.site/components/box-card
// MIT licence. Free for personal and commercial use. No credit needed.

const TAU = 6.283185307179586;
const RAMP = " .:-=+*#%@";
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
type Cell = [glyph: string, opacity: number];

/** Sine from + - * / only, so the server and every browser draw the same picture. */
function sin(x: number) {
  const a = x - TAU * Math.floor(x / TAU + 0.5);
  const q = a * a;
  return a * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - q / 110)))));
}

/** Brightness 0..1 to an ordered-dithered glyph and opacity. */
function tone(v: number, x: number, y: number): Cell {
  if (v < 0.04) return [" ", 0.35];
  const t = Math.min(1, Math.max(0, v + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) / RAMP.length));
  return [RAMP[Math.round(t * (RAMP.length - 1))], [0.35, 0.6, 0.8, 1][Math.min(3, Math.floor(t * 4))]];
}

/** Greedy word wrap to a fixed width. */
function wrap(text: string, width: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (line && line.length + 1 + word.length > width) {
      out.push(line);
      line = "";
    }
    line = line ? `${line} ${word}` : word.slice(0, width);
  }
  return line ? [...out, line] : out;
}

/** A dithered dusk: low sun, two mountain ridges and a dotted plain. Original, drawn from maths. */
function scene(w: number, h: number): Cell[][] {
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x): Cell => {
      const u = x / w, v = y / h;
      const far = 0.48 + 0.12 * sin(u * 9 + 1) + 0.05 * sin(u * 23);
      const near = 0.68 + 0.1 * sin(u * 6 - 2) + 0.04 * sin(u * 19 + 3);
      const dx = (u - 0.68) * w * 0.6, dy = (v - 0.42) * h, sun = Math.sqrt(dx * dx + dy * dy) / (h * 0.3);
      const rim = 1.2 / h; // one row of rim light along each ridge
      if (v > near) return tone(v - near < rim ? 0.62 : 0.14 + (v - near) * 0.5, x, y);
      if (v > far) return tone(v - far < rim ? 0.85 : 0.42 - (v - far) * 0.4, x, y);
      if (sun < 1) return tone(1, x, y);
      return tone(0.05 + v * 0.3 + Math.max(0, 0.35 - (sun - 1) * 0.25), x, y); // sky brightens toward the sun and horizon
    }),
  );
}

export type BoxCardProps = {
  title?: string;
  body?: string;
  /** Small text at the right of the title row, e.g. a version or date. */
  meta?: string;
  /** Call-to-action text drawn in the footer. */
  cta?: string;
  /** Show the dithered illustration on top. */
  image?: boolean;
  cols?: number;
  color?: string;
  className?: string;
};

/** A box-drawn card: dithered illustration, title row with meta, wrapped body and a footer link. */
export default function BoxCard({ title = "Field notes", body = "Every pixel here is a character. Copy the prompt and this card is yours, illustration and all.", meta = "v1.0", cta = "Read more >", image = true, cols = 42, color = "currentColor", className }: BoxCardProps) {
  const W = Math.max(cols, 24), inner = W - 4;
  const row = (cells: Cell[]): Cell[] => [["│ ", 1], ...cells, [" │", 1]];
  const pad = (s: string, w: number) => s.slice(0, w).padEnd(w);
  const rows: Cell[][] = [
    [["┌" + "─".repeat(W - 2) + "┐", 1]],
    ...(image ? [...scene(W - 2, 9).map((r): Cell[] => [["│", 1], ...r, ["│", 1]]), [["├" + "─".repeat(W - 2) + "┤", 1]] as Cell[]] : []),
    row([[pad(title.toUpperCase(), inner - meta.length - 1), 1], [" " + meta, 0.6]]),
    ...wrap(body, inner).map((l) => row([[pad(l, inner), 0.7]])),
    row([[" ".repeat(inner), 1]]),
    row([[pad(cta, inner - 6), 1], ["░▒▓███".slice(0, Math.min(6, inner)), 0.5]]),
    [["└" + "─".repeat(W - 2) + "┘", 1]],
  ];

  const art: ReactNode[] = rows.map((r, y) => (
    <Fragment key={y}>
      {r.map(([t, o], i) => (
        <span key={i} style={o === 1 ? undefined : { opacity: o }}>{t}</span>
      ))}
      {y < rows.length - 1 ? "\n" : null}
    </Fragment>
  ));

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre className={className} style={style} role="img" aria-label={`${title}. ${body}`}>
      <span aria-hidden="true">{art}</span>
    </pre>
  );
}
