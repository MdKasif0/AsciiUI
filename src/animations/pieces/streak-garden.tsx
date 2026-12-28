"use client";
// AsciiUI · Streak garden · https://asciiui.site/animations/streak-garden
// MIT licence. Free for personal and commercial use. No credit needed.

import { useMemo, useRef, useState, useEffect, type RefObject } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "streak-garden",
  name: "Streak garden",
  job: "Interaction and states",
  use: "A week of habits, grown on a window sill",
  description: "Seven pots on a sunny sill, one for each day. A day that was done is in flower, today's is in bud, and one press tips the watering can and opens it. A missed day isn't a broken chain: it is bare soil with something already coming up. For lessons, workouts, writing, medicine, anything people come back to daily.",
  tags: ["streak", "habit", "daily", "week", "progress", "tracker", "flowers", "garden", "reward", "goal"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3.35,
  loopSeconds: null,
  fps: 60,
  layers: ["Garden", "Water and light"],
} as const;

export type StreakGardenProps = PieceProps & {
  /** The days before today, oldest first: 1 for done, 0 for missed. Up to six. */
  days?: string;
  /** Whether today's is done. */
  today?: boolean;
  /** The seven names under the pots, divided by spaces. */
  names?: string;
  /** The streak, when it is longer than the week shown. Left out, it is counted from `days`. */
  streak?: number;
  /** The line for a streak, for one day, and for none. {n} is the number. */
  count?: string;
  one?: string;
  none?: string;
  /** The button, and what is said once today's is done. An empty button hides it. */
  action?: string;
  done?: string;
  /** Called when today's is watered. Save it here. */
  onWater?: () => void;
  /** The pots, the watering can and the sky. */
  pot?: string;
  can?: string;
  sky?: string;
  /** Waters today's by itself, over and over, until somebody does. */
  demo?: boolean;
  ariaLabel?: string;
};

export const defaults = { days: "10111", today: false, names: "Mon Tue Wed Thu Fri Sat Sun", count: "{n} days in a row", one: "1 day in a row", none: "Today is a good day to start", action: "Water today's", done: "Watered. See you tomorrow.", pot: "#D9744A", can: "#F2B632", sky: "#6FB3D9", demo: false };

type Live = StreakGardenProps & typeof defaults;

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
const TAU = Math.PI * 2;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** As many cells as divide the stage evenly, so the picture reaches both edges at any width: about 5px each, smaller on a phone. */
function useCells(box: RefObject<HTMLElement | null>) {
  const [cols, setCols] = useState(0);
  useEffect(() => {
    const look = new ResizeObserver(() => {
      const css = box.current?.clientWidth ?? 0, w = Math.round(css * Math.min(2, devicePixelRatio || 1)); if (!w) return;
      const small = Math.max(1, Math.floor(w / Math.min(240, Math.max(120, css / 5))));
      setCols(Math.floor(w / (w % small <= w % (small + 1) ? small : small + 1)));
    });
    if (box.current) look.observe(box.current);
    return () => look.disconnect();
  }, [box]);
  return cols || ("auto" as const);
}
/** On a light page: things keep their real colours, with ink wherever they aren't white. The backdrop (depth 1) is only as strong as its light. */
function onPaper(c: FieldContext) {
  c.trueColour = true;
  const { lum, r, g, b, alpha, depth } = c;
  for (let i = 0; i < lum.length; i++) {
    const l = Math.min(1, lum[i]), back = depth[i] === 1, k = back ? 0.62 : 0.34 + 0.5 * Math.min(1, l * 1.7);
    if (back) { alpha[i] *= Math.min(1, l * 1.6); lum[i] = Math.min(1, l * 1.2); } else lum[i] = 1 - (l * Math.min(r[i], g[i], b[i]) * 0.95) / 255;
    r[i] *= k; g[i] *= k; b[i] *= k;
  }
}
/** Dots too dark to see are left out, thinning away rather than stopping at an edge: every dot costs the same to paint. */
function trim(c: FieldContext) {
  const { lum, r, g, b } = c;
  for (let i = 0; i < lum.length; i++) { const seen = lum[i] * Math.max(r[i], g[i], b[i]); if (seen < 20 && seen < 5 + 15 * c.hash(i, 5)) lum[i] = 0; }
}

