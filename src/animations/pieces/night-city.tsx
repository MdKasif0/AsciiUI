"use client";
// AsciiUI · Night city · https://asciiui.site/animations/night-city
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "night-city",
  name: "Night city",
  job: "Hero backgrounds",
  use: "A late-night skyline with your words in neon",
  description: "Three layers of skyline under a hazy sky. Windows switch on and off on their own schedule, your words hang in neon boxes that flicker now and then, and rain smears every light across the wet street. For devtools, nightlife and late-night brands.",
  tags: ["landscape", "city", "night", "neon", "rain", "skyline", "hero"],
  aspect: "16 / 9",
  defaultPreset: "signal",
  posterT: 4,
  loopSeconds: 30,
  fps: 60,
  layers: ["Near buildings", "Far buildings", "Lights and rain"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type NightCityProps = PieceProps & {
  /** Your words, each in its own neon box: keep them short (up to about 10 letters). A list, or one string with commas. */
  signs?: readonly string[] | string;
  /** Rain falling at an angle, and the street wet under it. */
  rain?: boolean;
  /** How many windows are lit, 0.2 (late) to 1 (everyone's home). */
  density?: number;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { signs: ["OPEN", "LATE"] as readonly string[] | string, rain: true, density: 0.45 };

type Live = NightCityProps & typeof defaults;

const TAU = Math.PI * 2, LOOP = 30, STREET = 0.8;
/** Under the default look: near buildings in Blocks, far ones and the sign letters in Dither, lights and rain in Classic. */
const LAYER_STYLES: StyleSpec[] = ["blocks", "dither", "classic"];
const SKY_HI = [7, 9, 18], SKY_LO = [46, 34, 72], WARM = [255, 200, 112], COOL = [159, 211, 255], NEON = [255, 79, 163];
// Far to near: narrowest and widest building (cells at 160 columns), lowest and highest roof (share of rows), lum, colour.
const LAYERS = [
  { w0: 4, w1: 9, h0: 0.3, h1: 0.56, lum: 0.3, rgb: [58, 64, 112] },
  { w0: 5, w1: 11, h0: 0.22, h1: 0.5, lum: 0.34, rgb: [38, 42, 70] },
  { w0: 7, w1: 15, h0: 0.12, h1: 0.4, lum: 0.4, rgb: [24, 26, 42] },
] as const;

function veilOf(sa: SafeArea | undefined, cols: number, rows: number, out: Float32Array) {
  out.fill(0);
  if (!sa) return;
  const x0 = sa.x / 100, x1 = (sa.x + sa.w) / 100, y0 = sa.y / 100, y1 = (sa.y + sa.h) / 100, e = 0.06;
  for (let y = 0, i = 0; y < rows; y++) {
    const ny = (y + 0.5) / rows, vy = Math.min(Math.max(0, (ny - y0 + e) / e), Math.max(0, (y1 + e - ny) / e), 1);
    for (let x = 0; x < cols; x++, i++) {
      const nx = (x + 0.5) / cols;
      out[i] = vy * Math.min(Math.max(0, (nx - x0 + e) / e), Math.max(0, (x1 + e - nx) / e), 1);
    }
  }
}

/** Each sign's letters as cell coverage, in a box with a one-cell border. sign[i] is 1 + the sign's index, 0 elsewhere. */
function drawSigns(words: string[], cols: number, rows: number, aspect: number, cover: Float32Array, sign: Int8Array, frame: Uint8Array) {
  cover.fill(0); sign.fill(0); frame.fill(0);
  if (typeof document === "undefined" || !words.length) return;
  const S = 6, letter = Math.max(7, Math.round(Math.min(rows, cols * 0.42) * 0.1)), cv = document.createElement("canvas"), x = cv.getContext("2d", { willReadFrequently: true });
  if (!x) return;
  // Sized by their capitals, which fill the letter rows. Measured first, so the signs can share a row or stack.
  const font = `700 ${(letter * (S / aspect)) / 0.72}px ui-sans-serif, system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif`;
  const texts = words.slice(0, 4).map((w) => w.trim().slice(0, 14).toUpperCase()).filter(Boolean);
  x.font = font;
  const widths = texts.map((t) => Math.ceil(x.measureText(t).width / S) + 2), th = letter + 2;
  // Side by side, staggered, when they fit across the middle of the frame; otherwise one above another.
  const row = widths.reduce((a, w) => a + w + 4, 0) <= cols * 0.86;
  let run = Math.round((cols - widths.reduce((a, w) => a + w + 4, 0)) / 2);
  texts.forEach((text, k) => {
    const tw = widths[k];
    cv.width = Math.max(1, (tw + 2) * S); cv.height = Math.max(1, Math.round((th + 2) * (S / aspect)));
    x.font = font; x.fillStyle = "#fff"; x.textBaseline = "middle"; x.textAlign = "center";
    x.clearRect(0, 0, cv.width, cv.height); x.fillText(text, cv.width / 2, cv.height / 2);
    const px = x.getImageData(0, 0, cv.width, cv.height).data, ch = S / aspect;
    const bx0 = row ? run : Math.round((cols - tw - 2) / 2), by0 = row ? Math.round(rows * 0.5) + (k % 2) * Math.round(th * 0.6) : Math.round(rows * 0.42) + k * (th + 3);
    run += tw + 4;
    const bx = Math.max(1, Math.min(cols - tw - 3, bx0)), by = Math.max(1, Math.min(rows - th - 3, by0));
    for (let j = 0; j < th + 2; j++) for (let i = 0; i < tw + 2; i++) {
      const gx = bx + i, gy = by + j;
      if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) continue;
      const q = gy * cols + gx, edge = i === 0 || j === 0 || i === tw + 1 || j === th + 1;
      let sum = 0;
      for (let v = 0; v < ch; v += 2) for (let u = 0; u < S; u += 2) sum += px[((Math.floor(j * ch + v)) * cv.width + i * S + u) * 4 + 3];
      // Binary coverage: a letter cell is either lit or not, so the word stays crisp at any size.
      cover[q] = sum / (255 * Math.ceil(ch / 2) * (S / 2)) > 0.3 ? 1 : 0;
      sign[q] = k + 1; frame[q] = edge ? 1 : 0;
    }
  });
}

function createField() {
  let key = "", top = new Float32Array(0), bid = new Int32Array(0), left = new Int16Array(0), star = new Float32Array(0), veil = new Float32Array(0);
  let cover = new Float32Array(0), sign = new Int8Array(0), frame = new Uint8Array(0), mx = 0.5, my = 0.5, active = 0;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, t, aspect, lum, r, g, b, alpha, layer, depth, pointer } = c;
    const words = (Array.isArray(o.signs) ? o.signs : String(o.signs ?? "").split(",")).map((s) => String(s).trim()).filter(Boolean);
    const k = `${cols}x${rows}|${c.seed}|${words.join("\u0001")}|${JSON.stringify(o.safeArea ?? null)}`;
    if (k !== key) {
      key = k;
      // The skyline, once per size: each layer's roof line, building id and left edge per column.
      top = new Float32Array(3 * cols); bid = new Int32Array(3 * cols); left = new Int16Array(3 * cols);
      const unit = cols / 160;
      LAYERS.forEach((L, q) => {
        for (let x = 0, id = 0; x < cols; id++) {
          const w = Math.max(2, Math.round((L.w0 + (L.w1 - L.w0) * c.hash(id, q, c.seed)) * unit)), h = L.h0 + (L.h1 - L.h0) * c.hash(q, id, c.seed + 1) ** 1.4;
          const gap = q === 2 && c.hash(id, 7, c.seed) < 0.35 ? Math.max(1, Math.round(unit)) : 0;
          for (let i = 0; i < w && x + i < cols; i++) { const j = q * cols + x + i; top[j] = rows * (STREET - h); bid[j] = q * 10000 + id; left[j] = x; }
          for (let i = w; i < w + gap && x + i < cols; i++) { const j = q * cols + x + i; top[j] = rows * 2; bid[j] = -1; }
          x += w + gap;
        }
      });
      star = new Float32Array(cols * rows); veil = new Float32Array(cols * rows);
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) star[i] = y < rows * 0.3 && c.hash(x, y, c.seed + 3) < 0.004 ? 0.12 + 0.12 * c.hash(y, x, 4) : 0;
      cover = new Float32Array(cols * rows); sign = new Int8Array(cols * rows); frame = new Uint8Array(cols * rows);
      drawSigns(words, cols, rows, aspect, cover, sign, frame);
      veilOf(o.safeArea, cols, rows, veil);
    }

    const w = (TAU * t) / LOOP, dens = c.clamp(o.density, 0.05, 1), street = Math.round(rows * STREET);
    const dt = Math.min(0.05, c.dt || 0);
    active += ((pointer.inside ? 1 : 0) - active) * (1 - Math.exp(-4 * dt));
    if (pointer.inside) { mx = pointer.x / cols; my = pointer.y / rows; }
    const wide = aspect * (cols / rows);

    for (let y = 0, i = 0; y < street; y++) {
      const ny = (y + 0.5) / rows, k2 = ny / STREET;
      for (let x = 0; x < cols; x++, i++) {
        const nx = (x + 0.5) / cols;
        // Signs hang in front of everything. Each flickers off on a few seeded beats per loop.
        if (sign[i]) {
          const s = sign[i], beat = Math.floor(t * 12) % (LOOP * 12), off = c.hash(s, beat, 31) < 0.035 || (c.hash(s, Math.floor(beat / 6), 32) < 0.03 && (beat & 1) === 1);
          const v = frame[i] ? 0.5 : cover[i];
          // Letters in Dither: solid pixels keep the user's words legible (a glyph ramp would outline them).
          lum[i] = off ? v * 0.12 : v * 0.95; r[i] = NEON[0]; g[i] = NEON[1]; b[i] = NEON[2]; layer[i] = 1; depth[i] = 0.05;
          continue;
        }
        let q = 2;
        for (; q >= 0; q--) if (y + 0.5 >= top[q * cols + x]) break;
        if (q < 0) {
          // Sky: dark above, a violet glow of city light low down.
          const glow = k2 ** 3;
          lum[i] = Math.max(0.02 + 0.2 * glow, star[i]);
          r[i] = SKY_HI[0] + (SKY_LO[0] - SKY_HI[0]) * glow; g[i] = SKY_HI[1] + (SKY_LO[1] - SKY_HI[1]) * glow; b[i] = SKY_HI[2] + (SKY_LO[2] - SKY_HI[2]) * glow;
          layer[i] = 2; depth[i] = 1;
          continue;
        }
        const L = LAYERS[q], j = q * cols + x, id = bid[j], dx = x - left[j], dy = Math.floor(y - top[j]);
        let l: number = L.lum * (0.85 + 0.15 * k2), cr: number = L.rgb[0], cg: number = L.rgb[1], cb: number = L.rgb[2], lay = q === 0 ? 1 : 0;
        // Windows on the two nearer layers: a grid inside each facade, each one on or off on its own 7.5 s schedule.
        if (q > 0 && dx % 2 === 1 && dy % 2 === 1 && dy > 1) {
          const wid = id * 977 + dx * 31 + dy, phase = c.hash(wid, 5, c.seed), slot = Math.floor(t / 7.5 + phase) % 4;
          const near = active * Math.exp(-((nx - mx) ** 2 * wide * wide + (ny - my) ** 2) / 0.01);
          const lit = c.hash(wid, slot, c.seed + 9) < dens * (q === 2 ? 1 : 0.7) + near * 0.6;
          if (lit) {
            const cool = c.hash(wid, 11) < 0.15, C = cool ? COOL : WARM, f = q === 2 ? 0.85 : 0.5;
            l = f * (0.75 + 0.25 * c.hash(wid, 12)); cr = C[0]; cg = C[1]; cb = C[2]; lay = 2;
          }
        }
        lum[i] = l; r[i] = cr; g[i] = cg; b[i] = cb; layer[i] = lay; depth[i] = 0.2 + 0.3 * (2 - q);
      }
    }

    // The street: every light above smeared downwards on the wet road, broken by the rain.
    for (let y = street, i = y * cols; y < rows; y++) {
      const d = y - street + 1, wet = o.rain ? 1 : 0.55;
      for (let x = 0; x < cols; x++, i++) {
        let best = 0, j = 0;
        for (let s = 0; s < 3; s++) { const src = Math.max(0, street - d * 2 - s) * cols + x; if (lum[src] > best && (layer[src] === 2 || sign[src])) { best = lum[src]; j = src; } }
        const ripple = 0.55 + 0.45 * Math.sin(y * 2.7 + x * 0.15 - 6 * w);
        const v = best * ripple * wet * (0.6 - 0.35 * (d / (rows - street)));
        lum[i] = Math.max(0.05, v); layer[i] = 2; depth[i] = 0.1;
        if (v > 0.05) { r[i] = r[j]; g[i] = g[j]; b[i] = b[j]; } else { r[i] = 30; g[i] = 32; b[i] = 50; }
      }
    }

    // Rain: thin streaks at an angle, one fall per second (30 per loop).
    if (o.rain) for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = x + y * 0.35 * (cols / 160), lane = Math.floor(u);
      if (c.hash(lane, 3, c.seed) > 0.22) continue;
      const fall = ((y / rows) * 2.2 + c.hash(lane, 4, c.seed) - (t * 30) / LOOP) % 1;
      if ((fall + 1) % 1 < 0.08 && lum[i] < 0.5 && !sign[i]) { lum[i] = Math.max(lum[i], 0.36); r[i] = 150; g[i] = 170; b[i] = 210; layer[i] = 2; }
    }

    if (o.safeArea) for (let i = 0; i < cols * rows; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function NightCity(props: NightCityProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A city skyline at night with lit windows, neon signs and rain on the street"} />
    </div>
  );
}
