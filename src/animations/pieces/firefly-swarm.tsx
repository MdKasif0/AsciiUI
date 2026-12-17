"use client";
// AsciiUI · Firefly field · https://asciiui.site/animations/firefly-swarm
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "firefly-swarm",
  name: "Firefly field",
  job: "Interaction and states",
  use: "Fireflies over tall grass at dusk",
  description: "A summer evening: tall grass sways in front of a dusk sky and a far treeline, and fireflies wander through it, each glowing on its own rhythm. Now and then a few nearby fall into step and blink together, then drift apart. Your pointer is a lantern they drift towards. For community pages, events and footers.",
  tags: ["fireflies", "summer", "dusk", "grass", "nature", "calm", "footer", "community"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 10.4,
  loopSeconds: 24,
  fps: 60,
  layers: ["Fireflies", "Sky and treeline", "Grass"],
} as const;

export type FireflySwarmProps = PieceProps & {
  /** How many fireflies, 40 to 120. */
  count?: number;
  /** How hard the wind sways the grass, 0 (still) to 1 (gusty). */
  wind?: number;
  /** A few nearby fireflies now and then fall into step and blink together. */
  sync?: boolean;
  ariaLabel?: string;
};

export const defaults = { count: 70, wind: 0.4, sync: true };

type Live = FireflySwarmProps & typeof defaults & { own?: boolean };

