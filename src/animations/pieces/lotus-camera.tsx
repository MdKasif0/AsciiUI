"use client";
// AsciiUI · Lotus camera · https://asciiui.site/animations/lotus-camera
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "lotus-camera",
  name: "Lotus camera",
  job: "Hero backgrounds",
  use: "A girl in a sun hat takes a photo among lotus leaves",
  description: "A sunny, storybook scene in fine, colourful glyphs on warm cream. A girl in a pink sun hat with a daisy, a cream blouse and a denim pinafore lifts a silver camera to her eye, and its flash goes off now and then. A round little bee with glassy wings hovers beside her trailing sparkles, a sleepy cat and a bunny sit on lily pads, pink lotus flowers open between big leaves, petals and a yellow butterfly drift through the sunbeams, and the petals swirl away from your pointer. The left side stays calm for your headline.",
  tags: ["illustration", "character", "cute", "nature", "lotus", "camera", "nft", "light", "warm", "colourful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type LotusCameraProps = PieceProps & {
  /** How many petals drift through the air, 0 to 2. */
  petals?: number;
  /** How strong the sunbeams are, 0 to 2. */
  sun?: number;
  /** The paper behind the glyphs. Pass transparent to draw on your own page instead. */
  paperColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { petals: 1, sun: 1, paperColor: "#FBEBD2" };

type Live = LotusCameraProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const E = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;

const SW = 16 / 9, GX = 1.38, FOCUS = 1.25;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  paper: hex("#E8C89A"), ray: hex("#F6D28A"), haze: hex("#C8D49A"),
  pad: hex("#6AA83A"), padLo: hex("#3E7A22"), padHi: hex("#B6D86A"), vein: hex("#2E5E18"), stem: hex("#5A8A2E"),
  lotus: hex("#F08AA8"), lotusLo: hex("#D8507A"), lotusHi: hex("#FFE2EA"),
  hat: hex("#F0806A"), hatLo: hex("#C04E44"), band: hex("#D85A50"), daisy: hex("#FFFFFF"), yolk: hex("#F6C230"),
  hair: hex("#7A4428"), hairLo: hex("#4A2414"), hairHi: hex("#B87A4C"), skin: hex("#F6C8A8"), skinLo: hex("#D8946E"), blush: hex("#F47C80"),
  blouse: hex("#F8EEDC"), blouseLo: hex("#C8B496"), denim: hex("#5A80B8"), denimLo: hex("#2E4E86"), denimHi: hex("#9AB6DE"), brass: hex("#C8902E"), strap: hex("#8A5A34"),
  silver: hex("#C8CCD2"), silverHi: hex("#FFFFFF"), leather: hex("#2A2A30"), glass: hex("#2C3A6A"), glassHi: hex("#9AA8F0"),
  bee: hex("#F6C82A"), beeLo: hex("#C88A10"), wing: hex("#D8C8F0"), wingRim: hex("#A890D0"), spark: hex("#F8B840"),
  fur: hex("#FFF6EA"), furLo: hex("#D8C4AE"), patch: hex("#F0A860"), ear: hex("#F8A8B0"), ink: hex("#4A3028"), butter: hex("#F8C83A"),
};
/** Lily pads lying on the water: x, y, half width, half height. */
const PADS = [[1.04, 0.745, 0.16, 0.05], [1.66, 0.705, 0.17, 0.055], [0.83, 0.92, 0.15, 0.05], [1.2, 0.99, 0.2, 0.06], [1.75, 0.93, 0.1, 0.05]] as const;
/** Big lotus leaves standing up on their stems like umbrellas. */
const DOMES = [[1.68, 0.4, 0.17, 0.09], [0.97, 0.52, 0.12, 0.07], [1.76, 0.17, 0.11, 0.06], [1.86, 0.55, 0.12, 0.07]] as const;
/** Lotus flowers: x, y of the base, size. */
const LOTUS = [[0.93, 0.7, 0.06], [1.55, 0.98, 0.09], [0.04, 0.64, 0.05]] as const;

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

