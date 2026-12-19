// Text to art: the Text to ASCII tool's whole pipeline, from what is typed to a drawing in colour.
import { framed, fromLines, gradient, oneColour, type Art, type Direction, type FrameName } from "./art.ts";
import { prepare, wrap, type Font } from "./fonts.ts";
import { drawType, typeWidth, type TypeOptions } from "./typeface.ts";

export type Ink = { mode: "auto" | "one" | "gradient"; from: string; to: string; dir: Direction };
export type TextOptions = {
  gap: number;
  /** Blank rows between lines. */
  leading: number;
  align: "left" | "center" | "right";
  /** Widest the art may be, in characters; 0 for no limit. */
  max: number;
  frame: FrameName | "none";
  /** The character the fill fonts draw with; empty for the font's own. */
  fill: string;
  ink: Ink;
  type: TypeOptions;
};

/** Colours a drawing the way the Ink control says. */
export const inked = (a: Art, ink: Ink): Art => (ink.mode === "one" ? oneColour(a, ink.from) : ink.mode === "gradient" ? gradient(a, ink.from, ink.to, ink.dir) : a);

export function renderText(raw: string, font: Font, o: TextOptions): { art: Art; missing: string[] } {
  const { text, missing } = prepare(raw, font), draw = { gap: o.gap, fill: [...o.fill][0] || font.fill || "#" };
  const rows = (line: string) => (font.type ? drawType(line, font, o.type) : font.draw(line, draw));
  const width = (line: string) => (font.type ? typeWidth(line, font, o.type) : Math.max(0, ...rows(line).map((r) => [...r].length)));
  const blank = font.blank ?? (font.type && o.type.style === "braille" ? "\u2800" : " "), boxed = o.frame !== "none" && blank === " ";
  // Each line is drawn as a block, then the blocks are lined up and stacked.
  const blocks = wrap(text, o.max ? Math.max(8, o.max - (boxed ? 6 : 0)) : 0, width).map((l) => fromLines(rows(l), { blank }));
  const w = Math.max(1, ...blocks.map((b) => b.w)), lines: string[] = [];
  blocks.forEach((b, i) => {
    if (i) for (let k = 0; k < o.leading; k++) lines.push("");
    const left = o.align === "left" ? 0 : o.align === "right" ? w - b.w : Math.floor((w - b.w) / 2);
    for (let y = 0; y < b.h; y++) lines.push(blank.repeat(left) + b.ch.slice(y * b.w, (y + 1) * b.w).join(""));
  });
  let art = fromLines(lines, { blank });
  if (boxed) art = framed(art, o.frame as FrameName);
  return { art: inked(art, o.ink), missing };
}
