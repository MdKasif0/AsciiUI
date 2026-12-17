"use client";
// AsciiUI · Flashlight · https://asciiui.site/animations/flashlight
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "flashlight",
  name: "Flashlight",
  job: "Interaction and states",
  use: "A torch that finds a hidden message",
  description: "A dark stage with your message hidden in an engraved pattern. The cursor (or a finger) is a torch that lights what it passes over; left alone, the light wanders. For teasers, launch pages and easter eggs.",
  tags: ["cursor", "reveal", "teaser", "dark", "touch"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  style: "braille",
  posterT: 0.4,
  layers: ["Message", "Engraving", "Dust"],
} as const;

export type FlashlightProps = PieceProps & {
  /** The hidden message. Keep it short. */
  text?: string;
  /** Light radius, as a share of the stage height (0.1 to 0.6). */
  radius?: number;
  /** How much of the message shows in the dark, 0 to 0.3. 0 keeps it fully hidden. */
  hint?: number;
  light?: string;
  ink?: string;
  font?: string;
  weight?: number;
  ariaLabel?: string;
};

export const defaults = { text: "Look closer.", radius: 0.32, hint: 0, light: "#FFE2B8", ink: "#FFFFFF", font: "ui-sans-serif, system-ui, sans-serif", weight: 700 };

type Live = FlashlightProps & typeof defaults;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };

/** The message as coverage per cell, cut from the font at the grid's own shape. */
function cut(text: string, font: string, weight: number, cols: number, rows: number, aspect: number) {
  const S = 4, W = cols * S, H = Math.round((rows * S) / aspect), cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d", { willReadFrequently: true })!;
  x.font = `${weight} 100px ${font}`;
  const m = x.measureText(text || " "), capH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 72;
  const size = Math.min((W * 0.78) / Math.max(1, m.width), (H * 0.4) / capH) * 100;
  x.fillStyle = "#fff"; x.textAlign = "center"; x.font = `${weight} ${size}px ${font}`;
  x.fillText(text, W / 2, (H - (capH * size) / 100) / 2 + (m.actualBoundingBoxAscent * size) / 100);
  const px = x.getImageData(0, 0, W, H).data, cover = new Float32Array(cols * rows);
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    const y0 = Math.floor((cy * H) / rows), y1 = Math.max(y0 + 1, Math.floor(((cy + 1) * H) / rows));
    let sum = 0;
    for (let yy = y0; yy < y1; yy++) for (let xx = cx * S; xx < cx * S + S; xx++) sum += px[(yy * W + xx) * 4 + 3];
    cover[cy * cols + cx] = sum / (255 * S * (y1 - y0));
  }
  return cover;
}

/** Engraved contour lines of a still noise field, about one cell wide at any size. Computed once per grid. */
function engrave(c: FieldContext) {
  const { cols, rows, aspect } = c, out = new Float32Array(cols * rows), k = 3.2 / rows, N = 9;
  const v = (x: number, y: number) => c.fbm(x * aspect * k, y * k, 0.5, 3);
  for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
    const f = v(x, y), gx = v(x + 1, y) - f, gy = v(x, y + 1) - f, slope = Math.sqrt(gx * gx + gy * gy) * N + 1e-4;
    const d = Math.abs(((f * N) % 1 + 1.5) % 1 - 0.5) / slope;
    out[i] = Math.max(0, 1 - d / 0.45);
  }
  return out;
}

function createField() {
  let cover: Float32Array | null = null, lines: Float32Array | null = null, key = "", gkey = "", lx = -1, ly = -1, lastT = -1;
  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, pointer } = c;
    const k = [o.text, o.font, o.weight, cols, rows, aspect.toFixed(3)].join("|"), gk = `${cols}x${rows}`;
    if (k !== key) { key = k; cover = cut(o.text, o.font, o.weight, cols, rows, aspect); }
    if (gk !== gkey) { gkey = gk; lines = engrave(c); }
    const dt = lastT < 0 || t < lastT ? -1 : Math.min(0.05, t - lastT);
    lastT = t;
    // Follow the pointer with a little lag; left alone, wander over the middle so the message turns up.
    const tx = pointer.inside ? pointer.x : cols * (0.5 + 0.3 * Math.sin(t * 0.37)), ty = pointer.inside ? pointer.y : rows * (0.5 + 0.2 * Math.sin(t * 0.53 + 0.4));
    if (dt < 0) { lx = tx; ly = ty; } else { const e = 1 - Math.exp(-7 * dt); lx += (tx - lx) * e; ly += (ty - ly) * e; }
    const rad = c.clamp(o.radius, 0.1, 0.6) * rows, Lc = rgb(o.light), Ic = rgb(o.ink), hint = c.clamp(o.hint, 0, 0.3);
    const cv = cover!, ln = lines!, slow = Math.floor(t * 4);
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const dx = (x + 0.5 - lx) * aspect, dy = y + 0.5 - ly, d = Math.sqrt(dx * dx + dy * dy) / rad;
      // A bright core with a soft edge and a long, faint spill.
      const I = d < 1 ? (1 - c.smoothstep(0.55, 1, d)) * (1 - 0.25 * d) : 0, spill = 0.12 * Math.exp(-d * 1.6);
      const msg = cv[i], eng = ln[i] * (0.5 + 0.5 * c.hash(x, y, 2) ** 0.3);
      if (msg > 0.05 && (I > 0.02 || hint > 0)) {
        lum[i] = Math.max(hint * msg, msg * (0.15 + 0.85 * I));
        const w = I; r[i] = Ic[0] * (1 - w) + Lc[0] * w; g[i] = Ic[1] * (1 - w) + Lc[1] * w; b[i] = Ic[2] * (1 - w) + Lc[2] * w; layer[i] = 0;
      } else if (eng > 0.05 && I + spill > 0.03) {
        lum[i] = eng * (0.32 * I + 0.6 * spill); r[i] = Lc[0] * 0.85; g[i] = Lc[1] * 0.75; b[i] = Lc[2] * 0.6; layer[i] = 1;
      } else {
        // Dust: a few motes that drift and catch the light.
        const mote = c.hash(x, y + Math.floor(t * 0.6 + c.hash(x, 9) * 50), 4) > 0.997 ? 0.06 + 0.5 * (I + spill) * c.hash(i, slow) : 0;
        lum[i] = mote; r[i] = Lc[0]; g[i] = Lc[1]; b[i] = Lc[2]; layer[i] = 2;
      }
    }
  };
}

export default function Flashlight(props: FlashlightProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  // Under its own preset it draws in Braille: eight dots a cell resolve the form, where a letter ramp turns it to noise.
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? meta.style : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? p.text} />
    </div>
  );
}
