"use client";
// AsciiUI · Rain on glass · https://asciiui.site/animations/rain-glass
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "rain-glass",
  name: "Rain on glass",
  job: "Hero backgrounds",
  use: "Rain sliding down a window at night",
  description: "Rain on a window at night: drops swell, merge and slide down in fits and starts, leaving thin trails, and each one holds a small upside-down picture of the out-of-focus city behind. A rare flash of lightning is optional. For blogs, newsletters and music.",
  tags: ["rain", "window", "night", "bokeh", "moody", "city", "hero"],
  aspect: "16 / 9",
  defaultPreset: "halftone",
  posterT: 8,
  loopSeconds: 20,
  fps: 60,
  layers: ["City behind", "Glass", "Drops"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type RainGlassProps = PieceProps & {
  /** How hard it rains, 0 (a few drops) to 1 (a downpour). */
  rainRate?: number;
  /** The city's lights: "city" sodium and brake lights, "neon" pink and cyan signs, "dusk" blue hour. */
  scheme?: "city" | "neon" | "dusk";
  /** A rare flash of lightning, about 120 ms, once a loop. */
  lightning?: boolean;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { rainRate: 0.5, scheme: "city" as "city" | "neon" | "dusk", lightning: false };

type Live = RainGlassProps & typeof defaults;
type RGB = readonly [number, number, number];

const LOOP = 20, LIGHTS = 70, STATIC = 170, SLIDERS = 10;
/** Under the default look: the city in Round dots (out of focus), the trails in Classic, the drops in Round dots too, brighter, with lit rims. */
const LAYER_STYLES: StyleSpec[] = ["dots", "classic", "dots"];
const SCHEMES: Record<string, { glass: RGB; lights: readonly RGB[] }> = {
  city: { glass: [12, 15, 22], lights: [[232, 156, 74], [232, 156, 74], [216, 64, 54], [92, 200, 214], [240, 214, 160]] },
  neon: { glass: [14, 10, 24], lights: [[255, 84, 178], [84, 220, 255], [168, 96, 255], [255, 196, 96], [255, 84, 178]] },
  dusk: { glass: [14, 22, 40], lights: [[96, 144, 224], [150, 186, 232], [236, 156, 92], [66, 96, 168], [214, 226, 246]] },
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

function createField() {
  let key = "", n = 0, bl = new Float32Array(0), br = new Float32Array(0), bg = new Float32Array(0), bb = new Float32Array(0), veil = new Float32Array(0);
  let F = new Float32Array(0), OX = new Float32Array(0), OY = new Float32Array(0), trail = new Float32Array(0), par = 0;
  const hx = new Float32Array(SLIDERS), hy = new Float32Array(SLIDERS), h0 = new Float32Array(SLIDERS), live = new Uint8Array(SLIDERS);

  return (c: FieldContext, o: Live) => {
    const { cols, rows, t, aspect, lum, r, g, b, alpha, layer, depth, pointer } = c;
    const wide = aspect * (cols / rows), sc = SCHEMES[o.scheme] ?? SCHEMES.city;
    const k = `${cols}x${rows}|${c.seed}|${o.scheme}|${JSON.stringify(o.safeArea ?? null)}`;
    if (k !== key) {
      key = k; n = cols * rows;
      // Static: the city behind, out of focus: big soft discs of light, brighter at the rim, over a dark gradient.
      bl = new Float32Array(n); br = new Float32Array(n); bg = new Float32Array(n); bb = new Float32Array(n); veil = new Float32Array(n);
      F = new Float32Array(n); OX = new Float32Array(n); OY = new Float32Array(n); trail = new Float32Array(n);
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
        const ny = (y + 0.5) / rows, base = 0.04 + 0.05 * ny;
        bl[i] = base; br[i] = sc.glass[0] * 1.4; bg[i] = sc.glass[1] * 1.4; bb[i] = sc.glass[2] * 1.4;
      }
      for (let q = 0; q < LIGHTS; q++) {
        const cx = c.hash(q, 1, c.seed) * wide, cy = 0.25 + 0.75 * Math.sqrt(c.hash(q, 2, c.seed)), rad = 0.025 + 0.055 * c.hash(q, 3, c.seed) ** 2;
        const colr = sc.lights[Math.floor(c.hash(q, 4, c.seed) * sc.lights.length)], power = 0.22 + 0.3 * c.hash(q, 5, c.seed);
        const x0 = Math.max(0, Math.floor(((cx - rad) / wide) * cols)), x1 = Math.min(cols - 1, Math.ceil(((cx + rad) / wide) * cols));
        const y0 = Math.max(0, Math.floor((cy - rad) * rows)), y1 = Math.min(rows - 1, Math.ceil((cy + rad) * rows));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const d = Math.hypot(((x + 0.5) / cols) * wide - cx, (y + 0.5) / rows - cy) / rad;
          if (d > 1) continue;
          const i = y * cols + x, a = power * (0.75 + 0.25 * d * d) * c.smoothstep(1, 0.85, d);
          bl[i] += a; br[i] += (colr[0] - br[i]) * Math.min(1, a * 2); bg[i] += (colr[1] - bg[i]) * Math.min(1, a * 2); bb[i] += (colr[2] - bb[i]) * Math.min(1, a * 2);
        }
      }
      veilOf(o.safeArea, cols, rows, veil);
    }

    const rate = c.clamp(o.rainRate), wantSliders = Math.round(3 + 7 * rate), wantStatic = Math.round(STATIC * (0.3 + 0.7 * rate) * (cols / 160));
    // The city drifts a touch with the pointer (or, with none, sways slowly): glass in front of a deep scene.
    const goal = pointer.inside ? (pointer.x / cols - 0.5) * 6 : 2 * Math.sin((Math.PI * 2 * t) / LOOP);
    par = pointer.inside ? par + (goal - par) * (1 - Math.exp(-3 * Math.min(0.05, c.dt || 0))) : goal;
    F.fill(0); OX.fill(0); OY.fill(0); trail.fill(0);

    // Add one drop to the metaball field: strength falls with distance, and each cell remembers where its drops' centres are.
    const ball = (cx: number, cy: number, rad: number) => {
      const rx = Math.ceil(((rad * 2.4) / wide) * cols), ry = Math.ceil(rad * 2.4 * rows), gx = Math.round((cx / wide) * cols - 0.5), gy = Math.round(cy * rows - 0.5);
      for (let y = Math.max(0, gy - ry); y <= Math.min(rows - 1, gy + ry); y++) for (let x = Math.max(0, gx - rx); x <= Math.min(cols - 1, gx + rx); x++) {
        const dx = cx - ((x + 0.5) / cols) * wide, dy = cy - (y + 0.5) / rows, w = (rad * rad) / (dx * dx + dy * dy + 1e-5);
        if (w < 0.05) continue;
        const i = y * cols + x;
        F[i] += w; OX[i] += dx * w; OY[i] += dy * w;
      }
    };

    // Sliding drops: each runs down in fits and starts on its own period (a whole number per loop), leaving a trail.
    for (let s = 0; s < SLIDERS; s++) {
      live[s] = 0;
      if (s >= wantSliders) continue;
      const m = 1 + Math.floor(c.hash(s, 1, c.seed) * 2), per = LOOP / m, cyc = Math.floor(t / per + c.hash(s, 2, c.seed)), a = (t / per + c.hash(s, 2, c.seed)) % 1;
      const salt = (cyc % m) + s * 7, x0 = (0.04 + 0.92 * c.hash(salt, 3, c.seed)) * wide, y0 = 0.05 + 0.4 * c.hash(salt, 4, c.seed);
      const steps = 5, f = a * steps, jerk = (Math.floor(f) + c.smoothstep(0.55, 1, f % 1)) / steps, y = y0 + (1.25 - y0) * jerk ** 1.3;
      const wig = (yy: number) => x0 + 0.012 * Math.sin(yy * 23 + s * 3.1) + 0.006 * Math.sin(yy * 61 + s);
      hx[s] = wig(y); hy[s] = y; h0[s] = y0; live[s] = 1;
      ball(hx[s], y, 0.038 + 0.016 * c.hash(s, 5, c.seed));
      // The trail: a thin wet line where the drop has been.
      for (let yy = Math.max(0, y0 * rows) | 0; yy < Math.min(rows, y * rows - 1); yy++) {
        const ny = (yy + 0.5) / rows, xx = Math.round((wig(ny) / wide) * cols - 0.5);
        if (xx >= 0 && xx < cols) trail[yy * cols + xx] = Math.max(trail[yy * cols + xx], 0.5 * (1 - (y - ny) * 0.6));
      }
    }

    // Still drops: many small ones that slowly swell, gone where a sliding drop has wiped its path.
    for (let q = 0; q < wantStatic; q++) {
      const dx = c.hash(q, 11, c.seed) * wide, dy = c.hash(q, 12, c.seed), per = LOOP / (1 + Math.floor(c.hash(q, 13, c.seed) * 4)), grow = (t / per + c.hash(q, 14, c.seed)) % 1;
      let wiped = false;
      for (let s = 0; s < SLIDERS && !wiped; s++) wiped = live[s] === 1 && dy > h0[s] && dy < hy[s] && Math.abs(dx - hx[s]) < 0.04;
      if (!wiped) ball(dx, dy, (0.01 + 0.022 * c.hash(q, 15, c.seed) ** 2) * (0.6 + 0.4 * grow));
    }

    // Lightning: once a loop, a flash of about 120 ms and a weaker echo.
    let flash = 0;
    if (o.lightning) { const at = 2 + c.hash(1, 2, c.seed) * (LOOP - 4), d = t % LOOP - at; flash = d >= 0 && d < 0.12 ? 1 - d / 0.12 : d >= 0.22 && d < 0.3 ? 0.5 : 0; }

    const shift = Math.round(par);
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const v = F[i];
      if (v > 1) {
        // Inside a drop: the city upside down and pulled in, like a tiny lens, with a dark rim and a highlight at the top left.
        const ox = OX[i] / v, oy = OY[i] / v, sx = Math.min(cols - 1, Math.max(0, x + shift + Math.round(((ox * 6) / wide) * cols))), sy = Math.min(rows - 1, Math.max(0, y + Math.round(oy * 6 * rows)));
        const j = sy * cols + sx, rim = 1 - c.smoothstep(1, 1.8, v), spec = ox > 0.002 && oy > 0.002 && v > 2.4 ? 0.5 : 0;
        const edge = rim * 0.5 + spec;
        lum[i] = c.clamp(0.3 + bl[j] * 1.3 + edge * 0.5 + flash * 0.4);
        r[i] = br[j] + (226 - br[j]) * edge; g[i] = bg[j] + (236 - bg[j]) * edge; b[i] = bb[j] + (246 - bb[j]) * edge; layer[i] = 2; depth[i] = 0.1;
        continue;
      }
      const sx = Math.min(cols - 1, Math.max(0, x + shift)), j = y * cols + sx;
      if (trail[i] > 0) {
        lum[i] = c.clamp(bl[j] * 0.6 + trail[i] * 0.35 + flash * 0.3); r[i] = 170; g[i] = 186; b[i] = 204; layer[i] = 1; depth[i] = 0.2;
        continue;
      }
      // Behind the glass: the blurred city, a little dimmer through the wet pane, lit up by the flash.
      // On a light page the soft discs get a little more ink, to keep the contrast they have on black.
      lum[i] = c.clamp(bl[j] * (c.paper ? 1.05 : 0.85) + flash * (0.25 + bl[j]));
      r[i] = br[j] + (200 - br[j]) * flash * 0.6; g[i] = bg[j] + (214 - bg[j]) * flash * 0.6; b[i] = bb[j] + (255 - bb[j]) * flash * 0.6;
      layer[i] = 0; depth[i] = 0.8;
    }

    if (o.safeArea) for (let i = 0; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function RainGlass(props: RainGlassProps) {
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
      <AsciiStage {...stage} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Raindrops sliding down a window, with the blurred lights of a city behind"} />
    </div>
  );
}
