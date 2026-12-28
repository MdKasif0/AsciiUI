"use client";
// AsciiUI · Lily pond · https://asciiui.site/animations/lily-pond
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, curve, fbm, fontOf, glow, groundOf, lerp, noise, paintedField, RAMPS, random, rgb, smooth, type Brush, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "lily-pond",
  name: "Lily pond",
  job: "Hero backgrounds",
  use: "A dark green pond with koi, lotus and moving light",
  description: "Looking down into a deep pond, painted in coloured characters: a net of sunlight slides over the bottom, two koi swim under the lily pads, lotus flowers rock on the water, and rings spread from your pointer. The dark water carries white words well, however large.",
  tags: ["pond", "water", "koi", "lotus", "lily pad", "nature", "dark", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4,
  fps: 60,
  layers: ["Scene"],
} as const;

export type LilyPondProps = PieceProps & {
  /** How much the water moves, 0 (still) to 2. */
  ripple?: number;
  /** How strongly the sun glints, 0 to 2. */
  sun?: number;
  /** The colour of the first koi's patches. */
  koi?: string;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The deep water behind the characters. */
  waterColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { ripple: 1, sun: 1, koi: "#F2621C", wash: 0.72, waterColor: "#04190F" };

type Live = LilyPondProps & typeof defaults;

/** Pads: middle, radii, which way the notch points, how wide it is, and a seed. */
const PADS: readonly [number, number, number, number, number, number, number][] = [[1420, 306, 134, 108, 2.2, 0.42, 1], [1364, 452, 76, 56, -0.95, 0.5, 2], [1240, 664, 136, 108, -2.45, 0.4, 3], [800, 846, 146, 104, -1.35, 0.3, 4], [282, 232, 98, 72, 0.75, 0.42, 5], [596, -330, 130, 100, 0.6, 0.4, 6], [1080, -210, 108, 82, 2.6, 0.45, 7], [900, -470, 90, 70, -0.6, 0.4, 8]];
const WEED: readonly [number, number, number][] = [[412, 277, 1], [440, 284, 0.8], [982, 222, 1.2], [1004, 238, 1], [1024, 208, 0.9], [560, 199, 0.8], [541, 693, 1.2], [527, 741, 1.2], [574, 737, 1.2], [612, 734, 0.7], [462, 781, 0.8], [503, 785, 1.1], [407, 854, 0.8], [460, 861, 1.1], [436, 880, 1], [55, 703, 1.2], [1436, 668, 1.1], [1518, 146, 1], [1386, 182, 0.7], [1404, 176, 0.8], [1424, 172, 0.8], [1444, 176, 0.9], [1464, 184, 0.9], [1484, 194, 1], [1504, 206, 1], [1522, 222, 1.1], [1538, 240, 1], [1552, 260, 1], [1556, 190, 0.8], [700, -120, 1], [730, -96, 0.9], [980, -60, 1]];
const GLINTS: readonly [number, number, number][] = [[1226, 92, 1], [1010, 166, 0.7], [1154, 128, 0.5], [1190, 130, 0.45], [1238, 148, 0.45], [604, 178, 0.35], [770, 612, 0.4], [628, 122, 0.4], [760, 156, 0.4], [980, -30, 0.6]];
const GIRTH = curve([[0, 5], [0.18, 13], [0.45, 27], [0.7, 32], [0.86, 26], [0.96, 15], [1, 5]]);

function pad(s: Scene, b: Brush, [cx, cy, rx, ry, turn, gap, seed]: (typeof PADS)[number]) {
  const r = random(seed), squash = ry / rx, hx = cx + Math.cos(turn) * rx * 0.1, hy = cy + Math.sin(turn) * ry * 0.1;
  const shape = () => { b.beginPath(); b.moveTo(hx, hy); for (let i = 0; i <= 60; i++) { const a = turn + gap / 2 + (i / 60) * (6.283 - gap), q = 1 + 0.018 * Math.sin(a * 7 + seed) + 0.012 * Math.sin(a * 13); b.lineTo(cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q); } b.closePath(); };
  b.save(); b.translate(16, 24); shape(); b.fillStyle = "rgba(0,12,8,.55)"; b.fill(); b.translate(-5, -8); shape(); b.fill(); b.restore();
  shape(); b.save(); b.clip();
  s.shade(b, [cx - rx - 6, cy - ry - 6, cx + rx + 6, cy + ry + 6], (px, py, k) => {
    const dx = px - hx, dy = (py - hy) / squash, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy) / rx, vein = Math.abs(Math.sin(a * 6 + 0.5 * noise(d * 6, a * 2) + seed)), fork = Math.abs(Math.sin(a * 12 + 0.4 * noise(d * 5, a) + seed)), l = clamp(0.5 - 0.34 * (dx * 0.5 + dy * 0.86) / rx + 0.36 * (noise(px / 26, py / 20) - 0.5) + 0.2 * smooth(0.8, 1.02, d) - 0.2 * smooth(0.3, 0, d)), line = smooth(0.26, 0.03, vein) * (0.95 - 0.5 * d) * smooth(0, 0.12, d) + smooth(0.24, 0.02, fork) * smooth(0.5, 0.8, d) * 0.45;
    k[0] = lerp(10, 132, l) + 104 * line; k[1] = lerp(56, 178, l) + 70 * line; k[2] = lerp(18, 40, l) + 58 * line; k[3] = 1;
  });
  b.restore(); b.lineJoin = "round"; b.strokeStyle = blend(b, cx - rx, cy - ry, cx + rx, cy + ry, [[0, "rgba(228,250,150,.95)"], [0.5, "rgba(170,216,84,.6)"], [1, "rgba(20,60,24,.8)"]]); b.lineWidth = 4.4; shape(); b.stroke();
  // Beads of water: dark above, bright below, one white spark.
  for (let i = 0; i < Math.round(rx / 17); i++) { const a = turn + 0.6 + r() * 5, q = 0.3 + 0.52 * r(), x = cx + Math.cos(a) * rx * q, y = cy + Math.sin(a) * ry * q, k = 5 + 9 * r() * r(); b.fillStyle = blend(b, x, y - k, x, y + k, [[0, "#2F6B24"], [0.6, "#9FD07A"], [1, "#F4FFE0"]]); b.beginPath(); b.ellipse(x, y, k, k * 0.86, 0, 0, 6.3); b.fill(); b.strokeStyle = "rgba(12,48,20,.55)"; b.lineWidth = 2; b.stroke(); b.fillStyle = "#FFFFFF"; b.beginPath(); b.ellipse(x - k * 0.34, y - k * 0.36, k * 0.34, k * 0.28, 0, 0, 6.3); b.fill(); }
}
/** A lotus, open: three rings of pointed petals round a gold heart. */
function lotus(b: Brush, x: number, y: number, r: number, seed: number) {
  const petal = (a: number, l: number, w: number, y0: number, dark: string, light: string) => { b.save(); b.translate(x, y + y0); b.scale(1, 0.8); b.rotate(a); b.fillStyle = blend(b, 0, 0, l, 0, [[0, "#FFF3E4"], [0.45, light], [1, dark]]); b.beginPath(); b.moveTo(0, 0); b.bezierCurveTo(l * 0.24, -w, l * 0.72, -w * 0.94, l, 0); b.bezierCurveTo(l * 0.72, w * 0.94, l * 0.24, w, 0, 0); b.fill(); b.strokeStyle = "rgba(196,84,120,.5)"; b.lineWidth = Math.max(1.8, r * 0.035); b.stroke(); b.restore(); };
  b.fillStyle = "rgba(4,24,12,.5)"; b.beginPath(); b.ellipse(x + r * 0.16, y + r * 0.3, r * 1.02, r * 0.72, 0, 0, 6.3); b.fill();
  for (let i = 0; i < 9; i++) petal((i / 9) * 6.283 + seed, r * 1.06, r * 0.29, r * 0.06, "#E77FA0", "#FBC3D0"); for (let i = 0; i < 8; i++) petal((i / 8) * 6.283 + seed + 0.4, r * 0.86, r * 0.27, -r * 0.05, "#F08FAE", "#FFDCE2"); for (let i = 0; i < 7; i++) petal((i / 7) * 6.283 + seed + 0.1, r * 0.6, r * 0.23, -r * 0.13, "#F7A6BE", "#FFF0EE");
  const q = random(seed * 9 + 1); for (let i = 0; i < 46; i++) { const a = q() * 6.283, d = Math.sqrt(q()) * r * 0.3; b.fillStyle = ["#C77A08", "#F2A91C", "#FFD34A", "#FFF0A0"][Math.floor(q() * 4)]; b.beginPath(); b.ellipse(x + Math.cos(a) * d, y - r * 0.15 + Math.sin(a) * d * 0.72, r * 0.055, r * 0.055, 0, 0, 6.3); b.fill(); }
}

