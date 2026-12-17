"use client";
// AsciiUI · Koi pond · https://asciiui.site/animations/koi-pond
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "koi-pond",
  name: "Koi pond",
  job: "Hero backgrounds",
  use: "Koi gliding under lily pads",
  description: "A still pond seen from above: a few koi glide on slow paths with their tails waving, under lily pads and fallen petals, over a floor lit by faint caustics. Rest your pointer and the koi drift over to it; click to drop a ripple that bends the light below. For wellness, finance and portfolio heroes.",
  tags: ["koi", "fish", "pond", "water", "ripples", "calm", "hero", "nature"],
  aspect: "4 / 5",
  defaultPreset: "trueColour",
  posterT: 9,
  loopSeconds: 30,
  fps: 60,
  layers: ["Koi", "Water and floor", "Lily pads and petals"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type KoiPondProps = PieceProps & {
  /** How many koi, 3 to 5. */
  fish?: number;
  /** Marking colours: each koi takes the next one for its patches, over a pale body. */
  colors?: string[];
  /** Clicks (and now and then a falling petal) drop ripples that bend the light below. */
  ripples?: boolean;
  /** Where your text sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { fish: 4, colors: ["#D9411E", "#E8962E", "#23262D"], ripples: true };

type Live = KoiPondProps & typeof defaults;

const TAU = Math.PI * 2, LOOP = 30, H = 1 / 30, SEG = 12, LEN = 0.19, DROPS = 4;
/** Under the default look: koi and water in Round dots (the koi in big ones), pads and petals in Blocks. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots", "blocks"];
const WATER = [8, 30, 36], FLOOR = [22, 58, 60], CAUSTIC = [140, 210, 196], BODY = [238, 232, 222], PAD = [34, 66, 44], PAD_LIT = [92, 128, 76], PETAL = [236, 170, 180];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };

function veilOf(sa: SafeArea | undefined, cols: number, rows: number, out: Float32Array) {
  out.fill(0);
  if (!sa) return;
  const x0 = sa.x / 100, x1 = (sa.x + sa.w) / 100, y0 = sa.y / 100, y1 = (sa.y + sa.h) / 100, e = 0.06;
  for (let y = 0, i = 0; y < rows; y++) {
    const ny = (y + 0.5) / rows, vy = Math.min(Math.max(0, (ny - y0 + e) / e), Math.max(0, (y1 + e - ny) / e), 1);
    for (let x = 0; x < cols; x++, i++) { const nx = (x + 0.5) / cols; out[i] = vy * Math.min(Math.max(0, (nx - x0 + e) / e), Math.max(0, (x1 + e - nx) / e), 1); }
  }
}

function createField() {
  let key = "", W = 1, wc = 0, wr = 0, a = new Float32Array(0), b0 = new Float32Array(0), floor = new Float32Array(0), pad = new Float32Array(0), veil = new Float32Array(0);
  let cs = new Float32Array(0), fl = new Float32Array(0), fr = new Float32Array(0), fg = new Float32Array(0), fb = new Float32Array(0), simT = -1, wasDown = false, still = 0, lpx = -1, lpy = -1;
  const sx = new Float32Array(SEG + 1), sy = new Float32Array(SEG + 1), ox = new Float32Array(5), oy = new Float32Array(5), mark = [0, 0, 0];

  /** Fish k's head at loop time u: a closed path, a whole number of laps a loop. */
  const path = (c: FieldContext, k: number, u: number, out: number[]) => {
    const fx = 1 + (k % 2), fy = 1 + ((k + 1) % 3 === 0 ? 1 : 0), p1 = c.hash(k, 1, c.seed) * TAU, p2 = c.hash(k, 2, c.seed) * TAU, w = (TAU * u) / LOOP;
    const dir = k % 2 ? 1 : -1;
    out[0] = W * (0.5 + 0.3 * Math.sin(dir * fx * w + p1) + 0.06 * Math.sin(3 * w + p2));
    out[1] = 0.5 + 0.32 * Math.sin(dir * fy * w + p2 + 0.7 * k) * Math.cos(w + p1 * 0.3) + 0.04 * Math.sin(2 * w + k);
  };
  const P = [0, 0];

  /** Ripples: a damped wave on a half-resolution grid. */
  function wave(drop: number, dx: number, dy: number) {
    if (drop > 0) {
      const cx = Math.round(dx * wc), cy = Math.round(dy * wr);
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) {
        const X = cx + x, Y = cy + y;
        if (X > 0 && Y > 0 && X < wc - 1 && Y < wr - 1) a[Y * wc + X] += drop * Math.exp(-(x * x + y * y) / 2);
      }
    }
    for (let y = 1; y < wr - 1; y++) for (let x = 1, i = y * wc + 1; x < wc - 1; x++, i++) {
      b0[i] = ((a[i - 1] + a[i + 1] + a[i - wc] + a[i + wc]) * 0.5 - b0[i]) * 0.965;
    }
    const t0 = a; a = b0; b0 = t0;
  }
  /** Petals fall at seeded moments, a whole number a loop: the ripple with no pointer. */
  const petalDrop = (c: FieldContext, u0: number, u1: number, run: (x: number, y: number) => void) => {
    for (let d = 0; d < DROPS; d++) {
      const at = ((d + c.hash(d, 4, c.seed) * 0.6) * LOOP) / DROPS;
      if ((u0 < at && at <= u1) || (u1 < u0 && (at > u0 || at <= u1))) run(0.15 + 0.7 * c.hash(d, 5, c.seed), 0.12 + 0.76 * c.hash(d, 6, c.seed));
    }
  };

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, lum, r, g, b, alpha, layer, depth, pointer } = c;
    const k = `${cols}x${rows}|${c.seed}|${JSON.stringify(o.safeArea ?? null)}`;
    if (k !== key) {
      key = k; W = (cols * aspect) / rows; wc = Math.max(8, cols >> 1); wr = Math.max(8, rows >> 1);
      a = new Float32Array(wc * wr); b0 = new Float32Array(wc * wr); cs = new Float32Array(wc * wr); simT = -1;
      const n = cols * rows;
      floor = new Float32Array(n); pad = new Float32Array(n); veil = new Float32Array(n); fl = new Float32Array(n); fr = new Float32Array(n); fg = new Float32Array(n); fb = new Float32Array(n);
      // Static: pebbles on the floor; lily pads (with their notch) and a few petals, lit from the top left.
      const pads = [[0.12, 0.14, 0.09], [0.86, 0.3, 0.07], [0.22, 0.78, 0.075], [0.8, 0.86, 0.1], [0.62, 0.08, 0.05]];
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
        const nx = ((x + 0.5) / cols) * W, ny = (y + 0.5) / rows;
        floor[i] = c.fbm(nx * 9, ny * 9, c.seed * 0.1, 3);
        for (const [px0, py0, pr] of pads) {
          const dx = nx - px0 * W, dy = ny - py0, d = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
          const notch = Math.abs(((ang - (px0 * 7)) % TAU + TAU) % TAU - Math.PI) > Math.PI - 0.32;
          if (d < pr * (0.96 + 0.04 * Math.sin(ang * 9)) && !notch) pad[i] = 0.4 + 0.6 * c.clamp(0.5 - (dx + dy) / pr * 0.5) + 0.25 * (Math.sin(ang * 14) > 0.85 ? -1 : 0);
        }
        if (!pad[i]) for (let q = 0; q < 7; q++) {
          const qx = (0.08 + 0.84 * c.hash(q, 7, c.seed)) * W, qy = 0.06 + 0.88 * c.hash(q, 8, c.seed), qa = c.hash(q, 9, c.seed) * Math.PI;
          const u = (nx - qx) * Math.cos(qa) + (ny - qy) * Math.sin(qa), v = -(nx - qx) * Math.sin(qa) + (ny - qy) * Math.cos(qa);
          if ((u / 0.014) ** 2 + (v / 0.008) ** 2 < 1) pad[i] = -1;
        }
      }
      veilOf(o.safeArea, cols, rows, veil);
    }

    const t = c.t, tt = ((t % LOOP) + LOOP) % LOOP, s = tt / LOOP, nf = Math.round(c.clamp(o.fish, 3, 5));
    // Ripples: step the wave at a fixed rate. After a seek, replay the last four seconds so a still frame is exact.
    if (o.ripples) {
      if (simT < 0 || t < simT - 1e-6 || t - simT > 1) { a.fill(0); b0.fill(0); simT = t - 4; }
      for (; simT + H <= t; simT += H) {
        const u0 = ((simT % LOOP) + LOOP) % LOOP, u1 = (((simT + H) % LOOP) + LOOP) % LOOP;
        petalDrop(c, u0, u1, (x, y) => wave(6, x, y));
        const click = pointer.down && !wasDown && pointer.inside && t - simT < H * 2;
        wave(click ? 9 : 0, pointer.x / cols, pointer.y / rows);
        if (t - simT < H * 2) wasDown = pointer.down;
      }
    }
    // A pointer that rests a moment calls the koi over.
    const moved = Math.hypot(pointer.x - lpx, pointer.y - lpy) > 0.5;
    lpx = pointer.x; lpy = pointer.y;
    still = pointer.inside && !moved ? Math.min(1, still + (c.dt || 0) / 0.8) : 0;
    const ease = 1 - Math.exp(-0.8 * Math.min(0.05, c.dt || 0)), qx = (pointer.x / cols) * W, qy = pointer.y / rows;

    // The koi, drawn first into their own buffers so the floor can take their shadows.
    fl.fill(0);
    const nc = o.colors.length || 1, ripplesOn = o.ripples;
    for (let f = 0; f < nf; f++) {
      path(c, f, tt, P);
      const tx = still >= 1 ? (qx - P[0]) * 0.8 : 0, ty = still >= 1 ? (qy - P[1]) * 0.8 : 0;
      ox[f] += (tx - ox[f]) * ease; oy[f] += (ty - oy[f]) * ease;
      // The spine follows the head's own path back in time; the offset bends the head more than the tail.
      // How far back in time the tail was where the head is now: the body's length over the head's speed.
      path(c, f, tt, P); const hx0 = P[0], hy0 = P[1]; path(c, f, tt - 0.2, P);
      const back = LEN / Math.max(0.03, Math.hypot(hx0 - P[0], hy0 - P[1]) / 0.2);
      for (let j = 0; j <= SEG; j++) {
        const q = j / SEG;
        path(c, f, tt - q * back * 1.15, P);
        const wag = Math.sin(TAU * (tt / 1.5) * (1 + (f % 2) * 0.25) * (LOOP / 30) - q * 4.2) * 0.012 * q * q;
        sx[j] = P[0] + ox[f] * (1 - q * 0.6); sy[j] = P[1] + oy[f] * (1 - q * 0.6);
        if (j > 0) { const dx = sx[j] - sx[j - 1], dy = sy[j] - sy[j - 1], d = Math.hypot(dx, dy) || 1; sx[j] += (-dy / d) * wag; sy[j] += (dx / d) * wag; }
      }
      // Keep the body its length: walk the samples at even steps.
      for (let j = 1; j <= SEG; j++) { const dx = sx[j] - sx[j - 1], dy = sy[j] - sy[j - 1], d = Math.hypot(dx, dy) || 1, L = LEN / SEG; sx[j] = sx[j - 1] + (dx / d) * L; sy[j] = sy[j - 1] + (dy / d) * L; }
      const M = rgb(o.colors[f % nc]), thr = 0.45 + 0.12 * c.hash(f, 6, c.seed);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let j = 0; j <= SEG; j++) { x0 = Math.min(x0, sx[j]); x1 = Math.max(x1, sx[j]); y0 = Math.min(y0, sy[j]); y1 = Math.max(y1, sy[j]); }
      const pad0 = 0.045, cx0 = Math.max(0, Math.floor(((x0 - pad0) / W) * cols)), cx1 = Math.min(cols - 1, Math.ceil(((x1 + pad0) / W) * cols)), cy0 = Math.max(0, Math.floor((y0 - pad0) * rows)), cy1 = Math.min(rows - 1, Math.ceil((y1 + pad0) * rows));
      for (let y = cy0; y <= cy1; y++) for (let x = cx0; x <= cx1; x++) {
        const px = ((x + 0.5) / cols) * W, py = (y + 0.5) / rows;
        // Nearest point on the spine: how far along (q) and to which side (side).
        let best = 1e9, bq = 0, side = 0;
        for (let j = 0; j < SEG; j++) {
          const ax = sx[j], ay = sy[j], dx = sx[j + 1] - ax, dy = sy[j + 1] - ay, h = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
          const ex = px - ax - dx * h, ey = py - ay - dy * h, d = ex * ex + ey * ey;
          if (d < best) { best = d; bq = (j + h) / SEG; side = Math.sign(dx * ey - dy * ex); }
        }
        const d = Math.sqrt(best), q = bq, half = 0.026 * Math.sin(Math.PI * Math.min(1, Math.pow(q, 0.55) * 1.02)) + 0.004;
        const i = y * cols + x;
        let l = 0, cr = 0, cg = 0, cb = 0;
        if (d < half && q < 0.86) {
          // The back: rounded across the body, lit from the top left; patches from noise along the body.
          const across = d / half, ridge = Math.sqrt(1 - across * across), lit = 0.55 + 0.35 * ridge + 0.12 * side * (q < 0.5 ? 1 : 0.5);
          const patch = c.noise3(q * 6 + f * 3.1, across * side * 1.6, f + c.seed) > thr || (q < 0.12 && across < 0.6 && f % 2 === 0);
          const base = patch ? M : BODY;
          for (let z = 0; z < 3; z++) mark[z] = base[z] * (0.75 + 0.25 * ridge);
          l = c.clamp(lit); cr = mark[0]; cg = mark[1]; cb = mark[2];
        } else if (q > 0.8 && d < 0.006 + (q - 0.82) * 0.14 && bq * SEG - (SEG - 1) < 1.6) {
          // Tail: a translucent fan with rays.
          const ray = 0.6 + 0.4 * Math.sin(d * 600);
          l = 0.32 * ray; cr = BODY[0] * 0.85; cg = BODY[1] * 0.8; cb = BODY[2] * 0.8;
        }
        if (l > fl[i]) { fl[i] = l; fr[i] = cr; fg[i] = cg; fb[i] = cb; }
      }
    }

    // Caustics: thin bright lines where the light gathers, on the half-resolution grid, crossfaded so the loop closes.
    for (let y = 0, j = 0; y < wr; y++) for (let x = 0; x < wc; x++, j++) {
      const nx = ((x + 0.5) / wc) * W, ny = (y + 0.5) / wr;
      const cz = (T: number) => { const n = c.noise3(nx * 7, ny * 7, T * 0.35); return Math.pow(1 - Math.abs(n - 0.5) * 2, 7); };
      cs[j] = cz(tt) * (1 - s) + cz(tt - LOOP) * s;
    }
    // Compose: floor with caustics and shadows, bent by the ripples; koi under the surface; pads and petals on top.
    const sh = Math.max(1, Math.round(cols * 0.012)), shy = Math.max(1, Math.round(rows * 0.018));
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      let gxr = 0, gyr = 0;
      if (ripplesOn) {
        const X = Math.min(wc - 2, Math.max(1, x >> 1)), Y = Math.min(wr - 2, Math.max(1, y >> 1)), j = Y * wc + X;
        gxr = a[j + 1] - a[j - 1]; gyr = a[j + wc] - a[j - wc];
      }
      if (pad[i] > 0) {
        const p2 = pad[i];
        lum[i] = c.clamp(0.14 + 0.26 * p2); r[i] = PAD[0] + (PAD_LIT[0] - PAD[0]) * p2; g[i] = PAD[1] + (PAD_LIT[1] - PAD[1]) * p2; b[i] = PAD[2] + (PAD_LIT[2] - PAD[2]) * p2; layer[i] = 2; depth[i] = 0.05;
        continue;
      }
      if (pad[i] < 0) { lum[i] = 0.4; r[i] = PETAL[0]; g[i] = PETAL[1]; b[i] = PETAL[2]; layer[i] = 2; depth[i] = 0.05; continue; }
      // Refraction: the ripple's slope shifts what is seen below it.
      const bx = Math.min(cols - 1, Math.max(0, Math.round(x + gxr * 3))), by = Math.min(rows - 1, Math.max(0, Math.round(y + gyr * 3))), jb = by * cols + bx;
      if (fl[jb] > 0.05) {
        lum[i] = fl[jb] + Math.min(0.2, Math.abs(gxr + gyr) * 0.1); r[i] = fr[jb]; g[i] = fg[jb]; b[i] = fb[jb]; layer[i] = 0; depth[i] = 0.3;
        continue;
      }
      // Caustics: thin bright lines where the light gathers, crossfaded so the loop closes.
      // Read between the half-resolution samples, so the lines stay smooth.
      const qx = Math.min(wc - 1.001, Math.max(0, bx / 2 - 0.25)), qy = Math.min(wr - 1.001, Math.max(0, by / 2 - 0.25)), x0 = qx | 0, y0 = qy | 0, ax = qx - x0, ay = qy - y0, j0 = y0 * wc + x0;
      const caus = (cs[j0] * (1 - ax) + cs[j0 + 1] * ax) * (1 - ay) + (cs[j0 + wc] * (1 - ax) + cs[j0 + wc + 1] * ax) * ay;
      const shadow = x >= sh && y >= shy && fl[i - shy * cols - sh] > 0.1 ? 0.45 : 1;
      const fb2 = floor[jb], l = (0.05 + 0.1 * fb2 + 0.16 * caus) * shadow + Math.min(0.25, Math.abs(gxr) + Math.abs(gyr)) * 0.5;
      // Deep water stays dark: only the floor's high spots, the caustics and the ripples draw.
      if (l < 0.1) { lum[i] = 0; layer[i] = 1; depth[i] = 0.9; continue; }
      const k2 = c.clamp(caus * 1.4);
      lum[i] = c.clamp(l); r[i] = (WATER[0] + (FLOOR[0] - WATER[0]) * fb2) * (1 - k2) + CAUSTIC[0] * k2; g[i] = (WATER[1] + (FLOOR[1] - WATER[1]) * fb2) * (1 - k2) + CAUSTIC[1] * k2; b[i] = (WATER[2] + (FLOOR[2] - WATER[2]) * fb2) * (1 - k2) + CAUSTIC[2] * k2;
      layer[i] = 1; depth[i] = 0.8;
    }
    // On a light page everything gets a little more ink, to keep the contrast it has on black.
    if (c.paper) for (let i = 0; i < cols * rows; i++) lum[i] = Math.min(1, lum[i] * 1.25);
    if (o.safeArea) for (let i = 0; i < cols * rows; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function KoiPond(props: KoiPondProps) {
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
      <AsciiStage {...stage} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Koi gliding through a still pond under lily pads"} />
    </div>
  );
}
