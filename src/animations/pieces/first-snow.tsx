"use client";
// AsciiUI · First snow · https://asciiui.site/animations/first-snow
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "first-snow",
  name: "First snow",
  job: "Brand and content",
  use: "Snow that falls and settles on your words",
  description: "Your words glow like a bulb sign in a pine forest while snow falls past them and piles up along the top of every letter, until a clump slides off and the pile starts again. Sweep the pointer across the letters to brush the snow away. For winter sales, holiday messages, seasonal banners and year in review pages.",
  tags: ["snow", "snowfall", "winter", "holiday", "christmas", "sale", "seasonal", "text", "banner"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 12.6,
  loopSeconds: null,
  fps: 60,
  layers: ["Forest and sign", "Falling snow"],
} as const;

export type FirstSnowProps = PieceProps & {
  /** The words the snow lands on. Two short lines fit too: put "\n" between them. Leave empty for the forest alone. */
  text?: string;
  /** How hard it snows, 0 to 1. */
  snowfall?: number;
  /** Which way and how strongly it blows, -1 (left) to 1 (right). */
  wind?: number;
  /** How deep the snow gets on the letters, 0 (none) to 1. */
  pile?: number;
  /** The pine trees. */
  trees?: boolean;
  /** The letters' light. */
  ink?: string;
  font?: string;
  ariaLabel?: string;
};

export const defaults = { text: "Winter sale", snowfall: 0.6, wind: 0.25, pile: 0.8, trees: true, ink: "#FFB45C", font: "ui-rounded, 'Arial Rounded MT Bold', ui-sans-serif, system-ui, sans-serif" };

type Live = FirstSnowProps & typeof defaults;

/** Under the default look: the scene in Round dots, the falling flakes in small stars. */
const LAYER_STYLES: StyleSpec[] = ["dots", { style: "classic", chars: " ..·+**" }];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const GROUND = 0.83, SNOW = [236, 244, 255], SHADE = [112, 144, 196], PINE = [38, 92, 88];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };

/** The words as coverage per cell, heavy and centred in the upper half. */
function cut(o: Live, cols: number, rows: number, aspect: number) {
  const S = 3, cv = document.createElement("canvas"), W = (cv.width = cols * S), H = (cv.height = Math.max(1, Math.round((rows * S) / aspect)));
  const x = cv.getContext("2d", { willReadFrequently: true })!, lines = o.text.split(/\\n|\n/).slice(0, 2), out = new Float32Array(cols * rows);
  x.font = `800 100px ${o.font}`;
  const wide = Math.max(1, ...lines.map((l) => x.measureText(l).width)), size = Math.min(((W * 0.8) / wide) * 100, (H * 0.58) / lines.length);
  x.font = `800 ${size}px ${o.font}`; x.textAlign = "center"; x.fillStyle = "#fff";
  lines.forEach((l, q) => x.fillText(l, W / 2, H * 0.43 + size * 0.36 + (q - (lines.length - 1) / 2) * size * 1.08));
  const d = x.getImageData(0, 0, W, H).data;
  for (let y = 0; y < rows; y++) for (let q = 0; q < cols; q++) {
    let s = 0;
    for (let j = 0; j < S; j++) for (let k = 0; k < S; k++) s += d[(Math.min(H - 1, Math.floor(((y + (j + 0.5) / S) * H) / rows)) * W + q * S + k) * 4 + 3];
    out[y * cols + q] = s / (255 * S * S);
  }
  return out;
}

