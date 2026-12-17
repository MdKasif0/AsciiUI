"use client";
// AsciiUI · Cloudscape · https://asciiui.site/animations/cloudscape
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "cloudscape",
  name: "Cloudscape",
  job: "Hero backgrounds",
  use: "A sea of clouds with the sun behind",
  description: "A sea of clouds lit from the sun's side, with bright edges where they face it and shaded undersides, and rays of light breaking through the gaps. Three rows of cloud drift at their own pace and keep the upper middle calm for your headline. Time of day runs from dawn through noon to dusk. For SaaS and anything about the cloud.",
  tags: ["clouds", "sky", "sun", "calm", "saas", "light", "hero"],
  aspect: "16 / 9",
  defaultPreset: "halftone",
  posterT: 6,
  loopSeconds: 90,
  fps: 60,
  layers: ["Clouds"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type CloudscapeProps = PieceProps & {
  /** 0 dawn, 0.5 noon, 1 dusk: sets the sky's colours, the light and where the sun sits. */
  timeOfDay?: number;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { timeOfDay: 0.2 };

type Live = CloudscapeProps & typeof defaults;
type RGB = readonly [number, number, number];

const RAY_STEPS = 14, LOOP = 90;
/** Rows of cloud, far to near: how many domes, the row's height on the stage, smallest and largest radius. */
const ROWS = [[22, 0.66, 0.03, 0.055], [13, 0.76, 0.06, 0.1], [9, 0.94, 0.12, 0.18]] as const;
// Dawn, noon, dusk: sky high, sky low, sun, cloud in light, cloud in shadow.
const KEYS: readonly (readonly RGB[])[] = [
  [[52, 66, 128], [243, 176, 132], [255, 222, 170], [255, 214, 186], [104, 96, 138]],
  [[66, 132, 210], [200, 228, 246], [255, 251, 232], [250, 252, 255], [146, 168, 196]],
  [[44, 34, 86], [240, 132, 86], [255, 172, 106], [255, 196, 150], [92, 62, 98]],
];

const pick = (tod: number, k: number, out: number[]) => {
  const s = tod < 0.5 ? 0 : 1, f = tod < 0.5 ? tod / 0.5 : (tod - 0.5) / 0.5, a = KEYS[s][k], b = KEYS[s + 1][k];
  out[0] = a[0] + (b[0] - a[0]) * f; out[1] = a[1] + (b[1] - a[1]) * f; out[2] = a[2] + (b[2] - a[2]) * f;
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
  let key = "", n = 0, dens = new Float32Array(0), shadeA = new Float32Array(0), rowOf = new Int8Array(0), zbuf = new Float32Array(0), veil = new Float32Array(0), sunX = 0.5;
  const hi = [0, 0, 0], lo = [0, 0, 0], sun = [0, 0, 0], lit = [0, 0, 0], shade = [0, 0, 0];

  return (c: FieldContext, o: Live) => {
    const { cols, rows, t, aspect, lum, r, g, b, alpha, layer, depth, pointer } = c;
    const wide = aspect * (cols / rows);
    const k = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (k !== key) {
      key = k; n = cols * rows;
      dens = new Float32Array(n); shadeA = new Float32Array(n); rowOf = new Int8Array(n); zbuf = new Float32Array(n); veil = new Float32Array(n);
      veilOf(o.safeArea, cols, rows, veil);
    }

    const tod = c.clamp(o.timeOfDay);
    pick(tod, 0, hi); pick(tod, 1, lo); pick(tod, 2, sun); pick(tod, 3, lit); pick(tod, 4, shade);
    // The sun rises on the left, is highest at noon and sets on the right, just behind the middle row; the pointer pulls it a little.
    const goal = 0.18 + 0.64 * tod + (pointer.inside ? (pointer.x / cols - 0.5) * 0.12 : 0);
    sunX = pointer.inside ? sunX + (goal - sunX) * (1 - Math.exp(-3 * Math.min(0.05, c.dt || 0))) : goal;
    const sunY = 0.7 - 0.08 * Math.sin(Math.PI * tod), sx = sunX * wide;

    // Puffs: three rows of soft domes, far to near, each row drifting left at 1, 2 or 3 widths a loop (so the loop is seamless).
    // Rows rise towards the sides, so the upper middle stays calm. Painted far to near, nearer domes in front.
    dens.fill(0); shadeA.fill(0); rowOf.fill(-1); zbuf.fill(-1);
    for (let row = 0; row < ROWS.length; row++) {
      const [count, y0, r0, r1] = ROWS[row], span = wide + 2 * r1, tt = ((t % LOOP) + LOOP) % LOOP;
      for (let q = 0; q < count; q++) {
        const R = r0 + (r1 - r0) * c.hash(q, row, 31), home = ((q + 0.3 * c.hash(q, row, 32)) / count) * span;
        const cx = ((((home - (span * (row + 1) * tt) / LOOP) % span) + span) % span) - r1;
        const side = Math.abs(cx / wide - 0.5), cy = y0 + 0.04 * (c.hash(q, row, 33) - 0.5) - 0.16 * c.smoothstep(0.2, 0.5, side) * (1 + row * 0.3);
        const gx0 = Math.max(0, Math.floor(((cx - R * 1.3) / wide) * cols)), gx1 = Math.min(cols - 1, Math.ceil(((cx + R * 1.3) / wide) * cols));
        const gy0 = Math.max(0, Math.floor((cy - R * 1.3) * rows)), gy1 = Math.min(rows - 1, Math.ceil((cy + R * 1.3) * rows));
        // Light from the sun's side and from above: a direction from this dome towards the sun, lifted.
        const lx = sx - cx, ly = sunY - 0.35 - cy, ll = Math.hypot(lx, ly, 0.5);
        for (let y = gy0; y <= gy1; y++) for (let x = gx0; x <= gx1; x++) {
          const u = ((x + 0.5) / cols) * wide, v = (y + 0.5) / rows, dx = (u - cx) / R, dy = (v - cy) / R;
          // Fluffy edges: the radius is eaten by noise fixed to the dome, so it travels with it.
          const edge = 1 + 0.1 * c.noise3(dx * 2 + q * 7.1, dy * 2, row * 3.3) + 0.05 * c.noise3(dx * 5 + q, dy * 5, row + 9), d2 = dx * dx + dy * dy;
          if (d2 > edge * edge) continue;
          const h = Math.sqrt(Math.max(0, 1 - d2 / (edge * edge))), i = y * cols + x;
          // The bottom of each dome flattens into the bank below it: no lit underside.
          const zz = row + h * 0.5;
          if (zz <= zbuf[i]) continue;
          zbuf[i] = zz; rowOf[i] = row; dens[i] = 1;
          const ndl = (dx * lx + dy * ly + h * 0.5) / ll, rim = Math.pow(1 - h, 3) * Math.exp(-Math.hypot(cx - sx, cy - sunY) / 0.35);
          shadeA[i] = c.clamp(0.15 + 0.85 * Math.max(0, ndl) * (dy < 0 ? 1 : 1 - 0.6 * dy) + rim * 1.5);
        }
      }
    }

    for (let y = 0, i = 0; y < rows; y++) {
      const v = (y + 0.5) / rows;
      for (let x = 0; x < cols; x++, i++) {
        const u = ((x + 0.5) / cols) * wide, ds = Math.hypot(u - sx, v - sunY), glow = Math.exp(-ds / 0.07);
        if (dens[i] > 0) {
          // Cloud: shade to sunlit colour; the far row takes on the low sky's colour (haze).
          const m = c.clamp(shadeA[i] + glow * 0.6), hz = rowOf[i] === 0 ? 0.45 : rowOf[i] === 1 ? 0.18 : 0;
          lum[i] = c.clamp((0.1 + 0.8 * m) * (1 - hz * 0.4));
          r[i] = (shade[0] + (lit[0] - shade[0]) * m) * (1 - hz) + lo[0] * hz; g[i] = (shade[1] + (lit[1] - shade[1]) * m) * (1 - hz) + lo[1] * hz; b[i] = (shade[2] + (lit[2] - shade[2]) * m) * (1 - hz) + lo[2] * hz;
          layer[i] = 0; depth[i] = 0.25 + 0.25 * (2 - rowOf[i]);
          continue;
        }
        // Rays: a radial blur of the sun's disk where the clouds let it through, so the beams fan out from real gaps.
        let ray = 0;
        if (v < sunY && ds > 0.05) {
          for (let s2 = 1; s2 <= RAY_STEPS; s2++) {
            const f = (0.09 / ds) * (s2 / RAY_STEPS) * 2.2, px = sx + (u - sx) * f, py = sunY + (v - sunY) * f;
            const gx = Math.min(cols - 1, Math.max(0, Math.round((px / wide) * cols - 0.5))), gy = Math.min(rows - 1, Math.max(0, Math.round(py * rows - 0.5)));
            ray += 1 - dens[gy * cols + gx];
          }
          // A beam shows only where the line to the sun is partly blocked (clear sky all the way is just sky, not a ray).
          const open = ray / RAY_STEPS; ray = 4 * open * (1 - open) * Math.exp(-ds / 0.18);
        }
        // Sky: dark above (calm, and no dot edge where it fades), a glow towards the horizon, the sun and its rays; seeded jitter so the glow fades out in scattered dots.
        const k2 = c.clamp(v / 0.75), beam = c.clamp(ray * 1.3);
        const low = c.smoothstep(0.4, 0.8, v);
        lum[i] = c.clamp(0.2 * low * low + beam * 0.5 + glow * 0.7 + (c.hash(x, y, 3) - 0.5) * (0.03 * low + 0.08 * Math.min(1, beam * 3)));
        const m = c.clamp(beam * 0.8 + glow);
        r[i] = hi[0] + (lo[0] - hi[0]) * k2 * k2 + (sun[0] - hi[0]) * m * 0.6; g[i] = hi[1] + (lo[1] - hi[1]) * k2 * k2 + (sun[1] - hi[1]) * m * 0.6; b[i] = hi[2] + (lo[2] - hi[2]) * k2 * k2 + (sun[2] - hi[2]) * m * 0.6;
        layer[i] = 0; depth[i] = 0.95;
      }
    }

    if (o.safeArea) for (let i = 0; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function Cloudscape(props: CloudscapeProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A sea of sunlit clouds with rays of light breaking through"} />
    </div>
  );
}
