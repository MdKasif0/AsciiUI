"use client";
// AsciiUI · Tentacle field · https://asciiui.site/animations/tentacle-field
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "tentacle-field",
  name: "Tentacle field",
  job: "Hero backgrounds",
  use: "Giant red tentacles rise and curl out of a misty meadow at golden dawn",
  description: "A surreal dawn in fine, colourful glyphs. Three giant red tentacles rise out of a misty meadow, curling slowly, rim-lit gold on the sun side and lined with pale suckers on the inside of each curl. Pine silhouettes fade into layers of fog, a low sun burns through the haze, mist rolls across their bases and golden grass sways in the foreground. The tentacles lean towards your pointer. The left side stays calm for your headline.",
  tags: ["tentacles", "octopus", "surreal", "dawn", "fog", "forest", "meadow", "dark", "red", "colourful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type TentacleFieldProps = PieceProps & {
  /** How much the tentacles sway and curl, 0 to 2. */
  sway?: number;
  /** How thick the rolling ground mist is, 0 to 2. */
  mist?: number;
  /** The dark behind the glyphs. Pass transparent to draw on your own page instead. */
  skyColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { sway: 1, mist: 1, skyColor: "#1E2422" };

type Live = TentacleFieldProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

const SW = 16 / 9, FOCUS = 1.2, SUNX = 1.46, SUNY = 0.44, N = 120;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  skyTop: hex("#728A8C"), skyMid: hex("#C2C4AA"), skyWarm: hex("#F2C27A"), sun: hex("#FFF2C8"), fog: hex("#B8B8A0"), fogWarm: hex("#E8C890"),
  pine: hex("#26302C"), pineFar: hex("#8A948A"), ground: hex("#3A3A24"), grass: hex("#C89A3A"), grassHi: hex("#F2CC66"), grassLo: hex("#5A4A1E"),
  rock: hex("#5A5A50"), rockHi: hex("#A89E86"), skin: hex("#C8361E"), skinLo: hex("#5A0E0A"), skinHi: hex("#F2683A"), rim: hex("#FFD27A"),
  sucker: hex("#F4BCA2"), suckerLo: hex("#A8584A"), pore: hex("#6A1A14"),
};
/** Each tentacle: root x, root y, length, base radius, start angle, curl, phase. Drawn back to front. */
const ARMS = [[1.02, 0.92, 0.56, 0.062, -1.45, -2.4, 0], [1.66, 0.9, 0.54, 0.06, -1.72, 2.6, 2.1], [1.24, 0.98, 0.74, 0.088, -1.5, -2.1, 4.2]] as const;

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

/** A pine silhouette: tiers that widen towards the bottom of each. */
const pine = (sx: number, sy: number, px: number, base: number, h: number, w: number) => {
  const f = (sy - (base - h)) / h;
  if (f < 0 || f > 1) return false;
  const tier = (f * 7) % 1, half = w * f * (0.55 + 0.45 * tier);
  return Math.abs(sx - px) < half + (f > 0.95 ? 0.003 : 0);
};

