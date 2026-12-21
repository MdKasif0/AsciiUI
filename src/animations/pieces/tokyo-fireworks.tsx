"use client";
// AsciiUI · Tokyo fireworks · https://asciiui.site/animations/tokyo-fireworks
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "tokyo-fireworks",
  name: "Tokyo fireworks",
  job: "Hero backgrounds",
  use: "Summer fireworks over the Tokyo skyline and the bay",
  description: "Shells climb over Tokyo and open as chrysanthemums, rings and golden willows, each one mirrored in the bay, where lantern boats drift past a lit lattice tower. Click to launch one where you point, or pass a launch number to set one off from your code. For launches, milestones, New Year and thank-you pages.",
  tags: ["fireworks", "tokyo", "japan", "city", "celebration", "new year", "launch", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 9.2,
  loopSeconds: null,
  fps: 60,
  layers: ["City and water", "Fireworks"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type TokyoFireworksProps = PieceProps & {
  /** Shells a second, 0.2 (now and then) to 3 (a finale). 0 launches none: only your own. */
  rate?: number;
  /** The shells' colours. */
  scheme?: "festival" | "gold" | "sakura";
  /** The lattice tower. */
  tower?: boolean;
  /** Lantern boats on the water. */
  boats?: boolean;
  /** Raise this number to launch a burst of five, on a sign-up or a sale, say. */
  launch?: number;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { rate: 1.1, scheme: "festival" as "festival" | "gold" | "sakura", tower: true, boats: true, launch: 0 };

type Live = TokyoFireworksProps & typeof defaults;
type RGB = readonly number[];
type Shell = { t0: number; x: number; y: number; id: number };

const SHORE = 0.76, TOWER = 0.72, RISE = 0.9, LIFE = 2.6;
/** Under the default look: the city in Round dots, the fireworks in glyphs. */
const LAYER_STYLES: StyleSpec[] = ["dots", { style: "classic", chars: " .:++**" }];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const SCHEMES: Record<string, RGB[]> = {
  festival: [[255, 92, 84], [255, 196, 84], [96, 190, 255], [140, 236, 150], [214, 130, 255], [255, 140, 190]],
  gold: [[255, 190, 80], [255, 222, 150], [255, 160, 60]],
  sakura: [[255, 150, 190], [255, 200, 220], [236, 120, 170], [250, 240, 245]],
};
const GOLD = [255, 196, 104], WINDOWS: RGB[] = [[255, 206, 130], [255, 226, 176], [170, 206, 240]], STEEL = [255, 120, 62];

/** 0 to 1: how much of each cell the safe area covers, with soft edges. */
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

function createField() {
  let key = "", city = new Float32Array(0), kind = new Uint8Array(0), veil = new Float32Array(0), fire = new Float32Array(0), hue = new Float32Array(0);
  let was = false, seen = -1, mine: Shell[] = [], n = 0;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, t, aspect, lum, r, g, b, alpha, layer, depth, pointer } = c;
    const wide = aspect * (cols / rows), shore = Math.round(SHORE * rows), colours = SCHEMES[o.scheme] ?? SCHEMES.festival;
    const k = `${cols}x${rows}|${c.seed}|${o.tower}|${JSON.stringify(o.safeArea ?? null)}`;
    if (k !== key) {
      key = k;
      // The skyline, once. kind: 0 sky, 1 wall, 2-4 a window, 5 tower steel, 6 tower light.
      city = new Float32Array(cols * rows); kind = new Uint8Array(cols * rows); veil = new Float32Array(cols * rows); fire = new Float32Array(cols * rows); hue = new Float32Array(cols * rows * 3);
      for (let row = 0; row < 2; row++) {
        let u = -0.02;
        for (let q = 0; u < wide; q++) {
          const w = 0.045 + 0.075 * c.hash(q, row, 31), near = Math.exp(-(((u / wide - 0.3) / 0.2) ** 2)), h = row ? 0.045 + 0.075 * c.hash(q, 32) : 0.08 + (0.1 + 0.13 * near) * c.hash(q, 33);
          const x0 = Math.round((u / wide) * cols), x1 = Math.round(((u + w) / wide) * cols) - 1, top = Math.round((SHORE - h) * rows), mast = c.hash(q, row, 34) > 0.72;
          for (let y = Math.max(0, top - (mast ? 3 : 0)); y < shore; y++) for (let x = Math.max(0, x0); x < Math.min(cols, x1); x++) {
            if (y < top && x !== ((x0 + x1) >> 1)) continue;
            const i = y * cols + x, gap = (x - x0) % 2 === 1 && (y - top) % 2 === 1 && x < x1 - 1, on = gap && c.hash(x, y, 35 + row) > (row ? 0.52 : 0.64);
            kind[i] = on ? 2 + Math.floor(c.hash(y, x, 36) * 3) : 1; city[i] = on ? 0.4 + 0.5 * c.hash(x, y, 37) : row ? 0.04 : 0.075;
          }
          u += w + (row ? 0.012 * c.hash(q, 38) : 0);
        }
      }
      // The tower: four legs that curve together, cross-braced, with two decks and a mast.
      if (o.tower) for (let y = 0; y < shore; y++) for (let x = 0; x < cols; x++) {
        const h = (SHORE - (y + 0.5) / rows) / 0.47, d = Math.abs((x + 0.5) / cols - TOWER) * wide, cell = aspect / rows;
        if (h > 1) continue;
        const half = h > 0.8 ? 0 : 0.007 + 0.085 * (1 - h / 0.8) ** 1.9, i = y * cols + x, deck = (h > 0.36 && h < 0.415 && d < half + 0.016) || (h > 0.645 && h < 0.675 && d < half + 0.01);
        if (d > Math.max(half, cell * 0.5) && !deck) continue;
        const leg = d > half - cell * 1.6, arch = h < 0.15 && d < half * (1 - h * 5), zig = Math.abs((((h * 17) / (0.35 + half * 9)) % 1) - d / (half + 1e-4)) < 0.2 || (h * 23) % 1 < 0.16;
        if (arch) { if (kind[i] === 0) continue; kind[i] = 1; city[i] = 0.05; continue; }
        kind[i] = deck ? 6 : 5; city[i] = deck ? 0.95 : leg ? 0.85 : zig ? 0.6 : 0.16;
      }
      veilOf(o.safeArea, cols, rows, veil);
    }

    // Shells in the air: the show's own (from the clock alone), the visitor's and the page's.
    if (seen < 0) seen = o.launch;
    if (o.launch !== seen) { seen = o.launch; for (let q = 0; q < 5; q++) mine.push({ t0: t + q * 0.22, x: 0.18 + 0.16 * q, y: 0.2 + 0.16 * c.hash(n, q), id: 5000 + n++ }); }
    if (pointer.down && !was && pointer.y / rows < SHORE) mine.push({ t0: t, x: pointer.x / cols, y: pointer.y / rows, id: 5000 + n++ });
    was = pointer.down;
    mine = mine.filter((s) => t - s.t0 < RISE + LIFE && t >= s.t0 - 2);
    const shells = [...mine], rate = Math.min(3, Math.max(0, o.rate));
    if (rate > 0) for (let q = Math.max(0, Math.floor((t - RISE - LIFE) * rate) - 1); q <= t * rate; q++) {
      const side = (q * 0.381966 + c.hash(q, 1, c.seed) * 0.16) % 1;
      shells.push({ t0: (q + 0.5 * c.hash(q, 2, c.seed)) / rate, x: 0.1 + 0.8 * side, y: 0.15 + 0.24 * c.hash(q, 3, c.seed), id: q });
    }

    fire.fill(0); hue.fill(0);
    const put = (u: number, v: number, l: number, C: RGB, white: number) => {
      const x = Math.floor((u / wide) * cols), y = Math.floor(v * rows);
      if (x < 0 || y < 0 || x >= cols || y >= shore || l < 0.05) return;
      const i = y * cols + x;
      if (l <= fire[i]) return;
      fire[i] = l; for (let q = 0; q < 3; q++) hue[i * 3 + q] = C[q] + (255 - C[q]) * white;
    };
    let glow = 0, gx = 0, gy = 0, gr = 0, gg = 0, gb = 0;
    for (const s of shells) {
      const a = t - s.t0, u0 = s.x * wide, H = (q: number) => c.hash(s.id, q, c.seed + 40), C = colours[Math.floor(H(1) * colours.length)], C2 = colours[Math.floor(H(2) * colours.length)];
      if (a < 0) continue;
      if (a < RISE) { // the climb: a spark with a short tail, slowing to the top
        for (let q = 0; q < 9; q++) { const e = Math.max(0, a / RISE - q * 0.014), v = c.mix(SHORE - 0.02, s.y, 1 - (1 - e) ** 2.2); put(u0 + 0.006 * Math.sin(e * 30 + s.id), v, 0.85 * (1 - q / 9), GOLD, q ? 0 : 0.6); }
        continue;
      }
      const b0 = a - RISE, type = H(3) < 0.44 ? 0 : H(3) < 0.64 ? 1 : H(3) < 0.86 ? 2 : 3; // chrysanthemum, ring, willow, two-colour peony
      const R = (type === 1 ? 0.2 : type === 2 ? 0.34 : 0.24 + 0.1 * H(4)) * Math.min(1, wide / 1.2), N = type === 1 ? 40 : type === 2 ? 54 : 90, life = type === 2 ? LIFE : LIFE * 0.8;
      if (b0 > life) continue;
      const tilt = H(5) * 3, ct = Math.cos(tilt), st = Math.sin(tilt), open = 1 - Math.exp(-b0 * 3.2), fade = c.clamp(1 - (b0 / life) ** 2.4), fall = (type === 2 ? 0.07 : 0.03) * b0 * b0;
      const flash = Math.exp(-b0 * 4); glow += flash; gx += flash * s.x; gy += flash * s.y; gr += flash * C[0]; gg += flash * C[1]; gb += flash * C[2];
      for (let p = 0; p < N; p++) {
        // Directions spread evenly over a sphere (or round a tilted ring), seen from the front.
        const y = type === 1 ? 0 : 1 - (2 * (p + 0.5)) / N, rad = Math.sqrt(1 - y * y), th = type === 1 ? (p / N) * Math.PI * 2 : p * 2.39996 + s.id;
        const px = rad * Math.cos(th), pz = rad * Math.sin(th), dx = type === 1 ? px * ct - pz * 0.45 * st : px, dy = type === 1 ? px * st + pz * 0.45 * ct : y;
        const inner = type === 3 && p % 3 === 0, col = type === 2 ? GOLD : inner ? C2 : C, d = open * R * (0.88 + 0.2 * c.hash(p, s.id, 6)) * (inner ? 0.5 : 1);
        const spark = b0 > life * 0.5 ? 0.4 + 0.8 * c.hash(p, Math.floor(t * 14), s.id) : 1, tail = type === 1 ? 0.14 : type === 3 ? 0.24 : c.mix(0.85, type === 2 ? 0.7 : 0.4, open), T = Math.max(2, Math.ceil(d * tail * rows));
        // Each spark draws its streak back towards the centre; the older end hangs higher, so willows droop.
        for (let q = 0; q <= T; q++) { const e = q / T, f = 1 - tail * e; put(u0 + dx * d * f, s.y + dy * d * f + fall * f ** 1.6, (1 - 0.72 * e) * fade * spark, col, q < 2 ? 0.8 * Math.exp(-b0 * 1.8) : 0); }
      }
    }
    if (glow > 0) { gx /= glow; gy /= glow; gr /= glow; gg /= glow; gb /= glow; glow = Math.min(1, glow); }

    for (let y = 0, i = 0; y < rows; y++) {
      const ny = (y + 0.5) / rows, water = y >= shore, dip = water ? (y - shore) / (rows - shore) : 0;
      for (let x = 0; x < cols; x++, i++) {
        const nx = (x + 0.5) / cols;
        let j = i, dim = 1;
        if (water) {
          // The bay: the scene upside down, stretched, sliding sideways on the swell.
          const sway = Math.round((Math.sin(y * 1.9 + t * 2.2) + Math.sin(nx * 21 + y * 0.8 - t * 1.4)) * (0.6 + 2.4 * dip)), yy = Math.max(0, shore - 1 - Math.floor((y - shore) * (2 + 1.1 * dip)));
          j = yy * cols + Math.min(cols - 1, Math.max(0, x + sway)); dim = (0.62 - 0.22 * dip) * (0.72 + 0.28 * Math.sin(y * 2.4 + nx * 30 + t * 3));
        }
        const near = glow * Math.exp(-(((nx - gx) * wide) ** 2) * 5 - (((water ? 2 * SHORE - ny : ny) - gy) ** 2) * 5), K = kind[j], f = K ? 0 : fire[j];
        const haze = water ? 0.5 * (1 - dip) : c.clamp((ny - 0.34) / (SHORE - 0.34)) ** 1.8;
        let l = 0.04 + 0.2 * haze + near * 0.2, R = 34 + 62 * haze + gr * near * 0.5, G = 40 + 34 * haze + gg * near * 0.5, B = 84 + 52 * haze + gb * near * 0.4;
        if (K === 1) { l = city[j] * (c.paper ? 3.4 : 1) + near * 0.14; R = 40 + gr * near * 0.4; G = 48 + gg * near * 0.4; B = 78 + gb * near * 0.4; }
        else if (K > 4) { const W = K === 6 ? [255, 236, 200] : STEEL; l = city[j]; [R, G, B] = W; }
        else if (K > 1) { const W = WINDOWS[K - 2]; l = city[j]; [R, G, B] = W as number[]; }
        if (c.paper && K < 2) { R *= 1.9; G *= 1.9; B *= 1.9; } // the engine turns colours round on a light page: a stronger one makes darker ink
        if (f > 0.05 && !(water && f < 0.2)) { l = f; R = hue[j * 3]; G = hue[j * 3 + 1]; B = hue[j * 3 + 2]; layer[i] = water ? 0 : 1; } else layer[i] = 0;
        lum[i] = c.clamp(l * dim); r[i] = R; g[i] = G; b[i] = B; depth[i] = K || water ? 0.4 : 0.8;
      }
    }

    // Lantern boats: a low dark hull, a roof, and a row of red lanterns doubled in the water.
    if (o.boats) for (let q = 0; q < 2; q++) {
      const L = 0.2 + 0.07 * q, u0 = ((0.16 + q * 0.5) * (wide + L) + t * (q ? -0.012 : 0.016)) % (wide + L), cx = (u0 < 0 ? u0 + wide + L : u0) - L / 2, cy = 0.835 + 0.085 * q + 0.003 * Math.sin(t * 1.3 + q * 2);
      for (let y = Math.floor((cy - 0.04) * rows); y < Math.min(rows, (cy + 0.06) * rows); y++) for (let x = Math.max(0, Math.floor(((cx - L / 2) / wide) * cols)); x < Math.min(cols, ((cx + L / 2) / wide) * cols); x++) {
        const e = Math.abs(((x + 0.5) / cols) * wide - cx) / (L / 2), v = (y + 0.5) / rows - cy, i = y * cols + x, hull = v > 0 && v < 0.02 && e < 1 - v * 4, roof = v > -0.038 && v < -0.022 && e < 0.74, cabin = v >= -0.022 && v <= 0 && e < 0.7, lamp = x % 3 !== 0;
        if (hull) { lum[i] = 0.16; r[i] = 120; g[i] = 84; b[i] = 70; } else if (roof) { lum[i] = 0.24; r[i] = 150; g[i] = 104; b[i] = 84; }
        else if (cabin) { lum[i] = lamp ? 0.9 : 0.2; r[i] = 255; g[i] = lamp ? 96 : 150; b[i] = lamp ? 58 : 80; }
        else if (v >= 0.02 && e < 0.7 && Math.sin(y * 2.4 + x * 0.7 + t * 3) > -0.1) { lum[i] = 0.42 * (1 - (v - 0.02) / 0.04); r[i] = 255; g[i] = 90; b[i] = 58; } else continue;
        layer[i] = 0; depth[i] = 0.2;
      }
    }
    if (o.safeArea) for (let i = 0; i < cols * rows; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function TokyoFireworks(props: TokyoFireworksProps) {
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
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Fireworks opening over the Tokyo skyline and its lattice tower, mirrored in the bay"} />
    </div>
  );
}
