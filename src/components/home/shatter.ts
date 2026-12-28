// How one world gives way to the next in the home page's hero. The old scene's last frame is copied onto a canvas over
// the new one. A wave runs out from a point; each cell it reaches turns into one large character in the cell's own colour,
// then goes, and the new scene shows through. Only the cells the wave is passing are drawn, so it costs little.

const MS = 1300;
/** Where a cell breaks and where it goes, as parts of the wave's way. */
const LAG = 0.13;
const GLYPHS = "#@%&8B0$XZ*+=<>/\\|{}[]?!ASCII";

/** The colour a stage is drawn on: its canvas is see-through, and a box around it carries the paper. */
const paperOf = (el: Element | null): string => {
  for (; el; el = el.parentElement) { const c = getComputedStyle(el).backgroundColor; if (c !== "transparent" && !/, 0\)$/.test(c)) return c; }
  return "#000";
};
/** How strong the shade behind the words is: black words on a bright scene need less of it, light words on a bright sky more (`deep`). */
export const sideOf = ({ light, deep }: { light?: boolean; deep?: boolean }) => (light ? 0.55 : deep ? 1.25 : 1);
const hash = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** `world`: the old scene's shade under the words. `from`: where the wave starts, 0 to 1 each way. Returns a function that ends it at once. */
export function shatter(old: HTMLCanvasElement, over: HTMLCanvasElement, world: { veil: string; light?: boolean; deep?: boolean }, from: { x: number; y: number }): () => void {
  const x = over.getContext("2d");
  if (!x || !old.width || !old.height) return () => {};
  const w = (over.width = old.width), h = (over.height = old.height), dpr = w / Math.max(1, over.clientWidth);
  const cw = 11 * dpr, ch = 18 * dpr, cols = Math.ceil(w / cw), rows = Math.ceil(h / ch), n = cols * rows;
  x.fillStyle = paperOf(old);
  x.fillRect(0, 0, w, h);
  x.drawImage(old, 0, 0);
  // The same veil as .hero-veil in globals.css, now part of the picture: under the words, the header and the menu.
  const { veil } = world, side = sideOf(world), wide = matchMedia("(min-width: 1024px)").matches, fill = (g: CanvasGradient, stops: number[][]) => {
    for (const [stop, a] of stops) g.addColorStop(stop, veil + Math.round(a * 255).toString(16).padStart(2, "0"));
    x.fillStyle = g;
  }, shade = (y0: number, y1: number, stops: number[][]) => {
    fill(x.createLinearGradient(0, y0, 0, y1), stops);
    x.fillRect(0, 0, w, h);
  };
  if (wide) {
    // An ellipse: a circle of radius 1, stretched over the words.
    x.save();
    x.translate(w * 0.5, h * 0.38);
    x.scale(w * 0.6, h * 0.56);
    fill(x.createRadialGradient(0, 0, 0, 0, 0, 1), [[0.2, 0.7 * side], [0.58, 0.42 * side], [1, 0]]);
    x.fillRect(-1, -1, 2, 2);
    x.restore();
  }
  else shade(0, h, [[0.46, 0.78 * side], [0.76, 0]]);
  shade(0, 112 * dpr, [[0, 0.72], [1, 0]]);
  shade(h, h - 112 * dpr, [[0, 0.88], [0.5, 0.72], [1, 0]]);

  // One pixel per cell: its colour.
  const small = document.createElement("canvas");
  small.width = cols; small.height = rows;
  const s = small.getContext("2d", { willReadFrequently: true })!;
  s.imageSmoothingQuality = "high";
  s.drawImage(over, 0, 0, cols * cw, rows * ch, 0, 0, cols, rows);
  const ink = s.getImageData(0, 0, cols, rows).data;

  // When the wave reaches each cell: how far it is, made ragged.
  const reach = Math.max(from.x, 1 - from.x) * w + Math.max(from.y, 1 - from.y) * h * 0.5, at = new Float32Array(n);
  for (let i = 0; i < n; i++) at[i] = (Math.hypot((i % cols) * cw - from.x * w, ((i / cols) | 0) * ch - from.y * h) / reach) * 0.72 + hash(i) * 0.24;
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => at[a] - at[b]);

  const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-mono") || "monospace";
  let start = 0, broken = 0, gone = 0, raf = 0;
  const tick = (now: number) => {
    start ||= now;
    const p = ((now - start) / MS) * (1 + LAG);
    x.font = `700 ${ch * 0.92}px ${mono}`; x.textAlign = "center"; x.textBaseline = "middle";
    for (; broken < n && at[order[broken]] <= p; broken++) {
      const i = order[broken], cx = (i % cols) * cw, cy = ((i / cols) | 0) * ch, r = ink[i * 4], g = ink[i * 4 + 1], b = ink[i * 4 + 2], lift = Math.min(3, 235 / Math.max(40, r, g, b));
      x.fillStyle = `rgb(${r * 0.22},${g * 0.22},${b * 0.22})`;
      x.fillRect(cx, cy, cw + 1, ch + 1);
      x.fillStyle = `rgb(${r * lift},${g * lift},${b * lift})`;
      x.fillText(GLYPHS[(hash(i + 0.5) * GLYPHS.length) | 0], cx + cw / 2, cy + ch / 2);
    }
    for (; gone < broken && at[order[gone]] <= p - LAG; gone++) x.clearRect((order[gone] % cols) * cw, ((order[gone] / cols) | 0) * ch, cw + 1, ch + 1);
    if (gone < n && p < 1 + LAG + 0.1) raf = requestAnimationFrame(tick);
    else end();
  };
  const end = () => { cancelAnimationFrame(raf); over.width = over.height = 0; };
  raf = requestAnimationFrame(tick);
  return end;
}
