"use client";
// AsciiUI · Lantern bridge · https://asciiui.site/animations/lantern-bridge
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "lantern-bridge",
  name: "Lantern bridge",
  job: "Hero backgrounds",
  use: "A traveller on a red bridge looks out at a lit hillside inn at dusk",
  description: "A storybook dusk in fine, colourful glyphs. A young traveller in a teal coat and a yellow scarf stands at a red lacquered bridge rail, seen from behind, looking across a lake at a tiered inn whose windows glow on a hill. Pink clouds drift through a deep blue sky, a paper lantern sways and glows by a post, cherry blossom frames the corners and petals fall, and the scarf lifts in the breeze. The lantern brightens and the petals swirl near your pointer. The left side stays calm for your headline.",
  tags: ["illustration", "anime", "dusk", "lantern", "bridge", "cherry blossom", "film", "story", "dark", "colourful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type LanternBridgeProps = PieceProps & {
  /** How many blossom petals fall, 0 to 2. */
  petals?: number;
  /** How brightly the lantern and the windows glow, 0 to 2. */
  glow?: number;
  /** The dark behind the glyphs. Pass transparent to draw on your own page instead. */
  skyColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { petals: 1, glow: 1, skyColor: "#1C2238" };

type Live = LanternBridgeProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const E = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;

const SW = 16 / 9, FOCUS = 1.05, LX = 1.6, LY = 0.24, HX = 1.3;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  skyTop: hex("#33406A"), skyMid: hex("#6E6A9A"), skyLow: hex("#F0A6A0"), cloud: hex("#F6A8B4"), cloudHi: hex("#FFD8CC"), cloudLo: hex("#8A6A96"),
  hill: hex("#2C4448"), hillLo: hex("#1A2A30"), roof: hex("#3E7A72"), roofHi: hex("#8CC4B0"), wall: hex("#7A3A2E"), win: hex("#FFC870"), winHi: hex("#FFF0B0"),
  far: hex("#6A7090"), lake: hex("#4A5478"), lakeHi: hex("#F2A8A4"), rail: hex("#C8342A"), railHi: hex("#FF7A5A"), railLo: hex("#5A1414"), post: hex("#6A2A22"),
  lantern: hex("#FFB050"), lanternHi: hex("#FFE8A8"), cap: hex("#3A2018"), blossom: hex("#F8A0BC"), blossomHi: hex("#FFD8E4"), twig: hex("#4A2A2A"),
  hair: hex("#4A2E22"), hairHi: hex("#8A5A3A"), coat: hex("#2E8A84"), coatHi: hex("#6ACAB8"), coatLo: hex("#164644"), scarf: hex("#F4C430"), scarfLo: hex("#B8821A"), pack: hex("#C27A34"), packLo: hex("#6A3A14"),
};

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

const hillTop = (sx: number) => 0.6 - 0.24 * Math.exp(-(((sx - HX) / 0.3) ** 2)) - 0.02 * Math.sin(sx * 9);
const railTop = (sx: number) => 0.86 - 0.085 * sx;
/** The inn's tiers: wall half-width, wall top, wall bottom, roof half-width, roof height. */
const TIERS = [[0.19, 0.42, 0.52, 0.24, 0.035], [0.14, 0.34, 0.42, 0.18, 0.032], [0.09, 0.27, 0.34, 0.13, 0.03]] as const;

