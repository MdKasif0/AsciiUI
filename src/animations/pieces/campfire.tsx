"use client";
// AsciiUI · Campfire · https://asciiui.site/animations/campfire
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "campfire",
  name: "Campfire",
  job: "Interaction and states",
  use: "A crackling fire under the stars",
  description: "A campfire at night: flames rise from a heat field that cools as it climbs, embers drift up and wink out, sparks pop now and then, and the firelight breathes across the logs and the ground. Move your pointer near it to fan the flames. For community pages, \"join us\" sections and a friendly 404.",
  tags: ["fire", "night", "warm", "community", "404", "embers", "cosy"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4.5,
  loopSeconds: 12,
  fps: 60,
  layers: ["Logs and ground", "Sky and smoke", "Fire and embers"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type CampfireProps = PieceProps & {
  /** How big the fire burns, 0 (embers only) to 1 (a roaring blaze). */
  intensity?: number;
  /** Embers that drift up and wink out, and sparks that pop now and then. */
  embers?: boolean;
  /** A faint, slow drift of smoke above the flames. */
  smoke?: boolean;
  /** Where your text sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { intensity: 0.7, embers: true, smoke: true };

type Live = CampfireProps & typeof defaults;

const TAU = Math.PI * 2, LOOP = 12, BASE = 0.8, EMBERS = 26, SPARK_SLOTS = 5;
/** Under the default look: logs and ground in Round dots, sky and smoke in Classic, the fire in Classic. */
const LAYER_STYLES: StyleSpec[] = ["dots", "classic", "classic"];
// Heat to colour: deep red, red, orange, yellow, pale core.
const HEAT = [[0, 96, 14, 8], [0.3, 196, 46, 14], [0.55, 244, 112, 28], [0.8, 255, 196, 84], [1, 255, 238, 196]] as const;
const SKY_HI = [5, 6, 14], SKY_LO = [22, 14, 20], BARK = [58, 36, 26], BARK_LIT = [214, 120, 58], EARTH = [40, 26, 20], EARTH_LIT = [150, 72, 30];

function heatColour(h: number, out: number[]) {
  let k = 1;
  while (k < HEAT.length - 1 && h > HEAT[k][0]) k++;
  const a = HEAT[k - 1], b = HEAT[k], f = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0])));
  out[0] = a[1] + (b[1] - a[1]) * f; out[1] = a[2] + (b[2] - a[2]) * f; out[2] = a[3] + (b[3] - a[3]) * f;
}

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

/** Distance from p to the segment a–b, and how far along it (0 to 1). */
function seg(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, k = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - ax - dx * k, py - ay - dy * k);
}

