"use client";
// AsciiUI · Rocket launch · https://asciiui.site/animations/rocket-launch
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "rocket-launch",
  name: "Rocket launch",
  job: "Hero backgrounds",
  use: "A green and gold rocket lifts off on three flames over billowing smoke",
  description: "A cinematic launch in fine, colourful glyphs on deep green. A retro rocket with a black nose, gold bands, a gold star and four fins rises gently on three flickering jets of flame, a gold orbit circling it. Below, smoke billows out across the ground, lit gold and cream by the fire, between dark mountains whose ridges catch the light, and sparks fly. The smoke rolls away from your pointer. The left side stays calm for your headline.",
  tags: ["rocket", "launch", "space", "startup", "fire", "smoke", "dark", "green", "gold", "colourful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type RocketLaunchProps = PieceProps & {
  /** How long and bright the flames are, 0 to 2. */
  thrust?: number;
  /** How thick the smoke is, 0 to 2. */
  smoke?: number;
  /** The sky behind the glyphs. Pass transparent to draw on your own page instead. */
  skyColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { thrust: 1, smoke: 1, skyColor: "#08200F" };

type Live = RocketLaunchProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

const SW = 16 / 9, RX = 0.92, NOSE = 0.08, BASE = 0.6, HW = 0.085;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  sky: hex("#1E5A34"), skyHi: hex("#3E8A54"), nose: hex("#2A2E2C"), noseHi: hex("#A8B4AE"), gold: hex("#E8B850"), goldHi: hex("#FFE6A0"), goldLo: hex("#8A6420"),
  green: hex("#3E9A5A"), greenHi: hex("#A8E8B8"), greenLo: hex("#14482A"), nozzle: hex("#B87A3A"),
  core: hex("#FFF6D8"), flame: hex("#FFC040"), flameLo: hex("#F07018"), smoke: hex("#F2D2A0"), smokeMid: hex("#C8925A"), smokeLo: hex("#5A4028"),
  ridge: hex("#E8A050"), rock: hex("#3A3020"), rockLo: hex("#1A1810"), mount: hex("#2E5A3A"),
};

/** The rocket's half width at a height: a pointed nose that swells into the body. */
const halfAt = (y: number) => y < NOSE ? -1 : y < 0.3 ? HW * Math.sqrt(Math.max(0, 1 - ((0.3 - y) / (0.3 - NOSE)) ** 2)) ** 0.85 : y <= BASE ? HW * (1 + 0.04 * sst(0.45, BASE, y)) : -1;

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

type Hit = [number, RGB];