/** A koi from above: a spine that swims, scales, patches, and thin fins that trail. */
function koi(s: Scene, x: Brush, cx: number, cy: number, dir: number, size: number, t: number, kind: number, patch: readonly [number, number, number]) {
  const L = 248 * size, ca = Math.cos(dir), sa = Math.sin(dir), wave = (u: number) => (1 - u) ** 1.4 * 24 * size * Math.sin(5.2 * u + t * 3.2) + 3 * size * Math.sin(t * 1.6), at = (u: number, v: number) => { const a = (u - 0.5) * L, l = wave(u) + v * size; return [cx + a * ca - l * sa, cy + a * sa + l * ca] as const; };
  x.save(); x.lineCap = "round";
  const fin = (ink: string, a: number, ...p: (readonly [number, number])[]) => { x.globalAlpha = a; x.fillStyle = ink; x.beginPath(); p.forEach(([u, v], i) => { const [q, y] = at(u, v); if (i) x.lineTo(q, y); else x.moveTo(q, y); }); x.closePath(); x.fill(); };
  // Its shadow on the bottom of the pond.
  x.save(); x.translate(26 * size, 40 * size); fin("#000A06", 0.5, [0.02, -5], [0.4, -28], [0.8, -30], [1, 0], [0.8, 30], [0.4, 28], [0.02, 5], [-0.2, 22], [-0.2, -22]); x.restore();
  const flap = 5 * Math.sin(t * 2.4), tail = 10 * Math.sin(t * 3.2 - 0.9); x.lineJoin = "round";
  for (const k of [-1, 1]) { fin("#FFE3C4", 0.62, [0.74, k * 24], [0.7, k * (50 + flap)], [0.6, k * (66 + flap)], [0.52, k * (52 + flap)], [0.64, k * 24]); fin("#FFC69A", 0.5, [0.44, k * 20], [0.38, k * (38 - flap * 0.6)], [0.3, k * (40 - flap * 0.6)], [0.36, k * 16]); }
  fin("#FFD9B4", 0.72, [0.06, -5], [-0.1, -20 + tail], [-0.26, -34 + tail * 1.6], [-0.2, -8 + tail], [-0.26, 26 + tail * 1.6], [-0.1, 16 + tail], [0.06, 5]); fin("#FF9A54", 0.55, [0.08, -4], [-0.08, -10 + tail], [-0.2, -18 + tail * 1.4], [-0.12, 0 + tail], [-0.18, 14 + tail * 1.4], [0.08, 4]);
  x.restore();
  const R = L * 0.62;
  s.shade(x, [cx - R, cy - R, cx + R, cy + R], (px, py, k) => {
    const dx = px - cx, dy = py - cy, u = (dx * ca + dy * sa) / L + 0.5; if (u < 0 || u > 1) return;
    const w = GIRTH(u) * size, v = (-dx * sa + dy * ca - wave(u)) / w; if (v < -1 || v > 1) return;
    const n = noise(u * 5.4 + kind * 7, v * 1.1 + kind * 3), on = smooth(0.46, 0.54, n + 0.1 * smooth(0.6, 0.3, u) - 0.26 * smooth(0.84, 0.95, u)), round = Math.sqrt(1 - v * v), lit = 0.5 + 0.5 * round - 0.2 * v * (ca * 0.5 + 0.5), scale = 0.9 + 0.14 * Math.sin(u * 92 + (Math.sin(v * 20) > 0 ? 1.6 : 0)) * smooth(0.9, 0.78, u), ridge = Math.exp(-((v / 0.13) ** 2)) * smooth(0.25, 0.4, u) * smooth(0.82, 0.66, u);
    const q = lit * scale; k[0] = lerp(255, patch[0], on) * q - 60 * ridge; k[1] = lerp(240, patch[1], on) * q - 50 * ridge; k[2] = lerp(216, patch[2], on) * q - 30 * ridge; k[3] = smooth(1, 0.88, Math.abs(v));
    if (Math.abs(Math.abs(v) - 0.6) < 0.17 && Math.abs(u - 0.905) < 0.014) k[0] = k[1] = k[2] = 12;
  });
}

