"use client";
// AsciiUI · Smash burger · https://asciiui.site/animations/smash-burger
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "smash-burger",
  name: "Smash burger",
  job: "Hero backgrounds",
  use: "A glossy cheeseburger steams on a wooden board in warm light",
  description: "A warm food shot in fine, colourful glyphs. A tall cheeseburger sits on a round wooden board: a glossy sesame bun, frilly lettuce, tomato slices, melted cheese that slowly drips over a seared patty, and a soft bottom bun. Steam curls up and leans towards your pointer, shafts of warm light fall from the upper right, crumbs lie on the grainy table, a linen napkin rests in the corner and leaves soften the near edge. The left side stays calm for your headline.",
  tags: ["food", "burger", "restaurant", "menu", "warm", "dark", "orange", "colourful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type SmashBurgerProps = PieceProps & {
  /** How much steam rises, 0 to 2. */
  steam?: number;
  /** How strong the shafts of light are, 0 to 2. */
  rays?: number;
  /** The backdrop behind the glyphs. Pass transparent to draw on your own page instead. */
  warmColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { steam: 1, rays: 1, warmColor: "#4A1A08" };

type Live = SmashBurgerProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const E = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;

const SW = 16 / 9, BX = 1.27, FOCUS = 1.22;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  wall: hex("#8A3A14"), wallHi: hex("#C8602A"), ray: hex("#F0904A"),
  bun: hex("#D88A3A"), bunHi: hex("#FFD08A"), bunLo: hex("#8A4A1A"), seed: hex("#FFF0C8"), crumb: hex("#F0C890"),
  lettuce: hex("#7AC83A"), lettuceLo: hex("#3E8A1E"), tomato: hex("#E83A2A"), tomatoHi: hex("#FF8A6A"), cheese: hex("#FFB820"), cheeseHi: hex("#FFE07A"), sauce: hex("#F0A870"),
  patty: hex("#5A2A14"), pattyHi: hex("#9A5A30"), char: hex("#2A1008"),
  wood: hex("#7A3E1A"), woodHi: hex("#C07A40"), woodLo: hex("#3A1A08"), table: hex("#5A2A10"), linen: hex("#C8A882"), linenLo: hex("#7A5E44"), leaf: hex("#3E6A1E"), steam: hex("#F8E0C8"),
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

type Hit = [number, RGB];

function createField() {
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0), lean = 0;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, dt, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), steam = c.clamp(o.steam, 0, 2), rays = c.clamp(o.rays, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); }
    const vw = w * k, mid = Math.min(Math.max(FOCUS, vw / 2), SW - vw / 2);
    for (let x = 0; x < cols; x++) cx[x] = mid + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const put = (i: number, v: number, col: RGB, d = 0.5) => {
      lum[i] = c.clamp(paper ? 1 - v : v);
      r[i] = col[0]; g[i] = col[1]; b[i] = col[2]; depth[i] = d; layer[i] = 0;
    };

    const px = mid + (((pointer.x + 0.5) / cols) * w - w / 2) * k;
    lean += ((pointer.inside ? c.clamp((px - BX) * 0.6, -0.25, 0.25) : 0.05 * Math.sin(t * 0.3)) - lean) * Math.min(1, dt * 2);

    const burger = (sx: number, sy0: number): Hit | null => {
      const dx = sx - BX, sy = sy0 < 0.465 ? sy0 : 0.465 + (sy0 - 0.465) / 1.3;
      // Top bun: a glossy dome scattered with sesame seeds, lit from the upper right.
      const top = E(sx, sy, BX, 0.47, 0.3, 0.24);
      if (top < 1 && sy < 0.465) {
        const nx = dx / 0.3, ny = (sy - 0.47) / 0.24, lit = c.clamp(0.4 + 0.35 * nx - 0.5 * ny), spec = Math.exp(-(((nx - 0.35) ** 2 + (ny + 0.65) ** 2) / 0.05));
        const sid = Math.floor(sx * 90) * 31 + Math.floor(sy * 60) * 17, seed = c.hash(sid, 3) > 0.87 && E(sx, sy, Math.floor(sx * 90) / 90 + 0.0055, Math.floor(sy * 60) / 60 + 0.008, 0.005, 0.004) < 1 && ny < 0.6;
        if (seed) return [0.85, C.seed];
        return [0.35 + 0.45 * lit + 0.3 * spec, mixc(mixc(C.bunLo, C.bun, Math.min(1, lit * 1.5)), C.bunHi, spec + 0.3 * sst(0.6, 1, lit))];
      }
      // Lettuce frills, tomato, cheese with drips, the seared patty.
      const frill = 0.468 + 0.012 * Math.sin(dx * 90) + 0.006 * Math.sin(dx * 230);
      if (Math.abs(dx) < 0.31 + 0.02 * Math.sin(sy * 200) && sy >= 0.455 && sy < frill + 0.018) return sy > frill + 0.008 ? [0.55, C.lettuceLo] : [0.5 + 0.4 * Math.max(0, Math.sin(dx * 90)), C.lettuce];
      if (Math.abs(dx) < 0.3 && sy >= frill + 0.018 && sy < 0.515) return [0.55 + 0.3 * Math.max(0, Math.sin(dx * 40)), Math.abs(((dx * 12) % 1 + 1) % 1 - 0.5) < 0.06 ? C.tomatoHi : C.tomato];
      const drip = (n: number) => { const x0 = -0.25 + n * 0.07 + 0.02 * c.hash(n, 1), grow = ((t * 0.04 + c.hash(n, 2)) % 1), L = 0.02 + 0.07 * c.hash(n, 3) * grow; return Math.abs(dx - x0) < 0.012 * (1 - (sy - 0.53) / (L + 0.001) * 0.5) && sy < 0.53 + L; };
      if (Math.abs(dx) < 0.31 && sy >= 0.515 && sy < 0.545) return [0.75 + 0.2 * Math.max(0, -Math.sin(dx * 50)), sy < 0.522 ? C.cheeseHi : C.cheese];
      if (sy >= 0.545 && sy < 0.65) for (let n = 0; n < 8; n++) if (drip(n)) return [0.8, C.cheese];
      const patty = Math.abs(dx) < 0.3 - 0.02 * sst(0.6, 0.64, sy) && sy >= 0.545 && sy < 0.64;
      if (patty) {
        const crust = c.noise2(sx * 160, sy * 160), edge = Math.abs(dx) > 0.27;
        return [0.38 + 0.35 * Math.max(0, crust) + (edge ? -0.1 : 0) + 0.15 * sst(0.6, 0.55, sy), crust > 0.4 ? C.pattyHi : crust < -0.3 ? C.char : C.patty];
      }
      if (Math.abs(dx) < 0.29 && sy >= 0.64 && sy < 0.652) return [0.6, C.sauce];
      // Bottom bun, soft and rounded at its foot.
      if (Math.abs(dx) < 0.3 - 0.03 * sst(0.69, 0.715, sy) && sy >= 0.652 && sy < 0.715) {
        const lit = 0.5 + 0.3 * (dx / 0.3) - 0.3 * sst(0.66, 0.715, sy);
        return [0.45 + 0.45 * lit, mixc(C.bunLo, C.bun, 0.3 + lit)];
      }
      return null;
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        if (sx > 0.9 && sx < 1.62 && sy > 0.22 && sy < 0.8) { const h = burger(sx, sy); if (h) { put(i, h[0], h[1], 0.3); continue; } }
        // The round wooden board, its rim catching the light.
        const board = E(sx, sy, 1.24, 0.8, 0.47, 0.055), rim = sy > 0.8 && E(sx, sy, 1.24, 0.815, 0.47, 0.055) < 1;
        if (board < 1) { const grain = Math.sin(sx * 70 + Math.sin(sy * 90) * 2); put(i, 0.35 + 0.2 * grain * 0.5 + 0.2 * sst(0.9, 1.6, sx), grain > 0.7 ? C.woodHi : C.wood, 0.4); continue; }
        if (rim) { put(i, 0.3, C.woodLo, 0.4); continue; }
        // A linen napkin in the corner, folded and textured.
        if (sx > 1.45 && sy > 0.68 + 0.18 * sst(1.45, 1.78, sx) * 0 && sy > 0.86 - (sx - 1.45) * 0.55 + 0.03 * Math.sin(sx * 25)) {
          const fold = Math.sin((sx - sy) * 30), weave = (x + y) % 2 === 0 ? 0.06 : 0;
          put(i, 0.35 + 0.2 * fold + weave, fold > 0.6 ? C.linen : mixc(C.linenLo, C.linen, 0.5 + 0.5 * fold), 0.2); continue;
        }
        // The table: dark wood grain, crumbs, a blur of leaves at the near left.
        if (sy > 0.78) {
          const grain = Math.sin(sx * 12 + Math.sin(sx * 3 + sy * 20) * 1.5 + sy * 80), crumb = c.hash(x, y) > 0.996 && sx > 0.95 && sx < 1.5;
          const leaves = Math.max(0, c.noise2(sx * 6, sy * 6) * 0.7 + 0.3) * sst(0.4, 0.05, Math.hypot(sx - 0.05, sy - 0.95));
          if (crumb) { put(i, 0.8, C.crumb, 0.3); continue; }
          if (leaves > 0.25) { put(i, 0.2 + 0.3 * leaves, C.leaf, 0.1); continue; }
          put(i, 0.14 + 0.08 * grain + 0.1 * sst(0.72, 0.8, sy) * (1 - sst(0.8, 1, sy)), grain > 0.6 ? C.woodHi : C.table, 0.8); continue;
        }
        // The wall: warm, with shafts of light falling from the upper right.
        const shaft = Math.max(0, Math.sin((sx * 0.8 + sy) * 7 - 4 + 0.15 * Math.sin(t * 0.3))) ** 3 * sst(0.7, 1.75, sx + (0.4 - sy)), glow = Math.exp(-(((sx - 1.3) ** 2) + (sy - 0.45) ** 2) / 0.3);
        put(i, 0.12 + 0.12 * glow + 0.3 * shaft * rays + 0.03 * c.noise2(sx * 30, sy * 30), mixc(C.wall, shaft > 0.3 ? C.ray : C.wallHi, shaft * 0.7 + glow * 0.3), 0.95);
      }
    }
    // Steam curling up from the burger and leaning towards the pointer.
    for (let q = 0; q < Math.round(60 * steam); q++) {
      const ph = (t * (0.08 + 0.05 * c.hash(q, 1)) + c.hash(q, 2)) % 1, x0 = BX - 0.18 + 0.36 * c.hash(q, 3);
      const sx = x0 + 0.03 * Math.sin(ph * 9 + q) + lean * ph * 0.4, sy = 0.24 - ph * 0.22;
      const gx = Math.round((((sx - mid) / k + w / 2) / w) * cols - 0.5), gy = Math.round((1 - (1 - sy) / k) * rows - 0.5);
      if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) put(gy * cols + gx, 0.35 * Math.sin(ph * Math.PI), C.steam, 0.1);
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.65 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function SmashBurger(props: SmashBurgerProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.warmColor }}>
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A glossy sesame cheeseburger with lettuce, tomato and melting cheese steams on a round wooden board in warm light, drawn in coloured text characters"} />
    </div>
  );
}
