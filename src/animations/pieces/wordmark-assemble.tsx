"use client";
// AsciiUI · Wordmark assemble · https://asciiui.site/animations/wordmark-assemble
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiStage, ease, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "wordmark-assemble",
  name: "Wordmark assemble",
  job: "Brand and content",
  use: "Your name, assembled from glyphs",
  description: "Your brand name built from glyphs: they drift as a quiet cloud, then fly in and settle on load, on scroll, on hover or when you say.",
  tags: ["brand", "text", "hero", "intro", "particles"],
  aspect: "16 / 9",
  defaultPreset: "signal",
  posterT: 4,
  layers: ["Wordmark", "Dust"],
} as const;

export type WordmarkAssembleProps = PieceProps & {
  /** The word to build: your brand name. Read out to screen readers as the stage's label. */
  text?: string;
  /** A smaller second line under the word. */
  tagline?: string;
  /** What starts the assembly. "manual" follows the assembled prop. */
  cue?: "load" | "scroll" | "hover" | "manual";
  /** With cue "manual": true assembles, false scatters again. */
  assembled?: boolean;
  /** Seconds before a "load" cue starts. */
  delay?: number;
  /** Seconds the assembly takes. */
  duration?: number;
  /** Font family and weight the letters are cut from (any font the page has loaded). */
  font?: string;
  weight?: number;
  /** The word's colour in presets that use source colours. */
  ink?: string;
  /** Called each time the word finishes settling. */
  onSettled?: () => void;
};

export const defaults = { text: "Wordmark", tagline: "", cue: "load", delay: 0.4, duration: 2.6, font: "ui-sans-serif, system-ui, sans-serif", weight: 800, ink: "#F4F1EA" } as const;

type Mask = { key: string; cover: Float32Array; cells: Int32Array };

/** The word as coverage per cell, cut from the font at the grid's own shape. */
function cut(text: string, tagline: string, font: string, weight: number, cols: number, rows: number, aspect: number): Mask {
  const key = [text, tagline, font, weight, cols, rows, aspect.toFixed(3)].join("|");
  const S = 4, W = cols * S, H = Math.round((rows * S) / aspect), cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d", { willReadFrequently: true })!;
  x.font = `${weight} 100px ${font}`;
  const m = x.measureText(text || " "), capH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 72;
  const size = Math.min((W * 0.84) / Math.max(1, m.width), (H * (tagline ? 0.46 : 0.56)) / capH) * 100;
  x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "alphabetic";
  x.font = `${weight} ${size}px ${font}`;
  const top = (H - (capH * size) / 100 - (tagline ? size * 0.42 : 0)) / 2, base = top + (m.actualBoundingBoxAscent * size) / 100;
  x.fillText(text, W / 2, base);
  if (tagline) { x.font = `500 ${Math.max(S * 3, size * 0.2)}px ${font}`; x.fillText(tagline, W / 2, base + size * 0.42); }
  const px = x.getImageData(0, 0, W, H).data, cover = new Float32Array(cols * rows), list: number[] = [];
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    const y0 = Math.floor((cy * H) / rows), y1 = Math.max(y0 + 1, Math.floor(((cy + 1) * H) / rows));
    let sum = 0;
    for (let yy = y0; yy < y1; yy++) for (let xx = cx * S; xx < cx * S + S; xx++) sum += px[(yy * W + xx) * 4 + 3];
    const v = sum / (255 * S * (y1 - y0)), i = cy * cols + cx;
    cover[i] = v;
    if (v > 0.22) list.push(i);
  }
  return { key, cover, cells: Int32Array.from(list) };
}

type Live = Required<Omit<WordmarkAssembleProps, keyof PieceProps | "onSettled" | "assembled">> & Pick<WordmarkAssembleProps, "onSettled" | "assembled">;

