"use client";
// AsciiUI · Studio bike · https://asciiui.site/animations/studio-bike
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "studio-bike",
  name: "Studio bike",
  job: "Hero backgrounds",
  use: "An e-bike under a lime light arc on a wet studio floor",
  description: "A dark product shot in fine, colourful glyphs. A matte graphite e-bike with fat tyres, five-spoke wheels, disc brakes and a battery in its down tube stands on a wet floor, its wheels turning. A lime arc of light hangs behind it with a bright bead travelling along it, the bike's edges and lime accents catch it, the floor reflects everything in ripples, mist drifts low and mossy rocks and ferns frame the corners. The arc's light follows your pointer. The left side stays calm for your headline.",
  tags: ["product", "bike", "e-bike", "mobility", "studio", "dark", "neon", "lime", "colourful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2,
  fps: 60,
  layers: ["Scene"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type StudioBikeProps = PieceProps & {
  /** How fast the wheels turn, 0 to 2. */
  spin?: number;
  /** How bright the lime light is, 0 to 2. */
  glow?: number;
  /** The dark behind the glyphs. Pass transparent to draw on your own page instead. */
  shadeColor?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { spin: 1, glow: 1, shadeColor: "#0B0D0B" };

type Live = StudioBikeProps & typeof defaults;
type RGB = readonly number[];
const hex = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sst = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

const SW = 16 / 9, FOCUS = 1.0, FLOOR = 0.885;
const RAMP = { style: "classic", chars: " .:;+*o%#@" } as const;
const C = {
  lime: hex("#C8F02A"), limeHi: hex("#EFFFA0"), frame: hex("#80868C"), frameHi: hex("#D6DCE2"), frameLo: hex("#464A4E"),
  tyre: hex("#5E6266"), tyreHi: hex("#A4A8AC"), rim: hex("#70747A"), rotor: hex("#B8BEC4"), saddle: hex("#55585C"),
  floor: hex("#1E2422"), mist: hex("#4A5650"), rock: hex("#3A3E3C"), rockHi: hex("#7A8078"), moss: hex("#5E8A2A"), fern: hex("#4E8A2E"), bg: hex("#1A1E1C"),
};
/** Hubs, crank, head and seat: where the tubes meet. */
const RH = [0.6, 0.705] as const, FH = [1.33, 0.705] as const, BB = [0.9, 0.7] as const, HEAD = [1.2, 0.36] as const, SEAT = [0.78, 0.4] as const, WR = 0.215;
type Tube = readonly [number, number, number, number, number];
/** Tubes as capsules: from, to, radius. Front to back. */
const TUBES: Tube[] = [
  [SEAT[0] - 0.01, SEAT[1] - 0.06, SEAT[0], SEAT[1], 0.009],
  [HEAD[0] + 0.003, HEAD[1] - 0.02, FH[0], FH[1], 0.014],
  [HEAD[0] - 0.012, HEAD[1] - 0.09, HEAD[0] + 0.006, HEAD[1] + 0.05, 0.02],
  [SEAT[0], SEAT[1], BB[0], BB[1], 0.018],
  [SEAT[0] + 0.02, SEAT[1] + 0.01, RH[0], RH[1], 0.012],
  [BB[0], BB[1], RH[0], RH[1], 0.013],
  [HEAD[0] - 0.01, HEAD[1] + 0.005, SEAT[0] + 0.02, SEAT[1] + 0.02, 0.022],
];

const N = { nx: 0, ny: 0, u: 0, d: 0 };
function capsule(px: number, py: number, s: Tube) {
  const vx = s[2] - s[0], vy = s[3] - s[1], u = Math.min(1, Math.max(0, ((px - s[0]) * vx + (py - s[1]) * vy) / (vx * vx + vy * vy)));
  const qx = px - s[0] - vx * u, qy = py - s[1] - vy * u, d = Math.hypot(qx, qy);
  if (d >= s[4]) return false;
  N.nx = qx / s[4]; N.ny = qy / s[4]; N.u = u; N.d = d / s[4];
  return true;
}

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
  let key = "", veil = new Float32Array(0), cx = new Float32Array(0), cy = new Float32Array(0), turn = 0, aim = -Math.PI / 2;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, dt, lum, r, g, b, alpha, layer, depth, pointer, paper } = c;
    c.trueColour = true;
    const w = aspect * (cols / rows), k = Math.min(SW / w, 1.6), spin = c.clamp(o.spin, 0, 2), glow = c.clamp(o.glow, 0, 2);
    const kk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (kk !== key) { key = kk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); cx = new Float32Array(cols); cy = new Float32Array(rows); }
    const vw = w * k, mid = Math.min(Math.max(FOCUS, vw / 2), SW - vw / 2);
    for (let x = 0; x < cols; x++) cx[x] = mid + (((x + 0.5) / cols) * w - w / 2) * k;
    for (let y = 0; y < rows; y++) cy[y] = 1 - (1 - (y + 0.5) / rows) * k;
    const put = (i: number, v: number, col: RGB, d = 0.5) => {
      lum[i] = c.clamp(paper ? 1 - v : v);
      r[i] = col[0]; g[i] = col[1]; b[i] = col[2]; depth[i] = d; layer[i] = 0;
    };

    turn += dt * 2.2 * spin;
    // The light on the arc slides towards the pointer's direction from the bike.
    const px = mid + (((pointer.x + 0.5) / cols) * w - w / 2) * k, py = 1 - (1 - (pointer.y + 0.5) / rows) * k;
    const target = pointer.inside ? Math.atan2(py - 0.78, px - 0.965) : -Math.PI / 2 + 0.55 * Math.sin(t * 0.35);
    aim += (target - aim) * Math.min(1, dt * 3);
    const breath = glow * (0.85 + 0.15 * Math.sin(t * 1.4));

    /** The bike at a point, or null. Wheels, then frame, motor, saddle and bars. */
    const bike = (sx: number, sy: number): Hit | null => {
      // Saddle and bars on top.
      if (Math.abs(sy - (SEAT[1] - 0.07) + 0.012 * ((sx - SEAT[0] + 0.02) / 0.08) ** 2) < 0.012 && Math.abs(sx - SEAT[0] + 0.015) < 0.07) return [0.35 + 0.25 * sst(0.012, -0.012, sy - SEAT[1] + 0.07), C.saddle];
      if (Math.hypot(sx - (HEAD[0] - 0.035), (sy - (HEAD[1] - 0.12)) * 1.6) < 0.013 || (Math.abs(sy - (HEAD[1] - 0.115) - (sx - HEAD[0]) * 0.4) < 0.007 && sx > HEAD[0] - 0.06 && sx < HEAD[0] + 0.06)) return [0.5, C.frameHi];
      if (Math.abs(sx - HEAD[0] + 0.012) < 0.007 && sy > HEAD[1] - 0.12 && sy < HEAD[1] - 0.08) return [0.45, C.frame];
      // Motor round the crank, the crank arm and a pedal.
      const bb = Math.hypot(sx - BB[0], sy - BB[1]);
      if (bb < 0.048) return bb < 0.016 ? [0.7, C.frameHi] : [0.3 + 0.35 * sst(0.048, 0.02, bb) * (sy < BB[1] ? 1 : 0.4), bb > 0.04 ? C.frameHi : C.frame];
      const ca = turn * 0.45, ex = BB[0] + Math.cos(ca) * 0.075, ey = BB[1] + Math.sin(ca) * 0.075;
      if (capsule(sx, sy, [BB[0], BB[1], ex, ey, 0.008])) return [0.55, C.frameHi];
      if (Math.abs(sx - ex) < 0.03 && Math.abs(sy - ey) < 0.007) return [0.45, C.frame];
      // The battery: a fat down tube with a lime light strip and a lit top edge.
      const dvx = BB[0] - HEAD[0], dvy = BB[1] - HEAD[1], len = Math.hypot(dvx, dvy), ux = dvx / len, uy = dvy / len;
      const along = (sx - HEAD[0]) * ux + (sy - HEAD[1]) * uy, across = -(sx - HEAD[0]) * uy + (sy - HEAD[1]) * ux;
      if (along > 0.01 && along < len - 0.03 && Math.abs(across) < 0.04) {
        if (Math.abs(across + 0.03) < 0.004 && along > 0.06 && along < 0.16) return [0.95 * breath, C.lime];
        const edge = Math.abs(across) > 0.034;
        return [edge ? 0.7 : 0.36 + 0.3 * sst(0.04, -0.04, across) + 0.05 * Math.sin(along * 90), edge ? C.frameHi : across > 0.012 ? C.frameLo : C.frame];
      }
      for (const tb of TUBES) if (capsule(sx, sy, tb)) {
        const lit = Math.max(0, -N.ny) * 0.6 + Math.max(0, -N.nx) * 0.2, rim = N.d > 0.85 && N.ny < 0 ? 0.3 : 0;
        if (tb === TUBES[2] && N.u > 0.45 && N.u < 0.75 && N.nx > 0.2) return [0.9 * breath, C.lime];
        return [0.36 + 0.45 * lit + rim, mixc(C.frame, C.frameHi, lit + rim)];
      }
      // Wheels: knobbly tyres, five spokes that turn, the brake disc and the hub.
      for (const hb of [FH, RH]) {
        const dx = sx - hb[0], dy = sy - hb[1], d = Math.hypot(dx, dy);
        if (d > WR) continue;
        const a = Math.atan2(dy, dx);
        if (d > WR - 0.042) {
          const knob = d > WR - 0.008 && Math.sin(a * 64) > 0.2, top = Math.max(0, -Math.sin(a)) * 0.35 + Math.max(0, Math.cos(a - aim)) * 0.25;
          if (d > WR - 0.008 && !knob) return null;
          return [0.32 + 0.4 * top + (Math.abs(d - (WR - 0.032)) < 0.003 ? 0.3 : 0), Math.abs(d - (WR - 0.032)) < 0.003 ? C.tyreHi : C.tyre];
        }
        if (d > WR - 0.058) return [0.42 + 0.3 * Math.max(0, -Math.sin(a)), C.rim];
        if (d < 0.022) return [0.6, C.frameHi];
        if (d < 0.06 && d > 0.05 && hb === RH) return [0.55, C.rotor];
        if (d < 0.058 && hb === RH && Math.sin(a * 12) > 0.6) return [0.4, C.rotor];
        const sa = (((a - turn * (hb === FH ? 1 : 1)) % (2 * Math.PI / 5)) + 2 * Math.PI) % (2 * Math.PI / 5) - Math.PI / 5;
        const spokeW = 0.13 * (1 - d / WR) + 0.035;
        if (Math.abs(sa) < spokeW) return [0.38 + 0.3 * Math.max(0, -Math.sin(a)) + (Math.abs(sa) > spokeW * 0.75 ? 0.15 : 0), C.rim];
        return null;
      }
      return null;
    };

    for (let y = 0, i = 0; y < rows; y++) {
      const sy = cy[y];
      for (let x = 0; x < cols; x++, i++) {
        const sx = cx[x];
        if (sx > 0.35 && sx < 1.6 && sy > 0.2 && sy < FLOOR) {
          const h = bike(sx, sy);
          if (h) { put(i, h[0], h[1], 0.3); continue; }
        }
        // The lime arc behind the bike, with a bead of light travelling to where the pointer is.
        const ad = Math.hypot(sx - 0.965, sy - 0.78), aa = Math.atan2(sy - 0.78, sx - 0.965);
        const arcLine = Math.exp(-(((ad - 0.64) / 0.004) ** 2)) * sst(0.1, -0.35, Math.sin(aa) + 0.05) * (0.25 + 0.75 * sst(-0.9, -0.2, Math.sin(aa)));
        const bead = Math.exp(-(((aa - aim) / 0.25) ** 2)), halo = Math.exp(-(((ad - 0.64) / 0.025) ** 2)) * sst(0.1, -0.5, Math.sin(aa)) * 0.12;
        // Rocks at both lower corners, with moss on their tops.
        const rockL = 0.78 + 0.11 * (sx / 0.5) ** 2 + 0.03 * c.noise2(sx * 14, 1) + (sx < 0.45 ? 0 : 9);
        const rockR = 0.7 + 0.12 * ((1.78 - sx) / 0.35) ** 2 + 0.03 * c.noise2(sx * 14, 3) + (sx > 1.45 ? 0 : 9);
        if (sy > rockL || sy > rockR) {
          const top = Math.min(Math.abs(sy - rockL), Math.abs(sy - rockR)), crack = c.noise2(sx * 30, sy * 30);
          const moss = top < 0.03 && c.noise2(sx * 40, sy * 40) > -0.1;
          put(i, moss ? 0.45 : 0.16 + 0.18 * Math.max(0, crack) + (top < 0.01 ? 0.2 : 0), moss ? C.moss : mixc(C.rock, C.rockHi, Math.max(0, crack) + (top < 0.01 ? 0.4 : 0)), 0.2);
          continue;
        }
        if (sy > FLOOR) {
          // The wet floor: the bike and the arc mirrored and broken into ripples, lime pooled under the wheels.
          const ry = 2 * FLOOR - sy + 0.004 * Math.sin(sy * 200 + t * 2.5), rx = sx + 0.003 * Math.sin(sy * 90 - t * 1.6);
          const fade = sst(FLOOR + 0.14, FLOOR, sy);
          const mh = ry > 0.2 && rx > 0.35 && rx < 1.6 ? bike(rx, ry) : null;
          const pool = (Math.exp(-(((sx - FH[0]) / 0.1) ** 2) - (((sy - 0.92) / 0.02) ** 2)) + Math.exp(-(((sx - RH[0]) / 0.1) ** 2) - (((sy - 0.92) / 0.02) ** 2))) * breath;
          if (mh) { put(i, mh[0] * 0.45 * fade, mh[1], 0.7); continue; }
          if (pool > 0.15) { put(i, 0.25 + 0.4 * pool, C.lime, 0.7); continue; }
          put(i, 0.08 + 0.06 * Math.max(0, Math.sin(sx * 40 + sy * 300)) * fade + 0.04 * c.noise2(sx * 20, sy * 80), C.floor, 0.8);
          continue;
        }
        if (arcLine > 0.15) { put(i, Math.min(1, (0.35 + 0.65 * bead) * arcLine * breath + 0.1), mixc(C.lime, C.limeHi, bead), 0.9); continue; }
        // Mist rolling along the floor, and the soft studio dark.
        const mist = Math.max(0, c.noise2(sx * 3 + t * 0.05, sy * 6) * 0.6 + 0.4) * sst(0.6, 0.86, sy);
        put(i, 0.05 + 0.14 * mist + halo * breath * (0.4 + bead) + 0.05 * sst(0.9, 0, Math.hypot(sx - 0.965, sy - 0.5)), halo > 0.05 ? C.lime : mixc(C.bg, C.mist, mist), 0.95);
      }
    }

    // Ferns in the lower corners, out of focus in front.
    for (const [fx, fy, dir] of [[0.12, 1.05, 1], [1.66, 1.04, -1], [0.3, 1.08, 1]] as const) {
      for (let f = 0; f < 6; f++) {
        const a = -Math.PI / 2 + dir * (0.25 + f * 0.17) + 0.04 * Math.sin(t * 0.9 + f), L = 0.14 + 0.04 * c.hash(f, fx * 10);
        for (let s = 0; s < 1; s += 0.02) {
          const bx = fx + Math.cos(a) * L * s + dir * 0.03 * s * s, by = fy + Math.sin(a) * L * s;
          const half = 0.022 * Math.sin(Math.PI * s);
          for (let q = -half; q <= half; q += 0.004) {
            const gx = Math.round((((bx - Math.sin(a) * q - mid) / k + w / 2) / w) * cols - 0.5), gy = Math.round((1 - (1 - (by + Math.cos(a) * q * 0.4)) / k) * rows - 0.5);
            if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) put(gy * cols + gx, 0.3 + 0.2 * (1 - Math.abs(q) / (half + 1e-6)), C.fern, 0.1);
          }
        }
      }
    }

    if (o.safeArea) for (let i = 0, n = cols * rows; i < n; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.65 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function StudioBike(props: StudioBikeProps) {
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
      <AsciiStage {...stage} style={own ? RAMP : stage.style} fontSize={6} maxCols={320} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A graphite e-bike with fat tyres stands on a wet studio floor under a lime arc of light, framed by mossy rocks and ferns, drawn in coloured text characters"} />
    </div>
  );
}
