"use client";
// AsciiUI · Glass tiles · https://asciiui.site/animations/glass-tiles
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, fontOf, glow, groundOf, lerp, noise, paintedField, RAMPS, rgb, rgba, shades, smooth, under, type RGB, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "glass-tiles",
  name: "Glass tiles",
  job: "Hero backgrounds",
  use: "A floor of glowing glass tiles, from green to blue to orange",
  description: "Rounded glass tiles float in a grid that fades into the page, painted in coloured characters. They ride a slow swell, light runs along their edges, and the ones under your pointer rise and glow. On white they look like sweets; on a dark page they glow. The top stays clear for your headline.",
  tags: ["glass", "tiles", "gradient", "isometric", "colour", "design", "saas", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3,
  fps: 60,
  layers: ["Scene"],
} as const;

export type GlassTilesProps = PieceProps & {
  /** How high the tiles ride the swell, 0 (flat) to 2. */
  lift?: number;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The page behind the characters. A dark one makes the glass glow. */
  paperColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { lift: 1, wash: 0.6, paperColor: "#FDF7F2" };

type Live = GlassTilesProps & typeof defaults;

/** The colour of the glass from left to right, and the deeper light in the gaps below it. */
const HUES = shades(["#8ED62E", "#58CC4A", "#1FC79A", "#16C2D6", "#1EA2FA", "#5C93FA", "#A79CF2", "#F6B9A8", "#FA8870", "#FF8A3A", "#FF7426", "#FF5E30"], 256), DEEP = shades(["#4E9E16", "#2A9A2E", "#07907C", "#0A86C6", "#0A56E4", "#2347D8", "#5A48C0", "#C4506A", "#EE4A34", "#F2571A", "#F2460E", "#E63A1C"], 256);
// A square with round corners, standing on one of them, in steps of the grid.
const EDGE = Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * 6.28318, c = Math.cos(a), s = Math.sin(a), n = 5, k = 0.5 / (Math.abs(c) ** n + Math.abs(s) ** n) ** (1 / n), u = c * k, v = s * k; return [(u - v) * 1.01, (u + v) * 0.8] as const; });