/* ── What grows ──────────────────────────────────────────────────────────── */

type Head = "sun" | "tulip" | "spike" | "daisy" | "poppy" | "ball" | "cactus";
/** One plant for each pot: its stems (lean, height, size of the head), the flower's colour and its middle. In stage heights. */
const PLANTS: { head: Head; stems: number[][]; C: number[]; M: number[]; leaf: number }[] = [
  { head: "sun", stems: [[0.012, 0.335, 0.078]], C: [255, 200, 46], M: [98, 56, 34], leaf: 0.12 },
  { head: "tulip", stems: [[-0.05, 0.235, 0.036], [0.05, 0.215, 0.034], [0.004, 0.305, 0.04]], C: [240, 82, 104], M: [255, 168, 160], leaf: 0.17 },
  { head: "spike", stems: [[-0.066, 0.225, 0.017], [0.064, 0.215, 0.017], [-0.034, 0.285, 0.018], [0.036, 0.275, 0.018], [0, 0.325, 0.019]], C: [162, 120, 236], M: [212, 186, 255], leaf: 0.1 },
  { head: "daisy", stems: [[-0.056, 0.2, 0.038], [0.058, 0.225, 0.037], [0.022, 0.15, 0.03], [-0.004, 0.3, 0.043]], C: [255, 253, 246], M: [255, 196, 52], leaf: 0.11 },
  { head: "cactus", stems: [[0, 0.2, 0.052]], C: [255, 118, 168], M: [255, 224, 120], leaf: 0 },
  { head: "poppy", stems: [[-0.054, 0.21, 0.042], [0.056, 0.19, 0.038], [0.006, 0.31, 0.049]], C: [255, 104, 54], M: [56, 34, 44], leaf: 0.12 },
  { head: "ball", stems: [[-0.042, 0.2, 0.048], [0.03, 0.31, 0.06]], C: [104, 140, 246], M: [198, 212, 255], leaf: 0.14 },
];
const LEAF = [92, 178, 92], SOIL = [92, 58, 44];

/** The demo: a bud, the press, a bloom, and back to the bud. */
const PRESS = 1.5, WATER = 3, LOOP = 10;

