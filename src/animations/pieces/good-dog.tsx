"use client";
// AsciiUI · Good dog · https://asciiui.site/animations/good-dog
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useMemo, useRef, useState, type RefObject } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "good-dog",
  name: "Good dog",
  job: "Interaction and states",
  use: "A rating that somebody clearly cares about",
  description: "Ask how it went, and a dog looking over the wall takes the answer to heart. Point at a paw print and its ears, brows, eyes and mouth move with the score: a long face for awful, a tilted head for okay, tongue out and tail going for great. Three to five real radio buttons, so the keyboard and screen readers work as they should. For the end of an order, a support chat or a stay.",
  tags: ["rating", "feedback", "survey", "review", "stars", "form", "satisfaction", "character", "mascot", "dog"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 8.2,
  loopSeconds: null,
  fps: 60,
  layers: ["Dog and wall", "Hearts and light"],
} as const;

export type GoodDogProps = PieceProps & {
  /** The question. */
  title?: string;
  /** The answers, worst first, divided by "|": three to five of them. */
  options?: string;
  /** What it says after an answer in the upper half, and after one in the lower half. */
  thanks?: string;
  thanksLow?: string;
  /** The answer already given, 1 for the first. Set it with `onRate` to hold the state yourself. */
  value?: number;
  /** Called with the answer: its number, from 1, and its name. */
  onRate?: (value: number, name: string) => void;
  /** The dog's coat, its ears and patch, its collar; the wall, and the paw prints. */
  fur?: string;
  patch?: string;
  collar?: string;
  wall?: string;
  paw?: string;
  /** Goes through every answer by itself, until somebody gives one. */
  demo?: boolean;
  ariaLabel?: string;
};

export const defaults = { title: "How did we do?", options: "Awful | Poor | Okay | Good | Great", thanks: "Thank you. That made our day.", thanksLow: "Thank you. We'll put that right.", fur: "#E0924E", patch: "#8C4A2B", collar: "#E5484D", wall: "#2C6E73", paw: "#FFCB4D", demo: false };

type Live = GoodDogProps & typeof defaults;

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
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
/** The demo: a look around, then each answer in turn, ending on a good one. */
const EACH = 1.45, LOOP = EACH * 9;
const demoAt = (t: number, n: number) => { const k = Math.floor((t % LOOP) / EACH) - 1; return k < 0 ? -1 : Math.min(n - 1, k); };
const CREAM = [255, 241, 218], INK = [58, 30, 24], PINK = [255, 122, 128];

