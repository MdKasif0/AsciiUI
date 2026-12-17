"use client";
// AsciiUI · Medusa · https://asciiui.site/animations/medusa
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, ease, pieceStage, type Callout, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "medusa",
  name: "Medusa",
  job: "Hero backgrounds",
  use: "A slow, glowing hero centrepiece",
  description: "A jellyfish drawn in glyphs that pulses, swims and trails its tentacles, labelled like a specimen plate. It follows the pointer slowly.",
  tags: ["hero", "3d", "organic", "physics", "labels"],
  aspect: "16 / 9",
  defaultPreset: "specimen",
  posterT: 3.4,
  layers: ["Jellyfish", "Marine snow"],
} as const;

export type MedusaProps = PieceProps & {
  /** Rim tentacles, 4 to 24. Four oral arms hang from the centre as well. */
  tentacles?: number;
  /** Bell pulses a second. */
  pulseHz?: number;
  /** Where it swims across a wide stage: 0 left, 0.5 centre, 1 right. Narrow stages centre it. */
  focus?: number;
  /** Labels for pulse, bell size and depth. Default: on in presets that show callouts. */
  labels?: boolean;
  /** Shown under the timer, when the preset shows one. */
  caption?: string;
  /** Depth in metres for the depth label. */
  depth?: number;
  ariaLabel?: string;
};

export const defaults = { tentacles: 12, pulseHz: 0.5, focus: 0.62, caption: "Medusa / field study 01", depth: 412, ariaLabel: "A glowing jellyfish drawn in text characters, pulsing as it swims" };

const STEP = 1 / 120, SEG = 14, ARMS = 4, CM = 22.6; // world unit → centimetres on the labels

/** Bell contraction (0 relaxed, 1 closed) and lift: a quick stroke, a slower release, then a rest and a glide. */
function stroke(t: number, hz: number) {
  const c = (t * hz) % 1;
  const k = c < 0.2 ? ease(c / 0.2) : c < 0.58 ? 1 - ease((c - 0.2) / 0.38) : 0;
  const lift = c < 0.4 ? ease(c / 0.4) : 1 - ease((c - 0.4) / 0.6);
  return { k, lift, c };
}