function createField() {
  let at = "", asked = false, pressed = -99, buzz = 0, flow = -1;
  return (c: FieldContext, o: Live, days: number[], pick: { done: boolean; alone: boolean }, tell: (done: boolean) => void, place: (x: number[], y: number[], gap: number, tall: boolean) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c, wide = aspect * (cols / rows), tall = wide < 1.2, one = 1 / rows, gap = Math.min(tall ? 0.19 : 0.232, (wide * 0.95) / (tall ? 4 : 7)), z = gap / 0.232, now = days.length;
    const shelf = tall ? [0.365, 0.755] : [0.735], spots = Array.from({ length: 7 }, (_, k) => (tall ? { x: (k < 4 ? k - 1.5 : k - 5) * gap, y: shelf[k < 4 ? 0 : 1] } : { x: (k - 3) * gap, y: shelf[0] })), lip = tall ? 0.05 : 0.09;
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    const each = (u0: number, u1: number, v0: number, v1: number, draw: (i: number, u: number, v: number) => void) => {
      const x0 = Math.max(0, Math.floor((u0 / wide + 0.5) * cols)), x1 = Math.min(cols - 1, Math.ceil((u1 / wide + 0.5) * cols)), y0 = Math.max(0, Math.floor(v0 * rows)), y1 = Math.min(rows - 1, Math.ceil(v1 * rows));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) draw(y * cols + x, ((x + 0.5) / cols - 0.5) * wide, (y + 0.5) / rows);
    };
    const key = wide.toFixed(3); if (key !== at) { at = key; place(spots.map((q) => q.x / wide + 0.5), spots.map((q) => q.y + (tall ? 0.022 : 0.03)), gap / wide, tall); }

    // Seconds since the can was asked for, and how open today's flower is.
    const q = t % LOOP; if (!pick.alone && pick.done !== asked) { asked = pick.done; pressed = pick.done && c.dt ? t - Math.max(0, flow) : -99; } const w = pick.alone ? (q < LOOP - 0.7 ? q - PRESS : -1) : pick.done ? (c.dt ? t - pressed : 99) : -1; flow = pick.alone ? w : -1;
    const f = c.clamp((w - 1) / 1.5), pop = f <= 0 ? 0 : f >= 1 ? 1 : 1 + 2.4 * (f - 1) ** 3 + 1.4 * (f - 1) ** 2, wilt = pick.alone && q >= LOOP - 0.7 ? 1 - (q - LOOP + 0.7) / 0.7 : 0, bloom = Math.max(pop, wilt); if (pick.alone && (w > 2.4) !== asked) { asked = w > 2.4; tell(asked); }
    const wind = 0.014 * Math.sin(t * 0.9) + 0.006 * Math.sin(t * 2.3), Q = rgb(o.sky), T = rgb(o.pot), K = rgb(o.can), WOOD = [222, 170, 116];

    // The view: a warm sky, two far hills, the window's bars, and light slanting in.
    const pane = tall ? gap * 2 : gap * 3, sunX = tall ? gap : gap * 2.5, warm = c.paper ? 1.5 : 1;
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows, line = tall ? shelf[1] : shelf[0]; if (v > line + lip) { put(i, 0.03, WOOD, 0.4, 1); continue; }
      const near = v / line, far = Math.hypot(u + sunX, v - 0.13), sun = far < 0.062 ? 1 : c.paper ? 0 : 0.62 * Math.exp(-((far / 0.3) ** 2)), hill1 = v > line - 0.2 - 0.05 * Math.sin(u * 3.1 + 1) - 0.02 * Math.sin(u * 8), hill2 = v > line - 0.1 - 0.05 * Math.sin(u * 2.3 + 4.2);
      const S = hill2 ? [84, 148, 92] : hill1 ? [112, 176, 158] : [c.mix(Q[0], 255, 0.7 * near ** 2), c.mix(Q[1], 214, 0.6 * near ** 2), c.mix(Q[2], 170, 0.5 * near ** 2)], ray = c.smoothstep(0.35, 0.9, Math.sin((u * 0.62 + v) * 8.5 + 0.5 * Math.sin(t * 0.22))) * (1 - v) * (c.paper ? 0.02 : 0.09), bar = Math.abs(((((u / pane + 0.5) % 1) + 1) % 1) - 0.5) * pane > pane / 2 - 0.0085 || Math.abs(v - 0.045) < 0.0075;
      put(i, bar ? 0.2 : (c.paper ? 0.28 : hill2 ? 0.44 : hill1 ? 0.44 : 0.48 + 0.1 * near) + 0.5 * sun + ray + 0.02 * (c.hash(x, y) - 0.5), bar ? [120, 96, 84] : [c.mix(S[0], 255, sun * 0.8), c.mix(S[1], 226, sun * 0.8), c.mix(S[2], 150, sun * 0.8)], bar ? 1 : warm, 1);
      if (c.paper && sun === 1 && !bar) put(i, 0.95, [255, 198, 74], 1, 0.98);
    }
    // The sills. Their fronts carry the names of the days.
    for (const s of shelf) each(-wide, wide, s - 0.012, s + lip, (i, u, v) => { const y = v - s, top = y < Math.max(0.012, one * 1.5); if (y < -0.012) return; const grain = 0.5 + 0.5 * Math.sin(v * 260 + 4 * c.noise2(u * 3, v * 7) + s * 40); put(i, top ? 0.9 : 0.3 + 0.07 * grain - 1.1 * Math.max(0, y - 0.03), WOOD, top ? 1.05 : 0.82, 0.5); if (c.paper && !top) c.alpha[i] = 0.34; });

    /* Pieces of plant: a leaf along an angle, a stem that bends, and the heads. */
    const leaf = (x: number, y: number, a: number, long: number, half: number, k = 1) => each(x - long, x + long, y - long, y + long * 0.5, (i, u, v) => { const X = u - x, Y = y - v, s = (X * Math.sin(a) + Y * Math.cos(a)) / long, e = X * Math.cos(a) - Y * Math.sin(a) + s * s * long * 0.35 * Math.sign(a), m = half * Math.sin(Math.PI * c.clamp(s) ** 0.75); if (s > 0 && s < 1 && Math.abs(e) < Math.max(m, one * 0.5)) put(i, (0.72 + 0.2 * s - (e * Math.sign(a) > 0 ? 0.24 : 0)) * k, LEAF, 1, 0.4); });
    const stem = (x: number, y: number, lean: number, high: number, blow: number) => { const X = (p: number) => x + lean * p ** 0.8 + blow * p * p; for (let v = 0; v <= high; v += one * 0.8) each(X(v / high) - one, X(v / high) + one, y - v - one, y - v + one, (i, u, vv) => { if (Math.abs(u - X(v / high)) < Math.max(0.0045 * z, one * 0.62) && Math.abs(vv - y + v) < one * 0.6) put(i, 0.66, LEAF, 0.86, 0.42); }); return [X(1), y - high]; };
    const head = (kind: Head, x: number, y: number, size: number, open: number, C: number[], M: number[], spin: number) => {
      if (open < 0.12) { const s = Math.max(size * 0.46, one * 1.6); each(x - s, x + s, y - s * 1.6, y + s, (i, u, v) => { const X = (u - x) / s, Y = (v - y) / s, d = Math.hypot(X * 1.15, Y < 0 ? Y * 0.68 : Y); if (d < 1) put(i, 0.9 - 0.3 * X - 0.1 * d, Y < -0.55 ? C : LEAF, Y < -0.55 ? 1 : 0.9, 0.3); }); return; }
      const R = Math.max(size * open, one * 1.5); each(x - R * 1.3, x + R * 1.3, y - R * (kind === "spike" ? 6 : 1.5), y + R * 1.3, (i, u, v) => {
        const X = (u - x) / R, Y = (v - y) / R, d = Math.hypot(X, Y), a = Math.atan2(Y, X) + spin, lit = 0.9 - 0.16 * (X + Y);
        if (kind === "sun") { const p = 0.8 + 0.2 * Math.cos(a * 15), back = 0.86 + 0.16 * Math.cos(a * 15 + Math.PI); if (d < 0.46) put(i, 0.42 + 0.3 * (c.hash(Math.round(X * 9), Math.round(Y * 9)) > 0.6 ? 1 : 0) + (d > 0.36 ? 0.16 : 0), M, 1.1, 0.3); else if (d < p) put(i, lit + 0.1 - 0.25 * (p - d < 0.1 ? 1 : 0), C, 1, 0.3); else if (d < back) put(i, 0.66, C, 0.86, 0.3); }
        else if (kind === "daisy") { const p = 0.72 + 0.28 * Math.abs(Math.cos(a * 4.5)); if (d < 0.32) put(i, lit, M, 1, 0.3); else if (d < p) put(i, lit + 0.08 - (Math.abs(Math.cos(a * 4.5)) < 0.3 ? 0.3 : 0), C, 1, 0.3); }
        else if (kind === "poppy") { const fold = Math.abs(Math.cos(a * 2)) ** 10; if (d < 0.2) put(i, 0.4, M, 1, 0.3); else if (d < 0.42 && Math.cos(a * 10) > 0.2) put(i, 0.45, M, 1, 0.3); else if (d < 1 - 0.16 * fold) put(i, lit - 0.26 * fold * d + 0.12 * d, d > 0.8 ? C.map((e) => c.mix(e, 255, 0.22)) : C, 1, 0.3); }
        else if (kind === "ball") { const cell = c.hash(Math.round(X * 3.2 + Math.round(Y * 3.4) * 0.5), Math.round(Y * 3.4)); if (d < 0.97 + 0.06 * Math.cos(a * 9)) put(i, lit - 0.1 + 0.28 * (cell - 0.5) - 0.2 * d * d, cell > 0.72 ? M : C, 1, 0.3); }
        else if (kind === "tulip") { const top = -0.95 - 0.35 * Math.abs(Math.cos(X * 2.9)), side = 0.86 - 0.3 * Math.max(0, Y) ** 2 + 0.06 * Y; if (Y > top && Y < 0.95 && Math.abs(X) < side * Math.sqrt(Math.max(0, 1 - Math.max(0, Y) ** 3))) put(i, lit - (Math.abs(Math.abs(X) - 0.34 - 0.1 * Y) < 0.09 ? 0.2 : 0), Math.abs(X) < 0.3 ? C.map((e, j) => c.mix(e, M[j], 0.35)) : C, 1, 0.3); }
        else if (kind === "spike") { const s = -Y / 5.6, wavy = (0.95 - 0.6 * s) * (0.78 + 0.22 * Math.sin(Y * 3.6)); if (s > -0.12 && s < 1 && Math.abs(X) < wavy) put(i, lit - 0.2 * (Math.sin(Y * 3.6) < -0.4 ? 1 : 0) + 0.1, c.hash(i, 3) > 0.8 ? M : C, 1, 0.3); }
      });
    };
    const tops: number[][] = [];
    spots.forEach((s, k) => {
      const past = k < now, today = k === now, full = past ? (days[k] ? 1 : 0) : today ? bloom : 0, P = PLANTS[k], rim = s.y - 0.176 * z, live = past || today, G = past && !days[k] ? 0 : live ? 0.62 + 0.38 * full : 0, blow = (wind + 0.004 * Math.sin(t * 1.7 + k * 1.9)) * z, glow = today && !full ? 0.5 + 0.5 * Math.sin(t * 2.4) : 0;
      if (G > 0) {
        if (P.leaf) for (const [side, a, l] of [[-1, 0.62, 1], [1, 0.55, 0.92], [-1, 1.05, 0.7], [1, 1, 0.74]]) leaf(s.x + side * 0.012 * z, rim, side * a + blow * 3, P.leaf * l * G * z, 0.017 * z);
        if (P.head === "sun") for (const [side, up] of [[-1, 0.13], [1, 0.17]]) leaf(s.x + 0.006 * z, rim - up * G * z, side * 1.02, 0.085 * G * z, 0.02 * z);
        for (const [j, [lean, high, size]] of P.stems.entries()) {
          if (P.head !== "cactus") { const [x, y] = stem(s.x, rim, lean * z, (P.head === "spike" ? high * 0.68 : high) * G * z, blow); head(P.head, x, y, size * z, full, P.C, P.M, k + j); if (full > 0.6 && j === P.stems.length - 1) tops.push([x, y - (P.head === "spike" ? 0.08 : size * 0.7) * z]); continue; }
          const H = high * G * z, W = size * z, cyl = (x0: number, base: number, up: number, half: number) => each(x0 - half * 1.2, x0 + half * 1.2, base - up, base, (i, u, v) => { const X = (u - x0) / half, top = Math.max(0, (base - up + half - v) / half); if (Math.hypot(X, top) > 1) return; const rib = Math.cos(Math.asin(c.clamp(X, -1, 1)) * 7); put(i, 0.66 - 0.26 * X + 0.14 * rib - (rib > 0.7 && Math.floor(v / (0.022 * z)) % 2 && c.hash(Math.round(X * 4), 2) > 0.2 ? -0.24 : 0), [96, 176, 116], 1, 0.38); });
          cyl(s.x, rim + 0.02 * z, H + 0.02 * z, W); cyl(s.x - W * 1.55, rim - H * 0.42, H * 0.38, W * 0.42); cyl(s.x + W * 1.5, rim - H * 0.24, H * 0.42, W * 0.4);
          for (const [side, y0] of [[-1, 0.42], [1, 0.24]]) each(s.x + (side < 0 ? -W * 1.6 : 0), s.x + (side < 0 ? 0 : W * 1.6), rim - H * y0 - 0.012 * z, rim - H * y0 + 0.018 * z, (i, u, v) => { if (Math.abs(u - s.x) > W * 0.8 && Math.abs(v - rim + H * y0) < 0.014 * z) put(i, 0.56, [96, 176, 116], 1, 0.39); });
          head("daisy", s.x + 0.004 * z, rim - H - 0.014 * z, 0.036 * z, full, P.C, P.M, 0.3); if (full > 0.6) tops.push([s.x, rim - H - 0.04 * z]);
        }
      } else if (past) { const y = rim + 0.006 * z; stem(s.x, y, 0.004 * z, 0.045 * z, blow * 0.3); leaf(s.x, y - 0.034 * z, -0.95, 0.042 * z, 0.013 * z); leaf(s.x, y - 0.034 * z, 0.85, 0.046 * z, 0.013 * z); } // Missed: already coming back.

      // The pot: a rim, a body that narrows, soil at the top. Days to come wait in the shade.
      const dim = live ? 1 : 0.52, X = (u: number) => (u - s.x) / z; each(s.x - 0.09 * z, s.x + 0.09 * z, rim - 0.012 * z, s.y, (i, u, v) => {
        const x = X(u), y = (v - rim) / z, half = y < 0.045 ? 0.077 : 0.066 - 0.16 * (y - 0.045); if (Math.abs(x) > half) return; const e = x / half, shine = 0.3 * Math.exp(-(((e + 0.48) / 0.17) ** 2)), soil = y < 0; if (soil && Math.hypot(x / 0.068, y / 0.012) > 1) return;
        put(i, (soil ? 0.42 : 0.72 - 0.34 * e * Math.abs(e) - 0.12 * (e > 0 ? e : 0) + shine + (y < 0.009 ? 0.14 : 0) - (y > 0.045 && y < 0.062 ? 0.26 : 0) - 0.7 * Math.max(0, y - 0.12)) * dim + (y > -0.012 && !soil ? 0.2 * glow : 0), soil ? SOIL : T, 1, 0.25);
      });
      each(s.x - 0.1 * z, s.x + 0.13 * z, s.y, s.y + 0.02, (i, u, v) => { if (v - s.y < 0.018 && u > s.x - 0.05 * z && u < s.x + (0.09 + (v - s.y) * 2) * z) lum[i] *= 0.55; });
    });

    // The watering can: in, tipped, and away. It stands on whichever side has room.
    if (w >= 0 && w < WATER) {
      const s = spots[Math.min(6, now)], side = s.x > gap * 1.2 ? -1 : 1, come = c.smoothstep(0, 0.6, w) * (1 - c.smoothstep(WATER - 0.6, WATER, w)), a = -0.62 * c.smoothstep(0.45, 0.8, w) * (1 - c.smoothstep(2.1, 2.45, w)), hy = Math.max(0.12 * z, s.y - 0.625 * z), hx = s.x + side * (0.172 * z + (1 - come) * 0.55), y0 = hy - (1 - come) * 0.2, ca = Math.cos(a), sa = Math.sin(a);
      each(hx - 0.26 * z, hx + 0.26 * z, y0 - 0.22 * z, y0 + 0.22 * z, (i, u, v) => {
        const X = ((u - hx) * side) / z, Y = (v - y0) / z, x = X * ca + Y * sa, y = Y * ca - X * sa, half = 0.062 + 0.012 * c.clamp((y + 0.05) / 0.1), arm = Math.abs(Math.hypot((x - 0.052) / 0.92, (y + 0.016) / 1.02) - 0.062), f2 = (x + 0.055) / -0.115, mid = 0.03 - 0.085 * f2;
        if (Math.abs(x) < half && Math.abs(y) < 0.054) { const e = x / half; put(i, 0.8 - 0.3 * e + 0.35 * Math.exp(-(((e + 0.5) / 0.15) ** 2)) - (Math.abs(y - 0.034) < 0.006 || Math.abs(y + 0.04) < 0.005 ? 0.24 : 0), K, 1, 0.1); } else if (f2 > 0 && f2 < 1 && Math.abs(y - mid) < 0.017 - 0.006 * f2) put(i, 0.78 - 8 * (y - mid), K, 0.95, 0.12);
        else if (x < -0.158 && x > -0.182 && Math.abs(y + 0.058) < 0.012 + (-0.158 - x) * 0.9) put(i, x < -0.174 ? 0.6 : 0.95, K, 1, 0.1); else if (x > 0.02 && arm < 0.0085) put(i, 0.74, K, 0.9, 0.12);
      });
      if (w > 0.75 && w < 2.5) { const nx = hx + side * (-0.178 * ca + 0.058 * sa) * z, ny = y0 + (-0.178 * sa - 0.058 * ca) * z; for (let k = 0; k < 26; k++) { const life = 0.5, born = 0.75 + c.hash(k, 1) * life, age = (w - born) % life; if (w < born || w - age > 2.1) continue; const x = nx - side * (0.02 + 0.13 * c.hash(k, 2)) * age * z + side * (c.hash(k, 3) - 0.5) * 0.03 * z, y = ny + (0.28 * age + 1.5 * age * age) * z; if (y < s.y - 0.17 * z) each(x - one, x + one, y - 0.018 * z, y + 0.018 * z, (i, u, v) => { if (Math.abs(u - x) < one * 0.62 && Math.abs(v - y) < 0.013 * z) put(i, 0.95, [170, 224, 255], 1, 0.05, 1); }); } }
    }
    // Petals burst from the new flower.
    if (w > 1.5 && w < 3.4 && now < 7) { const s = spots[now], P = PLANTS[now], y1 = s.y - (0.176 + P.stems[P.stems.length - 1][1]) * z; for (let k = 0; k < 16; k++) { const age = w - 1.5 - c.hash(k, 5) * 0.2; if (age < 0 || age > 1.6) continue; const a = c.hash(k, 6) * TAU, v = 0.14 + 0.18 * c.hash(k, 7), x = s.x + Math.cos(a) * v * (1 - Math.exp(-age * 3)) * z, y = y1 + (Math.sin(a) * v * (1 - Math.exp(-age * 3)) + 0.09 * age * age) * z, e = Math.max(one * 0.7, 0.008 * z); each(x - e, x + e, y - e, y + e, (i, u, vv) => { if (Math.hypot(u - x, vv - y) < e) put(i, 1 - age / 1.7, k % 3 ? P.C : P.M, 1, 0.05, 1); }); } }
    // A bee, going from flower to flower.
    if (tops.length) { buzz = Math.floor(t / 3.4); const pickOf = (k: number) => tops[Math.floor(c.hash(k, 9) * tops.length) % tops.length], A = pickOf(buzz), B = pickOf(buzz + 1), m = c.smoothstep(0.45, 1, (t / 3.4) % 1), x = c.mix(A[0], B[0], m) + 0.016 * z * Math.sin(t * 3.1), y = c.mix(A[1], B[1], m) - (0.03 + 0.09 * Math.sin(m * Math.PI) + 0.01 * Math.sin(t * 5.3)) * z, way = B[0] >= A[0] ? 1 : -1, s = Math.max(0.0165 * z, one * 1.9);
      each(x - s * 2, x + s * 2, y - s * 2, y + s * 1.2, (i, u, v) => { const X = ((u - x) / s) * way, Y = (v - y) / s; if (Math.hypot(X / 1.25, Y / 0.78) < 1) put(i, X > 0.72 ? 0.2 : Math.floor((X + 3) / 0.52) % 2 ? 0.16 : 1, X > 0.72 || Math.floor((X + 3) / 0.52) % 2 ? [70, 48, 40] : [255, 206, 60], 1, 0.05, 1); else if (Math.hypot((X + 0.1) / 0.62, (Y + 1.15 + 0.12 * Math.sin(t * 60)) / 0.62) < 1) put(i, 0.85, [236, 246, 255], 1, 0.06, 1); }); }
    if (c.paper) onPaper(c); else trim(c);
  };
}

