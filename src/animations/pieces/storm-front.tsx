"use client";
// AsciiUI · Storm front · https://asciiui.site/animations/storm-front
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "storm-front",
  name: "Storm front",
  job: "Hero backgrounds",
  use: "Forked lightning and driving rain over open country",
  description: "A shelf cloud rolls over a farmhouse with one window lit. Rain drives across in slanting sheets, lightning glows inside the cloud, then forks to the ground and lights up the land. Click to call a strike where you point. Strikes fade smoothly and never strobe. For security, weather, games and launches with some drama.",
  tags: ["storm", "thunder", "lightning", "rain", "weather", "dramatic", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5.34,
  loopSeconds: null,
  fps: 60,
  layers: ["Cloud and land", "Rain", "Lightning"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type StormFrontProps = PieceProps & {
  /** How hard it rains, 0 (dry) to 1 (a downpour). */
  rain?: number;
  /** How far the wind slants the rain and bends the tree, 0 to 1. */
  wind?: number;
  /** Seconds between strikes, on average. At least 2. */
  strikeEvery?: number;
  /** How far each strike lights the sky, 0 (only the bolt) to 1. */
  flash?: number;
  /** The colour of the lightning. */
  bolt?: string;
  /** The colour of the last light under the cloud. */
  horizon?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { rain: 0.75, wind: 0.5, strikeEvery: 3.5, flash: 0.75, bolt: "#D6E2FF", horizon: "#E8A066" };

type Live = StormFrontProps & typeof defaults;

const TAU = Math.PI * 2, LAND = 0.83, HOUSE = 0.27, TREE = 0.4;
/** Under the default look the scene is in Round dots, the rain in slashes, so it leans the way it falls, and the bolt in solid blocks. */
const LAYER_STYLES: StyleSpec[] = ["dots", { style: "classic", chars: " .//" }, "blocks"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const CLOUD_LO = [30, 36, 50], CLOUD_HI = [132, 146, 176], AIR = [40, 50, 62], EARTH = [34, 42, 44], RAIN = [150, 172, 204], WARM = [255, 190, 96];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };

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
  let key = "", W = 0, puff = new Float32Array(0), lit = new Float32Array(0), veil = new Float32Array(0), ground = new Float32Array(0);
  let was = false, calledAt = -99, calledX = 0.5, calls = 0;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, t, aspect, lum, r, g, b, alpha, layer, depth, pointer } = c;
    const wide = aspect * (cols / rows), wind = c.clamp(o.wind);
    const k = `${cols}x${rows}|${c.seed}|${JSON.stringify(o.safeArea ?? null)}`;
    if (k !== key) {
      key = k; W = cols * 2; calledAt = -99;
      // Cloud: billowing noise on a cylinder, so it scrolls without a seam, and a lit side for each puff.
      puff = new Float32Array(W * rows); lit = new Float32Array(W * rows); veil = new Float32Array(cols * rows); ground = new Float32Array(cols);
      const R = (2 * wide) / TAU;
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < W; x++, i++) {
        const a = (x / W) * TAU, px = Math.cos(a) * R, pz = Math.sin(a) * R, py = (y / rows) * 1.7;
        let s = 0, amp = 0.5, f = 2.1;
        for (let q = 0; q < 4; q++) { s += amp * (1 - Math.abs(c.noise3(px * f, py * f, pz * f + q * 7))); f *= 2.05; amp *= 0.52; }
        puff[i] = c.clamp((s - 0.5) / 0.42);
      }
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < W; x++, i++) {
        const up = puff[Math.max(0, y - 1) * W + ((x + W - 1) % W)], dn = puff[Math.min(rows - 1, y + 1) * W + ((x + 1) % W)];
        lit[i] = c.clamp(0.28 + 0.55 * puff[i] ** 1.5 + (dn - up) * 0.9);
      }
      for (let x = 0; x < cols; x++) { const u = ((x + 0.5) / cols) * wide; ground[x] = (LAND + 0.018 * Math.sin(u * 2.2 + 1) + 0.008 * Math.sin(u * 7)) * rows; }
      veilOf(o.safeArea, cols, rows, veil);
    }

    // The strike: one per slot at its own moment, or where you click (never two within 0.9 s, so it can't strobe).
    const every = Math.max(2, o.strikeEvery);
    if (t < calledAt) calledAt = -99;
    if (pointer.down && !was && t - calledAt > 0.9) { calledAt = t; calledX = pointer.x / cols; calls++; }
    was = pointer.down;
    const slot = Math.floor(t / every), at = (slot + 0.3 + 0.4 * c.hash(slot, 1, c.seed)) * every, called = t - calledAt < 0.9;
    const age = called ? t - calledAt : t - at, id = called ? 900 + calls : slot, alive = age >= 0 && age < 0.9;
    const power = alive ? c.smoothstep(0, 0.05, age) * (0.75 * Math.exp(-age * 5) + 0.45 * Math.exp(-(((age - 0.2) / 0.07) ** 2))) : 0;
    const hitX = (called ? calledX : 0.46 + 0.44 * c.hash(slot, 2, c.seed)), topX = hitX + (c.hash(id, 3) - 0.5) * 0.16;
    // Between strikes the cloud glows from inside, softly, somewhere else.
    const half = Math.floor(t / 1.7), ph = t / 1.7 - half, sheet = 0.4 * Math.sin(Math.PI * ph) ** 4 * (0.4 + 0.6 * c.hash(half, 7, c.seed)), sheetX = c.hash(half, 8, c.seed);
    const B = rgb(o.bolt), H = rgb(o.horizon), F = c.clamp(o.flash) * power;

    const s1 = Math.floor(t * 0.028 * rows / aspect * (0.6 + wind)), s2 = Math.floor(t * 0.05 * rows / aspect * (0.6 + wind));
    for (let y = 0, i = 0; y < rows; y++) {
      const ny = (y + 0.5) / rows;
      for (let x = 0; x < cols; x++, i++) {
        const nx = (x + 0.5) / cols, u = nx * wide;
        if (y + 0.5 >= ground[x]) {
          // Land: furrows that run to the horizon, wet enough to catch the light.
          const z = c.clamp((ny - LAND) / (1 - LAND)), fur = 0.5 + 0.5 * Math.sin(((nx - 0.62) / (z + 0.22)) * 34);
          const near = Math.exp(-(((nx - hitX) * wide) ** 2) * 5), shine = F * (0.25 + 0.75 * near) * (0.4 + 0.6 * fur);
          lum[i] = 0.1 + 0.16 * fur * (0.4 + z) + shine * 0.7;
          const m = c.clamp(shine * 1.4); for (const [ch, v] of [[r, 0], [g, 1], [b, 2]] as const) ch[i] = c.mix(EARTH[v] * (0.8 + fur), B[v], m);
          depth[i] = 0.4 * (1 - z); continue;
        }
        // The shelf: a long curved edge, torn by the puffs, over a strip of last light.
        const edge = 0.53 - 0.16 * Math.sin(nx * 2.7 - 0.2) ** 2 + 0.012 * Math.sin(nx * 9 + t * 0.3);
        const j1 = y * W + ((x + s1) % W), j2 = Math.min(rows - 1, (y * 0.8) | 0) * W + ((x + s2 + cols) % W), d2 = puff[j2];
        const cover = c.smoothstep(-0.03, 0.07, edge - ny + (d2 - 0.5) * 0.16), roll = Math.exp(-(((edge - ny - 0.055) / 0.05) ** 2));
        const low = c.smoothstep(0.42, LAND, ny), glow = low ** 2 * (0.45 + 0.55 * Math.exp(-(((nx - 0.66) / 0.34) ** 2)));
        const air = 0.06 + 0.46 * glow, body = c.clamp(0.12 + 0.4 * lit[j1] * (0.45 + 0.55 * lit[j2]) + 0.22 * roll * lit[j2]);
        const inner = F * Math.exp(-(((nx - topX) * wide) ** 2) * 3 - ((ny - 0.3) ** 2) * 7) + sheet * Math.exp(-(((nx - sheetX) * wide) ** 2) * 7 - ((ny - 0.2) ** 2) * 18);
        lum[i] = c.clamp(c.mix(air + F * 0.12, body + inner * (0.2 + 0.9 * lit[j1]), cover));
        const shade = c.clamp(body * 1.6), m = c.clamp(inner * 1.2);
        for (const [ch, v] of [[r, 0], [g, 1], [b, 2]] as const) {
          const cl = c.mix(c.mix(CLOUD_LO[v], CLOUD_HI[v], shade), H[v], roll * 0.3 * glow ** 0.3);
          ch[i] = c.mix(c.mix(c.mix(AIR[v], H[v], c.clamp(glow * 1.5)), B[v], F * 0.3), c.mix(cl, B[v], m), cover);
        }
        depth[i] = 0.6 + 0.4 * cover * (1 - ny); layer[i] = 0;
        // The farmhouse and a tree in the wind, dark against the strip of light.
        const gy = ground[x] / rows - ny, hx = u - HOUSE * wide, bend = gy * gy * (2.2 + 0.8 * Math.sin(t * 2.6) + 0.4 * Math.sin(t * 5.3)) * wind, tx = u - TREE * wide + bend;
        const house = gy < 0.055 ? Math.abs(hx) < 0.075 : Math.abs(hx) < 0.09 - (gy - 0.055) * 1.35 && gy < 0.115, chimney = Math.abs(hx - 0.035) < 0.009 && gy < 0.125;
        const crown = Math.hypot(tx / 0.075, (gy - 0.15) / 0.07) + 0.3 * c.noise2(tx * 26, gy * 26 + Math.floor(t * 8) * 0.12), tree = crown < 1 || (Math.abs(tx) < 0.007 && gy < 0.12);
        if (house || chimney || tree) {
          const win = house && gy > 0.018 && gy < 0.043 && Math.abs(Math.abs(hx) - 0.035) < 0.013;
          const rim = F * 0.8 * (tree ? 0.5 + 0.5 * c.hash(x, y) : 0.6);
          lum[i] = win ? 0.95 : 0.07 + 0.05 * c.hash(x, y, 2) + rim;
          if (c.paper && !win) { lum[i] = 0.85; r[i] = 120; g[i] = 132; b[i] = 150; depth[i] = 0.35; continue; } // on a light page it is ink, not shadow
          r[i] = win ? WARM[0] : c.mix(36, B[0], rim); g[i] = win ? WARM[1] : c.mix(42, B[1], rim); b[i] = win ? WARM[2] : c.mix(50, B[2], rim); depth[i] = 0.35;
        }
      }
    }

    // Rain: streaks in three depths, thicker where a sheet of it passes.
    const N = Math.round(cols * rows * 0.05 * c.clamp(o.rain)), slant = 0.12 + 0.55 * wind, span = wide + slant * 1.2;
    for (let q = 0; q < N; q++) {
      const z = q % 3, v = 1.5 + z * 0.55, p = c.hash(q, 21) + (t * v) / 1.2, n = Math.floor(p), y0 = (p - n) * 1.2 - 0.1, x0 = c.hash(q, n, 22) * span, len = 2 + z + (rows > 40 ? 1 : 0);
      const sheetAt = 0.55 + 0.45 * Math.sin(x0 * 3.1 + t * 2.4), w = (0.34 + z * 0.17) * (0.35 + 0.65 * sheetAt) + F * 0.3;
      for (let s = 0; s < len; s++) {
        const yy = y0 - s / rows, xx = x0 - slant * yy, cy = Math.floor(yy * rows), cx = Math.floor((xx / wide) * cols);
        if (cy < rows * 0.3 * (1 - z * 0.3) || cy >= rows || cx < 0 || cx >= cols) continue;
        const i = cy * cols + cx, a = w * (1 - s / (len + 1));
        if (a < 0.12 || lum[i] > 0.9) continue;
        lum[i] = c.clamp(0.35 + a * 0.7); r[i] = RAIN[0] * (0.45 + a); g[i] = RAIN[1] * (0.45 + a); b[i] = RAIN[2] * (0.45 + a); layer[i] = 1; depth[i] = 0.3 - z * 0.1;
      }
      // Where a near drop lands, it kicks up.
      if (z === 2 && y0 > 0.98) { const cx = Math.floor((c.hash(q, n, 23)) * cols), cy = Math.floor((LAND + 0.03 + 0.14 * c.hash(q, n, 24)) * rows), i = cy * cols + cx; if (cy < rows) { lum[i] = 0.62; r[i] = RAIN[0]; g[i] = RAIN[1]; b[i] = RAIN[2]; layer[i] = 1; } }
    }

    // The bolt: a jagged line from the cloud to the land, with branches that thin as they go.
    if (power > 0.03) {
      const jag = (y: number, s: number) => { let v = 0, amp = 0.05, f = 6; for (let q = 0; q < 4; q++) { const p = y * f, n = Math.floor(p); v += amp * (c.mix(c.hash(n, q + s, id), c.hash(n + 1, q + s, id), p - n) - 0.5) * 2; f *= 2.1; amp *= 0.55; } return v / wide; };
      const y0 = 0.24, y1 = ground[Math.min(cols - 1, Math.max(0, Math.floor(hitX * cols)))] / rows;
      const main = (y: number) => { const q = (y - y0) / (y1 - y0); return c.mix(topX, hitX, q) + jag(y, 0) * Math.min(1, q * 5, (1 - q) * 5 + 0.15); };
      const trace = (f: (y: number) => number, a: number, z: number, w: number, fat: number, ly: number) => {
        let px = f(a) * cols;
        for (let cy = Math.floor(a * rows); cy < Math.min(rows, z * rows); cy++) {
          const nx = f((cy + 1) / rows) * cols, from = Math.floor(Math.min(px, nx)), to = Math.floor(Math.max(px, nx)) + fat, s = w * (1 - 0.75 * (ly ? 0 : (cy / rows - a) / (z - a)));
          for (let cx = Math.max(0, from); cx <= Math.min(cols - 1, to); cx++) { const i = cy * cols + cx; if (layer[i] === 2) continue; lum[i] = c.clamp(s); for (const [ch, v] of [[r, 0], [g, 1], [b, 2]] as const) ch[i] = c.mix(B[v], 255, s * 0.5); layer[i] = ly; depth[i] = 0.2; }
          px = nx;
        }
      };
      const P = c.clamp(power * 1.7);
      for (let q = 0; q < 6; q++) { const a = y0 + (0.06 + 0.12 * q) * (y1 - y0) * 0.95, dir = c.hash(q, 5, id) > 0.5 ? 1 : -1, sl = dir * (0.5 + 0.9 * c.hash(q, 6, id)) / wide, from = main(a); trace((y) => from + (y - a) * sl + jag(y, 10 + q) * Math.min(1, (y - a) * 12), a, Math.min(y1, a + 0.1 + 0.16 * c.hash(q, 9, id)), 0.95 * P, 0, 0); }
      trace(main, y0, y1, P, 0, 2);
    }
    if (o.safeArea) for (let i = 0; i < cols * rows; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function StormFront(props: StormFrontProps) {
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
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Lightning forks from a shelf cloud onto dark fields, with rain driving past a farmhouse"} />
    </div>
  );
}
