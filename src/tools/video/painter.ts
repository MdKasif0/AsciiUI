import type { Converted } from "./python";

// Draws converted frames on a canvas. Only the characters that changed are drawn again; colour comes from a picture of
// one pixel per cell, laid under the characters (the tint) and cut to their shapes (the ink).

type Brush = CanvasRenderingContext2D;
const surface = (w: number, h: number): Brush => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c.getContext("2d")!;
};
const DOTS = [1, 8, 2, 16, 4, 32, 64, 128];

/** Every character in white, side by side. Blocks and dots are drawn as shapes, so they join up in any font. */
function atlas(chars: string, w: number, h: number, family: string) {
  const g = surface(w * chars.length, h);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.font = `500 ${h / 1.2}px ${family}`;
  const kind = chars.length === 256 ? "braille" : chars.includes("█") ? "blocks" : "text";
  [...chars].forEach((c, i) => {
    const x = i * w;
    if (kind === "blocks") { for (let q = 0; q < 4; q++) if ((i >> q) & 1) g.fillRect(x + ((q % 2) * w) / 2, ((q >> 1) * h) / 2, w / 2, h / 2); }
    else if (kind === "braille") DOTS.forEach((bit, q) => { if (i & bit) { g.beginPath(); g.arc(x + ((q % 2) + 0.5) * (w / 2), ((q >> 1) + 0.5) * (h / 4), w * 0.19, 0, 7); g.fill(); } });
    else g.fillText(c, x + w / 2, h * 0.76);
  });
  return g.canvas;
}

export type Finish = { tint: number; paper: string };

export function createPainter(canvas: HTMLCanvasElement, family: string) {
  const x = canvas.getContext("2d")!;
  let key = "", w = 0, h = 0, glyphs: HTMLCanvasElement, mask: Brush, inked: Brush, small: Brush, colours: ImageData, shown: Uint8Array;
  return {
    /** Draws a frame `cell` px wide per character and twice as tall. The canvas takes the size that needs. */
    draw(f: Converted, cell: number, { tint, paper }: Finish) {
      const k = `${f.columns} ${f.rows} ${cell} ${f.chars}`;
      if (k !== key) {
        key = k; w = cell; h = cell * 2;
        canvas.width = w * f.columns; canvas.height = h * f.rows;
        glyphs = atlas(f.chars, w, h, family);
        mask = surface(canvas.width, canvas.height); inked = surface(canvas.width, canvas.height); small = surface(f.columns, f.rows);
        colours = small.createImageData(f.columns, f.rows); shown = new Uint8Array(f.columns * f.rows);
        colours.data.fill(255);
      }
      const { width: W, height: H } = canvas, d = colours.data, { index, ink } = f;
      for (let i = 0; i < shown.length; i++) {
        const c = index[i];
        if (c !== shown[i]) {
          const cx = (i % f.columns) * w, cy = Math.floor(i / f.columns) * h;
          mask.clearRect(cx, cy, w, h);
          if (c) mask.drawImage(glyphs, c * w, 0, w, h, cx, cy, w, h);
          shown[i] = c;
        }
        d[i * 4] = ink[i * 3]; d[i * 4 + 1] = ink[i * 3 + 1]; d[i * 4 + 2] = ink[i * 3 + 2];
      }
      small.putImageData(colours, 0, 0);
      inked.globalCompositeOperation = "copy"; inked.imageSmoothingEnabled = false; inked.drawImage(small.canvas, 0, 0, W, H);
      inked.globalCompositeOperation = "destination-in"; inked.drawImage(mask.canvas, 0, 0);
      x.globalAlpha = 1; x.fillStyle = paper; x.fillRect(0, 0, W, H);
      if (tint) { x.globalAlpha = tint; x.drawImage(small.canvas, 0, 0, W, H); x.globalAlpha = 1; }
      x.drawImage(inked.canvas, 0, 0);
    },
  };
}
export type Painter = ReturnType<typeof createPainter>;