function paint(s: Scene, o: Live) {
  const { x, t, look, c } = s, calm = clamp(o.ripple, 0, 2), P = s.pointer, warm = rgb(o.koi);
  s.put(s.layer("water", (b) => s.shade(b, [-90, -700, 1690, 900], (px, py, k) => { const n = fbm(px / 420, py / 300, 4), d = Math.hypot((px - 900) / 900, (py - 380) / 620), l = clamp(1.05 - 0.62 * d) * (0.62 + 0.76 * (n - 0.2)); k[0] = 3 + 13 * l; k[1] = 24 + 62 * l; k[2] = 19 + 40 * l; k[3] = 1; })));
  // The net of light, twice, each sliding its own way.
  const net = (key: string, seed: number, size: number) => s.layer(key, (b) => s.shade(b, [-90, -700, 1690, 900], (px, py, k) => { const qx = px / size + seed, qy = py / (size * 0.74), wx = 1.5 * noise(qx * 0.8 + 9, qy * 0.8), wy = 1.5 * noise(qx * 0.8, qy * 0.8 + 17), a = 1 - Math.abs(2 * noise(qx + wx, qy + wy) - 1), b1 = 1 - Math.abs(2 * noise(qx * 1.3 + wy + 40, qy * 1.3 + wx) - 1), v = smooth(0.84, 1, a) ** 1.8 + 0.8 * smooth(0.86, 1, b1) ** 1.8 + 1.6 * smooth(0.84, 1, a) * smooth(0.86, 1, b1), l = clamp(1.15 - Math.hypot((px - 940) / 900, (py - 330) / 600)) * (0.3 + 0.9 * smooth(0.35, 0.75, noise(px / 190 + seed, py / 150))); k[0] = 120; k[1] = 226; k[2] = 164; k[3] = clamp(v * l * 0.62); }));
  x.save(); x.globalCompositeOperation = "screen";
  s.warp(net("net", 3, 116), (y) => calm * (13 * Math.sin(y / 74 + t * 0.62) + 7 * Math.sin(y / 31 - t * 0.9)) - look.x * 8, { from: (y) => y + 9 * calm * Math.sin(y / 96 + t * 0.5), alpha: 0.95 });
  s.warp(net("fine net", 31, 150), (y) => calm * (-15 * Math.sin(y / 88 - t * 0.5) + 6 * Math.sin(y / 26 + t * 1.1)) - look.x * 12, { from: (y) => y - 10 * calm * Math.sin(y / 80 - t * 0.44), alpha: 0.6 }); x.restore();

  // Rings: where the koi breaks the surface, where a drop falls, where you touch it.
  const ring = (cx: number, cy: number, r: number, a: number) => { if (a < 0.02 || r < 2) return; x.lineWidth = 3.4; x.strokeStyle = `rgba(176,246,206,${a})`; x.beginPath(); x.ellipse(cx, cy, r, r * 0.7, 0, 3.3, 6.1); x.stroke(); x.strokeStyle = `rgba(120,214,166,${a * 0.6})`; x.beginPath(); x.ellipse(cx, cy, r, r * 0.7, 0, 0, 3.3); x.stroke(); x.strokeStyle = `rgba(0,16,10,${a * 0.8})`; x.beginPath(); x.ellipse(cx, cy + 5, r, r * 0.7, 0, 0, 6.3); x.stroke(); };
  const a1 = -1.62 + (t - 4) * 0.085, k1x = 852 + 420 * Math.cos(a1) + look.x * 26, k1y = 414 + 112 * Math.sin(a1) + look.y * 18, d1 = Math.atan2(112 * Math.cos(a1), -420 * Math.sin(a1)), a2 = 2.3 - t * 0.07, k2x = 760 + 520 * Math.cos(a2), k2y = 560 + 230 * Math.sin(a2), d2 = Math.atan2(-230 * Math.cos(a2), 520 * Math.sin(a2));
  koi(s, x, k2x, k2y, d2, 0.74, t * 1.1 + 2, 2, [196, 46, 26]);
  for (let i = 0; i < 6; i++) { const f = (t * 0.34 + i / 6) % 1; ring(k1x + 60 * Math.cos(d1) - 40 * f, k1y + 60 * Math.sin(d1), 40 + 190 * f, 0.62 * (1 - f) * Math.min(1, f * 5) * Math.min(1, calm)); }
  koi(s, x, k1x, k1y, d1, 1, t, 1, warm);
  for (let i = 0; i < 4; i++) { const w = t / 4.6 + i / 4, n = Math.floor(w), f = w - n, cx = 120 + 1360 * c.hash(n, i, 3), cy = -60 + 900 * c.hash(n, i, 4); for (const q of [0, 0.12, 0.24]) if (f > q) ring(cx, cy, 130 * (f - q), 0.55 * (1 - f) ** 2 * Math.min(1, calm)); }
  if (P.inside) for (const q of [0, 0.33, 0.66]) { const f = (t * 0.7 + q) % 1; ring(P.x, P.y, 12 + 110 * f, 0.7 * (1 - f) * s.near(P.x, P.y, 1)); }

  // Everything that floats, rocking a little, and pushed a little by the pointer.
  const float = (i: number, x0: number, y0: number) => { const n = s.near(x0, y0, 220); return [calm * 5 * Math.sin(t * 0.42 + i * 2) + n * clamp((x0 - P.x) * 0.12, -16, 16) - look.x * 14, calm * 3.6 * Math.cos(t * 0.5 + i) + n * clamp((y0 - P.y) * 0.12, -12, 12) - look.y * 8] as const; };
  WEED.forEach(([wx, wy, k], i) => { const [dx, dy] = float(i + 20, wx, wy); x.fillStyle = "rgba(0,14,8,.5)"; x.beginPath(); x.ellipse(wx + dx + 5, wy + dy + 8, 12 * k, 8 * k, 0, 0, 6.3); x.fill(); for (let j = 0; j < 3; j++) { const a = i + j * 2.1 + 0.12 * Math.sin(t * 0.6 + i); x.fillStyle = ["#8FC22A", "#B6DC3C", "#DDF06A"][j]; x.beginPath(); x.ellipse(wx + dx + Math.cos(a) * 8 * k, wy + dy + Math.sin(a) * 6 * k, 7.4 * k, 5.6 * k, a, 0, 6.3); x.fill(); } });
  PADS.forEach((p, i) => { const [dx, dy] = float(i, p[0], p[1]), r = p[2] + 40; s.put(s.layer(`pad ${i}`, (b) => { pad(s, b, p); if (i === 4) lotus(b, 316, 192, 70, 1); if (i === 3) lotus(b, 846, 822, 62, 2.2); if (i === 5) lotus(b, 640, -368, 74, 3.1);
    if (i === 2) { b.fillStyle = "rgba(2,24,10,.5)"; b.beginPath(); b.ellipse(1326, 744, 34, 22, 0.3, 0, 6.3); b.fill(); for (const [a, w, dark, light] of [[-0.5, 21, "#D9708F", "#FBC0CE"], [0.42, 21, "#C75C80", "#F4A8BC"], [0, 23, "#EE94AE", "#FFE3E4"]] as const) { b.save(); b.translate(1318, 752); b.rotate(a * 0.5); b.fillStyle = blend(b, 0, 0, 0, -76, [[0, "#F9D0C4"], [0.5, light], [1, dark]]); b.beginPath(); b.moveTo(0, 4); b.bezierCurveTo(-w * 1.3, -18, -w * 0.9, -56, 0, -76); b.bezierCurveTo(w * 0.9, -56, w * 1.3, -18, 0, 4); b.fill(); b.restore(); } }
    if (i === 1) { b.strokeStyle = "#7A3510"; b.lineCap = "round"; b.lineWidth = 13; b.beginPath(); b.moveTo(1304, 474); b.quadraticCurveTo(1330, 456, 1366, 434); b.stroke(); b.strokeStyle = "#E58A3E"; b.lineWidth = 6; b.beginPath(); b.moveTo(1306, 471); b.quadraticCurveTo(1330, 453, 1364, 432); b.stroke(); } }, [p[0] - r, p[1] - r, p[0] + r, p[1] + r]), dx, dy); });

  // The sun, caught on the water.
  GLINTS.forEach(([gx, gy, k], i) => { const a = (0.35 + 0.65 * Math.max(0, Math.sin(t * (0.9 + 0.2 * i) + i * 2)) ** 3) * clamp(o.sun, 0, 2), r = 74 * k * (0.7 + 0.3 * a); glow(x, gx, gy, r * 1.3, "#D8FFE4", 0.5 * a); glow(x, gx, gy, r * 0.4, "#FFFFFF", a); x.strokeStyle = `rgba(255,255,246,${0.9 * clamp(a)})`; x.lineWidth = 3; for (const q of [0.2, 1.77]) { x.beginPath(); x.moveTo(gx - Math.cos(q) * r, gy - Math.sin(q) * r); x.lineTo(gx + Math.cos(q) * r, gy + Math.sin(q) * r); x.stroke(); } });
  // Shafts of light from the top right, then the dark at the edges.
  x.save(); x.globalCompositeOperation = "screen"; for (let i = 0; i < 4; i++) { const q = 1130 + i * 120 + 24 * Math.sin(t * 0.1 + i), a = 0.07 * clamp(o.sun, 0, 2) * (0.7 + 0.3 * Math.sin(t * 0.3 + i * 2)); x.fillStyle = blend(x, q, -120, q - 420, 760, [[0, `rgba(200,255,190,${a})`], [1, "rgba(200,255,190,0)"]]); x.beginPath(); x.moveTo(q, -740); x.lineTo(q + 60, -740); x.lineTo(q - 380, 900); x.lineTo(q - 560, 900); x.fill(); } x.restore();
  s.put(s.layer("edge", (b) => { b.fillStyle = blend(b, -90, 0, 560, 0, [[0, "rgba(0,14,9,.72)"], [1, "rgba(0,14,9,0)"]]); b.fillRect(-90, -700, 700, 1700); b.fillStyle = blend(b, 0, -110, 0, 130, [[0, "rgba(0,14,9,.6)"], [1, "rgba(0,14,9,0)"]]); b.fillRect(-90, -700, 1800, 840); b.fillStyle = blend(b, 0, 720, 0, 900, [[0, "rgba(0,14,9,0)"], [1, "rgba(0,14,9,.5)"]]); b.fillRect(-90, 720, 1800, 200); }));
  // Leaves close to the eye, out of focus, moving on the wind.
  const near = (key: string, seed: number, px: number, py: number, fn: (b: Brush, r: () => number) => void) => { x.save(); x.translate(px - look.x * 40, py - look.y * 20); x.rotate(0.035 * Math.sin(t * 0.55 + seed) + 0.012 * Math.sin(t * 1.7)); x.translate(-px, -py); s.put(s.layer(key, (b) => fn(b, random(seed)))); x.restore(); };
  const blur = (b: Brush, q: number, y: number, a: number, l: number, w: number, dark: string, light: string) => { for (const [k, al] of [[1.16, 0.4], [1, 0.75], [0.82, 1]] as const) { b.globalAlpha = al; b.save(); b.translate(q, y); b.rotate(a); b.fillStyle = blend(b, 0, -w, 0, w, [[0, light], [1, dark]]); b.beginPath(); b.moveTo(l * (1 - k) * 0.5, 0); b.bezierCurveTo(l * 0.25, -w * k, l * 0.7, -w * k, l * (0.5 + k / 2), 0); b.bezierCurveTo(l * 0.7, w * k, l * 0.25, w * k, l * (1 - k) * 0.5, 0); b.fill(); b.restore(); } b.globalAlpha = 1; };
  near("leaves left", 1, -40, -60, (b, r) => { for (let i = 0; i < 9; i++) blur(b, -50 + 190 * r(), -90 + 190 * r(), 0.3 + 0.9 * r(), 70 + 40 * r(), 20 + 8 * r(), "#0C3514", i % 2 ? "#4C8A24" : "#2F6A1E"); blur(b, 84, 100, 0.5, 82, 20, "#2E6A1C", "#A4CC44"); });
  near("leaves right", 2, 1660, 900, (b, r) => { for (let i = 0; i < 8; i++) blur(b, 1560 - 60 * r(), 700 + 230 * r(), 2.5 + 0.9 * r(), 130 + 70 * r(), 34 + 14 * r(), "#0E3A12", i % 2 ? "#5E9626" : "#3E7A1E"); blur(b, 1600, 636, 3.75, 150, 36, "#2A5E14", "#A6CC3A"); blur(b, 1610, 780, 3.3, 260, 40, "#33691A", "#B9D84A"); blur(b, 1590, 800, 3.9, 200, 34, "#214E12", "#86B430"); });
}

export default function LilyPond(props: LilyPondProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { focus: 0.54 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.waterColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.waterColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own ? 0 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A dark green pond seen from above with an orange and white koi, lily pads, pink lotus flowers and a net of moving sunlight, drawn in coloured text characters"} />
    </div>
  );
}
