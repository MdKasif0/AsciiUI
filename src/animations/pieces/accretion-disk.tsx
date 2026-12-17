"use client";
// AsciiUI · Accretion disk · https://asciiui.site/animations/accretion-disk
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "accretion-disk",
  name: "Accretion disk",
  job: "Hero backgrounds",
  use: "A black hole bending its own light",
  description: "A black hole with a thin photon ring and a hot disc drawn twice, its far side bent up over the top. The side turning towards you burns brighter and bluer, the receding side dimmer and redder, and streaks race faster near the centre. Stars near the edge are pulled into arcs. For a dramatic launch or a pull moment.",
  tags: ["space", "black hole", "gravity", "launch", "dramatic", "hero", "cosmos"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 8,
  loopSeconds: 30,
  fps: 60,
  layers: ["Disc", "Stars and glow", "Photon ring"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type AccretionDiskProps = PieceProps & {
  /** How far the disc tips towards you, in degrees, 3 (edge on) to 30. */
  tilt?: number;
  /** How fast the disc turns, -1 to 1; the sign sets the direction and which side burns brighter. */
  spin?: number;
  /** The disc's heat, 0 (deep orange) to 1 (blue-white). */
  temperature?: number;
  /** Where your text sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { tilt: 9, spin: 0.7, temperature: 0.4 };

type Live = AccretionDiskProps & typeof defaults;

const TAU = Math.PI * 2, LOOP = 30, S = 0.17, RP = 1, RIN = 1.35, ROUT = 3.6, EIN = 1.75;
/** The disc: horizontal strokes, so it reads as streaming gas. */
const STREAK = " .-~=≡";
/** Under the default look: the disc in strokes, stars and glow in Round dots, the photon ring in Round dots. */
const LAYER_STYLES: StyleSpec[] = [STREAK, "dots", "dots"];
/** Heat ramp: deep red, orange, gold, white, blue-white. */
const HEAT = [[150, 34, 10], [255, 122, 46], [255, 200, 120], [255, 242, 224], [196, 220, 255]];
const STAR = [184, 196, 232];

function heat(T: number, out: number[]) {
  const x = Math.min(0.999, Math.max(0, T)) * (HEAT.length - 1), k = x | 0, f = x - k;
  for (let q = 0; q < 3; q++) out[q] = HEAT[k][q] + (HEAT[k + 1][q] - HEAT[k][q]) * f;
}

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
  let key = "", star = new Float32Array(0), veil = new Float32Array(0);
  const C = [0, 0, 0];

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, lum, r, g, b, alpha, layer, depth, pointer } = c;
    // Scale by the shorter side, so a portrait stage keeps the whole disc in frame.
    const unit = S * Math.min(rows, (cols * aspect) / 1.6);
    const k0 = `${cols}x${rows}|${c.seed}|${JSON.stringify(o.safeArea ?? null)}`;
    if (k0 !== key) {
      key = k0; star = new Float32Array(cols * rows); veil = new Float32Array(cols * rows);
      // Static: stars seen through the hole's lens. Each cell looks up where its light came from
      // (a point lens: source = d - E²/d), so stars near the ring smear into arcs. Cached once a size.
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
        const u = ((x + 0.5) * aspect - (cols * aspect) / 2) / unit, v = (y + 0.5 - rows / 2) / unit, d = Math.hypot(u, v);
        if (d < RP * 1.05) continue;
        const sc = (d - (EIN * EIN) / d) / d, su = u * sc * unit, sv = v * sc * unit;
        const h = c.hash(Math.round(su / aspect), Math.round(sv), c.seed + 7);
        const fall = 0.6 + 0.4 * c.smoothstep(EIN * 2.2, EIN, d);
        star[i] = h < 0.009 ? (0.12 + 0.6 * (h / 0.009) ** 2) * fall : 0;
      }
      veilOf(o.safeArea, cols, rows, veil);
    }
    const tt = ((c.t % LOOP) + LOOP) % LOOP, w = (TAU * tt) / LOOP;
    // View tilt: the prop, a slow sway (two cycles a loop), and the pointer's height.
    const tiltDeg = c.clamp(o.tilt, 3, 30) + 1.5 * Math.sin(w * 2) + (pointer.inside ? (pointer.y / rows - 0.5) * -8 : 0);
    const kN = Math.sin((Math.max(2, tiltDeg) * Math.PI) / 180), kA = 0.9 + 0.3 * kN;
    const spin = c.clamp(o.spin, -1, 1), sgn = spin < 0 ? -1 : 1, T0 = c.clamp(o.temperature, 0, 1);
    const breathe = 1 + 0.12 * Math.sin(w * 3);

    // Disc light at radius rr and angle ph (ph in (0, π) is the near side). Writes colour into C, returns brightness.
    const disc = (rr: number, ph: number) => {
      if (rr < RIN || rr > ROUT) return 0;
      // Streaks: each radius turns a whole number of times a loop, more near the centre.
      const turns = Math.round(Math.abs(spin) * 9 * Math.pow(RIN / rr, 1.5)) * sgn, ps = ph - turns * w;
      const streak = c.noise3(rr * 9, Math.cos(ps) * 1.6, Math.sin(ps) * 1.6), fine = c.noise3(rr * 26, Math.cos(ps) * 3, Math.sin(ps) * 3);
      // Doppler: the side moving towards you (cos ph > 0 for positive spin) is brighter and bluer.
      const beta = 0.42 * Math.abs(spin) * Math.sqrt(RIN / rr), dop = 1 + beta * Math.cos(ph) * sgn, boost = dop * dop * dop;
      const prof = Math.pow(RIN / rr, 1.6) * c.smoothstep(RIN, RIN + 0.15, rr) * c.smoothstep(ROUT, ROUT - 1.2, rr);
      heat(T0 * 0.75 + 0.35 * (RIN / rr) + 0.45 * (dop - 1), C);
      return 1.9 * prof * boost * (0.45 + 0.4 * streak + 0.3 * fine);
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const v = (y + 0.5 - rows / 2) / unit;
      for (let x = 0; x < cols; x++, i++) {
        const u = ((x + 0.5) * aspect - (cols * aspect) / 2) / unit, d = Math.hypot(u, v);
        // Background: lensed stars and a faint glow hugging the ring.
        const gl = Math.exp(-Math.max(0, d - RP) * 4.5) * 0.2 * (0.7 + 0.6 * c.hash(x, y, 11)), glow = gl > 0.07 ? gl : 0;
        let l = Math.max(star[i], glow), cr = star[i] > glow ? STAR[0] : 255, cg = star[i] > glow ? STAR[1] : 170, cb = star[i] > glow ? STAR[2] : 110, lay = 1, dep = 0.95;
        if (d < RP * 0.98) { l = 0; lay = 1; dep = 0.6; }
        // The disc's far side, bent up over the top of the hole (the lensed image).
        if (v < 0) {
          const da = Math.hypot(u, v / kA), ra = RIN + (da - RP * 1.06) * 2.4, a = disc(ra, Math.atan2(v / kA, u)) * c.smoothstep(0, -0.25, v);
          if (a > 0.02 && a * 0.85 > l) { l = a * 0.85; cr = C[0]; cg = C[1]; cb = C[2]; lay = 0; dep = 0.5; }
        }
        // The photon ring: thin, bright, breathing a little.
        const ring = Math.exp(-(((d - RP) / 0.03) ** 2)) * breathe;
        if (ring > 0.05 && ring > l * 0.8) { l = Math.max(l, Math.min(1, ring)); cr = 255; cg = 236; cb = 210; lay = 2; dep = 0.45; }
        // The disc itself, a thin band across the middle; its near half crosses in front of the hole.
        const rd = Math.hypot(u, v / kN);
        if (rd > RIN && rd < ROUT && (v > 0 || d > RP)) {
          const a = disc(rd, Math.atan2(v / kN, u));
          if (a > 0.02) { const m = v > 0 ? 1 : 0.9; l = Math.max(l * (1 - m), a); cr = C[0]; cg = C[1]; cb = C[2]; lay = 0; dep = 0.3; }
        }
        lum[i] = c.clamp(l); r[i] = cr; g[i] = cg; b[i] = cb; layer[i] = lay; depth[i] = dep;
      }
    }
    if (o.safeArea) for (let i = 0; i < cols * rows; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function AccretionDisk(props: AccretionDiskProps) {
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
      <AsciiStage {...stage} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A black hole with a glowing disc bent over its dark centre, stars smeared into arcs around it"} />
    </div>
  );
}
