"use client";
// AsciiUI · Koi sun · https://asciiui.site/animations/koi-sun
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "koi-sun",
  name: "Koi sun",
  job: "Hero backgrounds",
  use: "Two red and white koi circle a painted red sun above still water",
  description: "A Japanese ink-and-wash scene in fine, colourful glyphs on warm paper. Two red and white koi with long flowing fins swim a slow circle around a mottled red sun, their bodies rippling and their scales catching the light. Pink mist drifts behind them, a maple branch sways in the corner, a mossy rock sits at the water's edge, petals float on the surface and rings spread across the water wherever your pointer touches it. The left side stays calm for your headline.",
  tags: ["koi", "fish", "japanese", "sun", "water", "maple", "ink", "light", "red", "colourful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type KoiSunProps = PieceProps & {
  /** How fast the koi circle the sun, 0 to 2. */
  swim?: number;
  /** How many petals float and fall, 0 to 2. */
  petals?: number;
  /** The paper behind the glyphs. Pass transparent to draw on your own page instead. */
  paperColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { swim: 1, petals: 1, paperColor: "#F7EEE8" };

type Live = KoiSunProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const TAU = Math.PI * 2;

const SW = 16 / 9, FOCUS = 1.2, SX = 1.28, SY = 0.49, SR = 0.2, R = 0.29, L = 0.64, W = 0.07, WATER = 0.74;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  paper: hex("#C8B4AC"), sun: hex("#D8262A"), sunHi: hex("#EE5A4A"), sunLo: hex("#A8141C"), mist: hex("#EBA49C"),
  body: hex("#E8E0DE"), bodyLo: hex("#A89894"), line: hex("#5A4A48"), red: hex("#F2481C"), redLo: hex("#B8240E"), redHi: hex("#FF7A3A"), eye: hex("#1A1414"),
  fin: hex("#FFFFFF"), finLo: hex("#A8A09E"), water: hex("#D8CCCA"), ripple: hex("#A89A9A"), petal: hex("#F07A80"), petalHi: hex("#FAB4B0"),
  rock: hex("#6E625A"), rockHi: hex("#A8988A"), rockLo: hex("#3A322E"), moss: hex("#7A8A3A"), maple: hex("#D8241A"), mapleHi: hex("#FF5A2A"), branch: hex("#4A2A1E"),
};
const LEAVES = [[1.5, 0.03], [1.57, 0.08], [1.64, 0.03], [1.68, 0.13], [1.75, 0.07], [1.76, 0.19], [1.62, 0.17], [1.7, 0.25]] as const;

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

type Hit = [number, number, RGB, number];

