"use client";
// AsciiUI · Ignite title · https://asciiui.site/animations/ignite-title
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "ignite-title",
  name: "Ignite title",
  job: "Brand and content",
  use: "A launch headline that catches fire, then settles",
  description: "Your headline in large block letters, cut from your site's own font. Heat starts at the base of the letters and burns upward through a fire field, then dies down to embers glowing along the outlines, and the title stays readable, brightest at its edges. Replays on hover or focus, loops, or plays once. The real text stays in the page for screen readers and search.",
  tags: ["text", "headline", "fire", "launch", "brand", "hover", "title"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 1.9,
  loopSeconds: 6,
  fps: 60,
  layers: ["Letters and embers", "Flames"],
} as const;

export type IgniteTitleProps = PieceProps & {
  /** The headline. */
  text?: string;
  /** When it burns again: on hover or focus, never (it burns once when it first shows), or in a loop. */
  replay?: "hover" | "never" | "loop";
  /** The font to cut the letters from; empty uses the page's own font where the piece sits. */
  font?: string;
  /** Letter weight, 400 to 900. */
  weight?: number;
  ariaLabel?: string;
};

export const defaults = { text: "Launch day", replay: "hover" as "hover" | "never" | "loop", font: "", weight: 800 };

type Live = IgniteTitleProps & typeof defaults;

const TAU = Math.PI * 2, LOOP = 6, DT = 1 / 60;
/** Letters and embers in Blocks, so the title stays crisp; flames in a ramp of their own. */
const FLAME = " .'^*%#";
const LAYER_STYLES: StyleSpec[] = ["blocks", FLAME];
/** Heat to colour: ash, deep red, flame, ember gold, white heat. */
const HEAT = [[26, 8, 4], [122, 30, 8], [255, 106, 26], [255, 192, 112], [255, 244, 216]];
const srOnly: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0,0,0,0)", whiteSpace: "nowrap", border: 0 };

function heatColour(h: number, out: number[]) {
  const x = Math.min(0.999, Math.max(0, h)) * (HEAT.length - 1), k = x | 0, f = x - k;
  for (let q = 0; q < 3; q++) out[q] = HEAT[k][q] + (HEAT[k + 1][q] - HEAT[k][q]) * f;
}

/** The text cut from the font at the grid's shape: coverage per cell, an outline flag and a height in the letters. */
function cut(text: string, font: string, weight: number, cols: number, rows: number, aspect: number) {
  const S = 4, W = cols * S, H = Math.round((rows * S) / aspect), cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d", { willReadFrequently: true });
  const cover = new Float32Array(cols * rows), edge = new Float32Array(cols * rows), up = new Float32Array(cols * rows);
  if (!x || !text.trim()) return { cover, edge, up };
  x.font = `${weight} 100px ${font}`;
  const m = x.measureText(text), capH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 72;
  const size = Math.min((W * 0.86) / Math.max(1, m.width), (H * 0.42) / capH) * 100;
  x.font = `${weight} ${size}px ${font}`; x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "alphabetic";
  const top = (H - (capH * size) / 100) * 0.56, base = top + (m.actualBoundingBoxAscent * size) / 100;
  x.fillText(text, W / 2, base);
  const px = x.getImageData(0, 0, W, H).data;
  let yTop = rows, yBot = 0;
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    const y0 = Math.floor((cy * H) / rows), y1 = Math.max(y0 + 1, Math.floor(((cy + 1) * H) / rows));
    let sum = 0;
    for (let yy = y0; yy < y1; yy++) for (let xx = cx * S; xx < cx * S + S; xx++) sum += px[(yy * W + xx) * 4 + 3];
    const v = sum / (255 * S * (y1 - y0));
    cover[cy * cols + cx] = v;
    if (v > 0.3) { yTop = Math.min(yTop, cy); yBot = Math.max(yBot, cy); }
  }
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    const i = cy * cols + cx;
    if (cover[i] < 0.3) continue;
    const out = (dx: number, dy: number) => { const X = cx + dx, Y = cy + dy; return X < 0 || Y < 0 || X >= cols || Y >= rows || cover[Y * cols + X] < 0.3; };
    edge[i] = out(1, 0) || out(-1, 0) || out(0, 1) || out(0, -1) ? 1 : 0;
    up[i] = (yBot - cy) / Math.max(1, yBot - yTop);
  }
  return { cover, edge, up };
}

