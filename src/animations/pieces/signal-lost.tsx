"use client";
// AsciiUI · Signal lost · https://asciiui.site/animations/signal-lost
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "signal-lost",
  name: "Signal lost",
  job: "Interaction and states",
  use: "A 404 that locks on when you hover",
  description: "Your code or message on a screen that keeps losing its signal: torn rows, a rolling bar, static. Hover and it locks on. Your own link sits under it as real HTML. For 404s, error pages and empty states.",
  tags: ["404", "error", "empty state", "glitch", "retro"],
  aspect: "16 / 9",
  defaultPreset: "signal",
  posterT: 1.3,
  layers: ["Signal", "Static"],
} as const;

export type SignalLostProps = PieceProps & {
  /** The big line: a status code, or one short word. */
  text?: string;
  /** The smaller line under it. */
  message?: string;
  /** Real HTML under the screen: a link home, a search box. */
  children?: ReactNode;
  /** How bad the signal is when nobody hovers, 0 to 1. */
  noise?: number;
  font?: string;
  weight?: number;
  ink?: string;
  ariaLabel?: string;
};

export const defaults = { text: "404", message: "This page lost its signal.", noise: 0.55, font: "ui-sans-serif, system-ui, sans-serif", weight: 800, ink: "#E8E5DE" };

type Live = SignalLostProps & typeof defaults;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };

/** The two lines as coverage per cell, cut from the font at the grid's own shape. */
function cut(o: Live, cols: number, rows: number, aspect: number) {
  const S = 4, W = cols * S, H = Math.round((rows * S) / aspect), cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d", { willReadFrequently: true })!;
  x.font = `${o.weight} 100px ${o.font}`;
  const m = x.measureText(o.text || " "), capH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 72;
  const size = Math.min((W * 0.7) / Math.max(1, m.width), (H * 0.46) / capH) * 100;
  x.fillStyle = "#fff"; x.textAlign = "center"; x.font = `${o.weight} ${size}px ${o.font}`;
  x.fillText(o.text, W / 2, H * 0.4 - (capH * size) / 200 + (m.actualBoundingBoxAscent * size) / 100);
  const px = x.getImageData(0, 0, W, H).data, cover = new Float32Array(cols * rows);
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    const y0 = Math.floor((cy * H) / rows), y1 = Math.max(y0 + 1, Math.floor(((cy + 1) * H) / rows));
    let sum = 0;
    for (let yy = y0; yy < y1; yy++) for (let xx = cx * S; xx < cx * S + S; xx++) sum += px[(yy * W + xx) * 4 + 3];
    cover[cy * cols + cx] = sum / (255 * S * (y1 - y0));
  }
  return cover;
}

function createField() {
  let cover: Float32Array | null = null, key = "", inst = -1, was = -1, lastT = -1;
  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, pointer } = c;
    const k = [o.text, o.font, o.weight, cols, rows, aspect.toFixed(3)].join("|");
    if (k !== key) { key = k; cover = cut(o, cols, rows, aspect); }
    const dt = lastT < 0 || t < lastT ? 0 : Math.min(0.05, t - lastT);
    lastT = t;
    // Hovering tunes it in; leaving lets it drift back to the set noise. A new setting on a stopped stage shows at once.
    const set = c.clamp(o.noise), want = pointer.inside ? 0.06 : set;
    if (c.still && was >= 0 && set !== was) inst = set;
    was = set;
    inst = inst < 0 ? want : inst + (want - inst) * (1 - Math.exp(-(pointer.inside ? 4 : 1.2) * dt));
    // A burst every second or two: a band of rows jumps sideways for a moment.
    const slot = Math.floor(t / 1.6), into = t / 1.6 - slot, hit = c.hash(slot, 3) > 0.45 ? Math.max(0, 1 - into / 0.16) : 0;
    const by0 = c.hash(slot, 5) * rows, bh = 2 + c.hash(slot, 6) * rows * 0.3, frame = Math.floor(t * 24);
    const roll = ((t * 0.09) % 1.3 - 0.15) * rows, I = rgb(o.ink), cv = cover!;
    const at = (x: number, y: number) => { const X = Math.round(x); return X < 0 || X >= cols ? 0 : cv[y * cols + X]; };
    for (let y = 0, i = 0; y < rows; y++) {
      const inBurst = hit > 0 && y >= by0 && y < by0 + bh;
      const off = (c.noise2(y * 0.2, t * 1.6) * 2.4 + (inBurst ? (c.hash(y, frame) - 0.5) * 18 * hit : 0)) * inst;
      const split = (inBurst ? 1.5 : 0.4 + 1.2 * inst) * inst * 2;
      const bar = 0.3 * Math.exp(-(((y - roll) / (rows * 0.06)) ** 2));
      for (let x = 0; x < cols; x++, i++) {
        const cr = at(x - off - split, y), cg = at(x - off, y), cb = at(x - off + split, y), m = Math.max(cr, cg, cb);
        const flick = 0.82 + 0.18 * c.hash(i, frame);
        const noise = c.hash(i, frame, 1), stat = noise > 0.9 - 0.25 * inst ? (noise - 0.6) * (0.25 + 0.6 * inst) : 0;
        if (m > 0.04) {
          lum[i] = Math.min(1, m * flick + bar);
          r[i] = I[0] * (0.35 + 0.65 * (cr / m)); g[i] = I[1] * (0.35 + 0.65 * (cg / m)); b[i] = I[2] * (0.35 + 0.65 * (cb / m)); layer[i] = 0;
        } else {
          lum[i] = stat + bar * 0.45; r[i] = g[i] = b[i] = 150; layer[i] = 1;
        }
      }
    }
  };
}

export default function SignalLost(props: SignalLostProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size" }}>
      <AsciiStage {...stage} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? `${p.text}. ${p.message}`} />
      {/* The message and your link are real text, sharp at any size and readable by everyone. */}
      <div style={{ position: "absolute", left: 0, right: 0, top: "62%", display: "flex", flexDirection: "column", alignItems: "center", gap: "clamp(6px, 2.4cqw, 16px)", padding: "0 16px", textAlign: "center" }}>
        {/* Drawn without a background, the message takes the page's text colour (unless ink is changed) and drops its dark halo. */}
        {p.message && <p style={{ margin: 0, color: p.transparent && p.ink === defaults.ink ? "currentColor" : p.ink, fontFamily: p.font, fontSize: "clamp(11px, 2.4cqw, 20px)", textShadow: p.transparent ? undefined : "0 0 8px #000, 0 0 2px #000" }}>{p.message}</p>}
        {p.children}
      </div>
    </div>
  );
}