function createField() {
  let mood = 0.55, speed = 0, ear = 0.5, flap = 0, sure = 0, told = -2, at = "", gave = -9, last = -1;
  return (c: FieldContext, o: Live, n: number, pick: { over: number; set: number; alone: boolean }, tell: (k: number) => void, place: (x: number[], gap: number, paws: number, words: number, wide: number, under: number) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, alpha, layer, depth, pointer } = c, dt = Math.min(0.04, c.dt || 0), wide = aspect * (cols / rows), tall = wide < 1.2, one = 1 / rows;
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    /** Light falling on what is already there: brighter, and tinted by the lamp's colour. */
    const light = (i: number, l: number, C: readonly number[], tint = 0.6) => { if (l <= 0.004) return; const k = Math.min(1, l * tint * 1.6); lum[i] = Math.min(1, lum[i] + l); r[i] += (C[0] - r[i]) * k; g[i] += (C[1] - g[i]) * k; b[i] += (C[2] - b[i]) * k; };
    const each = (u0: number, u1: number, v0: number, v1: number, draw: (i: number, u: number, v: number) => void) => {
      const x0 = Math.max(0, Math.floor((u0 / wide + 0.5) * cols)), x1 = Math.min(cols - 1, Math.ceil((u1 / wide + 0.5) * cols)), y0 = Math.max(0, Math.floor(v0 * rows)), y1 = Math.min(rows - 1, Math.ceil(v1 * rows));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) draw(y * cols + x, ((x + 0.5) / cols - 0.5) * wide, (y + 0.5) / rows);
    };
    const wallY = tall ? 0.62 : 0.69, pawsY = tall ? 0.835 : 0.863, wordsY = tall ? 0.725 : 0.768, gap = Math.min(tall ? 0.115 : 0.205, (wide * 0.94) / n), spots = Array.from({ length: n }, (_, k) => (k - (n - 1) / 2) * gap), z = Math.min(tall ? 0.92 : 1.16, wide / 0.75);
    const key = `${n}|${wide.toFixed(3)}`; if (key !== at) { at = key; place(spots, gap, pawsY, wordsY, wide, tall ? 0.09 : 0.122); }

    // What it is reacting to: the answer under the pointer, else the one given, else nothing yet.
    const now = pick.alone ? demoAt(t, n) : pick.over >= 0 ? pick.over : pick.set, want = now < 0 ? 0.55 : now / (n - 1); if (now !== told) { told = now; tell(now); }
    if (pick.set !== last) { last = pick.set; if (dt) gave = t; } const q = t % LOOP; if (pick.alone) gave = q > EACH * n ? t - (q - EACH * n) : -9;
    if (dt) { speed += ((want - mood) * 90 - speed * 12) * dt; mood += speed * dt; flap += ((want - ear) * 130 - flap * 9) * dt; ear += flap * dt; sure += ((now < 0 ? 0 : 1) - sure) * Math.min(1, dt * 8); } else { mood = ear = want; speed = flap = 0; sure = now < 0 ? 0 : 1; }
    const joy = c.smoothstep(0.7, 1, mood), glad = c.smoothstep(0.5, 0.8, mood), low = 1 - c.smoothstep(0.02, 0.45, mood), odd = sure * (1 - glad) * (1 - low), pant = joy * Math.sin(t * 13), F = rgb(o.fur), P = rgb(o.patch), W = rgb(o.wall), Y = c.paper ? blend(rgb(o.paw), [170, 84, 0], 0.42) : rgb(o.paw), K = rgb(o.collar);

    // Light behind it: cool for a bad answer, warm for a good one.
    const hx = 0, hy = wallY - (0.33 - 0.075 * low + 0.012 * joy) * z + (0.004 * Math.sin(t * 1.7) + joy * 0.007 * Math.abs(Math.sin(t * 6.5))) * z, G = [c.mix(70, 255, glad), c.mix(104, 176, glad), c.mix(170, 86, glad)].map((e, j) => c.mix(e, [226, 170, 120][j], (1 - low) * (1 - glad)));
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) { const u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows, d = Math.hypot(u, v - wallY + 0.3 * z) / z, disc = 1 - c.smoothstep(0.4, 0.412, d); put(i, disc > 0.5 ? 0.42 + 0.08 * glad : 0.24 * Math.exp(-((d / 0.62) ** 2)) + 0.04 * (c.hash(x, y) - 0.5), G, 0.9, 1); }

    // Everything of the dog that is behind the wall, then the wall hides the rest.
    const fluff = (u: number, v: number) => 0.07 * c.noise2(u * 46 + v * 9, v * 24), wag = joy * 0.2 * Math.sin(t * 15), up = c.smoothstep(0.55, 0.85, mood);
    if (up > 0.01) for (let k = 0; k <= 46; k++) { // The tail, going like anything.
      const f = k / 46, a = 0.5 + wag * (0.4 + f) + f * 0.5, x = (0.2 + 0.29 * f * Math.sin(a) + 0.03 * f) * z, y = wallY + (0.06 - up * (0.07 + 0.3 * f * Math.cos(a - 0.35))) * z, w = 0.031 * (1 - 0.35 * f) * z; each(x - w, x + w, y - w, y + w, (i, u, v) => { const d = Math.hypot(u - x, v - y) / w; if (d < 1) put(i, 0.86 - 0.3 * ((u - x) / w) - 0.12 * d + fluff(u, v), f > 0.74 ? CREAM : F, 1, 0.8); });
    }
    each(-0.24 * z, 0.24 * z, hy + 0.08 * z, wallY, (i, u, v) => { // Its neck and chest, and the collar.
      const y = (v - hy) / z, x = u / z, half = 0.135 + 0.35 * Math.max(0, y - 0.17), e = Math.abs(x) / half; if (e > 1) return; const band = y - 0.232 - 0.02 * (1 - e * e), chest = Math.abs(x) < 0.07 + 0.2 * Math.max(0, y - 0.2);
      if (band > 0 && band < 0.034) put(i, 0.92 - 0.35 * e * e - (band > 0.026 ? 0.2 : 0), K, 1, 0.5); else put(i, 0.62 - 0.22 * e * e + fluff(u, v) - (band < 0 ? 0.2 : 0), chest ? CREAM : F, 1, 0.55);
      if (Math.hypot(x, y - 0.29) < 0.026) put(i, 0.95 - 4 * (x + y - 0.29), Y, 1, 0.45);
    });

    // The head, in its own frame: it lifts, drops, tips to one side when unsure, and leans to the pointer.
    const look = pointer.inside && !pick.alone ? c.clamp(((pointer.x / cols - 0.5) * wide - hx) * 1.6, -1, 1) : now < 0 ? Math.sin(t * 0.7) * 0.7 : 0, gaze = pointer.inside && !pick.alone ? c.clamp((pointer.y / rows - hy) * 2, -1, 1) : low * -0.7, tip = 0.17 * odd * Math.sin(1.2) + 0.05 * look * (1 - low) + 0.06 * joy * Math.sin(t * 6.5) + 0.045 * low, cs = Math.cos(tip), sn = Math.sin(tip);
    const L = Math.max(0.0068, one / z), blink = (t + 1.3) % 3.9 < 0.12 ? 0.1 : 1, smile = glad, open = c.smoothstep(0.72, 0.98, mood) * (0.92 + 0.08 * pant), face = (i: number, l: number, C: readonly number[], near = 0.3) => put(i, l, C, 1, near);
    const wood = (x: number, y: number) => c.clamp(0.8 - 0.62 * x - 0.5 * y, 0.2, 1);
    each(hx - 0.46 * z, hx + 0.46 * z, hy - 0.4 * z, hy + 0.36 * z, (i, u, v) => {
      const dx = (u - hx) / z, dy = (v - hy) / z, x = dx * cs + dy * sn, y = dy * cs - dx * sn, ax = Math.abs(x), side = x < 0 ? -1 : 1, fx = x - look * 0.012, hair = fluff(x + 3, y);
      const skull = Math.hypot(x / 0.196, (y + 0.045) / 0.176), cheek = Math.hypot(x / 0.214, (y - 0.065) / 0.132), head = Math.min(skull, cheek), snout = Math.min(Math.hypot((Math.abs(fx) - 0.044) / 0.082, (y - 0.098) / 0.07), Math.hypot(fx / 0.07, (y - 0.125) / 0.066));
      // Mouth: two curves from under the nose. Their corners lift or drop, and a wide enough smile opens.
      const m = Math.abs(fx) / 0.098, lipY = 0.113 + 0.016 * Math.sin(Math.min(1, m) * Math.PI) + (0.036 * low - 0.034 * smile + 0.004) * m * m, gape = open * 0.082 * Math.max(0, 1 - m * m) ** 0.7;
      const tl = 0.098 * open + 0.01 * pant, ty = (y - 0.128) / Math.max(0.001, tl), tongue = open > 0.15 && Math.abs(fx - 0.004) < 0.034 * Math.sqrt(Math.max(0, 1 - Math.max(0, ty) ** 5)) && ty > 0 && ty < 1 && y > lipY;
      if (head < 1 || snout < 1 || (gape > 0.006 && m < 1 && y > 0.1 && y < lipY + gape + 0.014)) {
        const spot = Math.hypot((x - 0.1) / 0.086, (y + 0.035) / 0.1) < 1, blaze = Math.abs(fx) < 0.016 + 0.05 * c.smoothstep(-0.2, 0.09, y) ** 1.6 + 0.012 * c.smoothstep(-0.1, -0.2, y), pale = snout < 1 || (blaze && head < 1), rim = Math.max(0, Math.min(head, snout + 0.06) - 0.82) * 1.5;
        face(i, wood(x, y) + hair - rim + (pale ? 0.12 : 0) - (snout > 1 && snout < 1.09 && y > 0.06 ? 0.12 : 0), pale ? CREAM : spot ? P : F);
        if (joy > 0.3 && Math.hypot((ax - 0.15) / 0.035, (y - 0.06) / 0.02) < 1) face(i, 0.9, [255, 150, 116]);
      }
      if (gape > 0.006 && m < 1 && y > lipY && y < lipY + gape) face(i, 0.32, [150, 34, 44], 0.25); if (tongue) face(i, Math.abs(fx - 0.004) < L * 0.6 && ty < 0.75 ? 0.68 : 0.98 - 0.16 * ty, PINK, 0.2);
      if (m < 1.02 && Math.abs(y - lipY) < L && y > 0.08) face(i, 0.13, INK, 0.2); if (Math.abs(fx) < L * 0.7 && y > 0.075 && y < 0.116) face(i, 0.13, INK, 0.2);
      if (snout < 0.8 && Math.abs(Math.abs(fx) - 0.066) < 0.024 && y > 0.085 && Math.hypot(((Math.abs(fx) - 0.048) % 0.018) - 0.009, ((y - 0.085) % 0.02) - 0.01) < L * 0.45 && y < 0.106) face(i, 0.5, INK, 0.2);
      const nose = Math.hypot(fx / (0.043 - 0.16 * Math.max(0, y - 0.052)), (y - 0.052) / 0.029); if (nose < 1) face(i, Math.hypot((fx + 0.013) / 0.013, (y - 0.04) / 0.007) < 1 ? 0.95 : 0.16, Math.hypot((fx + 0.013) / 0.013, (y - 0.04) / 0.007) < 1 ? [255, 255, 255] : [70, 52, 60], 0.15);

      // Eyes: they follow the pointer, look up from under heavy lids when it is bad, and close in a smile when it is great.
      const ex = ax - 0.089, ey = y + 0.028, shut = c.smoothstep(0.93, 0.99, mood), lid = low * (-0.004 + 0.5 * ex) - (1 - low) * 0.06 - 0.02, eye = Math.hypot(ex / 0.038, ey / (0.041 * blink)), px = ex - side * look * 0.009, py = ey - gaze * 0.009;
      if (shut > 0.5) { if (Math.abs(ex) < 0.04 && Math.abs(ey + 0.012 - (ex / 0.04) ** 2 * 0.026) < L * 1.15) face(i, 0.1, INK, 0.1); }
      else if (eye < 1) {
        const pupil = Math.hypot(px, py), h1 = Math.hypot(px + side * 0.011, py + 0.013) < 0.0125, h2 = Math.hypot(px - side * 0.012, py - 0.013) < 0.0068;
        if (ey < lid) face(i, wood(x, y) * 0.78, x > 0 ? P : F, 0.12); else if (ey < lid + L * 1.3 && low > 0.2) face(i, 0.12, INK, 0.1); else if (h1 || h2) face(i, h1 ? 1 : 0.8, [255, 255, 255], 0.1); else if (pupil < 0.0335) face(i, pupil > 0.022 && py > 0 ? 0.36 : 0.12, pupil > 0.022 && py > 0 ? [150, 84, 44] : [46, 28, 30], 0.1); else face(i, 0.92, [250, 246, 240], 0.1);
      }
      // Brows carry most of it: the inner ends go up for sorry, one goes up for unsure, both for glad.
      const slope = low * 0.62 - 0.12 * glad, bx = ax - 0.086, by = y + 0.092 + 0.012 * glad + (odd > 0.3 && x < 0 ? 0.02 * odd : 0) - 0.006 * low, bl = by - bx * slope; if (Math.hypot(bx / 0.034, bl / 0.0135) < 1) face(i, 0.96, blend(CREAM, F, 0.35), 0.1);
    });

    // Ears, hung from the top of the head: flat for sorry, half up for listening, flying for glad.
    for (const side of [-1, 1]) {
      const lift = c.clamp(ear, -0.1, 1.15), a = 0.1 + 0.42 * lift + 0.85 * c.smoothstep(0.55, 1.05, lift) + joy * 0.12 * Math.sin(t * 6.5 * 2 + side) + (odd > 0.3 && side < 0 ? 0.35 * odd : 0), long = 0.27, ox = 0.156, oy = -0.158 + 0.02 * low;
      for (let k = 0; k <= 60; k++) {
        const f = k / 60, bendy = a - f * f * (0.25 + 0.5 * lift), X = side * (ox + long * f * Math.sin(bendy) + 0.02 * Math.sin(f * 3)), Yy = oy + long * f * Math.cos(bendy) - 0.02 * Math.sin(f * Math.PI), w = 0.068 * Math.sin(Math.PI * Math.min(0.94, f * 0.8 + 0.16)) ** 0.75 * z, x = hx + (X * cs - Yy * sn) * z, y = hy + (X * sn + Yy * cs) * z;
        each(x - w, x + w, y - w, y + w, (i, u, v) => { const d = Math.hypot(u - x, v - y) / w; if (d < 1) put(i, 0.8 - 0.2 * f - 0.24 * ((u - x) / w) - 0.2 * d * d + fluff(u + 1, v) - 0.05 * (side > 0 ? 1 : 0), P, 1, 0.28); });
      }
    }

    // The wall it is looking over, and two paws on top of it.
    each(-wide, wide, wallY, 1, (i, u, v) => { const y = v - wallY, x = u + (Math.floor(y / 0.075) % 2 ? 0.11 : 0), cap = y < 0.026, joint = !cap && (((y - 0.026) % 0.075) + 0.075) % 0.075 < one * 0.9; put(i, cap ? (y < one * 1.2 ? 1 : 0.72) : (0.33 - 0.12 * y) * (joint || (((x % 0.22) + 0.22) % 0.22) < one ? 0.4 : 1) * (0.7 + 0.5 * Math.exp(-((u / 0.8) ** 2))), W, cap ? 1.25 : 1, cap ? 0.35 : 0.36); if (c.paper && !cap) alpha[i] = 0.26; });
    const hi = pick.alone || pick.set >= 0 ? joy * c.clamp(1 - Math.abs(t - gave - 1.1) / 1.1 + 0.4) : 0;
    for (const side of [-1, 1]) { const raise = side < 0 ? hi : 0, x = side * 0.235 * z, y = wallY + 0.012 * z - raise * 0.24 * z, w = 0.058 * z, h = 0.043 * z; if (raise > 0.01) each(x - w, x + w * 1.8, y, wallY - one, (i, u, v) => { const f = (v - y) / (wallY - y), e = (u - x - 0.045 * z * f * f) / ((0.038 + 0.012 * f) * z); if (Math.abs(e) < 1 && f > 0) put(i, 0.84 - 0.2 * e - 0.2 * e * e + fluff(u, v), F, 1, 0.22); });
      each(x - w * 1.2, x + w * 1.2, y - h * 1.6, y + h * 1.6, (i, u, v) => { const X = (u - x - raise * 0.012 * Math.sin(t * 11)) / w, V = (v - y) / h, d = Math.hypot(X, V > 0 ? V * 0.9 : V); if (d < 1) put(i, 0.98 - 0.22 * d * d - (V > 0.05 && Math.abs(Math.abs(X) - 0.34) < (one * 0.55) / w ? 0.42 : 0) - 0.1 * X, CREAM, 1, 0.2); });
    }

    // Paw prints, lit up to the answer.
    spots.forEach((x, k) => {
      const big = k === now ? 1.18 : 1, s = Math.max(tall ? 0.031 : 0.038, Math.min(one * 4.3, gap * 0.4)) * big, lit = k <= now; each(x - s * 1.3, x + s * 1.3, pawsY - s * 1.3, pawsY + s * 1.3, (i, u, v) => {
        const X = (u - x) / s, V = (v - pawsY) / s, a = Math.abs(X), pad = Math.hypot(X / (0.62 + 0.12 * V), (V - 0.42) / 0.46), toe = Math.min(Math.hypot((a - 0.27) / 0.21, (V + 0.52) / 0.31), Math.hypot((a - 0.77) / 0.2, (V + 0.08) / 0.29)); if (Math.min(pad, toe) < 1) { put(i, lit ? 1 : 0.6, lit ? Y : blend(W, [255, 255, 255], c.paper ? 0 : 0.35), 1, 0.1, lit ? 1 : 0); alpha[i] = 1; } else if (lit) light(i, 0.16 * Math.exp(-(((Math.hypot(X, V) - 1) / 0.5) ** 2)), Y);
      });
    });
    // A few hearts, for the best answer only.
    const since = t - gave; if (joy > 0.4 && since > 0 && since < 3.4 && (pick.alone || pick.set === n - 1)) for (let k = 0; k < 7; k++) {
      const age = since - k * 0.22; if (age < 0 || age > 1.9) continue; const f = age / 1.9, x = (c.hash(k, 4) - 0.5) * 0.95 * z + 0.03 * Math.sin(age * 4 + k), y = hy + (0.02 - 0.42 * f) * z, s = Math.max(one * 2.6, (0.022 + 0.014 * c.hash(k, 8)) * z) * Math.min(1, age * 5);
      each(x - s * 1.3, x + s * 1.3, y - s * 1.3, y + s * 1.3, (i, u, v) => { const X = ((u - x) / s) * 1.15, V = ((y - v) / s) * 1.15 + 0.1, w = X * X + V * V - 1; if (w ** 3 - X * X * V ** 3 < 0) put(i, (1 - f ** 3) * 0.95, [255, 104, 112], 1, 0.05, 1); });
    }
    if (c.paper) onPaper(c); else trim(c);
  };
}
const blend = (a: readonly number[], b: readonly number[], k: number) => a.map((q, j) => q + (b[j] - q) * k);