/** The swimmer: bell kinematics from t, tentacles from a fixed-step spring simulation replayed from t = 0. */
function createSwimmer() {
  let simT = 0, n = -1, fx = 0, fy = 0, tx = 0, ty = 0;
  let pos = new Float32Array(0), prev = new Float32Array(0), len = new Float32Array(0);
  const view = { vx: 0, vy: 0.2, s: 0.05, cols: 1, rows: 1, aspect: 0.5 };

  const bell = (t: number, hz: number) => {
    const { k, lift } = stroke(t, hz);
    const x = 0.3 * Math.sin(t * 0.09) + 0.08 * Math.sin(t * 0.23) + fx, y = 0.95 + 0.2 * lift + 0.07 * Math.sin(t * 0.19) + fy;
    return { k, x, y, tilt: 0.14 * Math.sin(t * 0.13) - 0.12 * Math.cos(t * 0.09) - 0.25 * fx, R: 0.74 * (1 - 0.16 * k), H: 0.56 * (1 + 0.16 * k) };
  };
  /** Rim (tentacles) and centre (arms) attachment points, tilted with the bell. */
  const anchor = (i: number, b: ReturnType<typeof bell>, t: number, out: number[]) => {
    const arm = i >= n - ARMS, a = arm ? ((i - (n - ARMS)) / ARMS) * Math.PI * 2 + 0.4 : (i / (n - ARMS)) * Math.PI * 2 + t * 0.05;
    const r = arm ? 0.12 * b.R : 0.96 * b.R, lx = Math.cos(a) * r, ly = (arm ? 0.05 : -0.08) * b.H, cs = Math.cos(b.tilt), sn = Math.sin(b.tilt);
    out[0] = b.x + lx * cs - ly * sn; out[1] = b.y + lx * sn + ly * cs; out[2] = Math.sin(a) * r;
    return out;
  };
  const tmp = [0, 0, 0];

  function reset(count: number, hz: number, h: (a: number, b?: number) => number) {
    n = count + ARMS; simT = 0; fx = fy = 0;
    pos = new Float32Array(n * SEG * 3); prev = new Float32Array(n * SEG * 3); len = new Float32Array(n);
    const b = bell(0, hz);
    for (let i = 0; i < n; i++) {
      len[i] = (i >= n - ARMS ? 1.55 : 2.3 + 0.8 * h(i, 7)) / (SEG - 1);
      anchor(i, b, 0, tmp);
      for (let j = 0; j < SEG; j++) { const o = (i * SEG + j) * 3; pos[o] = prev[o] = tmp[0]; pos[o + 1] = prev[o + 1] = tmp[1] - j * len[i]; pos[o + 2] = prev[o + 2] = tmp[2]; }
    }
  }

  function step(t: number, count: number, hz: number, h: (a: number, b?: number) => number) {
    if (count + ARMS !== n || t < simT - 1e-6) reset(count, hz, h);
    for (let guard = 0; simT + STEP <= t && guard < 2400; guard++) {
      simT += STEP;
      fx += (tx - fx) * (STEP / 2.2); fy += (ty - fy) * (STEP / 2.2); // the pointer pulls slowly
      const b = bell(simT, hz);
      for (let i = 0; i < n; i++) {
        const base = i * SEG * 3;
        anchor(i, b, simT, tmp);
        pos[base] = tmp[0]; pos[base + 1] = tmp[1]; pos[base + 2] = tmp[2];
        for (let j = 1; j < SEG; j++) {
          // A slow current whose waves travel down each tentacle, so they trail in curves rather than hang.
          const o = base + j * 3, sway = 0.55 * Math.sin(simT * 0.7 - j * 0.42 + i * 1.3) + 0.3 * Math.sin(simT * 0.29 - j * 0.2 + i * 2.1);
          for (let a = 0; a < 3; a++) {
            const v = (pos[o + a] - prev[o + a]) * 0.986;
            prev[o + a] = pos[o + a];
            pos[o + a] += v + (a === 0 ? sway : a === 1 ? -0.9 : 0.3 * Math.cos(simT * 0.5 - j * 0.3 + i)) * STEP * STEP;
          }
        }
        for (let it = 0; it < 3; it++) for (let j = 1; j < SEG; j++) {
          const o = base + j * 3, p = o - 3, dx = pos[o] - pos[p], dy = pos[o + 1] - pos[p + 1], dz = pos[o + 2] - pos[p + 2];
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, f = (d - len[i]) / d;
          const w = j === 1 ? 1 : 0.5; // the root is pinned
          pos[o] -= dx * f * w; pos[o + 1] -= dy * f * w; pos[o + 2] -= dz * f * w;
          if (j > 1) { pos[p] += dx * f * 0.5; pos[p + 1] += dy * f * 0.5; pos[p + 2] += dz * f * 0.5; }
        }
      }
    }
  }

  /** World to field cells. */
  const toCell = (x: number, y: number) => ({ x: (x - view.vx) / (view.aspect * view.s) + view.cols / 2 - 0.5, y: view.rows / 2 - 0.5 - (y - view.vy) / view.s });
  return { view, bell, step, toCell, get pos() { return pos; }, get n() { return n; }, aim(x: number, y: number) { tx = x; ty = y; } };
}

