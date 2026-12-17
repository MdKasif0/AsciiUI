"use client";
// AsciiUI · Lighthouse coast · https://asciiui.site/animations/lighthouse-coast
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "lighthouse-coast",
  name: "Lighthouse coast",
  job: "Hero backgrounds",
  use: "A lighthouse beam sweeping mist over a night sea",
  description: "A lighthouse on a cliff turns its beam every 8 seconds. The light shows only where it meets mist and wave crests, and fades with distance; a ship's light crosses the horizon once a loop. For security, support and pages that guide.",
  tags: ["landscape", "lighthouse", "sea", "night", "mist", "calm", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5.2,
  loopSeconds: 24,
  fps: 60,
  layers: ["Sea and land", "Sky and mist", "Light"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type LighthouseCoastProps = PieceProps & {
  /** Seconds for one turn of the beam. 4, 6, 8, 12 or 24 keep the 24 s loop seamless. */
  beamSeconds?: number;
  /** How much mist hangs over the sea, 0 (clear) to 1. The beam shows only where there is mist or spray. */
  mist?: number;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { beamSeconds: 8, mist: 0.6 };

type Live = LighthouseCoastProps & typeof defaults;

const TAU = Math.PI * 2, LOOP = 24, HORIZON = 0.56, LAMP_X = 0.84, LAMP_Y = 0.235;
/** Under the default look: sea, land, sky and mist in Classic; the light in Blocks, so it reads as a soft volume. */
const LAYER_STYLES: StyleSpec[] = ["classic", "classic", "blocks"];
const SKY_HI = [7, 11, 24], SKY_LO = [22, 38, 62], SEA = [18, 48, 74], FOAM = [207, 227, 242], MIST = [111, 138, 166];
const BEAM = [255, 231, 168], LAMP = [255, 244, 214], ROCK = [30, 34, 44], SHIP = [255, 196, 120];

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

function createField() {
  let key = "", land = new Float32Array(0), fog = new Float32Array(0), veil = new Float32Array(0);
  let beamCol = new Float32Array(0), mx = 0.3, my = 0.45, active = 0;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, t, aspect, lum, r, g, b, alpha, layer, depth, pointer } = c;
    const k = `${cols}x${rows}|${c.seed}|${JSON.stringify(o.safeArea ?? null)}`;
    if (k !== key) {
      key = k;
      // The cliff's top edge per column (in rows), a mist texture that tiles across the width, the veil.
      land = new Float32Array(cols); fog = new Float32Array(cols * rows); veil = new Float32Array(cols * rows);
      beamCol = new Float32Array(cols);
      for (let x = 0; x < cols; x++) {
        const nx = (x + 0.5) / cols, rough = 0.012 * c.fbm(nx * 30, 2.7, 0, 3);
        // A headland: flat under the tower, falling away to the left into the sea.
        const top = nx < 0.76 ? 0.5 + ((0.76 - nx) / 0.2) ** 1.4 * 0.5 : 0.5 + 0.02 * Math.sin(nx * 40);
        land[x] = rows * (Math.min(2, top) + rough);
      }
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
        const a = (x / cols) * TAU, ny = y / rows;
        fog[i] = c.clamp(0.5 + 0.9 * c.fbm(Math.cos(a) * 1.6, Math.sin(a) * 1.6, ny * 5, 4));
      }
      veilOf(o.safeArea, cols, rows, veil);
    }

    const w = (TAU * t) / LOOP, mist = c.clamp(o.mist), turn = Math.max(1, o.beamSeconds);
    const th = (TAU * t) / turn, side = Math.sin(th), facing = Math.cos(th);
    // On screen the beam reaches left or right as far as it points sideways, and flares when it faces the viewer.
    const reach = Math.abs(side) * 1.25, dir = side < 0 ? -1 : 1, flare = Math.max(0, facing) ** 10;
    const shift = Math.floor(((t / LOOP) % 1) * cols * 2) % cols;
    const dt = Math.min(0.05, c.dt || 0);
    active += ((pointer.inside ? 1 : 0) - active) * (1 - Math.exp(-4 * dt));
    if (pointer.inside) { mx += (pointer.x / cols - mx) * (1 - Math.exp(-6 * dt)); my += (pointer.y / rows - my) * (1 - Math.exp(-6 * dt)); }

    const shipX = -0.05 + 0.75 * ((t / LOOP) % 1), shipRow = Math.floor(rows * HORIZON) - 1;
    const hRow = rows * HORIZON, wide = aspect * (cols / rows);
    for (let x = 0; x < cols; x++) beamCol[x] = 0;

    for (let y = 0, i = 0; y < rows; y++) {
      const ny = (y + 0.5) / rows, sky = ny < HORIZON;
      for (let x = 0; x < cols; x++, i++) {
        const nx = (x + 0.5) / cols;
        // The beam: a thin cone from the lamp, dimming with distance, visible only through mist.
        const along = (nx - LAMP_X) * dir, dy = ny - LAMP_Y - along * 0.06;
        let beam = 0;
        if (along > 0 && along < reach) {
          const half = 0.006 + along * 0.085, q = Math.abs(dy) / half;
          if (q < 1) beam = (1 - q * q) * (1 - along / reach) ** 1.3 * Math.min(1, Math.abs(side) * 2);
        }
        const dl = Math.hypot((nx - LAMP_X) * wide, ny - LAMP_Y);
        const glow = Math.exp(-dl / (0.018 + 0.022 * flare)) * (0.75 + 0.25 * flare);

        if (y + 0.5 >= land[x]) {
          // Cliff and tower: a dark mass, its edge touched by the lamp.
          const edge = y + 0.5 - land[x] < 1.2 ? 0.25 + glow : 0;
          lum[i] = c.clamp(0.5 + edge * 0.4 + 0.12 * c.hash(x, y, 9) - (ny - 0.5) * 0.2);
          r[i] = ROCK[0] + (BEAM[0] - ROCK[0]) * edge * 0.5; g[i] = ROCK[1] + (BEAM[1] - ROCK[1]) * edge * 0.5; b[i] = ROCK[2] + (BEAM[2] - ROCK[2]) * edge * 0.5;
          layer[i] = 0; depth[i] = 0.3; continue;
        }
        const tower = Math.abs(nx - LAMP_X) * wide < 0.014 + (ny - LAMP_Y) * 0.04 && ny > LAMP_Y + 0.012;
        if (tower) {
          const band = Math.floor((ny - LAMP_Y) * 36) % 2 === 0;
          lum[i] = band ? 0.5 : 0.32; r[i] = band ? 200 : 120; g[i] = band ? 196 : 112; b[i] = band ? 190 : 108; layer[i] = 0; depth[i] = 0.3; continue;
        }

        const fd = fog[y * cols + ((x + shift) % cols)], push = active * Math.exp(-((nx - mx) ** 2 * wide * wide + (ny - my) ** 2) / 0.006);
        const haze = mist * fd * (sky ? c.smoothstep(0.1, HORIZON, ny) : 1) * (1 - 0.85 * push);
        if (sky) {
          const k2 = ny / HORIZON;
          let l = 0.03 + 0.16 * haze + 0.05 * k2 * k2 + (HORIZON - ny < 0.012 ? 0.12 : 0), cr = SKY_HI[0] + (SKY_LO[0] - SKY_HI[0]) * k2, cg = SKY_HI[1] + (SKY_LO[1] - SKY_HI[1]) * k2, cb = SKY_HI[2] + (SKY_LO[2] - SKY_HI[2]) * k2;
          cr += (MIST[0] - cr) * haze * 0.6; cg += (MIST[1] - cg) * haze * 0.6; cb += (MIST[2] - cb) * haze * 0.6;
          if (y === shipRow && Math.abs(nx - shipX) * cols < 1) { l = 0.75; cr = SHIP[0]; cg = SHIP[1]; cb = SHIP[2]; }
          const lit = beam * (0.35 + 0.9 * haze) + glow;
          if (lit > 0.02) {
            l = Math.max(l, c.clamp(lit * 1.1));
            const m = c.clamp(lit * 1.4), L = glow > beam ? LAMP : BEAM;
            cr += (L[0] - cr) * m; cg += (L[1] - cg) * m; cb += (L[2] - cb) * m;
          }
          if (beam > beamCol[x]) beamCol[x] = beam;
          lum[i] = l; r[i] = cr; g[i] = cg; b[i] = cb; layer[i] = lit > 0.05 ? 2 : 1; depth[i] = 1 - ny;
          continue;
        }
        // Sea: stacked swells that grow towards the viewer; foam on the crests, lit where the beam passes over.
        // Swell lines run across the view and roll towards it (closer together near the horizon); chop breaks them up.
        const z = (y + 0.5 - hRow) / (rows - hRow), sc = 0.3 + 2.5 * z, dist = 1 / (z * 3 + 0.15);
        const swell = Math.sin(dist * 5 + w * 3), chop = 0.5 * Math.sin(nx * 60 / sc + dist * 3 - w * 5) + 0.5 * Math.sin(nx * 23 / sc - w * 2 + dist);
        const crest = c.clamp((swell * 0.6 + chop * 0.5 - 0.62) * 2.5), s3 = swell;
        const shine = Math.max(beamCol[x] * (1 - z) * 0.9, glow * 0.6);
        let l = 0.06 + 0.2 * z + 0.05 * s3 + crest * 0.4 + 0.14 * (1 - z) ** 8;
        let cr = SEA[0] + (FOAM[0] - SEA[0]) * crest * 0.7, cg = SEA[1] + (FOAM[1] - SEA[1]) * crest * 0.7, cb = SEA[2] + (FOAM[2] - SEA[2]) * crest * 0.7;
        if (shine > 0.02) {
          const m = c.clamp(shine * (0.35 + crest));
          l += m * 0.5; cr += (BEAM[0] - cr) * m; cg += (BEAM[1] - cg) * m; cb += (BEAM[2] - cb) * m;
        }
        const ml = mist * fd * 0.4 * (1 - z);
        l = l * (1 - ml) + 0.1 * ml;
        lum[i] = c.clamp(l); r[i] = cr; g[i] = cg; b[i] = cb; layer[i] = 0; depth[i] = 0.4 + 0.5 * (1 - z);
      }
    }

    if (o.safeArea) for (let i = 0; i < cols * rows; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function LighthouseCoast(props: LighthouseCoastProps) {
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
      <AsciiStage {...stage} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A lighthouse on a cliff sweeping its beam through mist over a night sea"} />
    </div>
  );
}