export default function GoodDog(props: GoodDogProps) {
  const p = { ...defaults, ...props } as Live, root = useRef<HTMLDivElement>(null), group = useId(), [draw] = useState(createField), names = useMemo(() => p.options.split("|").map((q) => q.trim()).filter(Boolean).slice(0, 5), [p.options]), n = Math.max(2, names.length);
  const [own, setOwn] = useState(-1), [over, setOver] = useState(-1), [shown, setShown] = useState(-1), set = p.value === undefined ? own : p.value - 1;
  const alone = (!!p.paused && p.seek !== undefined) || (!!p.demo && set < 0 && over < 0);
  const field = (c: FieldContext) => draw(c, p, n, { over, set, alone }, setShown, (x, gap, paws, words, wide, under) => {
    const box = root.current; if (!box) return; const title = box.querySelector<HTMLElement>("[data-title]"); if (title) title.style.top = `${words * 100}%`;
    box.querySelectorAll<HTMLElement>("[data-paw]").forEach((el, k) => Object.assign(el.style, { visibility: "visible", left: `${(x[k] / wide + 0.5) * 100}%`, width: `${(gap / wide) * 100}%`, top: `${(paws - 0.065) * 100}%`, bottom: `${(1 - paws - under) * 100}%` }));
  });
  const stage = pieceStage(p, meta.defaultPreset), cells = useCells(root);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const given = set >= 0 && over < 0 ? (set >= (n - 1) / 2 ? p.thanks : p.thanksLow) : p.title;
  return (
    <div ref={root} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} cols={p.cols === undefined || p.cols === "auto" ? cells : p.cols} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      <style>{`.good-dog label{opacity:.88}.good-dog label[data-on=true]{opacity:1;font-weight:600}.good-dog label:has(:focus-visible){outline:2px solid currentColor;outline-offset:-2px;border-radius:10px}`}</style>
      <div className="good-dog" role="radiogroup" aria-label={p.title} onPointerLeave={() => setOver(-1)} style={{ position: "absolute", inset: 0, pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", lineHeight: 1.15, color: p.transparent ? "#0F3236" : "#F7F4EC", textAlign: "center", textShadow: p.transparent ? "0 0 4px #fff, 0 0 2px #fff" : "0 0 7px rgb(4 22 24 / .95), 0 0 2px rgb(4 22 24 / .9)" }}>
        <p data-title role="status" style={{ position: "absolute", left: "3%", right: "3%", top: "76%", margin: 0, translate: "0 -50%", fontSize: "clamp(15px, min(max(3cqw, 3.4cqh), 6.4cqh), 36px)", fontWeight: 600, letterSpacing: "-0.02em" }}>{given}</p>
        {names.map((w, k) => (
          <label key={k} data-paw data-on={k === (over >= 0 ? over : set >= 0 ? set : shown)} onPointerEnter={() => setOver(k)} style={{ visibility: "hidden", position: "absolute", translate: "-50% 0", bottom: "1.5%", pointerEvents: "auto", cursor: "pointer", display: "grid", alignItems: "end", fontSize: "clamp(10.5px, min(max(1.5cqw, 1.9cqh), 3.6cqh), 17px)", minHeight: 24 }}>
            <input type="radio" name={group} value={k + 1} checked={set === k} onChange={() => { setOwn(k); setOver(-1); p.onRate?.(k + 1, w); }} style={{ position: "absolute", inset: 0, margin: 0, opacity: 0, cursor: "pointer" }} />
            <span>{w}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