function paint(s: Scene, o: Live) {
  const { x, t, look, c } = s, rise = clamp(o.lift, 0, 2), P = s.pointer, paper = o.paperColor, dark = rgb(paper).reduce((a, b) => a + b) < 300;
  // Where a point of the grid lands: m steps across, k steps away, up by h.
  const at = (m: number, k: number, h: number) => { const z = 1 + 0.0915 * k; return [876 + (157 * m) / z - look.x * 26 / z, -298 + 1125 / z - h / z] as const; }, tone = (px: number, set: RGB[]) => set[Math.round(clamp((px + 40) / 1690) * 255)], css = (v: RGB, a: number) => `rgba(${v[0] | 0},${v[1] | 0},${v[2] | 0},${a.toFixed(3)})`, mix = (v: RGB, w: number): RGB => [lerp(v[0], 255, w), lerp(v[1], 255, w), lerp(v[2], 255, w)];
  s.put(s.layer(`air ${paper}`, (b) => { b.fillStyle = paper; b.fillRect(-90, -900, 1800, 1900); const a = dark ? 0.34 : 1; glow(b, 260, 400, 420, "#CDEEF6", 0.8 * a, 0.7); glow(b, 1440, 260, 460, "#FFD9BE", 0.6 * a, 0.8); glow(b, 90, 160, 280, "#FBD3BE", 0.62 * a, 0.9); glow(b, 800, 520, 420, "#F6E4F2", 0.5 * a, 0.4); }));

  // Two veils of silk, one in each upper corner.
  const veil = (pts: (q: number) => number, x0: number, x1: number, ink: string, a: number, lit: string) => { const g = x.createRadialGradient(x0, 150, 20, x0, 150, Math.abs(x1 - x0) * 0.86); g.addColorStop(0, rgba(ink, a)); g.addColorStop(0.5, rgba(ink, a * 0.62)); g.addColorStop(1, rgba(ink, 0)); x.fillStyle = g; const lo = Math.min(x0, x1), hi = Math.max(x0, x1); under(x, pts, lo, hi, 640, 14); x.save(); x.clip(); x.fillRect(lo, -200, hi - lo, 900); x.restore(); x.strokeStyle = blend(x, x0, 0, x1, 0, [[0, lit], [0.75, lit], [1, "rgba(255,255,255,0)"]]); x.lineWidth = 5; x.beginPath(); for (let q = lo; q <= hi; q += 14) x.lineTo(q, pts(q)); x.stroke(); };
  const w = (q: number, k: number) => 10 * Math.sin(q / 150 + t * 0.24 + k), edge = dark ? "rgba(255,226,206,.5)" : "rgba(255,255,255,.98)";
  veil((q) => 134 - 60 * smooth(-60, 260, q) - 84 * smooth(180, 430, q) + w(q, 0), -80, 430, "#F6C3A8", dark ? 0.2 : 0.5, edge); veil((q) => 268 - 118 * smooth(-60, 150, q) - 150 * smooth(90, 330, q) + w(q, 1.4), -80, 380, "#F4C9B6", dark ? 0.16 : 0.42, edge);
  veil((q) => 262 + 214 * smooth(1560, 1190, q) + w(q, 2), 1690, 1190, "#F9CDAE", dark ? 0.2 : 0.5, edge); veil((q) => 150 + 260 * smooth(1640, 1300, q) ** 0.8 + w(q, 3.1), 1690, 1260, "#F7D2BC", dark ? 0.14 : 0.36, edge);

  // The light that pools under the glass, strongest close to us.
  s.shade(x, [-60, 492, 1660, 900], (px, py, k) => { const v = tone(px + 24 * Math.sin(py / 60 + t * 0.2), DEEP), a = smooth(510, 800, py), l = 0.82 + 0.34 * noise(px / 120 + t * 0.06, py / 70); k[0] = v[0] * l; k[1] = v[1] * l; k[2] = v[2] * l; k[3] = a * a; });

  for (let k = 5; k >= -2; k--) for (let m = -9; m <= 7; m++) {
    if ((m + k) & 1) continue;
    const [cx, cy] = at(m, k, 0); if (cx < -190 || cx > 1790) continue;
    // Each tile floats on a slow swell; the ones by the pointer rise and light up.
    const far = clamp((k + 0.4) / 5.6), near = s.near(cx, cy, 210), h = rise * (13 * Math.sin(t * 0.7 + m * 0.62 - k * 0.8) + 7 * Math.sin(t * 0.43 + m * 1.3)) + 46 * near, thick = 46, a = (1 - far) ** 1.25 * smooth(1.02, 0.7, far);
    if (a < 0.03) continue;
    const hue = tone(cx, HUES), deep = tone(cx, DEEP), top = EDGE.map(([u, v]) => at(m + u, k + v, h)), path = (d: number) => { x.beginPath(); for (const [q, y] of top) x.lineTo(q, y + d); x.closePath(); }, z = 1 + 0.0915 * k, [lx, ly] = at(m - 0.83, k, h), [rx, ry] = at(m + 0.83, k, h), [fx, fy] = at(m, k - 0.68, h), [bx, by] = at(m, k + 0.68, h);
    // Its own soft shade, then the clear side wall, then the face.
    path(thick / z + 13); x.fillStyle = css(deep, 0.36 * a); x.fill();
    for (let j = 5; j >= 1; j--) { path((thick / z) * (j / 5)); x.fillStyle = css(mix(deep, 0.1 + 0.32 * (1 - j / 5)), a * (j === 5 ? 0.95 : 0.5)); x.fill(); }
    path(thick / z); x.strokeStyle = css(mix(hue, 0.7), 0.85 * a); x.lineWidth = 3; x.stroke();
    path(0); x.fillStyle = css(mix(hue, dark ? 0.02 : 0.08), Math.min(1, a * 1.1)); x.fill();
    x.fillStyle = blend(x, bx, by, fx, fy, [[0, `rgba(255,255,255,${(dark ? 0.34 : 0.66) * a})`], [0.55, `rgba(255,255,255,${(dark ? 0.1 : 0.26) * a})`], [1, "rgba(255,255,255,0)"]]); x.fill();
    x.fillStyle = blend(x, lx, ly, rx, ry, [[0, `rgba(255,255,255,${0.3 * a})`], [0.4, "rgba(255,255,255,0)"], [1, css(deep, 0.34 * a)]]); x.fill();
    if (near > 0.02) { x.save(); path(0); x.clip(); glow(x, P.x, P.y, 210, "#FFFFFF", 0.75 * near, 0.6); x.restore(); }
    // The edge catches the light, most of all at the corner nearest us.
    x.lineJoin = "round"; x.strokeStyle = blend(x, bx, by, fx, fy, [[0, `rgba(255,255,255,${0.35 * a})`], [0.5, `rgba(255,255,255,${0.75 * a})`], [1, `rgba(255,255,255,${a})`]]); x.lineWidth = 5; path(0); x.stroke();
    const spark = 0.55 + 0.45 * Math.sin(t * 0.8 + m * 1.7 + k * 2.3); glow(x, fx, fy - 3, 74 / z, "#FFFFFF", 0.85 * a * spark, 0.36); glow(x, fx, fy - 2, 22 / z, "#FFFFFF", a * spark);
    // A bead of light runs along some of the edges.
    if (c.hash(m + 20, k + 9) > 0.55) { const f = (t * 0.16 + c.hash(m + 9, k + 20)) % 1, i = f * 44, [q0, y0] = top[Math.floor(i) % 44], [q1, y1] = top[(Math.floor(i) + 1) % 44], u = i - Math.floor(i); glow(x, lerp(q0, q1, u), lerp(y0, y1, u), 26 / z, "#FFFFFF", a); }
  }
}

export default function GlassTiles(props: GlassTilesProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { focus: 0.42, ink: 0.8 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.paperColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.paperColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own ? 0 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Rows of rounded glass tiles glowing green, blue, lilac and orange, fading into the distance, drawn in coloured text characters"} />
    </div>
  );
}