const TAU = Math.PI * 2, LOOP = 24, MAX = 120, GROUPS = 3;
/** Periods that divide the loop, so every firefly's rhythm closes with it. */
const PERIODS = [2.4, 3, 4, 4.8, 6];
/** Grass: a stroke for each slant of the blade. */
const GRASS = " |/\\";
/** Under the default look: fireflies, sky and trees in Round dots, the grass in its own strokes. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots", GRASS];
const SKY_HI = [8, 12, 34], SKY_LO = [76, 52, 86], DUSK = [196, 120, 96], TREE = [14, 18, 30], BLADE = [52, 74, 50], LIT = [190, 200, 110], FLY = [214, 236, 120], CORE = [250, 255, 214];

function createField() {
  let key = "", W = 1, sky = new Float32Array(0), tree = new Float32Array(0), fly = new Float32Array(0), grass = new Uint8Array(0), gl = new Float32Array(0);
  let roots = new Float32Array(0), tall = new Float32Array(0), lean = new Float32Array(0);
  const fx = new Float32Array(MAX), fy = new Float32Array(MAX), fz = new Float32Array(MAX), fi = new Float32Array(MAX), ox = new Float32Array(MAX), oy = new Float32Array(MAX);

  /** Glow over a period: a slow rise, a quick fade, then dark. */
  const pulse = (th: number) => { const p = th - Math.floor(th); return p < 0.32 ? (p / 0.32) ** 2 : p < 0.44 ? 1 - (p - 0.32) / 0.12 : 0; };

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, lum, r, g, b, layer, depth, pointer } = c;
    const k = `${cols}x${rows}|${c.seed}`;
    if (k !== key) {
      key = k; W = (cols * aspect) / rows;
      const n = cols * rows;
      sky = new Float32Array(n); tree = new Float32Array(cols); fly = new Float32Array(n); grass = new Uint8Array(n); gl = new Float32Array(n);
      // Static: stars, and the far treeline's height at each column.
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) sky[i] = y < rows * 0.45 && c.hash(x, y, c.seed + 2) < 60 / n ? 0.2 + 0.3 * c.hash(y, x, 3) : 0;
      for (let x = 0; x < cols; x++) { const nx = x / cols; tree[x] = 0.6 - 0.05 * c.fbm(nx * 5, 1.3, c.seed, 3) - 0.035 * c.fbm(nx * 40, 7.1, c.seed, 2); }
      // Blades: denser and taller towards the sides, so the middle stays open.
      const B = Math.round(cols * 0.75);
      roots = new Float32Array(B); tall = new Float32Array(B); lean = new Float32Array(B);
      for (let q = 0; q < B; q++) {
        const x = c.hash(q, 1, c.seed) * cols, edge = Math.abs(x / cols - 0.5) * 2;
        roots[q] = x; tall[q] = rows * (0.06 + (0.1 + 0.24 * edge * edge) * c.hash(q, 2, c.seed)); lean[q] = (c.hash(q, 3, c.seed) - 0.5) * 2.4;
      }
    }

    const t = c.t, tt = ((t % LOOP) + LOOP) % LOOP, w = (TAU * tt) / LOOP, n = Math.round(c.clamp(o.count, 40, MAX));
    // Fireflies: seeded homes in the grass and above it, wandering on closed paths; the lantern pulls the near ones.
    const lx = (pointer.x / cols) * W, ly = pointer.y / rows, ease = 1 - Math.exp(-1.2 * Math.min(0.05, c.dt || 0));
    for (let q = 0; q < n; q++) {
      const hx = (0.04 + 0.92 * c.hash(q, 4, c.seed)) * W, hy = 0.3 + 0.62 * c.hash(q, 5, c.seed) ** 0.7, a1 = 1 + (q % 3), a2 = 1 + ((q >> 1) % 2), p1 = c.hash(q, 6, c.seed) * TAU;
      let x = hx + 0.06 * Math.sin(a1 * w + p1) + 0.03 * Math.sin(3 * w + q), y = hy + 0.04 * Math.sin(a2 * w + p1 * 1.7) + 0.015 * Math.cos(4 * w + q);
      const d = Math.hypot(lx - x, ly - y), pull = pointer.inside && d < 0.4 ? (1 - d / 0.4) * 0.7 : 0;
      ox[q] += ((lx - x) * pull - ox[q]) * ease; oy[q] += ((ly - y) * pull - oy[q]) * ease;
      x += ox[q]; y += oy[q];
      // Rhythm: its own period and phase; groups of neighbours share a period, and in their window their phases meet.
      const grp = q < GROUPS * 7 ? q % GROUPS : -1, z = c.hash(q, 7, c.seed);
      let per = PERIODS[Math.floor(c.hash(q, 8, c.seed) * PERIODS.length)], ph = c.hash(q, 9, c.seed), s = 0;
      if (grp >= 0) {
        // Group members live close together, around their group's spot.
        const gx = (0.2 + 0.3 * grp) * W, gy = 0.55 + 0.12 * Math.sin(grp * 2.1);
        x = gx + (x - hx) * 0.6 + (c.hash(q, 10, c.seed) - 0.5) * 0.22; y = gy + (y - hy) * 0.6 + (c.hash(q, 11, c.seed) - 0.5) * 0.14;
        per = PERIODS[grp + 1];
        if (o.sync) { const at = (grp * LOOP) / GROUPS + 3, dd = ((tt - at + LOOP) % LOOP); s = dd < 10 ? Math.sin((dd / 10) * Math.PI) ** 2 : 0; }
        ph = ph * (1 - s) + c.hash(grp, 12, c.seed) * s;
      }
      fx[q] = x; fy[q] = y; fz[q] = z; fi[q] = pulse(tt / per + ph) * (0.55 + 0.45 * z);
    }

    // Grass: each blade bends with the wind, more towards its tip; it is lit by fireflies close to it.
    grass.fill(0); gl.fill(0);
    const gust = c.clamp(o.wind, 0, 1);
    for (let q = 0; q < roots.length; q++) {
      const h = tall[q], sw = gust * (1.6 * Math.sin(w * 6 + roots[q] * 0.04) + 0.8 * Math.sin(w * 11 + roots[q] * 0.11 + 1)) * (cols / 160);
      let px0 = roots[q];
      for (let k2 = 0; k2 < h; k2++) {
        const f = k2 / h, y = rows - 1 - k2, x = roots[q] + (lean[q] * h * 0.4 + sw) * f * f;
        const xi = Math.round(x);
        if (xi < 0 || xi >= cols || y < 0) { px0 = x; continue; }
        const slope = x - px0, i = y * cols + xi;
        grass[i] = Math.abs(slope) < 0.35 ? 1 : slope > 0 ? 2 : 3; gl[i] = Math.max(gl[i], 1 - f * 0.4);
        px0 = x;
      }
    }

    // Glow: each firefly lights a small halo; near ones are bigger and sit in front of the grass.
    fly.fill(0);
    for (let q = 0; q < n; q++) {
      const I = fi[q];
      if (I < 0.02) continue;
      const cx = (fx[q] / W) * cols, cy = fy[q] * rows, rad = 0.9 + 1.5 * fz[q], rx = rad / aspect;
      for (let y = Math.max(0, Math.floor(cy - rad)); y <= Math.min(rows - 1, Math.ceil(cy + rad)); y++)
        for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(cols - 1, Math.ceil(cx + rx)); x++) {
          const i = y * cols + x;
          if (grass[i] && fz[q] < 0.55) continue;
          const d = Math.hypot((x + 0.5 - cx) * aspect, y + 0.5 - cy) / rad, v = I * Math.exp(-d * d * 2.2);
          if (v > fly[i]) fly[i] = v;
        }
    }

    for (let y = 0, i = 0; y < rows; y++) {
      const ny = (y + 0.5) / rows, low = c.smoothstep(0.05, 0.62, ny);
      for (let x = 0; x < cols; x++, i++) {
        const nx = (x + 0.5) / cols;
        if (fly[i] > 0.04) {
          const v = fly[i], hot = c.clamp((v - 0.5) * 2);
          lum[i] = c.clamp(v * 1.1); r[i] = FLY[0] + (CORE[0] - FLY[0]) * hot; g[i] = FLY[1] + (CORE[1] - FLY[1]) * hot; b[i] = FLY[2] + (CORE[2] - FLY[2]) * hot; layer[i] = 0; depth[i] = 0.3;
          continue;
        }
        if (grass[i]) {
          // Lit by the fireflies and the lantern near it: sample the glow a few cells around.
          let near = 0;
          for (let q = 0; q < n; q++) { const dx = ((fx[q] / W) * cols - x) * aspect, dy = fy[q] * rows - y; const d2 = dx * dx + dy * dy; if (d2 < 64) near += fi[q] * (1 - d2 / 64); }
          if (pointer.inside) { const dx = (pointer.x - x) * aspect, dy = pointer.y - y; near += Math.max(0, 1 - (dx * dx + dy * dy) / 220) * 0.8; }
          const lit = c.clamp(near), tone = gl[i] * 0.5 + 0.5;
          lum[i] = o.own ? grass[i] / 3 : c.clamp(0.12 + 0.5 * lit);
          r[i] = (BLADE[0] + (LIT[0] - BLADE[0]) * lit) * tone; g[i] = (BLADE[1] + (LIT[1] - BLADE[1]) * lit) * tone; b[i] = (BLADE[2] + (LIT[2] - BLADE[2]) * lit) * tone; layer[i] = 2; depth[i] = 0.1;
          continue;
        }
        if (ny > tree[x]) {
          // Treeline and meadow: a dark silhouette against the sky.
          lum[i] = 0.03; r[i] = TREE[0]; g[i] = TREE[1]; b[i] = TREE[2]; layer[i] = 1; depth[i] = 0.7;
          continue;
        }
        // Dusk: deep blue above, mauve low, the last light low on the right.
        const dusk = Math.exp(-Math.hypot((nx - 0.82) * 1.3, (ny - 0.62) * 3) / 0.3) * low;
        let cr = SKY_HI[0] + (SKY_LO[0] - SKY_HI[0]) * low, cg = SKY_HI[1] + (SKY_LO[1] - SKY_HI[1]) * low, cb = SKY_HI[2] + (SKY_LO[2] - SKY_HI[2]) * low;
        cr += (DUSK[0] - cr) * dusk; cg += (DUSK[1] - cg) * dusk; cb += (DUSK[2] - cb) * dusk;
        let l = 0.03 + 0.14 * low * low + 0.22 * dusk;
        if (sky[i] > l) { l = sky[i] * (0.8 + 0.2 * Math.sin(w * 3 + x)); cr = 210; cg = 220; cb = 250; }
        lum[i] = c.clamp(l); r[i] = cr; g[i] = cg; b[i] = cb; layer[i] = 1; depth[i] = 0.95;
      }
    }
  };
}

export default function FireflySwarm(props: FireflySwarmProps) {
  const p = { ...defaults, ...props } as Live;
  const own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ ...p, own });
  useEffect(() => { latest.current = { ...p, own }; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} style={own ? LAYER_STYLES : stage.style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Fireflies blinking over tall grass on a summer evening"} />
    </div>
  );
}
