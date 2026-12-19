"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiStage, type FieldContext, type StyleName } from "@/animations/runtime/ascii-stage";
import { mediaField, type MediaField } from "@/animations/runtime/media-field";
import { wholeCells } from "@/lib/whole-cells";

type Look = {
  /** Width of a cell in CSS px. */
  cell: number;
  /** How far the picture's colours are lifted: more for glyphs, which ink only part of their cell. */
  lift: number;
  /** The least a cell draws, so the dark parts of the scene keep their shape. */
  floor: number;
  /** Above 1 thins the mid-tones (the sky), so what stands in front of them reads. */
  bite: number;
};
const GLYPH: Look = { cell: 4.4, lift: 2.1, floor: 0.07, bite: 1.9 };
const LOOKS: Partial<Record<StyleName, Look>> = {
  classic: { cell: 4.8, lift: 2.1, floor: 0.12, bite: 1.3 }, phosphor: { cell: 4.8, lift: 1, floor: 0.1, bite: 1.4 }, sparse: { cell: 4.8, lift: 2.1, floor: 0.1, bite: 1 },
  blocks: { cell: 6, lift: 1.25, floor: 0.4, bite: 1 }, braille: { cell: 6, lift: 2, floor: 0.06, bite: 1.2 }, dots: { cell: 7, lift: 1.7, floor: 0.12, bite: 1.1 },
  dither: { cell: 4, lift: 1.8, floor: 0.05, bite: 1.2 }, tiles: { cell: 11, lift: 1.3, floor: 0.3, bite: 1 }, bricks: { cell: 13, lift: 1.5, floor: 0.3, bite: 1 },
};

/** Each value's distance from its neighbourhood, added back: the tree, the arch and the moon stand out from the sky. */
function localContrast(lum: Float32Array, cols: number, rows: number, aspect: number, amount: number) {
  const pass = (from: Float32Array, n: number, lines: number, step: number, line: number, r: number) => {
    const to = new Float32Array(from.length);
    for (let k = 0; k < lines; k++) {
      let sum = 0;
      const at = (i: number) => from[k * line + Math.max(0, Math.min(n - 1, i)) * step];
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < n; i++) { to[k * line + i * step] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); }
    }
    return to;
  };
  const ry = Math.max(1, Math.round(rows * 0.07)), rx = Math.max(1, Math.round(ry / aspect));
  const soft = pass(pass(lum, cols, rows, 1, cols, rx), rows, cols, cols, 1, ry);
  for (let i = 0; i < lum.length; i++) lum[i] = Math.max(0, Math.min(1, lum[i] + (lum[i] - soft[i]) * amount));
}

/** The picture as a field, read once per grid and style. On top of it the lake shimmers, the lanterns flicker and the stars twinkle. */
function createField() {
  let keep: { key: string; lum: Float32Array; star: Uint8Array; r: Uint8ClampedArray; g: Uint8ClampedArray; b: Uint8ClampedArray } | null = null;
  return (c: FieldContext, media: MediaField | null, look: Look) => {
    const { cols, rows, t, lum, alpha, r, g, b } = c, key = `${cols}x${rows}|${look.cell}|${look.lift}`;
    if (keep?.key !== key) {
      if (!media || media.error) { c.pending = !media; lum.fill(0); return; }
      c.pending = false;
      media.field(c);
      if (c.pending || media.error) return;
      const flat = lum.slice(), star = new Uint8Array(lum.length);
      localContrast(lum, cols, rows, c.aspect, 0.9);
      for (let i = 0; i < lum.length; i++) {
        const v = i / cols / rows, u = (i % cols) / cols;
        star[i] = v < 0.3 && u > 0.34 && u < 0.8 && b[i] >= r[i] && lum[i] - flat[i] > 0.05 ? 1 : 0;
        // Brighter, with the same hue: no channel may clip before the others.
        const k = Math.min(look.lift, 255 / Math.max(1, r[i], g[i], b[i]));
        r[i] = r[i] * k + 6; g[i] = g[i] * k + 8; b[i] = b[i] * k + 14;
        lum[i] = look.floor + (1 - look.floor) * lum[i] ** look.bite;
      }
      keep = { key, star, lum: lum.slice(), r: r.slice(), g: g.slice(), b: b.slice() };
    }
    c.trueColour = true;
    alpha.fill(1);
    for (let y = 0, i = 0; y < rows; y++) {
      const v = (y + 0.5) / rows, lake = Math.max(0, Math.min(1, (v - 0.63) / 0.06));
      for (let x = 0; x < cols; x++, i++) {
        const u = (x + 0.5) / cols;
        // The lake: each row slides a little, more toward the viewer. The boat and the near rocks stay put.
        const land = (u < 0.235 && v < 0.8) || (u < 0.33 && v > 0.86) || (u > 0.66 && v > 0.8);
        const slide = land ? 0 : lake * Math.sin(v * 95 - t * 1.5 + Math.sin(u * 9 + t * 0.4)) * Math.max(1, cols * 0.0035) * (0.5 + v);
        const j = y * cols + Math.max(0, Math.min(cols - 1, Math.round(x + slide)));
        let l = keep!.lum[j];
        const R = keep!.r[j], B = keep!.b[j];
        if (l > 0.62 && R - B > 70) l *= 0.9 + 0.1 * Math.sin(t * 3.1 + Math.floor(u * 14) * 2.4) + 0.06 * Math.sin(t * 7.7 + u * 30);
        else if (keep!.star[j]) l *= 0.8 + 0.2 * Math.sin(t * 1.4 + c.hash(i) * 6.28);
        lum[i] = l; r[i] = R; g[i] = keep!.g[j]; b[i] = B;
      }
    }
  };
}

/** A hero's picture drawn by the same engine as every animation, in any of its styles. */
export default function HeroAscii({ src, look, paused }: { src: string; look: StyleName; paused: boolean }) {
  const media = useRef<MediaField | null>(null), box = useRef<HTMLDivElement>(null), latest = useRef<Look>(GLYPH);
  const [size, setSize] = useState({ w: 0, h: 0 }), [coarse, setCoarse] = useState(0);
  const set = LOOKS[look] ?? GLYPH;
  useEffect(() => { latest.current = set; });
  useEffect(() => {
    const m = mediaField(src, { contrast: 1.1, gamma: 2 });
    media.current = m;
    return () => { m.dispose(); media.current = null; };
  }, [src]);
  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, media.current, latest.current);
  }, []);

  // On a slow machine the engine would thin its own grid and leave a strip at the edges, so larger cells (and a fresh
  // stage) step in first.
  const { w, h } = size, fit = w > 0 ? wholeCells(look, w, h, set.cell * (w < 520 ? 0.64 : 1) * 1.25 ** coarse) : null;
  return (
    <div ref={box} className="absolute inset-0 overflow-hidden">
      {fit && (
        <div className="absolute" style={fit.box}>
          <AsciiStage key={coarse} onStats={(s) => { if (s.level > 1 && coarse < 4) setCoarse(coarse + 1); }} field={field} style={look} palette={look === "phosphor" ? "phosphor" : "source"} glow={look === "phosphor" ? 0.5 : 0} scanlines={look === "phosphor" ? 0.4 : 0} curve={0}
            cols={fit.cols} interactive={false} paused={paused} posterT={2} />
        </div>
      )}
    </div>
  );
}
