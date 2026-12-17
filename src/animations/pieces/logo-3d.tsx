"use client";
// AsciiUI · 3D logo · https://asciiui.site/animations/logo-3d
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "logo-3d",
  name: "3D logo",
  job: "Brand and content",
  use: "Your logo as a lit, turning solid",
  description: "Your logo (an SVG or PNG with transparency) or your brand name, extruded into a lit, bevelled solid and drawn in glyphs. It sways slowly and turns toward the cursor, with weight.",
  tags: ["logo", "brand", "3d", "hero", "interactive"],
  aspect: "16 / 9",
  defaultPreset: "signal",
  posterT: 1.2,
  layers: ["Front face", "Sides", "Reflection"],
} as const;

export type Logo3DProps = PieceProps & {
  /** Brand name to extrude, when there is no src. */
  text?: string;
  /** Your logo: an SVG or PNG on your own site (or one that allows CORS); its transparent parts are cut away. */
  src?: string;
  /** For screen readers: the logo's name. */
  ariaLabel?: string;
  font?: string;
  weight?: number;
  /** Extrusion depth, as a share of the logo's height. */
  depth?: number;
  /** sway: rocks gently. turn: spins all the way round. still: only the cursor moves it. */
  motion?: "sway" | "turn" | "still";
  /** How far the cursor tilts it, 0 to 1. */
  tilt?: number;
  /** A faint mirror image on the floor below. */
  reflection?: boolean;
  /** The face colour (the sides are a darker shade of it). */
  ink?: string;
};

export const defaults = { text: "Kiln", font: "ui-sans-serif, system-ui, sans-serif", weight: 800, depth: 0.32, motion: "sway", tilt: 0.6, reflection: true, ink: "#F2EEE6" } as const;

type Live = { depth: number; motion: string; tilt: number; reflection: boolean };
type Mask = { w: number; h: number; a: Float32Array; soft: Float32Array; ratio: number };
type Touch = { x: number; y: number; inside: boolean };

/** The logo as coverage (a) and a blurred copy (soft) whose slope gives the sides' and bevel's normals. */
function toMask(draw: (g: CanvasRenderingContext2D, w: number, h: number) => number, h = 160): Mask | null {
  const probe = document.createElement("canvas").getContext("2d");
  if (!probe) return null;
  const ratio = Math.max(0.3, Math.min(8, draw(probe, 0, h))), w = Math.round(h * ratio), pad = 8;
  const cv = Object.assign(document.createElement("canvas"), { width: w + 2 * pad, height: h + 2 * pad }), g = cv.getContext("2d", { willReadFrequently: true });
  if (!g) return null;
  g.translate(pad, pad); draw(g, w, h);
  const W = w + 2 * pad, H = h + 2 * pad, px = g.getImageData(0, 0, W, H).data, a = new Float32Array(W * H);
  for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3] / 255;
  // Two box blurs of radius 3 make a soft ramp across each edge.
  let soft = a.slice();
  for (let pass = 0; pass < 2; pass++) {
    const tmp = new Float32Array(W * H), out = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -3; k <= 3; k++) s += soft[y * W + Math.min(W - 1, Math.max(0, x + k))]; tmp[y * W + x] = s / 7; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -3; k <= 3; k++) s += tmp[Math.min(H - 1, Math.max(0, y + k)) * W + x]; out[y * W + x] = s / 7; }
    soft = out;
  }
  return { w: W, h: H, a, soft, ratio: W / H };
}