function createField() {
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0), best = new Float32Array(0), own = new Int8Array(0), an = new Float32Array(0), as = new Float32Array(0), drift = 0, lean = 0;
  const px = new Float32Array(N), py = new Float32Array(N), tx = new Float32Array(N), ty = new Float32Array(N);

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, dt, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), sway = c.clamp(o.sway, 0, 2), mist = c.clamp(o.mist, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) {
      key = kk; const n = cols * rows;
      veil = new Float32Array(n); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows);
      best = new Float32Array(n); own = new Int8Array(n); an = new Float32Array(n); as = new Float32Array(n);
    }
    const vw = w * k, mid = Math.min(Math.max(FOCUS, vw / 2), SW - vw / 2);
    for (let x = 0; x < cols; x++) cx[x] = mid + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const X = (sx: number) => (((sx - mid) / k + w / 2) / w) * cols - 0.5, Y = (sy: number) => (1 - (1 - sy) / k) * rows - 0.5;
    const put = (i: number, v: number, col: RGB, d = 0.5) => {
      lum[i] = c.clamp(paper ? 1 - v : v);
      const m = paper ? 0.55 : 1;
      r[i] = col[0] * m; g[i] = col[1] * m; b[i] = col[2] * m; depth[i] = d; layer[i] = 0;
    };

    drift += dt;
    const ptx = mid + (((pointer.x + 0.5) / cols) * w - w / 2) * k;
    lean += ((pointer.inside ? c.clamp((ptx - 1.28) * 0.6, -0.3, 0.3) : 0) - lean) * Math.min(1, dt * 1.5);

    // Tentacles: integrate each centreline from its root, then stamp it into the cells as a run of discs, nearest disc wins.
    best.fill(9); own.fill(-1);
    ARMS.forEach(([rx, ry, len, r0, a0, curl, ph], id) => {
      const step = len / (N - 1), wave = sway * (0.5 * Math.sin(t * 0.55 + ph) + 0.25 * Math.sin(t * 1.1 + ph * 1.7));
      let ang = a0 + lean + 0.12 * sway * Math.sin(t * 0.4 + ph), x = rx, y = ry;
      for (let j = 0; j < N; j++) {
        const s = j / (N - 1);
        px[j] = x; py[j] = y; tx[j] = Math.cos(ang); ty[j] = Math.sin(ang);
        // Curvature grows towards the tip, so each arm ends in a tight curl that opens and closes.
        const kap = (curl + 0.6 * wave) * (0.12 + 16 * s ** 5) + 0.7 * Math.sin(s * 5 + t * 0.7 + ph) * sway * s;
        ang += kap * step; x += Math.cos(ang) * step; y += Math.sin(ang) * step;
      }
      const inner = Math.sign(curl);
      for (let j = 0; j < N; j++) {
        const s = j / (N - 1), rad = r0 * (1 - s) ** 0.85 + 0.0035, ox = px[j], oy = py[j];
        const a0x = Math.max(0, Math.floor(X(ox - rad))), a1x = Math.min(cols - 1, Math.ceil(X(ox + rad))), b0 = Math.max(0, Math.floor(Y(oy - rad))), b1 = Math.min(rows - 1, Math.ceil(Y(oy + rad)));
        for (let yy = b0; yy <= b1; yy++) for (let xx = a0x; xx <= a1x; xx++) {
          const i = yy * cols + xx, dx = cx[xx] - ox, dy = cy[yy] - oy, d = Math.hypot(dx, dy) / rad;
          if (d >= 1) continue;
          if (own[i] === id ? d < best[i] : own[i] < id) { best[i] = d; own[i] = id; an[i] = (dx * -ty[j] + dy * tx[j]) / rad * inner; as[i] = s * len; }
        }
      }
    });

    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        if (own[i] >= 0) {
          // Skin: lit from the sun on the right, rim-lit at the edge, suckers in rows along the inside of the curl.
          const n = an[i], al = as[i], id = own[i], r0 = ARMS[id][3], z = Math.sqrt(Math.max(0, 1 - n * n));
          const side = -n * ARMS[id][5] > 0 ? 1 : -1, lit = c.clamp(0.25 + 0.55 * z + 0.35 * side * Math.abs(n) * Math.sign(ARMS[id][5]));
          if (n > 0.25) {
            const pitch = 0.014 + r0 * 0.45 * (1 - al / ARMS[id][2]), u = ((al / pitch) % 1) - 0.5, v = (n - 0.62) / 0.3;
            const sd = Math.hypot(u * 2, v);
            if (sd < 1) { put(i, sd < 0.45 ? 0.35 : 0.6 + 0.3 * (1 - sd), sd < 0.45 ? C.pore : sd < 0.75 ? C.sucker : C.suckerLo, 0.3); continue; }
          }
          const mott = c.noise2(al * 60, n * 3 + id * 5), rim = Math.abs(n) > 0.82 && lit > 0.35;
          if (rim) { put(i, 0.85, C.rim, 0.3); continue; }
          put(i, 0.3 + 0.55 * lit + 0.08 * mott, lit > 0.72 ? C.skinHi : lit > 0.3 ? mixc(C.skin, C.skinHi, mott * 0.4 + 0.2) : C.skinLo, 0.3); continue;
        }
        const sunD = Math.hypot((sx - SUNX) * 1.1, sy - SUNY), glow = Math.exp(-sunD * 4.2);
        // The foreground: golden grass blades that sway, over dark ground, and two rocks.
        const gTop = 0.86 + 0.03 * Math.sin(sx * 7) + 0.02 * c.noise2(sx * 20, 0);
        const rockA = ((sx - 0.42) / 0.12) ** 2 + ((sy - 0.95) / 0.07) ** 2 < 1, rockB = ((sx - 1.7) / 0.09) ** 2 + ((sy - 0.93) / 0.05) ** 2 < 1;
        if ((rockA || rockB) && sy > 0.88) { const lit = c.clamp(0.7 - (sy - 0.88) * 8 + (sx % 0.2) * 1.5); put(i, 0.35 + 0.4 * lit, mixc(C.rock, C.rockHi, lit * 0.7), 0.4); continue; }
        if (sy > gTop - 0.09) {
          const bend = Math.sin(drift * 1.2 + sx * 3) * 0.02 * sway * (1 - (sy - gTop + 0.09) * 4), blade = Math.sin((sx + bend) * 520 + c.noise2(sx * 30, 1) * 6);
          const h = 0.04 + 0.08 * (0.5 + 0.5 * c.noise2(sx * 40, 2));
          if (blade > 0.3 && sy > gTop - h) { const hi = sy < gTop - h * 0.5; put(i, 0.5 + 0.35 * (hi ? 1 : 0) + 0.2 * glow, hi ? C.grassHi : C.grass, 0.5); continue; }
          if (sy > gTop) { put(i, 0.22 + 0.1 * c.noise2(sx * 50, sy * 50), mixc(C.ground, C.grassLo, 0.5), 0.6); continue; }
        }
        // The meadow behind, catching the light.
        const mTop = 0.74 + 0.02 * Math.sin(sx * 4 + 1);
        if (sy > mTop) { const f = (sy - mTop) / 0.15; put(i, 0.3 + 0.25 * glow + 0.08 * Math.sin(sx * 200 + sy * 40), mixc(mixc(C.fogWarm, C.grass, f), C.ground, f * 0.6), 0.7); continue; }
        // Pines in three rows, fading into the fog with distance.
        let tree = -1;
        for (let row = 0; row < 3 && tree < 0; row++) {
          const sp = [0.11, 0.08, 0.06][row], base = [0.8, 0.74, 0.7][row];
          const cell = Math.floor(sx / sp + row * 0.37);
          for (const q of [cell - 1, cell, cell + 1]) {
            if (c.hash(q, row) < 0.35 && row > 0) continue;
            const pxq = (q + 0.5 + (c.hash(q, row + 9) - 0.5) * 0.6 - row * 0.37) * sp, h = [0.42, 0.28, 0.2][row] * (0.7 + 0.5 * c.hash(q, row + 3));
            if (pine(sx, sy, pxq, base, h, h * 0.24)) { tree = row; break; }
          }
        }
        if (tree >= 0) { const f = [0.05, 0.4, 0.68][tree] + 0.3 * glow; put(i, [0.5, 0.42, 0.42][tree] + 0.2 * glow, mixc(C.pine, mixc(C.pineFar, C.fogWarm, glow), f), 0.75 + tree * 0.05); continue; }
        // Sky: cool grey-teal above, warming to gold round the low sun, with long bands of haze.
        const haze = c.fbm(sx * 2 - drift * 0.01, sy * 10, 7, 3);
        const sky = mixc(mixc(C.skyTop, C.skyMid, sst(0, 0.65, sy)), C.skyWarm, Math.min(1, glow * 1.6));
        if (sunD < 0.065) { put(i, 1, C.sun, 0.95); continue; }
        put(i, 0.36 + 0.2 * sst(0.1, 0.7, sy) + 0.5 * glow + 0.1 * haze, mixc(sky, C.sun, glow * 0.4), 0.95);
      }
    }

    // Rolling ground mist over the tentacles' roots and the meadow, thicker low down.
    if (mist > 0) for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y], band = sst(0.62, 0.84, sy) * (1 - sst(0.92, 1, sy));
      if (band <= 0) { i += cols; continue; }
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x], f = c.clamp(band * mist * 0.85 * (0.5 + c.fbm(sx * 3 - drift * 0.03, sy * 12, 11, 3)));
        if (f < 0.05) continue;
        const fogC = mixc(C.fog, C.fogWarm, Math.exp(-Math.abs(sx - SUNX) * 2));
        r[i] += (fogC[0] * (paper ? 0.55 : 1) - r[i]) * f; g[i] += (fogC[1] * (paper ? 0.55 : 1) - g[i]) * f; b[i] += (fogC[2] * (paper ? 0.55 : 1) - b[i]) * f;
        lum[i] += (0.6 - lum[i]) * f * 0.7;
      }
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.65 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function TentacleField(props: TentacleFieldProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.skyColor }}>
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Three giant red tentacles with pale suckers rise and curl out of a misty meadow at golden dawn, with pines fading into fog and golden grass in front, drawn in coloured text characters"} />
    </div>
  );
}