type Hit = [number, number, RGB];
/** A rounded shape lit by the sun at the upper right: 0 where it faces the light, towards 1 in shadow. */
const shade = (nx: number, ny: number) => Math.min(1, Math.max(0, 0.45 - 0.35 * nx + 0.45 * ny));

function createField() {
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0);
  const push = new Float32Array(80 * 2);

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, dt, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), petals = c.clamp(o.petals, 0, 2), sun = c.clamp(o.sun, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); }
    const vw = w * k, mid = Math.min(Math.max(FOCUS, vw / 2), SW - vw / 2);
    for (let x = 0; x < cols; x++) cx[x] = mid + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const X = (sx: number) => (((sx - mid) / k + w / 2) / w) * cols - 0.5, Y = (sy: number) => (1 - (1 - sy) / k) * rows - 0.5;
    const put = (i: number, a: number, s: number, col: RGB, d = 0.5) => {
      // On paper, pale colours (skin, fur, cotton, silver) take lighter glyphs so the dark ones carry the drawing.
      const m = 0.92 - 0.4 * c.clamp(s), pale = paper && d < 0.9 ? 1 - 0.45 * sst(150, 245, 0.3 * col[0] + 0.59 * col[1] + 0.11 * col[2]) : 1;
      lum[i] = c.clamp(paper ? a * pale * (0.6 + 0.4 * s) : a * (0.95 - 0.5 * s));
      r[i] = col[0] * m; g[i] = col[1] * m; b[i] = col[2] * m; depth[i] = d; layer[i] = 0;
    };
    const box = (x0: number, y0: number, x1: number, y1: number, fn: (i: number, sx: number, sy: number) => void) => {
      const a0 = Math.max(0, Math.floor(X(x0))), a1 = Math.min(cols - 1, Math.ceil(X(x1))), b0 = Math.max(0, Math.floor(Y(y0))), b1 = Math.min(rows - 1, Math.ceil(Y(y1)));
      for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) fn(y * cols + x, cx[x], cy[y]);
    };
    const px = mid + (((pointer.x + 0.5) / cols) * w - w / 2) * k, py = 1 - (1 - (pointer.y + 0.5) / rows) * k;

    const sway = Math.sin(t * 0.9) * 0.006, flash = Math.max(0, 1 - ((t % 6.5) - 5.2) / 0.35) * ((t % 6.5) > 5.2 ? 1 : 0);
    const beeX = 1.175 + 0.012 * Math.sin(t * 1.3), beeY = 0.49 + 0.014 * Math.sin(t * 2.1), flap = Math.abs(Math.sin(t * 22));

    const lotus = (sx: number, sy: number, lx: number, ly: number, sz: number): Hit | null => {
      for (let n = 0; n < 7; n++) {
        const ang = -1.25 + (2.5 * (n === 3 ? 3 : n < 3 ? n : n)) / 6, front = n % 2 === 0;
        const ax = Math.sin(ang), ay = -Math.cos(ang), len = sz * (front ? 1 : 1.15), mx = lx + ax * len * 0.55, my = ly + ay * len * 0.55;
        const dx = sx - mx, dy = sy - my, u = dx * ax + dy * ay, v = -dx * ay + dy * ax, e = (u / (len * 0.55)) ** 2 + (v / (len * 0.24)) ** 2;
        if (e < 1) { const tip = sst(-0.4, 0.9, u / (len * 0.55)); return [1, 0.1 + 0.4 * (1 - tip) + (e > 0.75 ? 0.25 : 0), mixc(e > 0.75 ? C.lotusLo : C.lotus, C.lotusHi, tip * 0.8)]; }
      }
      return null;
    };
    const pad = (sx: number, sy: number, q: readonly number[]): Hit | null => {
      const e = E(sx, sy, q[0], q[1], q[2], q[3]);
      if (e > 1) return null;
      const ang = Math.atan2((sy - q[1]) / q[3], (sx - q[0]) / q[2]);
      if (Math.abs(ang - 0.4) < 0.08 && e > 0.05) return null;
      const vein = Math.abs(((ang * 14) / Math.PI) % 2 - 1) < 0.12 ? 1 : 0, drop = c.hash(Math.floor(sx * 90), Math.floor(sy * 90)) > 0.994;
      if (drop) return [0.5, 0, C.padHi];
      return [1, 0.15 + 0.3 * e + 0.3 * vein + (e > 0.85 ? 0.2 : 0), vein ? C.vein : mixc(C.padHi, C.pad, sst(0, 0.8, e + 0.3 * Math.sin(ang)))];
    };
    const dome = (sx: number, sy: number, q: readonly number[]): Hit | null => {
      if (Math.abs(sx - q[0] - 0.03 * (sy - q[1]) ** 2 * 10) < 0.0045 && sy > q[1] && sy < q[1] + 0.28) return [0.8, 0.3, C.stem];
      if (sy > q[1] + q[3] * 0.25) return null;
      const e = E(sx, sy, q[0], q[1] + q[3] * 0.25, q[2], q[3]);
      if (e > 1) return null;
      const ang = Math.atan2(sy - q[1] - q[3] * 0.25, sx - q[0]), vein = Math.abs(((ang * 16) / Math.PI) % 2 - 1) < 0.1 ? 1 : 0;
      return [1, 0.2 + 0.35 * shade((sx - q[0]) / q[2], -0.5) + 0.3 * vein + (e > 0.88 ? 0.25 : 0), vein ? C.padLo : mixc(C.padHi, C.pad, 0.4 + 0.4 * e)];
    };

    /** The girl, front to back: hands and camera, face, hat, hair, sleeves, pinafore. */
    const girl = (sx: number, sy: number): Hit | null => {
      const hx = sx - sway;
      // The camera: silver top, black leather band, a big lens with coloured glass and a highlight.
      const lens = E(hx, sy, 1.36, 0.315, 0.043, 0.046);
      if (lens < 1) {
        if (lens > 0.78) return [1, 0.2, C.silver];
        if (lens > 0.6) return [1, 0.85, C.leather];
        if (E(hx, sy, 1.348, 0.302, 0.012, 0.012) < 1 || flash > 0.5) return [0.4, 0, C.silverHi];
        return [1, 0.5 - 0.3 * lens, mixc(C.glass, C.glassHi, sst(0.5, 0, lens) * 0.6 + 0.3 * Math.max(0, Math.sin((hx - sy) * 120)))];
      }
      if (Math.abs(hx - 1.35) < 0.088 && Math.abs(sy - 0.307) < 0.042) {
        if (Math.abs(hx - 1.286) < 0.014 && Math.abs(sy - 0.283) < 0.009) return flash > 0 ? [0.3, 0, C.silverHi] : [1, 0.3, C.silverHi];
        if (sy < 0.292) return [1, 0.1 + 0.25 * sst(0.27, 0.29, sy), C.silver];
        return [1, 0.82 + 0.1 * c.noise2(hx * 300, sy * 300), C.leather];
      }
      if ((Math.abs(hx - 1.34) < 0.026 && Math.abs(sy - 0.258) < 0.012) || (Math.abs(hx - 1.29) < 0.014 && Math.abs(sy - 0.258) < 0.01) || (Math.abs(hx - 1.405) < 0.016 && Math.abs(sy - 0.26) < 0.008)) return [1, 0.3, C.silver];
      // Hands round the camera.
      for (const [hx0, hy0, rx, ry] of [[1.262, 0.33, 0.028, 0.045], [1.432, 0.352, 0.03, 0.034]] as const) {
        const e = E(hx, sy, hx0, hy0, rx, ry);
        if (e < 1) return [1, 0.15 + 0.4 * shade((hx - hx0) / rx, (sy - hy0) / ry) + (e > 0.8 ? 0.2 : 0), e > 0.8 ? C.skinLo : C.skin];
      }
      // Face: a closed, smiling eye and a pink cheek beside the camera.
      const face = E(hx, sy, 1.4, 0.33, 0.078, 0.092);
      if (face < 1 && sy > 0.24) {
        const eye = Math.abs(E(hx, sy, 1.452, 0.3, 0.018, 0.01) - 1) < 0.35 && sy < 0.3;
        if (eye) return [1, 0.9, C.ink];
        if (E(hx, sy, 1.458, 0.335, 0.02, 0.012) < 1) return [1, 0.2, C.blush];
        if (Math.abs(E(hx, sy, 1.405, 0.405, 0.02, 0.008) - 1) < 0.4 && sy > 0.405) return [1, 0.7, C.lotusLo];
        return [1, 0.12 + 0.35 * shade((hx - 1.4) / 0.078, (sy - 0.33) / 0.092), C.skin];
      }
      // The sun hat: a daisy pinned on, a band, the crown and the wide brim with its shaded underside.
      const daisy = Math.hypot(hx - 1.468, sy - 0.2);
      if (daisy < 0.011) return [1, 0.2, C.yolk];
      if (daisy < 0.034 && Math.cos(Math.atan2(sy - 0.2, hx - 1.468) * 9) > -0.2) return [0.6, 0.05, C.daisy];
      const crown = E(hx, sy, GX, 0.18, 0.1, 0.08);
      if (crown < 1 && sy < 0.235) return [1, sy > 0.208 ? 0.55 : 0.15 + 0.3 * shade((hx - GX) / 0.1, (sy - 0.18) / 0.08), sy > 0.208 ? C.band : C.hat];
      const by = 0.24 + (hx - GX) * -0.06, brim = E(hx, sy, GX, by, 0.215, 0.055);
      if (brim < 1) return [1, sy > by ? 0.55 + 0.2 * brim : 0.12 + 0.2 * brim + 0.15 * Math.max(0, Math.sin((Math.atan2(sy - by, hx - GX) * 40))), sy > by ? C.hatLo : C.hat];
      // Forearms raised to the camera, puffed sleeves, the blouse.
      for (const [ax, ay, bx2, by2] of [[1.282, 0.455, 1.262, 0.36], [1.485, 0.46, 1.44, 0.37]] as const) {
        const vx = bx2 - ax, vy = by2 - ay, u = Math.min(1, Math.max(0, ((hx - ax) * vx + (sy - ay) * vy) / (vx * vx + vy * vy))), d = Math.hypot(hx - ax - vx * u, sy - ay - vy * u);
        if (d < 0.024) return [1, 0.2 + 0.4 * (d / 0.024), C.skin];
      }
      for (const [sx0, sy0] of [[1.268, 0.48], [1.5, 0.485]] as const) {
        const e = E(hx, sy, sx0, sy0, 0.058, 0.05);
        if (e < 1) return [1, 0.08 + 0.3 * shade((hx - sx0) / 0.058, (sy - sy0) / 0.05) + (Math.sin(Math.atan2(sy - sy0, hx - sx0) * 7) > 0.7 ? 0.2 : 0), e > 0.85 ? C.blouseLo : C.blouse];
      }
      // Hair falling over the shoulders, strand by strand.
      const hairBack = E(hx, sy, GX + 0.005, 0.37, 0.15, 0.2) < 1 && sy > 0.24;
      const lw = sy > 0.3 && sy < 0.8 && hx > GX - 0.175 + 0.015 * Math.sin(sy * 9 + t * 0.8) + 0.07 * sst(0.55, 0.8, sy) && hx < GX - 0.08;
      const rw = sy > 0.3 && sy < 0.78 && hx < GX + 0.175 + 0.015 * Math.sin(sy * 8 - t * 0.7) - 0.07 * sst(0.55, 0.78, sy) && hx > GX + 0.085;
      if (hairBack || lw || rw) {
        const strand = 0.5 + 0.5 * Math.sin(hx * 260 + Math.sin(sy * 14) * 3);
        return [0.85, 0.3 + 0.35 * strand + 0.15 * sst(0.4, 0.75, sy), mixc(C.hairLo, strand > 0.85 ? C.hairHi : C.hair, 0.65 + 0.35 * strand)];
      }
      // The pinafore: bib, a red belt, brass buttons down the skirt, straps and a backpack strap.
      const half = sy < 0.675 ? 0.078 : 0.078 + 0.42 * (sy - 0.675);
      if (sy > 0.5 && Math.abs(hx - GX) < half) {
        if (sy > 0.665 && sy < 0.695) return [1, 0.45, C.band];
        const btn = Math.hypot(hx - GX, ((sy - 0.74) % 0.075 + 0.075) % 0.075 - 0.037);
        if (sy > 0.71 && btn < 0.011) return [1, 0.3, C.brass];
        const seam = Math.abs(Math.abs(hx - GX) - half + 0.012) < 0.003 || Math.abs(hx - GX - 0.03) < 0.002;
        return [1, 0.35 + 0.25 * Math.abs(hx - GX) / half + (seam ? 0.3 : 0) + 0.1 * c.noise2(hx * 200, sy * 200), seam ? C.denimLo : mixc(C.denimHi, C.denim, 0.6 + 0.4 * Math.abs(hx - GX) / half)];
      }
      if (sy > 0.43 && sy < 0.5 && Math.abs(hx - GX) < 0.12) {
        if (Math.abs(Math.abs(hx - GX) - 0.06 - (0.5 - sy) * 0.6) < 0.011) return [1, 0.45, C.denim];
        return [1, 0.1 + 0.15 * Math.abs(hx - GX) / 0.12, C.blouse];
      }
      if (hx > 1.53 && hx < 1.56 && sy > 0.5 && sy < 0.66) return [1, 0.55, C.strap];
      return null;
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        let hit: Hit | null = null;
        for (const q of LOTUS) if (!hit && Math.abs(sx - q[0]) < q[2] * 1.3 && sy < q[1] + 0.01 && sy > q[1] - q[2] * 1.2) hit = lotus(sx, sy, q[0], q[1], q[2]);
        if (!hit && sx > 0.6) for (const q of PADS) if (!hit && Math.abs(sx - q[0]) < q[2] && Math.abs(sy - q[1]) < q[3]) hit = pad(sx, sy, q);
        if (!hit && sx > 1.08 && sx < 1.7 && sy > 0.13) hit = girl(sx, sy);
        if (!hit && sx > 0.8) for (const q of DOMES) if (!hit && Math.abs(sx - q[0]) < q[2]) hit = dome(sx, sy, q);
        if (hit) { put(i, hit[0], hit[1], hit[2], 0.3); continue; }
        // Background: warm haze, sunbeams falling from the upper right and soft greenery at the edges.
        const beam = sun * Math.max(0, Math.sin((sx * 0.6 + sy) * 9 - t * 0.15) * 0.5 + 0.2) * sst(1.4, 0.2, Math.hypot(sx - 1.75, sy));
        const green = Math.max(0, c.noise2(sx * 4, sy * 4) * 0.6 + c.noise2(sx * 11, sy * 11) * 0.4) * (sst(0.5, 1, sy) * sst(0.5, 0.9, sx) + sst(0.3, 0, Math.hypot(sx - 0.05, sy - 0.95)));
        put(i, 0.07 + 0.08 * beam + 0.45 * sst(0.08, 0.35, green) + 0.05 * c.noise2(sx * 50, sy * 50), 0.05 + 0.1 * sst(0.1, 0.4, green), green > 0.12 ? C.haze : mixc(C.paper, C.ray, beam), 0.95);
      }
    }

    // The cat asleep on its pad, and the bunny with a biscuit on the other.
    box(0.94, 0.62, 1.13, 0.74, (i, sx, sy) => {
      const e = E(sx, sy, 1.035, 0.695, 0.085, 0.05), head = E(sx, sy, 0.99, 0.675, 0.042, 0.035);
      const ear = (Math.abs(sx - 0.97) * 1.4 + (sy - 0.625) < 0.026 && sy > 0.625 && sy < 0.655) || (Math.abs(sx - 1.005) * 1.4 + (sy - 0.625) < 0.026 && sy > 0.625 && sy < 0.655);
      if (head < 1) {
        if (Math.abs(E(sx, sy, 0.978, 0.676, 0.009, 0.005) - 1) < 0.5 && sy > 0.676) return put(i, 1, 0.9, C.ink, 0.2);
        if (Math.abs(E(sx, sy, 1.002, 0.676, 0.009, 0.005) - 1) < 0.5 && sy > 0.676) return put(i, 1, 0.9, C.ink, 0.2);
        if (E(sx, sy, 0.968, 0.69, 0.01, 0.006) < 1 || E(sx, sy, 1.012, 0.69, 0.01, 0.006) < 1) return put(i, 0.8, 0.1, C.blush, 0.2);
        return put(i, 0.55 + 0.3 * head, 0.1 + 0.25 * head, head > 0.8 ? C.furLo : C.fur, 0.2);
      }
      if (ear) return put(i, 0.8, 0.2, C.ear, 0.2);
      if (e < 1) return put(i, 0.55 + 0.3 * e, 0.1 + 0.3 * e, E(sx, sy, 1.06, 0.67, 0.035, 0.022) < 1 ? C.patch : e > 0.82 ? C.furLo : C.fur, 0.2);
    });
    box(1.55, 0.45, 1.71, 0.71, (i, sx, sy) => {
      const body = E(sx, sy, 1.64, 0.645, 0.058, 0.058), head = E(sx, sy, 1.62, 0.585, 0.046, 0.04);
      const earL = E(sx, sy, 1.598, 0.51, 0.014, 0.055), earR = E(sx, sy, 1.632, 0.505, 0.014, 0.055);
      if (head < 1) {
        if (E(sx, sy, 1.605, 0.58, 0.005, 0.007) < 1 || E(sx, sy, 1.638, 0.58, 0.005, 0.007) < 1) return put(i, 1, 0.9, C.ink, 0.2);
        if (E(sx, sy, 1.597, 0.598, 0.01, 0.006) < 1 || E(sx, sy, 1.648, 0.598, 0.01, 0.006) < 1) return put(i, 0.8, 0.1, C.blush, 0.2);
        return put(i, 0.55 + 0.3 * head, 0.1 + 0.25 * head, head > 0.8 ? C.furLo : C.fur, 0.2);
      }
      if (earL < 1 || earR < 1) return put(i, 0.7, 0.15, (earL < 0.35 || earR < 0.35) ? C.ear : C.fur, 0.2);
      if (E(sx, sy, 1.625, 0.635, 0.02, 0.016) < 1) return put(i, 1, 0.5, C.patch, 0.2);
      if (body < 1) return put(i, 0.55 + 0.3 * body, 0.1 + 0.3 * body, body > 0.82 ? C.furLo : C.fur, 0.2);
    });

    // The bee: glassy wings flapping, a striped body, and a trail of sparkles curling down.
    box(beeX - 0.09, beeY - 0.09, beeX + 0.09, beeY + 0.06, (i, sx, sy) => {
      const body = E(sx, sy, beeX, beeY, 0.04, 0.044);
      if (body < 1) {
        const stripe = Math.sin((sy - beeY) * 140) > 0.55 && sy > beeY - 0.01;
        if (E(sx, sy, beeX - 0.012, beeY - 0.012, 0.006, 0.008) < 1 || E(sx, sy, beeX + 0.014, beeY - 0.012, 0.006, 0.008) < 1) return put(i, 1, 0.9, C.ink, 0.15);
        return put(i, 1, stripe ? 0.6 : 0.1 + 0.35 * shade((sx - beeX) / 0.04, (sy - beeY) / 0.044), stripe ? C.beeLo : C.bee, 0.15);
      }
      for (const sgn of [-1, 1]) {
        const wx = beeX + sgn * 0.05, wy = beeY - 0.035, e = E(sx, sy, wx, wy, 0.05, 0.03 * (0.45 + 0.55 * flap));
        if (e < 1) return put(i, e > 0.75 ? 0.75 : 0.3, e > 0.75 ? 0.35 : 0.05, e > 0.75 ? C.wingRim : C.wing, 0.15);
      }
      if (Math.abs(sx - beeX + 0.01) + Math.abs(sy - beeY + 0.06) < 0.004 || Math.abs(sx - beeX - 0.012) + Math.abs(sy - beeY + 0.062) < 0.004) put(i, 1, 0.8, C.ink, 0.15);
    });
    for (let q = 0; q < 40; q++) {
      const u = (q / 40 + t * 0.06) % 1, ang = u * 5.2, rad = 0.02 + u * 0.09;
      const sx = beeX - 0.02 + u * 0.1 + Math.cos(ang) * rad * 0.6, sy = beeY + 0.05 + u * 0.13 + Math.sin(ang) * rad * 0.3;
      const gx = Math.round(X(sx)), gy = Math.round(Y(sy));
      if (gx >= 0 && gx < cols && gy >= 0 && gy < rows && c.hash(q, Math.floor(t * 6)) > 0.25) put(gy * cols + gx, 1 - u * 0.5, 0.05, C.spark, 0.1);
    }

    // A yellow butterfly flitting in the sunlight.
    const bfx = 0.87 + 0.04 * Math.sin(t * 0.5), bfy = 0.26 + 0.03 * Math.sin(t * 0.9), bw = 0.35 + 0.65 * Math.abs(Math.sin(t * 7));
    box(bfx - 0.04, bfy - 0.04, bfx + 0.04, bfy + 0.04, (i, sx, sy) => {
      for (const sgn of [-1, 1]) if (E(sx, sy, bfx + sgn * 0.02 * bw, bfy - 0.008, 0.02 * bw, 0.022) < 1 || E(sx, sy, bfx + sgn * 0.014 * bw, bfy + 0.016, 0.013 * bw, 0.014) < 1) return put(i, 1, 0.2, C.butter, 0.1);
      if (Math.abs(sx - bfx) < 0.003 && Math.abs(sy - bfy) < 0.02) put(i, 1, 0.8, C.ink, 0.1);
    });

    // Leaves hanging into the top left corner.
    for (let q = 0; q < 14; q++) {
      const lx = 0.02 + 0.26 * c.hash(q, 7) * (1 - q / 20), ly = 0.02 + 0.16 * c.hash(q, 8), a = -0.4 + 1.6 * c.hash(q, 9) + 0.05 * Math.sin(t * 0.8 + q), L = 0.035 + 0.02 * c.hash(q, 10);
      box(lx - L, ly - L, lx + L, ly + L, (i, sx, sy) => {
        const dx = sx - lx, dy = sy - ly, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a), e = (u / L) ** 2 + (v / (L * 0.42)) ** 2;
        if (e < 1) put(i, 1, Math.abs(v) < L * 0.05 ? 0.55 : 0.15 + 0.3 * e, Math.abs(v) < L * 0.05 ? C.padLo : mixc(C.padHi, C.pad, e), 0.1);
      });
    }

    // Petals drifting down through the light, swirling away from the pointer.
    for (let q = 0; q < Math.round(30 * petals); q++) {
      const sp = 0.025 + 0.025 * c.hash(q, 1), ph = c.hash(q, 2);
      let sx = ((c.hash(q, 3) * 2.2 - t * sp * 0.6 + 20) % 2.2) - 0.2, sy = ((ph + t * sp) % 1.1) - 0.05;
      sx += 0.02 * Math.sin(t * 1.2 + q);
      if (pointer.inside) { const dx = sx - px, dy = sy - py, d2 = dx * dx + dy * dy; if (d2 < 0.02) { push[q * 2] += (dx / (d2 + 0.002)) * 0.0006; push[q * 2 + 1] += (dy / (d2 + 0.002)) * 0.0006; } }
      push[q * 2] *= 1 - Math.min(1, dt * 1.5); push[q * 2 + 1] *= 1 - Math.min(1, dt * 1.5);
      sx += push[q * 2]; sy += push[q * 2 + 1];
      const a = t * (0.6 + c.hash(q, 4)) + q;
      box(sx - 0.015, sy - 0.015, sx + 0.015, sy + 0.015, (i, x0, y0) => {
        const dx = x0 - sx, dy = y0 - sy, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a);
        if ((u / 0.013) ** 2 + (v / 0.006) ** 2 < 1) put(i, 1, 0.15, u > 0 ? C.lotus : C.lotusHi, 0.05);
      });
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.65 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function LotusCamera(props: LotusCameraProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.paperColor }}>
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A girl in a pink sun hat takes a photo among lotus leaves while a little bee hovers beside her and a cat and a bunny sit on lily pads, drawn in coloured text characters"} />
    </div>
  );
}