function createField() {
  let key = "", cover = new Float32Array(0), edge = cover, up = cover, heat = cover, next = cover, simU = 0;
  const C = [0, 0, 0];

  /** One step of the fire: heat rises from the row below, cools, and the letters feed it. */
  const step = (c: FieldContext, u: number) => {
    const { cols, rows } = c;
    const front = c.smoothstep(0.3, 1.6, u) * 1.15, feed = c.smoothstep(0.25, 0.6, u) * (1 - c.smoothstep(2.3, 3.6, u));
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x, below = y < rows - 1 ? i + cols : i;
      const l = x > 0 ? below - 1 : below, rr = x < cols - 1 ? below + 1 : below;
      let h = heat[below] * 0.66 + (heat[l] + heat[rr]) * 0.1 + heat[i] * 0.12;
      // Cooling is noise that rises with the flames, so they break into tongues.
      h *= 0.985 - 0.11 * Math.max(0, c.noise3(x * 0.16, (y + u * 38) * 0.13, 1.7) + 0.35);
      if (cover[i] > 0.3 && up[i] < front) h = Math.max(h, feed * (0.75 + 0.35 * c.noise3(x * 0.4, y * 0.4, u * 4)));
      next[i] = h;
    }
    const t = heat; heat = next; next = t;
  };

  return (c: FieldContext, o: Live, start: number, font: string) => {
    const { cols, rows, aspect, lum, r, g, b, layer, depth } = c;
    const k = `${cols}x${rows}|${o.text}|${font}|${o.weight}|${aspect.toFixed(3)}`;
    if (k !== key) {
      key = k; ({ cover, edge, up } = cut(o.text ?? "", font, c.clamp(o.weight, 100, 900), cols, rows, aspect));
      heat = new Float32Array(cols * rows); next = new Float32Array(cols * rows); simU = 0;
    }
    // Where in the burn we are: a loop, or the time since it was last lit (held at the settled end).
    const u = o.replay === "loop" ? ((c.t % LOOP) + LOOP) % LOOP : Math.min(LOOP, Math.max(0, c.t - start));
    // The fire replays from cold to here at a fixed step, so any frame at u looks the same.
    if (u < simU) { heat.fill(0); simU = 0; }
    for (let n = 0; n < 600 && simU + DT <= u; n++) { step(c, simU); simU += DT; }
    // Embers: settled at both ends of the cycle, so a loop and a replay both start from rest.
    const ember = 1 - c.smoothstep(0.3, 0.9, u) + c.smoothstep(2.6, 4.4, u), w = (TAU * u) / LOOP;
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const h = heat[i], cv = cover[i];
      // The settled title: a dim body, bright outlines that breathe slowly.
      const breathe = 0.86 + 0.14 * Math.sin(w * 2 + c.hash(x, y, 5) * TAU);
      const body = cv > 0.3 ? (0.28 + 0.62 * edge[i] * breathe) * Math.min(1, ember) : 0;
      if (cv > 0.3 && body >= h * 0.9) {
        heatColour(0.35 + 0.45 * edge[i] * breathe + 0.15 * h, C);
        lum[i] = Math.min(1, Math.max(body, h)); layer[i] = 0; depth[i] = 0.2;
      } else if (h > 0.04) {
        heatColour(Math.min(1, h * 1.1), C);
        lum[i] = Math.min(1, h * 1.15); layer[i] = cv > 0.3 ? 0 : 1; depth[i] = 0.5;
      } else { lum[i] = 0; layer[i] = 1; depth[i] = 1; C[0] = C[1] = C[2] = 0; }
      r[i] = C[0]; g[i] = C[1]; b[i] = C[2];
    }
  };
}

export default function IgniteTitle(props: IgniteTitleProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  // The time it was last lit, in the stage's own clock; the field reads it, and hover or focus moves it to now.
  const lit = useRef({ start: 0, now: 0, font: "sans-serif" });
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { lit.current.font = p.font || (box.current ? getComputedStyle(box.current).fontFamily : "") || "sans-serif"; }, [p.font]);
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => { lit.current.now = c.t; draw(c, latest.current, lit.current.start, lit.current.font); };
  }, []);
  const relight = () => { if (p.replay === "hover" && !p.paused && lit.current.now - lit.current.start >= LOOP * 0.75) lit.current.start = lit.current.now; };
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div ref={box} className={p.className} onPointerEnter={relight} onFocus={relight}
      style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <span style={srOnly}>{p.text}</span>
      <AsciiStage {...stage} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
    </div>
  );
}