const HIDE = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" } as const;

export default function StreakGarden(props: StreakGardenProps) {
  const p = { ...defaults, ...props } as Live, root = useRef<HTMLDivElement>(null), [draw] = useState(createField), days = useMemo(() => [...p.days.replace(/[^01]/g, "")].slice(-6).map(Number), [p.days]), now = days.length, names = p.names.trim().split(/\s+/).slice(0, 7);
  const [own, setOwn] = useState(false), [shown, setShown] = useState(false), alone = (!!p.paused && p.seek !== undefined) || (!!p.demo && !own), done = alone ? shown : own || p.today, before = days.lastIndexOf(0), n = (p.streak ?? now - 1 - before) + (done && (p.streak === undefined || !p.today) ? 1 : 0);
  const field = (c: FieldContext) => draw(c, p, days, { done: own || p.today, alone }, setShown, (x, y, gap, tall) => {
    root.current?.querySelectorAll<HTMLElement>("li").forEach((el, k) => Object.assign(el.style, { visibility: "visible", left: `${x[k] * 100}%`, top: `${y[k] * 100}%`, width: `${gap * 100}%` })); const box = root.current?.querySelector<HTMLElement>("[data-words]"); if (box) Object.assign(box.style, tall ? { flexDirection: "column", bottom: "4%", justifyContent: "center" } : { flexDirection: "row", bottom: "max(3px, 3.6cqh - 4px)", justifyContent: "flex-start" });
  });
  const stage = pieceStage(p, meta.defaultPreset), cells = useCells(root);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const pale = p.transparent;
  return (
    <div ref={root} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} cols={p.cols === undefined || p.cols === "auto" ? cells : p.cols} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", lineHeight: 1.15, color: pale ? "#2A1D14" : "#FFF6E8", textShadow: pale ? "0 0 4px #fff, 0 0 2px #fff" : "0 0 6px rgb(30 14 4 / .95), 0 0 2px rgb(30 14 4 / .95)" }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>{names.map((w, k) => <li key={k} style={{ visibility: "hidden", position: "absolute", translate: "-50% 0", textAlign: "center", fontSize: "clamp(10.5px, min(max(1.55cqw, 2cqh), 4cqh), 18px)", fontWeight: k === now ? 700 : 500, opacity: k > now ? 0.72 : 1 }}>{w}<span style={HIDE}>{k < now ? (days[k] ? ": done" : ": missed") : k === now ? (done ? ": today, done" : ": today, not done yet") : ": to come"}</span></li>)}</ul>
        <div data-words style={{ position: "absolute", left: "4%", right: "4%", bottom: "3.6%", display: "flex", alignItems: "center", gap: "clamp(8px, 1.8cqw, 24px)", minHeight: "clamp(28px, 11cqh, 60px)" }}>
          <p role="status" style={{ margin: 0, fontSize: "clamp(15px, min(max(3.2cqw, 3.6cqh), 7cqh), 38px)", fontWeight: 600, letterSpacing: "-0.02em" }}>{n < 1 ? p.none : n === 1 ? p.one : p.count.replace("{n}", String(n))}</p>
          {done ? <p style={{ margin: 0, fontSize: "clamp(11px, min(max(1.6cqw, 2cqh), 4cqh), 18px)", opacity: 0.88 }}>{p.done}</p> : p.action && <button type="button" onClick={() => { setOwn(true); p.onWater?.(); }} style={{ pointerEvents: "auto", padding: "0.5em 1.15em", minHeight: 28, border: 0, borderRadius: 8, background: p.can, color: "#22150A", font: "inherit", fontSize: "clamp(11px, min(max(1.6cqw, 2cqh), 4cqh), 17px)", fontWeight: 600, textShadow: "none", cursor: "pointer", whiteSpace: "nowrap" }}>{p.action}</button>}
        </div>
      </div>
    </div>
  );
}