function createLogo() {
  let yaw = 0, pitch = 0, vy = 0, vp = 0, last = -1;
  const n = [0, 0, 0];
  return (c: FieldContext, o: Live, m: Mask | null, touch: Touch, base: number[]) => {
    const { cols, rows, aspect, t, lum, r, g, b, depth, layer, alpha } = c;
    if (!m) { c.pending = true; lum.fill(0); return; }
    const dt = last < 0 || t < last ? 1 / 60 : Math.min(0.05, t - last);
    last = t;
    // Target pose from the motion and the cursor, reached through a damped spring so it moves with weight.
    const px = touch.inside ? (touch.x - 0.5) * 2 : 0, py = touch.inside ? (touch.y - 0.5) * 2 : 0;
    const ty = (o.motion === "sway" ? 0.5 * Math.sin(t * 0.45) : o.motion === "turn" ? t * 0.5 : 0) + px * 0.75 * o.tilt;
    const tp = (o.motion === "still" ? 0 : 0.12 * Math.sin(t * 0.31)) - py * 0.45 * o.tilt - 0.08;
    for (let s = 0; s < 2; s++) { const h = dt / 2; vy += ((ty - yaw) * 30 - vy * 9) * h; vp += ((tp - pitch) * 30 - vp * 9) * h; yaw += vy * h; pitch += vp * h; }

    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    // The logo's box in object space: height 1, width ratio, depth D. The view fits its widest turn.
    const hw = m.ratio / 2, D = o.depth, view = Math.max(1.2, (m.ratio * 1.05) / ((cols * aspect) / rows)) * (o.reflection ? 1.22 : 1.1);
    const floor = 0.37, steps = 26; // the base as seen: rays spread 6% per unit, so the logo looks about 1.24 × smaller
    const sample = (f: Float32Array, x: number, y: number) => {
      const fx = (x / m.ratio + 0.5) * (m.w - 1), fy = (0.5 - y) * (m.h - 1);
      if (fx < 0 || fy < 0 || fx >= m.w - 1 || fy >= m.h - 1) return 0;
      const ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy, i = iy * m.w + ix;
      return (f[i] * (1 - ax) + f[i + 1] * ax) * (1 - ay) + (f[i + m.w] * (1 - ax) + f[i + m.w + 1] * ax) * ay;
    };
    // Cast one ray; returns the lit brightness (0 = miss) and leaves the normal's facing in n.
    const cast = (sx: number, syy: number) => {
      // Camera ray (slight perspective) turned into object space: undo pitch (x axis), then yaw (y axis).
      let ox = sx, oy = syy, oz = -4, dx = sx * 0.06, dy = syy * 0.06, dz = 1;
      const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      [oy, oz] = [oy * cp + oz * sp, -oy * sp + oz * cp]; [dy, dz] = [dy * cp + dz * sp, -dy * sp + dz * cp];
      [ox, oz] = [ox * cy - oz * sy, ox * sy + oz * cy]; [dx, dz] = [dx * cy - dz * sy, dx * sy + dz * cy];
      // Clip to the box.
      let t0 = -1e9, t1 = 1e9;
      for (const [o0, d0, lo, hi] of [[ox, dx, -hw, hw], [oy, dy, -0.5, 0.5], [oz, dz, -D / 2, D / 2]]) {
        if (Math.abs(d0) < 1e-6) { if (o0 < lo || o0 > hi) return 0; continue; }
        const a = (lo - o0) / d0, bb = (hi - o0) / d0; t0 = Math.max(t0, Math.min(a, bb)); t1 = Math.min(t1, Math.max(a, bb));
      }
      if (t0 >= t1) return 0;
      const st = (t1 - t0) / steps;
      for (let k = 0; k <= steps; k++) {
        let tt = t0 + k * st;
        if (sample(m.a, ox + dx * tt, oy + dy * tt) < 0.5) continue;
        if (k === 0) {
          // A cap: flat, tilted toward the edge by the blurred mask's slope, which reads as a bevel.
          const x = ox + dx * tt, y = oy + dy * tt, e = 0.01, gx = sample(m.soft, x + e, y) - sample(m.soft, x - e, y), gy = sample(m.soft, x, y + e) - sample(m.soft, x, y - e);
          const zf = Math.abs(oz + dz * tt + D / 2) < Math.abs(oz + dz * tt - D / 2) ? -1 : 1;
          n[0] = -gx * 1.4; n[1] = -gy * 1.4; n[2] = zf;
        } else {
          // A side: step back to the edge, then face out of the shape.
          let lo = tt - st, hi = tt;
          for (let j = 0; j < 4; j++) { const mid = (lo + hi) / 2; if (sample(m.a, ox + dx * mid, oy + dy * mid) >= 0.5) hi = mid; else lo = mid; }
          tt = hi;
          const x = ox + dx * tt, y = oy + dy * tt, e = 0.012;
          n[0] = -(sample(m.soft, x + e, y) - sample(m.soft, x - e, y)); n[1] = -(sample(m.soft, x, y + e) - sample(m.soft, x, y - e)); n[2] = 0;
        }
        // Normal back to view space: yaw, then pitch.
        let [nx, ny, nz] = n;
        const ln = Math.hypot(nx, ny, nz) || 1; nx /= ln; ny /= ln; nz /= ln;
        [nx, nz] = [nx * cy + nz * sy, -nx * sy + nz * cy]; [ny, nz] = [ny * cp - nz * sp, ny * sp + nz * cp];
        // Key light from the upper left and front, a cool rim from behind right, a tight highlight.
        const key = Math.max(0, -0.45 * nx + 0.6 * ny - 0.66 * nz), rim = Math.max(0, 0.7 * nx + 0.2 * ny + 0.68 * nz) ** 2, hv = Math.max(0, -0.24 * nx + 0.32 * ny - 0.92 * nz) ** 40;
        n[0] = k === 0 ? 1 : 0;
        // The face stays the brightest part whatever the angle, so the logo always reads; the sides carry the shading.
        return k === 0 ? Math.min(1, 0.5 + 0.4 * key + 0.25 * rim + 0.6 * hv) : Math.min(0.8, 0.05 + 0.6 * key ** 1.3 + 0.35 * rim + 0.5 * hv);
      }
      return 0;
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const v = (0.5 - (y + 0.5) / rows) * view + (o.reflection ? 0.1 * view : 0);
      for (let x = 0; x < cols; x++, i++) {
        const u = (((x + 0.5) / cols - 0.5) * view * cols * aspect) / rows;
        let l = cast(u, v), cap = n[0], mirror = false;
        // The reflection: the same ray mirrored about the floor, faded with distance below it.
        if (!l && o.reflection && v < -floor) { l = cast(u, -2 * floor - v) * 0.7 * Math.max(0, 1 - (-floor - v) / 0.4) ** 1.2; cap = n[0]; mirror = true; }
        lum[i] = l; alpha[i] = 1; layer[i] = mirror ? 2 : cap ? 0 : 1; depth[i] = l ? 1 - l : -1;
        // Caps take the ink; sides a darker, slightly cooler shade.
        const f = cap ? 1 : 0.62;
        r[i] = base[0] * f; g[i] = base[1] * f; b[i] = Math.min(255, base[2] * f * (cap ? 1 : 1.08));
      }
    }
  };
}