export default function Medusa(props: MedusaProps) {
  const p = { ...defaults, ...props };
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const swimmer = useMemo(createSwimmer, []);

  const field = useMemo(() => {
    const zbuf = new Float32Array(0), rd: [number, number, number] = [0, 0, 1], ro: [number, number, number] = [0, 0, 0], nrm: [number, number, number] = [0, 0, 0];
    let z = zbuf;
    return (c: FieldContext) => {
      const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c, o = latest.current, hz = o.pulseHz;
      const v = swimmer.view, wide = cols * aspect;
      v.s = Math.max(4 / rows, 2.9 / wide); v.cols = cols; v.rows = rows; v.aspect = aspect;
      const halfW = (wide * v.s) / 2;
      v.vx = -c.clamp((o.focus - 0.5) * 2 * halfW, -(halfW - 1.3), halfW - 1.3) * (halfW > 1.3 ? 1 : 0);
      if (pointer.inside) swimmer.aim(c.clamp((pointer.x - cols / 2) * aspect * v.s + v.vx, -0.9, 0.9), c.clamp((rows / 2 - pointer.y) * v.s * 0.3, -0.3, 0.3));
      else swimmer.aim(0, 0);
      swimmer.step(t, Math.round(c.clamp(o.tentacles, 4, 24)), hz, (a, k = 0) => c.hash(a, k));
      if (z.length !== lum.length) z = new Float32Array(lum.length);
      z.fill(9);

      // Marine snow: a sparse, slow drift, so the water is never empty and never busy.
      const flakes = Math.round(cols * rows * 0.0045);
      for (let k = 0; k < flakes; k++) {
        const x = Math.floor(c.hash(k, 1) * cols), y = Math.floor((((c.hash(k, 2) + t * (0.004 + 0.008 * c.hash(k, 3))) % 1) + 1) % 1 * rows), i = y * cols + x;
        lum[i] = 0.035 + 0.035 * (0.5 + 0.5 * Math.sin(t * 0.7 + k)); layer[i] = 1; depth[i] = 1; r[i] = 120; g[i] = 150; b[i] = 190;
      }

      // The bell: an ellipsoid shell, rim drawn in as it strokes, raymarched only inside its bounding circle.
      const B = swimmer.bell(t, hz), cs = Math.cos(-B.tilt), sn = Math.sin(-B.tilt), R = B.R, H = B.H;
      const ell = (x: number, y: number, zz: number, a: number, h: number) => { const k0 = Math.sqrt((x / a) ** 2 + (y / h) ** 2 + (zz / a) ** 2), k1 = Math.sqrt((x / (a * a)) ** 2 + (y / (h * h)) ** 2 + (zz / (a * a)) ** 2); return (k0 * (k0 - 1)) / k1; };
      const sdf = (x: number, y: number, zz: number) => {
        const px = x - B.x, py = y - B.y, lx = px * cs - py * sn, ly = px * sn + py * cs;
        // A bowl: the shell of an ellipsoid, open below its rim; the rim draws in on the stroke.
        const low = c.smoothstep(0.55 * H, -0.1 * H, ly), scallop = 1 + 0.035 * low * Math.cos(16 * Math.atan2(zz, lx));
        const a = R * (1 - 0.2 * B.k * low) * scallop;
        return Math.max(ell(lx, ly, zz, a, H), -ell(lx, ly + 0.1 * H, zz, a * 0.88, H * 0.8), -0.1 * H - ly) * 0.8;
      };
      const reach = (R * 1.3) ** 2;
      for (let y = 0, i = 0; y < rows; y++) {
        const wy = (rows / 2 - y - 0.5) * v.s + v.vy;
        for (let x = 0; x < cols; x++, i++) {
          const wx = (x + 0.5 - cols / 2) * aspect * v.s + v.vx;
          if ((wx - B.x) ** 2 + (wy - B.y) ** 2 > reach) continue;
          ro[0] = wx; ro[1] = wy; ro[2] = -1.2;
          const d = c.raymarch(ro, rd, sdf, 2.4);
          if (d < 0) continue;
          const hz2 = -1.2 + d;
          c.normal(sdf, wx, wy, hz2, nrm);
          const lx = (wx - B.x) * cs - (wy - B.y) * sn, ang = Math.atan2(hz2, lx), rad = Math.sqrt(lx * lx + hz2 * hz2) / R;
          // Translucent: the rim (where the surface turns away) glows, the middle stays clear; radial canals and four gonads show through.
          const diffuse = Math.max(0, -0.4 * nrm[0] + 0.75 * nrm[1] - 0.5 * nrm[2]), fres = (1 - Math.abs(nrm[2])) ** 1.6;
          const canals = 0.78 + 0.22 * Math.cos(ang * 16) ** 6, clover = Math.abs(rad - 0.36) < 0.13 && Math.abs(Math.cos(2 * ang)) > 0.8 ? 0.2 : 0;
          lum[i] = c.clamp((0.06 + 0.22 * diffuse + 0.78 * fres + clover) * canals);
          depth[i] = c.clamp(0.04 + 0.32 * (1 - nrm[1]) * 0.5 + 0.2 * fres); layer[i] = 0; z[i] = hz2;
          r[i] = 225; g[i] = 240; b[i] = 255;
        }
      }

      // Tentacles and oral arms: capsule chains drawn in screen space, tested against the bell's depth.
      const pos = swimmer.pos, n = swimmer.n, half = v.s * 0.5;
      for (let ci = 0; ci < n; ci++) {
        const arm = ci >= n - ARMS;
        for (let j = 0; j < SEG - 1; j++) {
          const o = (ci * SEG + j) * 3, ax = pos[o], ay = pos[o + 1], bx = pos[o + 3], by = pos[o + 4], zz = (pos[o + 2] + pos[o + 5]) / 2, f = j / (SEG - 1);
          const rad = arm ? 0.05 * (1 - 0.45 * f) * (1 + 0.45 * Math.sin(j * 1.9 + t * 1.6 + ci)) : 0.016 * (1 - 0.5 * f);
          const glow = (arm ? 0.5 : 0.36) * (1 - 0.55 * f) * (0.8 + 0.2 * Math.sin(j * 0.7 - t * 2.4 + ci));
          const A = swimmer.toCell(ax, ay), Bc = swimmer.toCell(bx, by), pad = rad / v.s + 1;
          const x0 = Math.max(0, Math.floor(Math.min(A.x, Bc.x) - pad / aspect)), x1 = Math.min(cols - 1, Math.ceil(Math.max(A.x, Bc.x) + pad / aspect));
          const y0 = Math.max(0, Math.floor(Math.min(A.y, Bc.y) - pad)), y1 = Math.min(rows - 1, Math.ceil(Math.max(A.y, Bc.y) + pad));
          const ex = bx - ax, ey = by - ay, ee = ex * ex + ey * ey || 1e-9;
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            const i = y * cols + x;
            if (zz > z[i]) continue;
            const wx = (x + 0.5 - cols / 2) * aspect * v.s + v.vx - ax, wy = (rows / 2 - y - 0.5) * v.s + v.vy - ay;
            const h = c.clamp((wx * ex + wy * ey) / ee), dx = wx - ex * h, dy = wy - ey * h;
            const cover = c.clamp((rad + half * 0.55 - Math.sqrt(dx * dx + dy * dy)) / half), l = glow * cover;
            if (l > lum[i] || layer[i] === 1) {
              lum[i] = l; layer[i] = 0; depth[i] = arm ? 0.42 + 0.3 * f : 0.3 + 0.65 * f;
              r[i] = arm ? 255 : 200; g[i] = arm ? 190 : 225; b[i] = 255;
            }
          }
        }
      }
    };
  }, [swimmer]);

  const callouts = useMemo<Callout[]>(() => {
    const at = (c: FieldContext) => swimmer.bell(c.t, latest.current.pulseHz);
    return [
      { anchor: (c) => { const B = at(c); return swimmer.toCell(B.x - Math.sin(B.tilt) * B.H, B.y + Math.cos(B.tilt) * B.H); }, side: "left", label: (c) => `Pulse ${latest.current.pulseHz.toFixed(2)} Hz\nStroke ${Math.round(stroke(c.t, latest.current.pulseHz).k * 100)}%` },
      { anchor: (c) => { const B = at(c); return swimmer.toCell(B.x + B.R * Math.cos(B.tilt), B.y + B.R * Math.sin(B.tilt) + 0.12); }, side: "right", label: (c) => `Bell ø ${(at(c).R * 2 * CM).toFixed(1)} cm\nHeight ${(at(c).H * CM).toFixed(1)} cm` },
      { anchor: () => { const ps = swimmer.pos, o = (3 * SEG + SEG - 1) * 3; return ps.length > o ? swimmer.toCell(ps[o], ps[o + 1]) : null; }, side: "left", label: (c) => `Depth ${Math.round(latest.current.depth + 3 * Math.sin(c.t * 0.1))} m\nWater 4.1 °C` },
    ];
  }, [swimmer]);

  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, minHeight: p.className ? undefined : "min(78svh, 520px)", background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} annotate={p.labels ?? stage.annotate} callouts={callouts} caption={p.caption} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
    </div>
  );
}