function createField() {
  let key = "", word = new Float32Array(0), glow = new Float32Array(0), base = new Float32Array(0), tone = new Float32Array(0), kind = new Uint8Array(0);
  let caps: { x: number; y: number; f: number }[] = [], swept = new Float32Array(0), px = 0, inside = false;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, t, aspect, lum, r, g, b, layer, depth, pointer } = c;
    const n = cols * rows, wide = aspect * (cols / rows);
    const k = `${cols}x${rows}|${c.seed}|${o.text}|${o.font}|${o.trees}`;
    if (k !== key) {
      key = k; word = cut(o, cols, rows, aspect); caps = []; swept = new Float32Array(cols);
      glow = new Float32Array(n); base = new Float32Array(n); tone = new Float32Array(n); kind = new Uint8Array(n);
      // The sign's light on everything around it: the letters, blurred twice with a running sum.
      glow.set(word);
      for (const [step, rad] of [[1, cols * 0.035], [cols, cols * 0.035], [1, cols * 0.05], [cols, cols * 0.05]].map((q) => [q[0], Math.max(1, Math.round(q[1]))])) {
        const len = step === 1 ? cols : rows, count = step === 1 ? rows : cols, line = new Float32Array(len);
        for (let q = 0; q < count; q++) {
          const at = step === 1 ? q * cols : q; let sum = 0;
          for (let s = 0; s < len; s++) line[s] = glow[at + s * step];
          for (let s = -rad; s < len; s++) { if (s + rad < len) sum += line[s + rad]; if (s - rad - 1 >= 0) sum -= line[s - rad - 1]; if (s >= 0) glow[at + s * step] = sum / (2 * rad + 1); }
        }
      }
      // Where snow can lie: the top of each stroke, deeper on flat tops than on slopes and corners.
      const top = (x: number, y: number) => x >= 0 && x < cols && y > 0 && y < rows && word[y * cols + x] > 0.5 && word[(y - 1) * cols + x] <= 0.5;
      for (let y = 1; y < rows; y++) for (let x = 0; x < cols; x++) if (top(x, y)) {
        let run = 0;
        for (const s of [-1, 1]) for (let q = 1, yy = y; q <= 5; q++) { const at = [0, -1, 1].find((j) => top(x + s * q, yy + j)); if (at === undefined) break; yy += at; if (Math.abs(yy - y) > 2) break; run++; }
        let room = 1; while (room < rows * 0.1 && y - room > 0 && word[(y - room) * cols + x] <= 0.5) room++; // less inside an e or an a
        caps.push({ x, y, f: Math.min(1, 0.22 + run / 9) * c.clamp(room / (rows * 0.1)) ** 1.5 * (0.82 + 0.18 * c.noise2(x * 0.3, y)) });
      }
      // Forest and drifts. kind: 0 sky, 1 tree, 2 snow on a branch, 3 ground.
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) { const v = (y + 0.5) / rows; base[i] = 0.05 + 0.11 * c.clamp(v / GROUND) ** 2; }
      const pine = (u: number, foot: number, h: number, far: boolean) => {
        for (let y = Math.max(0, Math.floor((foot - h) * rows)); y < Math.min(rows, foot * rows); y++) {
          const q = ((y + 0.5) / rows - foot + h) / h, tier = (q * 6 + 0.1) % 1, half = h * 0.25 * (0.08 + 0.92 * q) * (0.5 + 0.5 * tier);
          for (let x = Math.floor(((u - half) / wide) * cols); x <= ((u + half) / wide) * cols; x++) {
            if (x < 0 || x >= cols) continue;
            const d = ((x + 0.5) / cols) * wide - u, i = y * cols + x, e = Math.abs(d) / (half + 1e-4);
            if (e > 1 || (c.hash(x, y, 5) > 0.75 && e > 0.75)) continue;
            const snow = tier < 0.3 + 0.2 * c.hash(x, 3, Math.floor(u * 99)) && c.hash(x, y, 6) > 0.12;
            kind[i] = snow ? 2 : 1; base[i] = snow ? (far ? 0.3 : 0.62) : far ? 0.16 : 0.3; tone[i] = far ? 0.75 : d < 0 ? 0.25 : 0.5;
          }
        }
      };
      if (o.trees) {
        for (let q = 0, u = -0.02; u < wide + 0.1; q++) { pine(u, GROUND + 0.01, 0.2 + 0.16 * c.hash(q, 61), true); u += 0.07 + 0.05 * c.hash(q, 62); }
        for (const [f, h] of [[0.03, 0.62], [0.125, 0.44], [0.2, 0.28], [0.975, 0.66], [0.88, 0.46], [0.8, 0.3]]) pine(f * wide, GROUND + 0.04 + 0.03 * c.hash(f * 100, 63), h, false);
      }
      for (let x = 0; x < cols; x++) {
        const u = ((x + 0.5) / cols) * wide, hill = GROUND + 0.022 * Math.sin(u * 3 + 0.6) + 0.012 * Math.sin(u * 7.3), front = 0.915 + 0.02 * Math.sin(u * 2.3 + 2.4);
        for (let y = Math.floor(hill * rows); y < rows; y++) { const v = (y + 0.5) / rows, i = y * cols + x, q = v > front ? (v - front) / 0.1 : (v - hill) / 0.12; kind[i] = 3; const dusk = c.smoothstep(0.84, 1, v); base[i] = (0.62 * Math.exp(-q * 1.3) + 0.14 + 0.05 * c.noise2(u * 9, v * 30)) * (1 - 0.72 * dusk); tone[i] = c.clamp(q * 0.8 + dusk); }
      }
    }

    // Brushing: the pointer sweeps the columns it crosses; they fill up again over a few seconds.
    // On a light page snow is drawn in blue ink: white on white would vanish, and black would look like ash.
    const snowy = c.paper ? [92, 138, 226] : SNOW, shady = c.paper ? [120, 160, 232] : SHADE;
    const heal = Math.min(0.05, Math.abs(c.dt || 0)) / 5, onText = pointer.inside && pointer.y > rows * 0.12 && pointer.y < rows * 0.72;
    for (let x = 0; x < cols; x++) swept[x] = Math.max(0, swept[x] - heal);
    if (onText) { const from = inside ? px : pointer.x, a = Math.min(from, pointer.x) - cols * 0.012, z = Math.max(from, pointer.x) + cols * 0.012; for (let x = Math.max(0, Math.floor(a)); x <= Math.min(cols - 1, z); x++) swept[x] = 1; }
    px = pointer.x; inside = onText;

    const I = rgb(o.ink), hum = 0.94 + 0.06 * Math.sin(t * 3.1) * Math.sin(t * 1.3);
    const put = (x: number, y: number, l: number, C: readonly number[], warm: number, ly: number) => {
      if (x < 0 || y < 0 || x >= cols || y >= rows) return;
      const i = y * cols + x; lum[i] = c.clamp(l); r[i] = c.mix(C[0], I[0], warm); g[i] = c.mix(C[1], I[1], warm); b[i] = c.mix(C[2], I[2], warm); layer[i] = ly; depth[i] = ly ? 0.1 : 0.3;
    };
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const K = kind[i], G = c.clamp(glow[i] * 1.6) * hum, warm = G * (K === 3 || K === 2 ? 0.9 : 0.6);
      const C = K === 0 ? [30, 48, 88] : K === 1 ? PINE : snowy, m = K > 1 ? tone[i] : 0;
      lum[i] = c.clamp(base[i] + G * (K > 1 ? 0.3 : 0.16)); r[i] = c.mix(c.mix(C[0], shady[0], m), I[0], warm); g[i] = c.mix(c.mix(C[1], shady[1], m), I[1], warm); b[i] = c.mix(c.mix(C[2], shady[2], m), I[2], warm);
      depth[i] = K ? 0.5 : 0.9; layer[i] = 0;
      const w = word[i];
      if (w > 0.08) { const bulb = 0.9 + 0.1 * c.hash(x, y, Math.floor(t * 5)); lum[i] = c.clamp(w * 1.2) * bulb; r[i] = c.mix(I[0], 255, 0.12); g[i] = c.mix(I[1], 255, 0.12); b[i] = c.mix(I[2], 255, 0.12); depth[i] = 0.3; }
    }

    // Snow on the letters: it builds for most of a cycle, then a stretch of it lets go and falls as powder.
    const deep = c.clamp(o.pile) * rows * 0.052, part = Math.max(4, Math.round(cols * 0.075)), P = 17;
    for (const s of caps) {
      const id = Math.floor(s.x / part + 0.35 * c.noise2(s.y * 0.2, 3)), a = (t / P + 0.35 + c.hash(id, 8, c.seed) * 0.6) % 1, full = c.smoothstep(-0.12, 0.62, a), slid = a * P;
      const h = deep * s.f * full * (1 - swept[s.x]), whole = Math.floor(h);
      for (let q = 0; q <= whole; q++) put(s.x, s.y - 1 - q, q === whole ? (h - whole) * 0.9 : 0.97 - 0.05 * q, q < 1 ? shady : snowy, q < 1 ? 0.35 : 0.06, 0);
      if (slid < 1.1 && s.f > 0.5) for (let q = 0; q < 3; q++) { // the clump, on its way down
        const e = slid - 0.08 * c.hash(s.x, q, 4), y = s.y + Math.floor((1.5 * e * e + 0.02 * q) * rows), x = s.x + Math.round((c.hash(s.x, q, 5) - 0.5) * e * 9);
        if (e > 0 && y < GROUND * rows && c.hash(s.x, q, 6) > 0.35) put(x, y, 0.95 - 0.5 * e, snowy, 0.15, 0);
      }
    }

    // Falling snow in three depths: far specks, middle flakes, and a few big ones close to you.
    const N = Math.round(c.clamp(o.snowfall) * 620 * c.clamp(wide / 1.78, 0.5, 1.4)), blow = c.clamp(o.wind, -1, 1);
    for (let q = 0; q < N; q++) {
      const z = q % 11 === 0 ? 2 : q % 3 === 0 ? 1 : 0, v = [0.11, 0.19, 0.34][z] * (0.8 + 0.4 * c.hash(q, 71)), p = c.hash(q, 72) + t * v, cyc = Math.floor(p), y = (p - cyc) * 1.1 - 0.05;
      let u = c.hash(q, cyc, 73) * (wide + 0.8) - 0.4 + blow * y * (0.35 + 0.3 * z) + 0.018 * Math.sin(t * (1 + c.hash(q, 74)) + q);
      if (pointer.inside) { const dx = u - (pointer.x / cols) * wide, dy = y - pointer.y / rows; u += Math.sign(dx) * 0.05 * Math.exp(-(dx * dx + dy * dy) / 0.012); }
      const x = Math.floor((u / wide) * cols), cy = Math.floor(y * rows);
      if (x < 1 || cy < 1 || x >= cols - 1 || cy >= rows - 1) continue;
      const i = cy * cols + x, warm = c.clamp(glow[i] * 1.5);
      if (z === 2 && cols > 110) { put(x, cy, 1, snowy, warm * 0.4, 0); for (const j of [-1, 1]) { put(x + j, cy, 0.42, snowy, warm * 0.4, 0); put(x, cy + j, 0.42, snowy, warm * 0.4, 0); } }
      else if (word[i] < 0.3 || z) put(x, cy, z ? 0.95 : 0.6, z ? snowy : shady, warm * 0.6, 1);
    }
  };
}

export default function FirstSnow(props: FirstSnowProps) {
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
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? (p.text ? `${p.text.replace(/\\n|\n/g, " ")}, in lights, with snow settling on the letters` : "Snow falling in a pine forest at night")} />
    </div>
  );
}