/** The field, with its own state: the cut word, the progress and whether it has settled. */
function createField() {
  {
    let mask: Mask | null = null, P = 0, lastT = -1, armed = false, settled = false, had: boolean | null = null;
    const ink = [0, 0, 0];
    return (c: FieldContext, o: Live, still: boolean) => {
      const { cols, rows, aspect, t, lum, r, g, b, layer, pointer } = c;
      const key = [o.text, o.tagline, o.font, o.weight, cols, rows, aspect.toFixed(3)].join("|");
      if (!mask || mask.key !== key) mask = cut(o.text, o.tagline, o.font, o.weight, cols, rows, aspect);
      const hex = /^#?([0-9a-f]{6})$/i.exec(o.ink)?.[1] ?? "F4F1EA";
      for (let k = 0; k < 3; k++) ink[k] = parseInt(hex.slice(k * 2, k * 2 + 2), 16);

      // Progress: a pure function of time for "load" (so posters and replays are exact), otherwise eased toward the cue.
      // On a stopped stage there is no time to ease in: a word that is told to assemble is there at once.
      const first = lastT < 0, dt = first || t < lastT ? 0 : Math.min(0.1, t - lastT);
      lastT = t;
      if (o.cue === "scroll" && c.scrollProgress > 0.18) armed = true;
      const want = o.cue === "hover" ? pointer.inside : o.cue === "manual" ? !!o.assembled : armed, told = o.cue === "manual" ? want : null;
      if (still) P = o.cue === "manual" && !o.assembled ? 0 : 1;
      else if (o.cue === "load") P = c.clamp((t - o.delay) / o.duration);
      else if (c.still && told !== null && (first || told !== had)) P = told ? 1 : 0;
      else P = c.clamp(P + (want ? 1 : -1.4) * (dt / o.duration));
      had = told;
      if (P >= 1 && !settled) { settled = true; o.onSettled?.(); }
      if (P < 1) settled = false;

      // Dust: a slow, sparse drift so the space around the word is alive but quiet.
      for (let k = 0, n = Math.round(cols * rows * 0.006); k < n; k++) {
        const x = Math.floor(((c.hash(k, 11) + t * 0.006 * (c.hash(k, 12) - 0.5)) % 1 + 1) % 1 * cols), y = Math.floor(c.hash(k, 13) * rows), i = y * cols + x;
        lum[i] = 0.05 + 0.04 * Math.sin(t * 0.6 + k); layer[i] = 1; r[i] = ink[0]; g[i] = ink[1]; b[i] = ink[2];
      }

      const { cells, cover } = mask, sweep = ((t * 0.11) % 1.6 - 0.3) * cols, push = pointer.inside && o.cue !== "hover" && P >= 1;
      for (let n = 0; n < cells.length; n++) {
        const home = cells[n], hx = home % cols, hy = (home - hx) / cols;
        // Left to right, with a little scatter, each glyph on its own eased flight.
        const lag = 0.4 * (hx / cols) + 0.15 * c.hash(n, 1), u = c.clamp((P - lag) / 0.45), e = ease(u);
        // The waiting cloud gathers loosely around the word (a soft, bell-shaped spread) and drifts slowly.
        const sx = hx + (c.hash(n, 2) + c.hash(n, 5) - 1) * cols * 0.5 + 5 * c.noise2(n * 0.1, t * 0.05);
        const sy = hy + (c.hash(n, 3) + c.hash(n, 6) - 1) * rows * 0.7 + 2.5 * c.noise2(n * 0.1 + 40, t * 0.05);
        const bend = (1 - e) * e * 4, side = c.hash(n, 4) - 0.5;
        let x = sx + (hx - sx) * e + bend * side * 14, y = sy + (hy - sy) * e - bend * 4 * (0.5 + side);
        if (push) {
          const dx = (hx - pointer.x) * aspect, dy = hy - pointer.y, d = Math.sqrt(dx * dx + dy * dy), f = c.clamp(1 - d / 7) ** 2;
          x += (dx / (d || 1)) * f * 2.6 / aspect; y += (dy / (d || 1)) * f * 2.6;
        }
        const ix = Math.round(x), iy = Math.round(y);
        if (ix < 0 || iy < 0 || ix >= cols || iy >= rows) continue;
        const i = iy * cols + ix;
        // In flight a glyph flickers dimly; home, it holds still, lit by its coverage and a slow sheen.
        const fly = u < 1 ? 0.09 + 0.34 * e + 0.5 * e * (1 - e) * c.hash(n, Math.floor(t * 12)) : 0;
        const rest = u >= 1 ? 0.5 + 0.42 * cover[home] + 0.22 * Math.exp(-(((hx + hy * 0.6 - sweep) / 7) ** 2)) : 0;
        const l = Math.max(fly, rest);
        if (l > lum[i] || layer[i] === 1) {
          lum[i] = l; layer[i] = 0;
          const k = 0.82 + 0.18 * (1 - hy / rows);
          r[i] = ink[0] * k; g[i] = ink[1] * k; b[i] = ink[2] * k;
        }
      }
    };
  }
}

export default function WordmarkAssemble(props: WordmarkAssembleProps) {
  const p = { ...defaults, ...props };
  const latest = useRef<Live>(p);
  useEffect(() => { latest.current = p; });
  const still = useRef(false);
  useEffect(() => { still.current = matchMedia("(prefers-reduced-motion: reduce)").matches; }, []);
  // Under 640 px the letters are only a few cells wide: outline glyphs would eat their strokes, so leave them out.
  const box = useRef<HTMLDivElement>(null), [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setNarrow(e.contentRect.width < 640));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, still.current);
  }, []);

  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div ref={box} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} outlines={narrow ? 0 : stage.outlines} field={field} posterT={meta.posterT} ariaLabel={p.tagline ? `${p.text}. ${p.tagline}` : p.text} />
    </div>
  );
}