function createField() {
  let key = "", log = new Float32Array(0), star = new Float32Array(0), grain = new Float32Array(0), veil = new Float32Array(0);
  let fan = 0, lean = 0;
  const col = [0, 0, 0];

  return (c: FieldContext, o: Live) => {
    const { cols, rows, t, aspect, lum, r, g, b, alpha, layer, depth, pointer } = c;
    const wide = aspect * (cols / rows);
    const k = `${cols}x${rows}|${c.seed}|${JSON.stringify(o.safeArea ?? null)}`;
    if (k !== key) {
      key = k;
      // Static: the logs (how much each cell faces the fire), the stars and the ground's grain.
      log = new Float32Array(cols * rows); star = new Float32Array(cols * rows); grain = new Float32Array(cols * rows); veil = new Float32Array(cols * rows);
      const logs = [[-0.34, -0.008, 0.26, 0.04], [0.33, -0.013, -0.24, 0.04], [-0.16, 0.065, 0.13, 0.1]];
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
        const u = ((x + 0.5) / cols - 0.5) * wide, v = BASE - (y + 0.5) / rows;
        for (const [ax, ay, bx, by] of logs) {
          const d = seg(u, v, ax, ay, bx, by);
          // Lit on the side that faces the flame (up and in), dark underneath.
          if (d < 0.03) log[i] = Math.max(log[i], 0.25 + 0.75 * c.clamp(0.5 + (v - (ay + by) / 2) * 24 - Math.abs(u) * 2));
        }
        star[i] = y < rows * 0.6 && c.hash(x, y, c.seed + 5) < Math.min(0.01, 90 / (cols * rows)) ? 0.25 + 0.35 * c.hash(y, x, 6) : 0;
        grain[i] = 0.5 + 0.5 * c.fbm(((x + 0.5) / cols) * 14, ((y + 0.5) / rows) * 30, 3.3, 2);
      }
      veilOf(o.safeArea, cols, rows, veil);
    }

    const w = (TAU * t) / LOOP, tt = ((t % LOOP) + LOOP) % LOOP, s = tt / LOOP;
    // The pointer near the fire fans it and bends the flames away; with no pointer a slow breeze leans them.
    const px = (pointer.x / cols - 0.5) * wide, py = BASE - pointer.y / rows, near = pointer.inside ? Math.exp(-Math.hypot(px, py - 0.15) / 0.25) : 0;
    const ease = 1 - Math.exp(-4 * Math.min(0.05, c.dt || 0)), leanTo = pointer.inside ? -0.25 * near * Math.sign(px) : 0.12 * Math.sin(w) + 0.05 * Math.sin(w * 3);
    if (pointer.inside) { fan += (near - fan) * ease; lean += (leanTo - lean) * ease; } else { fan = 0; lean = leanTo; }
    const power = c.clamp(o.intensity + fan * 0.35, 0, 1.3), height = 0.15 + 0.45 * power, halfW = 0.095 + 0.1 * power;
    // Firelight breathes: a slow swell and a quicker flicker.
    const flicker = 0.85 + 0.1 * Math.sin(w * 4) + 0.05 * Math.sin(w * 11 + 1.3), reach = (0.2 + 0.2 * power) * flicker;

    // Heat at (u, v) at loop time T; the loop crossfades two copies so the end meets the start.
    const heatAt = (u: number, v: number, T: number) => {
      // Tongues: the flame's width is cut by noise that rises with the heat, and the cooling is uneven, so tips break off.
      const n1 = c.noise3(u * 15, (v - T * 1.1) * 6, T * 0.5), n2 = c.noise3(u * 30, (v - T * 1.7) * 13, T * 0.9);
      const us = u - lean * v * v * 3 + 0.05 * v * n1, wv = halfW * Math.pow(Math.max(0, 1 - v / height), 0.6) * (0.75 + 0.35 * n1) + 0.004;
      const body = Math.exp(-((us / wv) ** 2) * 1.5);
      return body * c.clamp(1.3 - (v / height) * (0.8 + 0.9 * (0.5 + 0.6 * n1 + 0.4 * n2)));
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const ny = (y + 0.5) / rows, v = BASE - ny;
      for (let x = 0; x < cols; x++, i++) {
        const nx = (x + 0.5) / cols, u = (nx - 0.5) * wide, dist = Math.hypot(u, (v - 0.06) * 1.4);
        const glow = Math.exp(-dist / reach);
        // The flame, inside a bounding box around the base.
        if (v > 0.012 && v < height * 1.05 && Math.abs(u) < halfW * 1.6 + height * 0.5) {
          const h = heatAt(u, v, tt) * (1 - s) + heatAt(u, v, tt - LOOP) * s;
          if (h > 0.08 && !(log[i] > 0 && v < 0.035)) {
            heatColour(h, col);
            lum[i] = c.clamp(0.25 + h * 0.85); r[i] = col[0]; g[i] = col[1]; b[i] = col[2]; layer[i] = 2; depth[i] = 0.2;
            continue;
          }
        }
        if (log[i] > 0) {
          // Logs: lit by the fire on their upper faces; the bed glows ember red close to the flame.
          const lit = log[i] * c.clamp(glow * 1.6), bed = c.clamp(1 - dist / 0.09) * (0.6 + 0.4 * Math.sin(w * 5 + x * 0.7));
          // Bark: grain along the log, so it reads as wood and not a blob.
          const bark = 0.75 + 0.25 * Math.sin(x * 1.9 + y * 0.6);
          lum[i] = c.clamp((0.3 + lit * 0.5) * bark + bed * 0.3);
          r[i] = BARK[0] + (BARK_LIT[0] - BARK[0]) * lit + bed * 120; g[i] = BARK[1] + (BARK_LIT[1] - BARK[1]) * lit; b[i] = BARK[2] + (BARK_LIT[2] - BARK[2]) * lit;
          layer[i] = 2; depth[i] = 0.25;
          continue;
        }
        if (v < -0.01) {
          // Ground: a pool of firelight on rough earth, fading into the dark.
          const pool = Math.exp(-Math.hypot(u, v * 3.2) / (reach * 1.15)), f = c.clamp(pool * 1.2);
          lum[i] = c.clamp((0.03 + grain[i] * 0.2) * (0.1 + 0.9 * f) + f * 0.45);
          r[i] = EARTH[0] + (EARTH_LIT[0] - EARTH[0]) * f; g[i] = EARTH[1] + (EARTH_LIT[1] - EARTH[1]) * f; b[i] = EARTH[2] + (EARTH_LIT[2] - EARTH[2]) * f;
          layer[i] = 0; depth[i] = 0.3 + 0.3 * (1 + v * 3);
          continue;
        }
        // Sky: dark, warmer low down, a haze of firelight around the flame, sparse stars.
        const k2 = c.clamp(ny / BASE), haze = c.clamp(glow * 0.7);
        let l = 0.01 + 0.03 * k2, cr = SKY_HI[0] + (SKY_LO[0] - SKY_HI[0]) * k2, cg = SKY_HI[1] + (SKY_LO[1] - SKY_HI[1]) * k2, cb = SKY_HI[2] + (SKY_LO[2] - SKY_HI[2]) * k2;
        cr += (200 - cr) * haze; cg += (80 - cg) * haze; cb += (30 - cb) * haze;
        if (o.smoke && v > height * 0.75 && Math.abs(u - lean * v) < 0.06 + v * 0.35) {
          // Smoke: faint grey that rises and spreads above the flames.
          const sm = (T: number) => c.noise3((u - lean * v) * 5, (v - T * 0.12) * 4, T * 0.1);
          const n = sm(tt) * (1 - s) + sm(tt - LOOP) * s, edge = Math.exp(-(((u - lean * v) / (0.05 + v * 0.22)) ** 2));
          const sd = c.clamp(c.smoothstep(0.1, 0.6, n) * edge * c.smoothstep(height * 0.75, height * 1.1, v) * (1 - c.smoothstep(0.55, 0.75, v)));
          // Scattered, not filled: a cell joins the smoke by chance, so it reads as wisps rather than a cloud.
          if (sd > 0.15 && c.hash(x, y, Math.floor(tt * 3)) < sd * 0.55) { l = Math.max(l, 0.08 + sd * 0.18); cr += (96 - cr) * sd; cg += (90 - cg) * sd; cb += (96 - cb) * sd; }
        }
        if (star[i] > l) { l = star[i] * (0.8 + 0.2 * Math.sin(w * 2 + x * 1.7)); cr = 214; cg = 218; cb = 240; }
        lum[i] = c.clamp(l); r[i] = cr; g[i] = cg; b[i] = cb; layer[i] = 1; depth[i] = 0.9;
      }
    }

    if (o.embers && power > 0.05) {
      const put = (u: number, v: number, l: number) => {
        const x = Math.round((u / wide + 0.5) * cols - 0.5), y = Math.round((BASE - v) * rows - 0.5);
        if (x < 0 || y < 0 || x >= cols || y >= rows || l < 0.1) return;
        const i = y * cols + x;
        if (l < lum[i] && layer[i] === 2) return;
        heatColour(0.45 + l * 0.5, col);
        lum[i] = c.clamp(l); r[i] = col[0]; g[i] = col[1]; b[i] = col[2]; layer[i] = 2; depth[i] = 0.2;
      };
      // Embers: each rises on its own period (a whole number per loop), sways, and winks out partway up.
      for (let e = 0; e < EMBERS; e++) {
        const per = LOOP / (2 + Math.floor(c.hash(e, 1, c.seed) * 3)), a = (t / per + c.hash(e, 2, c.seed)) % 1, out2 = 0.45 + 0.5 * c.hash(e, 3, c.seed);
        if (a > out2) continue;
        const climb = a * (height + 0.2 + 0.25 * c.hash(e, 4, c.seed)), u = (c.hash(e, 5, c.seed) - 0.5) * halfW * 1.6 + lean * climb * 1.5 + 0.03 * Math.sin(a * 9 + e);
        put(u, climb, (1 - a / out2) * (0.55 + 0.4 * c.hash(e, 6, c.seed)));
      }
      // Sparks: a few pops a loop at seeded times, each a burst of bright specks on short arcs.
      for (let k2 = 0; k2 < SPARK_SLOTS; k2++) {
        const at = c.hash(k2, 7, c.seed) * LOOP, d = ((tt - at + LOOP) % LOOP);
        if (d > 0.7) continue;
        for (let q = 0; q < 6; q++) {
          const ang = 0.5 + 2.1 * c.hash(k2, q, 8 + c.seed), sp = 0.35 + 0.35 * c.hash(q, k2, 9);
          put(Math.cos(ang) * sp * d * 0.6, 0.05 + Math.sin(ang) * sp * d - 0.5 * d * d, 1 - d / 0.7);
        }
      }
    }

    if (o.safeArea) for (let i = 0; i < cols * rows; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function Campfire(props: CampfireProps) {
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
      <AsciiStage {...stage} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A campfire burning under a starry night sky, embers drifting up"} />
    </div>
  );
}