function createField() {
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0), orbit = 0, wind = 0;
  const rings: { x: number; y: number; t: number }[] = [];
  let lastRing = -9;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, dt, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), swim = c.clamp(o.swim, 0, 2), petals = c.clamp(o.petals, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); }
    const vw = w * k, mid = Math.min(Math.max(FOCUS, vw / 2), SW - vw / 2);
    for (let x = 0; x < cols; x++) cx[x] = mid + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const X = (sx: number) => (((sx - mid) / k + w / 2) / w) * cols - 0.5, Y = (sy: number) => (1 - (1 - sy) / k) * rows - 0.5;
    const put = (i: number, a: number, s: number, col: RGB, d = 0.5) => {
      const m = 0.96 - 0.36 * c.clamp(s), pale = paper && d < 0.9 ? 1 - 0.45 * sst(170, 250, 0.3 * col[0] + 0.59 * col[1] + 0.11 * col[2]) : 1;
      lum[i] = c.clamp(paper ? a * pale * (0.8 + 0.2 * s) : a * (0.95 - 0.5 * s));
      r[i] = col[0] * m; g[i] = col[1] * m; b[i] = col[2] * m; depth[i] = d; layer[i] = 0;
    };
    const box = (x0: number, y0: number, x1: number, y1: number, fn: (i: number, sx: number, sy: number) => void) => {
      const a0 = Math.max(0, Math.floor(X(x0))), a1 = Math.min(cols - 1, Math.ceil(X(x1))), b0 = Math.max(0, Math.floor(Y(y0))), b1 = Math.min(rows - 1, Math.ceil(Y(y1)));
      for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) fn(y * cols + x, cx[x], cy[y]);
    };

    const px = mid + (((pointer.x + 0.5) / cols) * w - w / 2) * k, py = 1 - (1 - (pointer.y + 0.5) / rows) * k;
    const nearSun = pointer.inside && Math.hypot(px - SX, py - SY) < 0.4 ? 1 : 0;
    orbit += dt * swim * (0.12 + 0.1 * nearSun); wind += dt;
    // Rings on the water: one every so often where the pointer is, and a few of the koi's own.
    if (pointer.inside && py > WATER && t - lastRing > 0.35) { rings.push({ x: px, y: py, t }); lastRing = t; }
    while (rings.length && t - rings[0].t > 4) rings.shift();

    /** One koi on the circle round the sun: u runs from the snout (0) to the tail fin (1.15), n across the body. */
    const koi = (sx: number, sy: number, head: number, id: number): Hit | null => {
      const dx = sx - SX, dy = sy - SY, rho = Math.hypot(dx, dy);
      if (rho < R - 0.24 || rho > R + 0.3) return null;
      const th = Math.atan2(dy, dx), delta = (((head - th) % TAU) + TAU) % TAU, u = (delta * R) / L;
      if (u > 1.2) return null;
      const wave = 0.012 * Math.sin(u * 7 - orbit * 18 - id * 2) * u, v = rho - R - 0.13 * (u - 0.35) - wave;
      // Long flowing tail fin, two lobes with fine rays.
      if (u > 0.78) {
        const f = (u - 0.78) / 0.42, spread = W * (0.25 + 1.8 * f) * (1 + 0.15 * Math.sin(f * 6 - orbit * 25));
        if (Math.abs(v) < spread && f < 1 - 0.25 * Math.abs(v / spread) ** 2) {
          const ray = Math.sin(Math.atan2(v, f * 0.3) * 30) > 0.55, rim = Math.abs(v) > spread * 0.9;
          return ray || rim ? [0.45 + 0.4 * (1 - f), 0.5, C.finLo, 0.9] : [0.22, 0.1, C.fin, 0.9];
        }
        return null;
      }
      const half = W * Math.sin(Math.PI * Math.min(1, (u + 0.06) / 0.86)) ** 0.65 * (1 - 0.55 * sst(0.45, 0.8, u)), n = v / Math.max(half, 1e-4);
      // Pectoral and pelvic fins fanning out on both sides, beating gently.
      if (Math.abs(n) > 1) {
        for (const [fu, len, wid] of [[0.2, 0.15, 0.045], [0.5, 0.08, 0.025]] as const) {
          const beat = 0.25 * Math.sin(orbit * 22 + id + fu * 9), au = (u - fu) * L, av = Math.abs(v) - half;
          const ang = 0.9 + beat, along = au * -Math.cos(ang) + av * Math.sin(ang), across = au * Math.sin(ang) + av * Math.cos(ang);
          if (along > 0 && along < len && Math.abs(across) < wid * Math.sin(Math.PI * along / len) ** 0.5) {
            const ray = Math.sin(Math.atan2(across, along) * 40) > 0.55;
            return ray ? [0.6, 0.5, C.finLo, 0.9] : [0.22, 0.1, C.fin, 0.9];
          }
        }
        return null;
      }
      // Eye, mouth and barbels at the head.
      const ue = 0.075;
      if (Math.hypot((u - ue) * L, v - half * 0.35) < 0.008) return [1, 0.95, C.eye, 0.9];
      if (u < 0.015 && Math.abs(v) < half * 0.5) return [0.9, 0.7, C.bodyLo, 0.9];
      // Kohaku pattern: red patches with scales on a white body, soft grey at the belly edge.
      const patch = c.noise2(u * 9 + id * 7, n * 1.4 + id * 3) + (u < 0.13 ? 0.4 : 0) - (u > 0.68 ? 0.5 : 0);
      const edge = Math.abs(n), shade = sst(0.3, 1, edge) * (n > 0 ? 1 : 0.7);
      if (edge > 0.84) return [1, 0.75, C.line, 0.9];
      if (patch > -0.02) {
        const scale = Math.sin(u * L * 520 + Math.abs(n) * 6) * Math.sin(n * 14) > 0.35;
        return [1, 0.2 + 0.4 * shade + (scale ? 0.2 : 0), scale ? C.redLo : patch > 0.4 ? C.red : C.redHi, 0.9];
      }
      const scale = Math.sin(u * L * 520 + Math.abs(n) * 6) * Math.sin(n * 14) > 0.6;
      return [0.85 + 0.15 * shade, 0.1 + 0.55 * shade + (scale ? 0.15 : 0), mixc(C.body, C.bodyLo, shade * 0.7 + (scale ? 0.2 : 0)), 0.9];
    };

    const headA = -0.35 + orbit, headB = Math.PI - 0.35 + orbit;
    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        // The two koi, over everything else.
        const fish = koi(sx, sy, headA, 0) ?? koi(sx, sy, headB, 1);
        if (fish) { put(i, fish[0], fish[1], fish[2], fish[3]); continue; }
        // The mossy rock at the bottom left.
        const rockTop = 0.66 + 0.02 * Math.sin(sx * 25) + 0.025 * c.noise2(sx * 30, 1) + 0.2 * sst(0.14, 0.4, sx);
        if (sx < 0.4 && sy > rockTop && sy < WATER + 0.12 - 0.08 * sst(0.2, 0.4, sx)) {
          const lit = c.clamp(0.6 - (sy - rockTop) * 6 + 0.3 * c.noise2(sx * 60, sy * 60));
          if (sy - rockTop < 0.012 && c.noise2(sx * 90, 2) > -0.2) { put(i, 1, 0.45, C.moss, 0.4); continue; }
          put(i, 1, 0.75 - 0.5 * lit, mixc(C.rockLo, C.rockHi, lit), 0.4); continue;
        }
        if (sy > WATER) {
          // Still water: pale with soft rings, a red reflection of the sun and the rock's dark reflection.
          const wy = (sy - WATER) / (1 - WATER);
          let ring = 0;
          for (const q of rings) { const age = t - q.t; if (age < 0) continue; const rr = 0.02 + age * 0.09, d = Math.abs(Math.hypot(sx - q.x, (sy - q.y) * 4.5) - rr); if (d < 0.004) ring = Math.max(ring, 1 - age / 4); }
          for (let n = 0; n < 4; n++) { const rr = ((orbit * 0.4 + n * 0.25) % 1) * 0.42, d = Math.abs(Math.hypot(sx - 1.42, (sy - 0.84) * 4.5) - rr); if (d < 0.003) ring = Math.max(ring, 0.7 * (1 - rr / 0.42)); }
          const refl = Math.exp(-(((sx - SX) / 0.16) ** 2)) * sst(0.15, 0, wy) * (0.6 + 0.4 * Math.sin(sy * 300 + wind * 2));
          const rockRefl = sx < 0.36 && sy < WATER + 0.2 - sx * 0.4 && Math.sin(sy * 400 + sx * 20) > -0.3;
          if (ring > 0.1) { put(i, 0.55 + 0.4 * ring, 0.4, C.ripple, 0.7); continue; }
          if (rockRefl) { put(i, 0.55, 0.7, C.rockLo, 0.7); continue; }
          if (refl > 0.2) { put(i, 0.3 + 0.5 * refl, 0.3, mixc(C.mist, C.sun, refl), 0.7); continue; }
          put(i, 0.18 + 0.12 * Math.max(0, Math.sin(sy * 520 + Math.sin(sx * 9 + wind) * 2)) * (1 - wy * 0.5), 0.3, C.water, 0.9); continue;
        }
        // The painted sun: mottled red with a soft, grainy edge.
        const ds = Math.hypot(sx - SX, sy - SY) / SR;
        const ragged = 1 + 0.03 * c.noise2(Math.atan2(sy - SY, sx - SX) * 4, 3);
        if (ds < ragged) {
          const wash = c.fbm(sx * 14, sy * 14, 1, 3), grain = c.hash(x * 5, y * 3);
          put(i, 1 - 0.3 * sst(0.85, 1, ds / ragged) * grain, 0.2 + 0.35 * wash, wash > 0.18 ? C.sunHi : wash < -0.2 ? C.sunLo : C.sun, 0.8); continue;
        }
        // Pink mist behind the koi, drifting slowly.
        const mist = c.fbm(sx * 4 - wind * 0.01, sy * 9, 2, 4) + 0.5 - 2.2 * Math.abs(sy - 0.33) - 5 * Math.max(0, Math.abs(sx - 1.05) - 0.16) - 3 * Math.max(0, sx - 1.5);
        if (mist > 0.05) { put(i, 0.25 + 0.4 * mist, 0.2, C.mist, 0.9); continue; }
        put(i, 0.02 + 0.03 * c.hash(x * 3, y * 7), 0.3, C.paper, 0.95);
      }
    }

    // The maple branch at the top right, its leaves swaying.
    const sway = 0.006 * Math.sin(wind * 0.8);
    box(1.4, 0, 1.8, 0.3, (i, sx, sy) => {
      for (const [lx0, ly0] of LEAVES) {
        const lx = lx0 + sway * (1.8 - lx0) * 3, ly = ly0, d = Math.hypot(sx - lx, sy - ly), ang = Math.atan2(sy - ly, sx - lx) + 0.3;
        const lobe = 0.032 * (0.55 + 0.45 * Math.abs(Math.cos(2.5 * ang))) * (Math.abs(Math.cos(2.5 * ang)) > 0.95 ? 1.15 : 1);
        if (d < lobe) { const vein = Math.abs(Math.sin(2.5 * ang)) < 0.08; put(i, 1, vein ? 0.6 : 0.15 + 0.3 * (d / lobe), vein ? C.redLo : d / lobe > 0.6 ? C.maple : C.mapleHi, 0.3); return; }
      }
      const bend = 0.22 - (sx - 1.3) * -0.32 + 0.02 * Math.sin(sx * 12);
      if (sx > 1.45 && Math.abs(sy - (0.01 + (sx - 1.45) * 0.3) - sway) < 0.004 + 0.006 * (sx - 1.45) / 0.35 && bend > 0) put(i, 1, 0.8, C.branch, 0.3);
    });
    // Petals floating on the water and drifting down through the air, pushed by the pointer.
    for (let q = 0; q < Math.round(18 * petals); q++) {
      const air = q % 3 === 0, ph = (t * (air ? 0.03 : 0.006) * (0.6 + c.hash(q, 1)) + c.hash(q, 2)) % 1;
      let qx = air ? 1.75 - ph * 1.2 + 0.03 * Math.sin(ph * 14 + q) : 0.3 + 1.45 * ((c.hash(q, 3) + ph) % 1);
      const qy = air ? 0.05 + ph * 0.7 : WATER + 0.02 + 0.2 * c.hash(q, 4);
      const push = pointer.inside ? Math.exp(-((qx - px) ** 2 + (qy - py) ** 2) / 0.006) : 0;
      qx += push * 0.03 * Math.sign(qx - px || 1);
      const a = c.hash(q, 5) * 3 + (air ? t : 0), L2 = 0.014;
      box(qx - L2, qy - L2, qx + L2, qy + L2, (i, sx, sy) => {
        const ddx = sx - qx, ddy = (sy - qy) * (air ? 1 : 2.2), uu = ddx * Math.cos(a) + ddy * Math.sin(a), vv = -ddx * Math.sin(a) + ddy * Math.cos(a);
        if ((uu / L2) ** 2 + (vv / (L2 * 0.45)) ** 2 < 1) put(i, 1, 0.2, uu > 0 ? C.petal : C.petalHi, 0.1);
      });
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.65 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function KoiSun(props: KoiSunProps) {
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
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Two red and white koi with long flowing fins circle a painted red sun above still water, with pink mist, a maple branch, a mossy rock and floating petals, drawn in coloured text characters"} />
    </div>
  );
}