export default function Logo3D(props: Logo3DProps) {
  const p = { ...defaults, ...props };
  const latest = useRef<Live>(p), touch = useRef<Touch>({ x: 0.5, y: 0.5, inside: false }), mask = useRef<Mask | null>(null);
  const [, setReady] = useState(0);
  useEffect(() => { latest.current = p; });

  // Cut the mask from the text (once its font has loaded) or from the image.
  const { text, src, font, weight } = p;
  useEffect(() => {
    let gone = false;
    const done = (m: Mask | null) => { if (!gone) { mask.current = m; setReady((k) => k + 1); } };
    if (src) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => done(toMask((g, w, h) => { if (w) g.drawImage(img, 0, 0, w, h); return img.naturalWidth / Math.max(1, img.naturalHeight); }));
      img.src = src;
    } else {
      const css = `${weight} 140px ${font}`;
      document.fonts.load(css, text).catch(() => undefined).then(() => done(toMask((g, w, h) => {
        g.font = css;
        const box = g.measureText(text), tw = box.width, th = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent || 100;
        if (w) { g.scale(w / tw, h / th); g.fillStyle = "#fff"; g.fillText(text, 0, box.actualBoundingBoxAscent); }
        return tw / th;
      })));
    }
    return () => { gone = true; };
  }, [text, src, font, weight]);

  const base = useMemo(() => { const m = /^#?([0-9a-f]{6})$/i.exec(p.color ?? p.ink)?.[1] ?? "F2EEE6"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); }, [p.color, p.ink]);
  const live = useRef(base);
  useEffect(() => { live.current = base; }, [base]);
  const field = useMemo(() => {
    const draw = createLogo();
    return (c: FieldContext) => draw(c, latest.current, mask.current, touch.current, live.current);
  }, []);

  const move = (e: React.PointerEvent<HTMLDivElement>, inside: boolean) => {
    if (p.interactive === false) return;
    const b = e.currentTarget.getBoundingClientRect();
    touch.current = { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height, inside };
  };
  const stage = pieceStage({ ...p, color: undefined }, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}
      onPointerMove={(e) => move(e, true)} onPointerLeave={(e) => move(e, false)}>
      <AsciiStage {...stage} interactive={false} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? p.text} />
    </div>
  );
}
