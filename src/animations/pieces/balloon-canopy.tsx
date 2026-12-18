"use client";
// AsciiUI · Balloon canopy · https://asciiui.site/animations/balloon-canopy
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "balloon-canopy",
  name: "Balloon canopy",
  job: "Hero backgrounds",
  use: "A striped hot air balloon drifts over a misty forest",
  description: "An aerial scene in fine, colourful glyphs. Seen from above, a dense forest of round crowns catches low gold light on its sunny side while rivers of mist flow slowly between the trees. In the middle a hot air balloon in orange and cream stripes floats and sways, its burner flickering under the envelope. The mist parts round your pointer. The left side stays calm for your headline.",
  tags: ["balloon", "forest", "aerial", "mist", "travel", "adventure", "dark", "green", "orange", "colourful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type BalloonCanopyProps = PieceProps & {
  /** How thick the mist is, 0 to 2. */
  mist?: number;
  /** How much the balloon and the mist drift, 0 to 2. */
  drift?: number;
  /** The dark behind the glyphs. Pass transparent to draw on your own page instead. */
  shadeColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { mist: 1, drift: 1, shadeColor: "#0A140E" };

type Live = BalloonCanopyProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

const SW = 16 / 9, BX = 0.9, BY = 0.36, BR = 0.155, FOCUS = 1.0, CELL = 0.052;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  leafLo: hex("#14301C"), leaf: hex("#2E5A26"), leafHi: hex("#8AA030"), sunLeaf: hex("#D8C050"), gap: hex("#0A1410"),
  fog: hex("#7E8C88"), fogHi: hex("#C8D2CE"), orange: hex("#F0A020"), orangeLo: hex("#A85A10"), cream: hex("#F4EADA"), creamLo: hex("#A89A86"),
  rope: hex("#8A7A60"), basket: hex("#6A4A2A"), basketHi: hex("#B8885A"), flame: hex("#FFC850"),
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
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0), flow = 0, clearX = -9, clearY = -9;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, dt, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), mist = c.clamp(o.mist, 0, 2), drift = c.clamp(o.drift, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); }
    const vw = w * k, mid = Math.min(Math.max(FOCUS, vw / 2), SW - vw / 2);
    for (let x = 0; x < cols; x++) cx[x] = mid + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const put = (i: number, v: number, col: RGB, d = 0.5) => {
      lum[i] = c.clamp(paper ? 1 - v : v);
      r[i] = col[0]; g[i] = col[1]; b[i] = col[2]; depth[i] = d; layer[i] = 0;
    };

    flow += dt * drift;
    const px = mid + (((pointer.x + 0.5) / cols) * w - w / 2) * k, py = 1 - (1 - (pointer.y + 0.5) / rows) * k;
    clearX += ((pointer.inside ? px : -9) - clearX) * Math.min(1, dt * 3); clearY += ((pointer.inside ? py : -9) - clearY) * Math.min(1, dt * 3);
    const bx = BX + 0.01 * Math.sin(flow * 0.4), by = BY + 0.012 * Math.sin(flow * 0.6), sway = 0.04 * Math.sin(flow * 0.5), burn = 0.6 + 0.4 * Math.abs(Math.sin(t * 9) * Math.sin(t * 3.7));

    /** The balloon: a striped envelope, ropes, the basket and a burner flame. */
    const balloon = (sx: number, sy: number): [number, RGB] | null => {
      const qx = sx - bx - (sy - by) * sway * 0.3, qy = sy - by;
      // The envelope: round on top, tapering to the mouth.
      const half = qy < 0 ? BR * Math.sqrt(Math.max(0, 1 - (qy / (BR * 1.08)) ** 2)) : BR * Math.max(0, 1 - (qy / (BR * 1.45)) ** 1.6) * (1 - 0.1 * qy / BR) + (qy > BR * 1.25 ? 0.018 : 0);
      if (qy > -BR * 1.08 && qy < BR * 1.42 && Math.abs(qx) < half) {
        const u = qx / half, lon = Math.asin(Math.max(-1, Math.min(1, u))), stripe = Math.floor((lon / Math.PI + 0.5) * 12) % 2;
        const nz = Math.sqrt(Math.max(0, 1 - u * u)), lit = c.clamp(0.5 + 0.35 * nz + 0.22 * u - 0.2 * sst(-0.2, 1.3, qy / BR));
        if (Math.abs(((lon / Math.PI + 0.5) * 12) % 1) < 0.06) return [0.3 + 0.3 * lit, C.creamLo];
        if (qy < -BR * 0.98) return [0.4 + 0.5 * lit, C.orange];
        return [0.25 + 0.7 * lit, stripe ? mixc(C.orangeLo, C.orange, lit) : mixc(C.creamLo, C.cream, lit)];
      }
      // Ropes down to the basket, the basket's weave, the burner glow.
      const mouth = BR * 1.42, basketY = by + BR * 1.72;
      if (qy > mouth && sy < basketY - 0.012) {
        const f = (qy - mouth) / (basketY - 0.012 - by - mouth);
        for (const s0 of [-1, -0.35, 0.35, 1]) if (Math.abs(qx - s0 * (0.03 - 0.015 * f)) < 0.0028) return [0.45, C.rope];
        if (Math.hypot(qx, (qy - mouth - 0.01) * 1.5) < 0.012) return [0.9 * burn, C.flame];
      }
      if (Math.abs(qx) < 0.017 && Math.abs(sy - basketY) < 0.016) return [0.4 + 0.3 * (Math.sin(qx * 500) > 0 ? 1 : 0) * (sy < basketY ? 1 : 0.5), sy < basketY - 0.01 ? C.basketHi : C.basket];
      return null;
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        if (Math.abs(sx - BX) < 0.2 && sy > BY - 0.2 && sy < BY + 0.3) { const h = balloon(sx, sy); if (h) { put(i, h[0], h[1], 0.2); continue; } }
        // The forest from above: nearest tree crown on a jittered grid, lit from the upper right.
        const gx = Math.floor(sx / CELL), gy = Math.floor(sy / CELL);
        let best = 9, tx = 0, ty = 0, tr = 0;
        for (let a = -1; a <= 1; a++) for (let bb = -1; bb <= 1; bb++) {
          const ux = gx + a, uy = gy + bb, ccx = (ux + 0.2 + 0.6 * c.hash(ux, uy)) * CELL, ccy = (uy + 0.2 + 0.6 * c.hash(uy + 50, ux)) * CELL, rad = CELL * (0.55 + 0.35 * c.hash(ux + 9, uy + 3));
          const d = Math.hypot(sx - ccx, sy - ccy) / rad;
          if (d < best) { best = d; tx = ccx; ty = ccy; tr = rad; }
        }
        const lumpy = best + 0.22 * c.noise2(sx * 90, sy * 90) + 0.08 * c.noise2(sx * 300, sy * 300);
        let v = 0.04, col: RGB = C.gap;
        if (lumpy < 1) {
          const nx = (sx - tx) / tr, ny = (sy - ty) / tr, lit = c.clamp(0.4 + 0.55 * nx - 0.45 * ny);
          const leafy = 0.5 + 0.5 * c.noise2(sx * 260 + t * 0.4, sy * 260);
          v = 0.12 + 0.55 * lit * (0.6 + 0.4 * leafy) * (1 - 0.4 * lumpy);
          col = lit > 0.85 ? mixc(C.leafHi, C.sunLeaf, leafy) : lit > 0.45 ? mixc(C.leaf, C.leafHi, (lit - 0.45) * 2) : mixc(C.leafLo, C.leaf, lit * 2);
        }
        // Rivers of mist flowing between the crowns, thinned round the pointer.
        const along = sx * 0.55 - sy, river = Math.exp(-(((along + 0.05 + 0.08 * Math.sin(sx * 3 + 1)) / 0.13) ** 2)) + 0.8 * Math.exp(-(((along - 0.55 + 0.06 * Math.sin(sx * 4)) / 0.09) ** 2)) + 0.6 * Math.exp(-(((along + 0.62) / 0.1) ** 2));
        const wisp = c.noise2(sx * 5 - flow * 0.05, sy * 9 + flow * 0.02) * 0.5 + c.noise2(sx * 13 - flow * 0.09, sy * 20) * 0.3 + 0.35;
        const clear = 1 - Math.exp(-((sx - clearX) ** 2 + (sy - clearY) ** 2) / 0.012);
        const fog = c.clamp(mist * river * wisp * clear * 0.9 - 0.1);
        if (fog > 0.12) { put(i, c.clamp(v * (1 - fog) + 0.12 + 0.45 * fog), mixc(C.fog, C.fogHi, fog), 0.6); continue; }
        put(i, v, col, 0.9);
      }
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.65 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function BalloonCanopy(props: BalloonCanopyProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.shadeColor }}>
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A hot air balloon in orange and cream stripes drifts over a dense forest seen from above, with rivers of mist between the trees, drawn in coloured text characters"} />
    </div>
  );
}