function createField() {
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0), pushX = 0, pushY = 0;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, dt, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), thrust = c.clamp(o.thrust, 0, 2), smoke = c.clamp(o.smoke, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); }
    const vw = w * k, mid = Math.min(Math.max(1.0, vw / 2), SW - vw / 2);
    for (let x = 0; x < cols; x++) cx[x] = mid + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const put = (i: number, v: number, col: RGB, d = 0.5) => {
      lum[i] = c.clamp(paper ? 1 - v : v);
      r[i] = col[0]; g[i] = col[1]; b[i] = col[2]; depth[i] = d; layer[i] = 0;
    };

    const px = mid + (((pointer.x + 0.5) / cols) * w - w / 2) * k, py = 1 - (1 - (pointer.y + 0.5) / rows) * k;
    pushX += ((pointer.inside ? px : -9) - pushX) * Math.min(1, dt * 4); pushY += ((pointer.inside ? py : -9) - pushY) * Math.min(1, dt * 4);
    // The rocket rises a touch and shudders; the orbit turns.
    const lift = 0.012 * Math.sin(t * 0.5), shake = 0.0015 * Math.sin(t * 37) * thrust, ox = RX + shake;
    const ora = 0.33, orot = -0.32, oc = Math.cos(orot), os = Math.sin(orot), bead = t * 0.6;

    const orbitAt = (sx: number, sy: number) => {
      const dx = sx - ox, dy = sy - 0.37 - lift, ex = dx * oc + dy * os, ey = -dx * os + dy * oc, e = Math.hypot(ex / ora, ey / 0.085);
      const a = Math.atan2(ey / 0.085, ex / ora), wrap = ((((a - bead) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
      return { line: Math.exp(-(((e - 1) / 0.035) ** 2)), front: Math.sin(a) > 0, glint: Math.exp(-(wrap * wrap) / 0.2) };
    };

    const rocket = (sx: number, sy: number): Hit | null => {
      const y = sy - lift, dx = sx - ox;
      // Fins: two out to the sides and one edge-on in the middle, gold-edged.
      if (y > 0.43 && y < 0.665) {
        const span = 0.095 * sst(0.43, 0.63, y), out = Math.abs(dx);
        if (out > HW * 0.95 && out < HW + span) {
          const edge = out > HW + span - 0.012 || y > 0.655;
          return [edge ? 0.85 : 0.35 + 0.25 * (dx < 0 ? 1 : 0.5), edge ? C.gold : mixc(C.greenLo, C.green, dx < 0 ? 0.7 : 0.35)];
        }
        if (y > 0.6 && Math.abs(dx) < 0.012) return [0.6, C.greenHi];
      }
      // Three nozzles under the base.
      if (y > BASE && y < BASE + 0.045) for (const nx of [-0.05, 0, 0.05]) {
        const half = 0.018 + 0.012 * (y - BASE) / 0.045;
        if (Math.abs(dx - nx) < half) return [0.5 + 0.3 * sst(half, -half, dx - nx), mixc(C.nozzle, C.goldHi, (y - BASE) / 0.045 * 0.5)];
      }
      const half = halfAt(y);
      if (half <= 0 || Math.abs(dx) > half) return null;
      const u = dx / half, lit = Math.max(0, 1 - ((u + 0.4) / 0.9) ** 2), spec = Math.exp(-(((u + 0.45) / 0.12) ** 2));
      // Gold bands with ribs at the top and bottom of the body.
      if ((y > 0.29 && y < 0.325) || (y > 0.565 && y < BASE)) {
        const rib = Math.sin(u * 30) > 0.2 && Math.abs(y - (y < 0.4 ? 0.3075 : 0.5825)) < 0.008;
        return [rib ? 0.2 : 0.45 + 0.5 * lit, rib ? C.goldLo : mixc(C.goldLo, C.goldHi, lit)];
      }
      if (y < 0.29) {
        if (Math.abs(y - 0.26) < 0.003) return [0.8, C.gold];
        return [0.3 + 0.55 * spec + 0.25 * lit, mixc(C.nose, C.noseHi, spec * 0.8 + lit * 0.25)];
      }
      // The gold star on the green body.
      const sdx = Math.abs(dx), sdy = Math.abs(y - 0.4);
      if (Math.sqrt(sdx) + Math.sqrt(sdy * 0.9) < 0.18) return [0.9, sdx + sdy < 0.008 ? C.goldHi : C.gold];
      const panel = Math.abs(y - 0.47) < 0.002 || Math.abs(y - 0.52) < 0.002 || Math.abs(u - 0.5) < 0.03;
      return [panel ? 0.25 : 0.25 + 0.6 * lit + 0.3 * spec, panel ? C.greenLo : mixc(mixc(C.greenLo, C.green, lit * 1.2), C.greenHi, spec)];
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        const orb = Math.abs(sx - RX) < 0.4 && sy < 0.6 ? orbitAt(sx, sy) : null;
        if (orb && orb.front && orb.line > 0.3) { put(i, 0.5 + 0.5 * orb.glint + 0.2 * orb.line, mixc(C.gold, C.goldHi, orb.glint), 0.1); continue; }
        if (Math.abs(sx - RX) < 0.2 && sy < 0.7) { const h = rocket(sx, sy); if (h) { put(i, h[0], h[1], 0.3); continue; } }
        if (orb && orb.line > 0.3) { put(i, 0.3 + 0.6 * orb.glint, mixc(C.goldLo, C.goldHi, orb.glint), 0.5); continue; }
        // Three flames, white-hot at the core, flickering longer and shorter.
        const fy = sy - lift - BASE - 0.045;
        if (fy > 0 && fy < 0.4 * thrust) {
          let best = 0;
          for (const nx of [-0.05, 0, 0.05]) {
            const L = (0.22 + 0.04 * Math.sin(t * 13 + nx * 40) + 0.05 * c.noise2(nx * 9, t * 4)) * thrust, wd = 0.022 + 0.04 * (fy / L) + 0.008 * c.noise2(sy * 40 - t * 30, nx * 9);
            const f = sst(L, L * 0.3, fy) * sst(wd, wd * 0.2, Math.abs(sx - ox - nx));
            best = Math.max(best, f);
          }
          if (best > 0.12) { put(i, 0.45 + 0.55 * best, best > 0.75 ? C.core : best > 0.4 ? C.flame : C.flameLo, 0.2); continue; }
        }
        // Smoke billowing out across the ground, lit by the fire from above and pushed by the pointer.
        const pdx = sx - pushX, pdy = sy - pushY, pd2 = pdx * pdx + pdy * pdy, pushK = 0.03 / (pd2 + 0.02);
        const qx = sx + pdx * pushK * 0.15, qy = sy + pdy * pushK * 0.15;
        const spread = 0.12 + 0.75 * sst(0.7, 1.05, qy), dist = Math.abs(qx - RX) / spread;
        const billow = c.noise2(qx * 7 + t * 0.12 * Math.sign(qx - RX), qy * 7 - t * 0.25) * 0.5 + c.noise2(qx * 16, qy * 16 - t * 0.5) * 0.3 + c.noise2(qx * 33, qy * 33) * 0.15;
        const env = sst(1.05, 0.4, dist) * sst(0.66, 0.82, qy) + 0.6 * sst(0.8, 0.98, qy) * sst(1.5, 0.6, dist), dens = smoke * env + billow * 0.6 * Math.min(1, env * 2.5) - 0.25;
        if (dens > 0.05) {
          const fire = Math.exp(-(((sx - RX) / 0.32) ** 2)) * sst(1.05, 0.72, sy) * thrust, light = c.clamp(0.3 + 0.85 * fire + 0.45 * billow);
          put(i, c.clamp(0.25 + 0.6 * light + 0.2 * dens), light > 0.7 ? C.smoke : light > 0.4 ? C.smokeMid : C.smokeLo, 0.4);
          continue;
        }
        // Mountains on both sides with ridges lit gold by the launch; rocks in the near corners.
        const mL = 0.66 + 0.18 * sst(0, 0.55, sx) + 0.04 * c.noise2(sx * 8, 2) + 0.015 * c.noise2(sx * 30, 4), mR = 0.6 + 0.2 * sst(1.78, 1.25, sx) + 0.04 * c.noise2(sx * 8, 6) + 0.015 * c.noise2(sx * 30, 8);
        const ridge = sx < RX ? mL : mR;
        if (sy > ridge) {
          const near = sy - ridge, rim = near < 0.008 ? 1 : 0, crack = Math.max(0, c.noise2(sx * 25, sy * 25));
          const toward = sst(0.8, 0.1, Math.abs(sx - RX));
          put(i, rim ? 0.55 + 0.4 * toward : 0.08 + 0.2 * crack * toward + 0.08 * crack, rim ? mixc(C.mount, C.ridge, toward) : mixc(C.rockLo, C.rock, crack + toward * 0.5), 0.6);
          continue;
        }
        // The sky: deep green, lighter round the rocket, a faint circle behind it, distant ranges and sparks.
        const halo = Math.exp(-(((sx - RX) ** 2 + (sy - 0.4) ** 2) / 0.12)), ring = Math.exp(-(((Math.hypot(sx - RX, sy - 0.38) - 0.36) / 0.003) ** 2));
        const far = sy > 0.62 + 0.05 * c.noise2(sx * 5, 9) ? 0.08 : 0;
        put(i, 0.05 + 0.15 * halo + 0.25 * ring + far + 0.03 * c.noise2(sx * 30, sy * 30), ring > 0.3 ? C.greenHi : far ? C.mount : mixc(C.sky, C.skyHi, halo), 0.95);
      }
    }
    // Sparks flung up from the fire.
    for (let q = 0; q < 40 * thrust; q++) {
      const ph = (t * (0.3 + 0.3 * c.hash(q, 1)) + c.hash(q, 2)) % 1, dir = (c.hash(q, 3) - 0.5) * 2;
      const sx = RX + dir * 0.6 * ph, sy = 0.86 - 0.35 * ph + 0.3 * ph * ph;
      const gx = Math.round((((sx - mid) / k + w / 2) / w) * cols - 0.5), gy = Math.round((1 - (1 - sy) / k) * rows - 0.5);
      if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) put(gy * cols + gx, 1 - ph * 0.6, ph < 0.4 ? C.goldHi : C.flame, 0.1);
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.65 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function RocketLaunch(props: RocketLaunchProps) {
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
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A green and gold rocket lifts off on three flames over billowing gold smoke between dark mountains, a gold orbit circling it, drawn in coloured text characters"} />
    </div>
  );
}
