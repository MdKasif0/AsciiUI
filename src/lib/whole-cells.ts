import { STYLES, type StyleName } from "@/animations/runtime/ascii-stage";

/**
 * The size and place of a stage whose cells are whole device pixels, so no seams show between them: a whole number of
 * cells, a little larger than its w × h box, which cuts the overhang. `want` is the cell's width in CSS px.
 */
export function wholeCells(style: StyleName, w: number, h: number, want: number) {
  const dpr = Math.min(2, devicePixelRatio || 1), aspect = STYLES[style].aspect;
  const cell = Math.max(1, Math.round(want * dpr)) / dpr, cols = Math.ceil(w / cell), width = cols * cell;
  const height = aspect ? Math.ceil(h / (cell / aspect)) * (cell / aspect) : h;
  return { cols, box: { width, height, left: (w - width) / 2, top: (h - height) / 2 } };
}
