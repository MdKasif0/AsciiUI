"use client";
// AsciiUI · Ringed planet · https://asciiui.site/animations/ringed-planet
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type Callout, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "ringed-planet",
  name: "Ringed planet",
  job: "Hero backgrounds",
  use: "A banded planet with rings and a moon",
  description: "A ringed giant hangs right of centre against still stars. Its cloud bands drift at their own speeds by latitude, the planet throws its shadow across the rings and the rings shade the planet, and a small moon passes in front and behind it. Labels can read its rotation and ring radius. For launch and AI heroes.",
  tags: ["space", "planet", "rings", "moon", "launch", "ai", "hero", "cosmos"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 12,
  loopSeconds: 40,
  fps: 60,
  layers: ["Planet and moon", "Stars and glow", "Rings"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type RingedPlanetProps = PieceProps & {
  /** Where the sunlight comes from, in degrees around the planet: 0 from the right, 90 from above, 180 from the left. */
  lightAngle?: number;
  /** How far the rings tip towards you, in degrees, 4 (edge on) to 40. */
  tilt?: number;
  /** The colours of the cloud bands. */
  bands?: "amber" | "ice" | "rose";
  /** Labels for the rotation period and the ring radius. */
  callouts?: boolean;
  /** Where your text sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { lightAngle: 150, tilt: 16, bands: "amber" as "amber" | "ice" | "rose", callouts: true };

type Live = RingedPlanetProps & typeof defaults;

const TAU = Math.PI * 2, LOOP = 40, R = 0.27, CX = 0.63, CY = 0.52, RIN = 1.35, ROUT = 2.25;
/** Under the default look: the planet, moon, glow and rings in Round dots, the stars in Classic specks. */
const LAYER_STYLES: StyleSpec[] = ["dots", "classic", "dots"];
const BANDS = {
  amber: [[230, 204, 164], [186, 136, 92], [214, 170, 120], [150, 104, 72]],
  ice: [[210, 228, 236], [140, 178, 200], [184, 210, 222], [104, 140, 170]],
  rose: [[236, 200, 196], [192, 128, 132], [220, 168, 160], [150, 96, 112]],
};
const NIGHT = [20, 16, 26], RINGC = [216, 204, 178], HALO = [110, 134, 200], STAR = [200, 210, 240];
/** Rotation and ring size for the labels: a giant's day, and the outer ring in kilometres. */
const HOURS = 10.6, KM_PER_R = 60300;

function veilOf(sa: SafeArea | undefined, cols: number, rows: number, out: Float32Array) {
  out.fill(0);
  if (!sa) return;
  const x0 = sa.x / 100, x1 = (sa.x + sa.w) / 100, y0 = sa.y / 100, y1 = (sa.y + sa.h) / 100, e = 0.06;
  for (let y = 0, i = 0; y < rows; y++) {
    const ny = (y + 0.5) / rows, vy = Math.min(Math.max(0, (ny - y0 + e) / e), Math.max(0, (y1 + e - ny) / e), 1);
    for (let x = 0; x < cols; x++, i++) { const nx = (x + 0.5) / cols; out[i] = vy * Math.min(Math.max(0, (nx - x0 + e) / e), Math.max(0, (x1 + e - nx) / e), 1); }
  }
}

/** Ring density at radius r (in planet radii): bands of ringlets with two clear gaps. */
const ringAt = (c: FieldContext, r: number) => {
  if (r < RIN || r > ROUT) return 0;
  const f = (r - RIN) / (ROUT - RIN), gap = Math.abs(f - 0.62) < 0.035 || Math.abs(f - 0.88) < 0.012 ? 0 : 1;
  return gap * (0.45 + 0.4 * c.noise2(r * 40, 0.5) + 0.25 * Math.sin(r * 90)) * c.smoothstep(0, 0.06, f) * c.smoothstep(1, 0.92, f) * (f < 0.62 ? 1 : 0.7);
};

type Labels = { ax: number; ay: number; bx: number; by: number };

function createField(lab: Labels) {
  let key = "", star = new Float32Array(0), veil = new Float32Array(0);
  const L = [0, 0, 0], Nr = [0, 0, 0], M = [0, 0, 0], B1 = [0, 0, 0], B2 = [0, 0, 0];

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, lum, r, g, b, alpha, layer, depth, pointer } = c;
    const W = (cols * aspect) / rows;
    const k = `${cols}x${rows}|${c.seed}|${JSON.stringify(o.safeArea ?? null)}`;
    if (k !== key) {
      key = k; star = new Float32Array(cols * rows); veil = new Float32Array(cols * rows);
      // Static: the stars, cached once a size; a few bright ones, many faint.
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) { const h = c.hash(x, y, c.seed + 4); star[i] = h < 0.012 ? 0.08 + 0.5 * (h / 0.012) ** 3 : 0; }
      veilOf(o.safeArea, cols, rows, veil);
    }
    const t = c.t, tt = ((t % LOOP) + LOOP) % LOOP, w = (TAU * tt) / LOOP;
    // The light: in the picture plane at lightAngle, tipped a little towards you; the pointer nudges it.
    const la = (o.lightAngle * Math.PI) / 180 + (pointer.inside ? ((pointer.x / cols) - 0.5) * 0.8 : 0);
    L[0] = Math.cos(la) * 0.85; L[1] = Math.sin(la) * 0.85; L[2] = 0.52;
    // The ring plane: tipped by tilt towards you, its normal leaning a little to the side.
    const ti = (c.clamp(o.tilt, 4, 40) * Math.PI) / 180, roll = -0.12;
    Nr[0] = Math.sin(roll) * Math.cos(ti); Nr[1] = Math.cos(roll) * Math.cos(ti); Nr[2] = Math.sin(ti);
    // Two axes in the ring plane: B1 the part of the view direction across the plane, B2 = Nr × B1.
    const k1 = Nr[2], b1 = Math.hypot(-Nr[0] * k1, -Nr[1] * k1, 1 - Nr[2] * k1) || 1;
    B1[0] = (-Nr[0] * k1) / b1; B1[1] = (-Nr[1] * k1) / b1; B1[2] = (1 - Nr[2] * k1) / b1;
    B2[0] = Nr[1] * B1[2] - Nr[2] * B1[1]; B2[1] = Nr[2] * B1[0] - Nr[0] * B1[2]; B2[2] = Nr[0] * B1[1] - Nr[1] * B1[0];
    const pal = BANDS[o.bands] ?? BANDS.amber;
    // The moon: on an orbit in the ring plane, one turn a loop.
    const moon = (m: number, out: number[]) => {
      const a = w * (m + 1) + m * 2.4, rad = 2.7 + m * 0.75;
      for (let q = 0; q < 3; q++) out[q] = (Math.cos(a) * B2[q] + Math.sin(a) * B1[q]) * rad;
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const v = ((y + 0.5) / rows - CY) / R;
      for (let x = 0; x < cols; x++, i++) {
        const u = (((x + 0.5) / cols) * W - CX * W) / R, d2 = u * u + v * v;
        let l = 0, cr = 0, cg = 0, cb = 0, lay = 1, dep = 0.95;
        // Background: stars, and a soft glow around the planet that thins out into space.
        const halo = Math.exp(-Math.max(0, Math.sqrt(d2) - 1) * 9) * 0.24 * (0.75 + 0.5 * c.hash(x, y, 9));
        const glow = halo > star[i]; l = glow ? halo : star[i]; cr = glow ? HALO[0] : STAR[0]; cg = glow ? HALO[1] : STAR[1]; cb = glow ? HALO[2] : STAR[2]; if (glow) lay = 0;
        // The planet's front surface, if this ray hits it.
        const zs = d2 < 1 ? Math.sqrt(1 - d2) : -99;
        // The ring plane along this ray: where it crosses, and how dense the ring is there.
        const zr = -(Nr[0] * u + Nr[1] * -v) / Nr[2], rr = Math.hypot(u, -v, zr), ring = ringAt(c, rr);
        // Planet shadow on the ring: the ring point looks towards the sun and meets the planet.
        let ringLit = 1;
        if (ring > 0) {
          const pl = u * L[0] + -v * L[1] + zr * L[2];
          if (pl < 0 && rr * rr - pl * pl < 1) ringLit = 0.12;
        }
        if (zs > -99) {
          // Surface normal (y up), latitude along the ring plane's normal, longitude around it.
          const nx = u, ny = -v, nz = zs, lat = nx * Nr[0] + ny * Nr[1] + nz * Nr[2];
          const lon = Math.atan2(nx * B2[0] + ny * B2[1] + nz * B2[2], nx * B1[0] + ny * B1[1] + nz * B1[2]);
          const bandI = Math.floor((lat + 1) * 6), spin = 1 + (bandI % 3), ph = lon + w * spin;
          const tex = c.noise3(Math.cos(ph) * 2 + lat * 3, Math.sin(ph) * 2, lat * 14), tone = 0.5 + 0.5 * Math.sin(lat * 18 + tex * 3);
          const cA = pal[bandI % 4], cB = pal[(bandI + 1) % 4];
          // Light: a soft terminator, a little limb darkening, the rings' shadow across the bands.
          const ndl = nx * L[0] + ny * L[1] + nz * L[2];
          let lit = c.smoothstep(-0.12, 0.35, ndl) * (0.55 + 0.45 * Math.pow(nz, 0.4));
          if (ndl > 0) {
            const tr = -(nx * Nr[0] + ny * Nr[1] + nz * Nr[2]) / (L[0] * Nr[0] + L[1] * Nr[1] + L[2] * Nr[2]);
            if (tr > 0) lit *= 1 - 0.75 * ringAt(c, Math.hypot(nx + L[0] * tr, ny + L[1] * tr, nz + L[2] * tr));
          }
          for (let q = 0; q < 3; q++) M[q] = cA[q] + (cB[q] - cA[q]) * tone;
          l = 0.1 + 0.85 * lit; cr = NIGHT[0] + (M[0] - NIGHT[0]) * lit; cg = NIGHT[1] + (M[1] - NIGHT[1]) * lit; cb = NIGHT[2] + (M[2] - NIGHT[2]) * lit;
          // Atmosphere: a thin bright rim on the lit limb.
          const rim = Math.pow(1 - nz, 3) * c.clamp(ndl + 0.3);
          l = c.clamp(l + rim * 0.4); cr += (HALO[0] - cr) * rim * 0.5; cg += (HALO[1] - cg) * rim * 0.5; cb += (HALO[2] - cb) * rim * 0.5;
          lay = 0; dep = 0.4;
        }
        // The rings, in front of the planet or beside it (the planet hides the part behind it).
        if (ring > 0.05 && (zs === -99 || zr > zs)) {
          const rl = c.clamp((0.15 + 0.75 * ring) * (0.3 + 0.7 * ringLit) * (0.55 + 0.45 * c.clamp(0.5 + (u * L[0] - v * L[1]) * 0.2)));
          const keep = lay === 0 ? 0.35 + 0.6 * ring : 1;
          l = l * (1 - keep) + rl * keep; cr = cr * (1 - keep) + RINGC[0] * (0.4 + 0.6 * ringLit) * keep; cg = cg * (1 - keep) + RINGC[1] * (0.4 + 0.6 * ringLit) * keep; cb = cb * (1 - keep) + RINGC[2] * (0.4 + 0.6 * ringLit) * keep;
          lay = 2; dep = 0.3;
        }
        // The moon: a small lit sphere; hidden when behind the planet's disc or a dense ring.
        for (let m = 0; m < 1; m++) {
          moon(m, M);
          const mr = 0.09 - m * 0.025, dx = u - M[0], dy = -v - M[1], dd = dx * dx + dy * dy;
          if (dd < mr * mr) {
            const mz = M[2] + Math.sqrt(mr * mr - dd);
            if (zs > -99 && mz < zs) continue;
            const ndl = (dx * L[0] + dy * L[1] + Math.sqrt(mr * mr - dd) * L[2]) / mr, lit = c.smoothstep(-0.1, 0.4, ndl);
            l = 0.08 + 0.8 * lit; cr = 60 + 150 * lit; cg = 58 + 146 * lit; cb = 64 + 140 * lit; lay = 0; dep = 0.2;
          }
        }
        lum[i] = c.clamp(l); r[i] = cr; g[i] = cg; b[i] = cb; layer[i] = lay; depth[i] = dep;
      }
    }
    // Labels: the planet's lit limb (rotation) and the outer edge of the rings (radius).
    lab.ax = ((CX * W + R * 0.7 * Math.cos(la)) / W) * cols; lab.ay = (CY - R * 0.7 * Math.sin(la)) * rows;
    lab.bx = ((CX * W + R * ROUT * Math.cos(roll) * 0.98) / W) * cols; lab.by = (CY + R * ROUT * Math.sin(roll) * 0.98) * rows;
    if (o.safeArea) for (let i = 0; i < cols * rows; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function RingedPlanet(props: RingedPlanetProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const lab = useMemo<Labels>(() => ({ ax: -1, ay: -1, bx: -1, by: -1 }), []);
  const field = useMemo(() => {
    const draw = createField(lab);
    return (c: FieldContext) => draw(c, latest.current);
  }, [lab]);
  const callouts = useMemo<Callout[]>(() => [
    { side: "right", anchor: () => (lab.ax >= 0 ? { x: lab.ax, y: lab.ay } : null), label: () => `${Math.floor(HOURS)} h ${Math.round((HOURS % 1) * 60)} min\nrotation` },
    { side: "right", anchor: () => (lab.bx >= 0 ? { x: lab.bx, y: lab.by } : null), label: () => `${Math.round((ROUT * KM_PER_R) / 1000) * 1000} km\nring radius`.replace(/\B(?=(\d{3})+(?!\d))/g, ",") },
  ], [lab]);
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} style={style} field={field} callouts={callouts} annotate={p.callouts} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A ringed planet with drifting cloud bands and a small moon against the stars"} />
    </div>
  );
}