function createField() {
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0), drift = 0, bright = 0;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, dt, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), petals = c.clamp(o.petals, 0, 2), glow = c.clamp(o.glow, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); }
    const vw = w * k, mid = Math.min(Math.max(FOCUS, vw / 2), SW - vw / 2);
    for (let x = 0; x < cols; x++) cx[x] = mid + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const X = (sx: number) => (((sx - mid) / k + w / 2) / w) * cols - 0.5, Y = (sy: number) => (1 - (1 - sy) / k) * rows - 0.5;
    const put = (i: number, v: number, col: RGB, d = 0.5) => {
      lum[i] = c.clamp(paper ? 1 - v : v);
      const m = paper ? 0.55 : 1;
      r[i] = col[0] * m; g[i] = col[1] * m; b[i] = col[2] * m; depth[i] = d; layer[i] = 0;
    };
    const box = (x0: number, y0: number, x1: number, y1: number, fn: (i: number, sx: number, sy: number) => void) => {
      const a0 = Math.max(0, Math.floor(X(x0))), a1 = Math.min(cols - 1, Math.ceil(X(x1))), b0 = Math.max(0, Math.floor(Y(y0))), b1 = Math.min(rows - 1, Math.ceil(Y(y1)));
      for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) fn(y * cols + x, cx[x], cy[y]);
    };

    drift += dt;
    const px = mid + (((pointer.x + 0.5) / cols) * w - w / 2) * k, py = 1 - (1 - (pointer.y + 0.5) / rows) * k;
    bright += ((pointer.inside && Math.hypot(px - LX, py - LY) < 0.3 ? 1 : 0) - bright) * Math.min(1, dt * 3);
    const swing = 0.12 * Math.sin(t * 1.1) + 0.04 * Math.sin(t * 2.3), lx = LX + Math.sin(swing) * 0.09, ly = LY + (1 - Math.cos(swing)) * 0.09;
    const lamp = (0.75 + 0.25 * Math.sin(t * 7) * Math.sin(t * 3.1) * 0.4) * (0.6 + 0.4 * glow) + 0.35 * bright;

    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x], halo = Math.exp(-((sx - lx) ** 2 + (sy - ly) ** 2) / 0.02) * lamp;
        // The rail and its posts and balusters, in front of the lake.
        const rt = railTop(sx);
        if (sy > rt && sy < rt + 0.04) {
          const f = (sy - rt) / 0.04, lit = sst(0.5, 0.05, f) + 0.5 * halo;
          put(i, 0.55 + 0.4 * lit, f < 0.18 ? C.railHi : f > 0.8 ? C.railLo : mixc(C.rail, C.railHi, lit * 0.5), 0.3); continue;
        }
        const postX = [0.12, 0.62, 1.12, 1.62].find((q) => Math.abs(sx - q) < 0.03);
        if (postX !== undefined && sy > railTop(postX) - 0.05) {
          const n = (sx - postX) / 0.03, cap = sy < railTop(postX) - 0.035;
          put(i, cap ? 0.8 : 0.45 + 0.35 * (n > 0.3 ? 1 : 0) + 0.3 * halo, cap ? C.railHi : n > 0.3 ? C.rail : C.railLo, 0.3); continue;
        }
        if (sy > rt + 0.04 && Math.abs(((sx * 9) % 1) - 0.5) < 0.12) { put(i, 0.4 + 0.2 * halo, C.railLo, 0.35); continue; }
        if (sy > rt + 0.04 && sy > rt + 0.12 && sy < rt + 0.14) { put(i, 0.5, C.rail, 0.35); continue; }
        // The post at the right edge that holds the lantern's beam.
        if (sx > 1.72 || (sy > 0.09 && sy < 0.115 && sx > 1.48)) { put(i, 0.35 + 0.3 * halo + 0.1 * Math.sin(sy * 200), C.post, 0.4); continue; }
        // The hill, the inn and its glowing windows.
        const ht = hillTop(sx);
        let inn = false;
        for (const [ww, top, bot, rw, rh] of TIERS) {
          const dx = Math.abs(sx - HX), eave = rh * (1 - (dx / rw) ** 2) + 0.012 * (dx / rw) ** 6;
          if (dx < rw && sy > top - eave && sy < top + 0.006) {
            const tile = Math.sin(sx * 400) > 0.3;
            put(i, 0.45 + 0.2 * (tile ? 1 : 0) + 0.3 * sst(top - 0.006, top + 0.004, sy), sy > top - 0.006 ? C.roofHi : C.roof, 0.6); inn = true; break;
          }
          if (dx < ww && sy >= top && sy < bot) {
            const wx = ((sx - HX) / 0.03) % 1, wy = ((sy - top) / (bot - top)), lit = Math.abs(wx) > 0.25 && Math.abs(wx) < 0.8 && wy > 0.25 && wy < 0.75;
            const flick = c.hash(Math.floor(sx / 0.03), Math.floor(sy * 50)) > 0.15;
            if (lit && flick) put(i, (0.65 + 0.3 * Math.sin(t * 2 + sx * 40) * 0.2) * (0.7 + 0.3 * glow), wy > 0.45 ? C.win : C.winHi, 0.6);
            else put(i, 0.3, C.wall, 0.6);
            inn = true; break;
          }
        }
        if (inn) continue;
        if (Math.abs(sx - HX) < 0.004 && sy > 0.19 && sy < 0.24) { put(i, 0.6, C.roofHi, 0.6); continue; }
        if (sy > ht && sx > 0.85) {
          const tree = c.noise2(sx * 60, sy * 60) > 0.1 && sy < ht + 0.05;
          const glint = c.hash(x, y) > 0.985 ? 0.6 : 0;
          put(i, 0.22 + 0.15 * (tree ? 1 : 0) + glint, glint ? C.win : tree ? C.hill : C.hillLo, 0.7); continue;
        }
        // The lake and the far blue mountains on the left.
        const far = 0.55 + 0.035 * Math.sin(sx * 5 + 1) + 0.01 * c.noise2(sx * 20, 3);
        if (sy > 0.6 && sx <= 0.95) {
          const streak = Math.sin(sy * 600 + Math.sin(sx * 12 + drift) * 3) > 0.4, refl = sst(0.75, 0.6, sy);
          put(i, 0.25 + 0.25 * refl * (streak ? 1 : 0.4), mixc(C.lake, C.lakeHi, refl * (streak ? 0.8 : 0.3)), 0.8); continue;
        }
        if (sy > far && sx < 1.05) { put(i, 0.3, C.far, 0.85); continue; }
        // Sky and drifting pink clouds, warmed near the lantern.
        const cl = c.fbm(sx * 2.6 - drift * 0.01, sy * 5.5, 5, 4) + 0.25 - 1.3 * Math.abs(sy - 0.3) + 0.25 * sst(1, 1.6, sx);
        const sky = sy < 0.3 ? mixc(C.skyTop, C.skyMid, sy / 0.3) : mixc(C.skyMid, C.skyLow, sst(0.3, 0.6, sy));
        if (cl > 0.05) {
          const lit = c.clamp(0.4 + (cl - 0.05) * 1.4 - (sy - 0.3) * 1.5);
          put(i, 0.35 + 0.5 * lit + 0.2 * halo, lit > 0.7 ? C.cloudHi : lit > 0.3 ? C.cloud : C.cloudLo, 0.85); continue;
        }
        put(i, 0.2 + 0.12 * sst(0.3, 0.6, sy) + 0.35 * halo, mixc(sky, C.lantern, Math.min(0.8, halo)), 0.95);
      }
    }

    // Cherry blossom in the top left and on the right: twigs and clusters of flowers that tremble.
    const shake = 0.004 * Math.sin(drift * 1.3);
    const branches = [[0, 0.05, 0.42, 0.14], [0.05, 0, 0.3, 0.27], [1.78, 0.34, 1.52, 0.4]] as const;
    for (const [x0, y0, x1, y1] of branches) {
      box(Math.min(x0, x1) - 0.06, Math.min(y0, y1) - 0.06, Math.max(x0, x1) + 0.06, Math.max(y0, y1) + 0.06, (i, sx, sy) => {
        const f = c.clamp(((sx - x0) * (x1 - x0) + (sy - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2)), bx = x0 + (x1 - x0) * f, by = y0 + (y1 - y0) * f + 0.015 * Math.sin(f * 9) + shake * f;
        const d = Math.hypot(sx - bx, sy - by);
        const flower = c.noise2(sx * 90 + 7, sy * 90) > 0.05 && d < 0.05 * (0.4 + f) && c.noise2(sx * 25, sy * 25) > -0.2;
        if (flower) { const hi = c.noise2(sx * 200, sy * 200) > 0.3; put(i, hi ? 0.9 : 0.7, hi ? C.blossomHi : C.blossom, 0.2); return; }
        if (d < 0.007 * (1.2 - f)) put(i, 0.35, C.twig, 0.2);
      });
    }

    // The paper lantern swinging on its cord, ribbed and glowing, with a simple ring on its face.
    box(lx - 0.08, 0.1, lx + 0.08, ly + 0.1, (i, sx, sy) => {
      const cordF = (sy - 0.11) / (ly - 0.06 - 0.11);
      if (cordF > 0 && cordF < 1 && Math.abs(sx - (LX + (lx - LX) * cordF)) < 0.002) return put(i, 0.5, C.cap, 0.15);
      const ddx = (sx - lx) * Math.cos(swing) + (sy - ly) * Math.sin(swing), ddy = -(sx - lx) * Math.sin(swing) + (sy - ly) * Math.cos(swing);
      if (Math.abs(ddx) < 0.032 && Math.abs(ddy + 0.062) < 0.008) return put(i, 0.45, C.cap, 0.15);
      if (Math.abs(ddx) < 0.032 && Math.abs(ddy - 0.062) < 0.008) return put(i, 0.45, C.cap, 0.15);
      const e = E(ddx, ddy, 0, 0, 0.055, 0.065);
      if (e < 1) {
        const rib = Math.abs(Math.sin(ddy * 160)) < 0.25, ring = Math.abs(Math.hypot(ddx, ddy) - 0.024) < 0.004;
        const v = (0.7 + 0.3 * (1 - e)) * Math.min(1.2, lamp);
        return put(i, ring ? 0.35 : rib ? v * 0.75 : v, ring ? C.cap : e < 0.4 ? C.lanternHi : C.lantern, 0.15);
      }
    });

    // The traveller, seen from behind at the rail: tousled hair, a yellow scarf lifting in the breeze, a teal coat and a pack.
    const lift = Math.sin(t * 1.7) * 0.02 + Math.sin(t * 3.3) * 0.008 + (pointer.inside ? c.clamp((px - 0.95) * 0.05, -0.02, 0.02) : 0);
    box(0.7, 0.38, 1.36, 1, (i, gx, gy) => {
      const fx = 0.96, sx = fx + (gx - 1.1) / 0.8, sy = 1 - (1 - gy) / 0.8;
      // Scarf tail streaming out to the left.
      const tailF = (fx - 0.05 - sx) / 0.32;
      if (tailF > 0 && tailF < 1) {
        const ty = 0.47 + tailF * 0.05 + Math.sin(tailF * 5 - t * 4) * 0.015 * tailF + lift * tailF;
        if (Math.abs(sy - ty - 0.006 * Math.sin(tailF * 14 - t * 6)) < 0.014 * (1 - 0.55 * tailF)) return put(i, 0.85 - 0.3 * tailF, Math.sin(tailF * 30) > 0.6 ? C.scarfLo : C.scarf, 0.1);
      }
      // Head and hair.
      const head = E(sx, sy, fx, 0.36, 0.07, 0.085) + 0.25 * Math.max(0, c.noise2(Math.atan2(sy - 0.36, sx - fx) * 3, 1)) * sst(0.6, 1, E(sx, sy, fx, 0.36, 0.07, 0.085));
      if (head < 1) { const strand = Math.sin(Math.atan2(sy - 0.38, sx - fx) * 26 + (sy - 0.36) * 30); return put(i, 0.5 + 0.25 * (strand > 0.5 ? 1 : 0), strand > 0.5 ? C.hairHi : C.hair, 0.1); }
      // Scarf round the neck.
      if (sy > 0.43 && sy < 0.49 && Math.abs(sx - fx) < 0.075 - (sy - 0.43) * 0.2) return put(i, 0.85, Math.sin((sx + sy) * 160) > 0.5 ? C.scarfLo : C.scarf, 0.1);
      // Coat: shoulders, sleeves and back, lit from the lantern side, with a pack strapped on.
      const shoulder = 0.15 * sst(0.47, 0.56, sy) + 0.06;
      if (sy >= 0.47 && Math.abs(sx - fx) < shoulder + 0.02 * sst(0.55, 1, sy)) {
        const n = (sx - fx) / (shoulder + 0.02), packD = E(sx, sy, fx + 0.005, 0.68, 0.1, 0.13);
        if (Math.abs(Math.abs(sx - fx) - 0.075) < 0.008 && sy < 0.62) return put(i, 0.5, C.packLo, 0.1);
        if (packD < 1) {
          const flap = sy < 0.6 && sy > 0.575, buckle = Math.abs(sx - fx - 0.005) < 0.01 && sy > 0.6 && sy < 0.63;
          return put(i, buckle ? 0.9 : 0.5 + 0.3 * sst(-0.5, 1, (sx - fx) / 0.1) + (flap ? 0.15 : 0), buckle ? C.win : flap ? C.packLo : C.pack, 0.1);
        }
        const fold = Math.sin(sx * 90 + sy * 20) > 0.85, lit = sst(-0.2, 1, n);
        return put(i, 0.3 + 0.45 * lit + (fold ? -0.1 : 0), lit > 0.7 ? C.coatHi : lit > 0.3 ? C.coat : C.coatLo, 0.1);
      }
    });

    // Petals falling across the scene, swirling round the pointer.
    for (let q = 0; q < Math.round(30 * petals); q++) {
      const ph = (t * (0.04 + 0.03 * c.hash(q, 1)) + c.hash(q, 2)) % 1;
      let qx = 0.1 + 1.7 * c.hash(q, 3) - ph * 0.4 + 0.03 * Math.sin(ph * 12 + q), qy = -0.05 + ph * 1.1;
      if (pointer.inside) { const d2 = (qx - px) ** 2 + (qy - py) ** 2, f = Math.exp(-d2 / 0.01) * 0.04; qx += f * Math.sin(t * 3 + q); qy += f * Math.cos(t * 3 + q); }
      const gx = Math.round(X(qx)), gy = Math.round(Y(qy));
      for (const [ax, ay] of [[0, 0], [1, 0]] as const) {
        const xx = gx + ax, yy = gy + ay;
        if (xx >= 0 && xx < cols && yy >= 0 && yy < rows) put(yy * cols + xx, 0.85, ax ? C.blossom : C.blossomHi, 0.05);
      }
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.65 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function LanternBridge(props: LanternBridgeProps) {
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
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A young traveller in a teal coat and yellow scarf stands at a red bridge rail at dusk, looking across a lake at a tiered inn with glowing windows, with pink clouds, a swinging paper lantern and cherry blossom, drawn in coloured text characters"} />
    </div>
  );
}
