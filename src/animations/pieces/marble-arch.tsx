"use client";
// AsciiUI · Marble arch · https://asciiui.site/animations/marble-arch
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, fontOf, glow, groundOf, noise, paintedField, RAMPS, rgba, shades, smooth, type Clay, type RGB, type SafeArea, type Scene, type Spot } from "../runtime/painted-field";

export const meta = {
  slug: "marble-arch",
  name: "Marble arch",
  job: "Hero backgrounds",
  use: "A carved marble arch with two statues, lit by your pointer",
  description: "Classical marble carved in characters: a coffered arch, Corinthian columns, laurel wreaths and two draped statues. The sun crosses it slowly, dust turns in the light, and a warm lamp follows your pointer over the relief. The arch itself is empty, for your headline.",
  tags: ["marble", "architecture", "classical", "statue", "arch", "finance", "light", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5,
  fps: 60,
  layers: ["Scene"],
} as const;

export type MarbleArchProps = PieceProps & {
  /** How strong the sunlight is, 0 to 2. */
  sun?: number;
  /** How strong the light that follows the pointer is, 0 (off) to 2. */
  lamp?: number;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The stone behind the characters. */
  stoneColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { sun: 1, lamp: 1, wash: 0.5, stoneColor: "#F6ECE0" };

type Live = MarbleArchProps & typeof defaults;

const STONE = shades(["#6A4A33", "#9C7B60", "#CBB097", "#E8D8C7", "#F7EDE2", "#FFFCF7"], 128);
const STATUE = shades(["#4E3320", "#7D5B40", "#B08F72", "#DAC3AC", "#F4E8DB", "#FFFDF9"], 128);
const VAULT = shades(["#5E3D22", "#94694A", "#C39A74", "#E6C9A6", "#FBEBD3", "#FFF9EE"], 128);
const AX = 805, AY = 356; // the middle of the arch
type P3 = [number, number, number];

/** An acanthus leaf: a curled tongue with a rib. */
const acanthus = (c: Clay, x: number, y: number, h: number, w: number, lean = 0) => { c.rope([[x, y, w * 0.5], [x + lean * 0.5, y - h * 0.6, w * 0.62], [x + lean, y - h, w * 0.3]], 0.55); c.dome(x + lean * 1.2, y - h, w * 0.5, w * 0.32, 5); };
const leafAt = (c: Clay, x: number, y: number, a: number, l: number, w: number, lift: number) => { c.dome(x + (Math.cos(a) * l) / 2, y + (Math.sin(a) * l) / 2, l / 2, w / 2, lift, a); };

function column(c: Clay, x: number) {
  const r = 27;
  c.each([x - r, 414, x + r, 860], (px, py) => { const u = (px - x) / (r - 2 * smooth(860, 420, py)), d = 1 - u * u; return d > 0 ? 34 * Math.sqrt(d) + 1.7 * Math.cos(Math.asin(u) * 14) : undefined; });
  for (const [y, rr, h] of [[424, 31, 7], [853, 34, 8], [868, 32, 5], [882, 38, 10]] as P3[]) c.each([x - rr, y - h, x + rr, y + h], (px, py) => 26 * Math.sqrt(Math.max(0, 1 - ((px - x) / rr) ** 2)) * Math.sqrt(Math.max(0, 1 - ((py - y) / h) ** 2)));
  c.each([x - 42, 890, x + 42, 904], () => 30);
  // The capital: a bell of leaves, two scrolls and a slab on top.
  c.each([x - 40, 352, x + 40, 420], (px, py) => { const w = 26 + 13 * smooth(420, 356, py), d = 1 - ((px - x) / w) ** 2; return d > 0 ? 28 * Math.sqrt(d) : undefined; });
  for (let i = -2; i <= 2; i++) acanthus(c, x + i * 11, 420, 26, 12, i * 2.4);
  for (let i = -1.5; i <= 1.5; i++) acanthus(c, x + i * 13, 404, 32, 12, i * 4);
  for (const k of [-1, 1]) for (const [rr, tr] of [[8, 3.4], [3.6, 3]]) c.rope(Array.from({ length: 9 }, (_, i) => [x + k * (28 + rr * Math.cos(i * 0.8)), 366 + rr * Math.sin(i * 0.8), tr] as P3), 1);
  c.each([x - 43, 348, x + 43, 357], () => 38);
}

/** The block that carries the arch: a stack of mouldings. */
function block(c: Clay, x0: number, x1: number) {
  for (const [y0, y1, out, z] of [[266, 274, 12, 44], [274, 284, 8, 38], [284, 292, 3, 32], [292, 322, -4, 22], [322, 330, 0, 30], [330, 350, -3, 24]]) c.each([x0 - out, y0, x1 + out, y1], (px, py) => z + 3 * Math.sin(((py - y0) / (y1 - y0)) * 3.14));
}

function wreath(c: Clay, x: number, y: number, rx: number, ry: number, size: number, n: number) {
  for (const k of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = Math.PI / 2 - k * (0.16 + (i / n) * 2.72), px = x + Math.cos(a) * rx, py = y + Math.sin(a) * ry, dir = a - (k * Math.PI) / 2;
    c.rope([[px, py, size * 0.12], [px + Math.cos(dir) * size * 0.6, py + Math.sin(dir) * size * 0.6, size * 0.12]], 1);
    for (const q of [-0.62, 0.62, 0.05]) leafAt(c, px, py, dir + q * k, size * (q === 0.05 ? 1.05 : 0.95), size * 0.4, size * 0.34);
    if (i % 2) c.dome(px + Math.cos(a) * size * 0.3, py + Math.sin(a) * size * 0.3, size * 0.14, size * 0.14, size * 0.24);
  }
  for (const k of [-1, 1]) { c.rope([[x, y + ry, 3], [x + k * size * 0.8, y + ry + size * 0.5, 3.4], [x + k * size * 1.3, y + ry + size * 0.35, 1.6]], 1.2); c.dome(x + k * 5, y + ry + 1, 7, 5, 6, k * 0.5); }
}

/** A flower with leaves running off along both sides of the arch. */
function spandrel(c: Clay, x: number, y: number, k: number) {
  for (let i = 0; i < 9; i++) leafAt(c, x, y, i * 0.7, 25, 13, 9);
  for (let i = 0; i < 6; i++) leafAt(c, x, y, 0.3 + i * 1.05, 14, 9, 9);
  c.dome(x, y, 6, 6, 8);
  for (const [dx, dy, n] of [[1, -0.16, 7], [-0.42, 1, 7]]) for (let i = 1; i <= n; i++) {
    const px = x + k * dx * (18 + i * 11.5), py = y + dy * (18 + i * 11.5) * (dy > 0.5 ? 0.9 : 1), a = Math.atan2(dy, k * dx), s = 23 - i * 1.6;
    for (const q of [-0.9, 0.9, 0]) leafAt(c, px, py, a + q, s, s * 0.46, 8);
  }
}

/** A draped figure in marble, turned towards the arch: the left one lifts her cloth, the right one lets it fly. */
function figure(c: Clay, k: number) {
  const Q = 1.16, X = (x: number) => AX + k * (AX - ((x - 118) * Q + 112) * 1.0316), Y = (y: number) => (y - 1000) * Q * 0.986 + 892;
  const rope = (pts: number[][], lift = 1) => c.rope(pts.map(([x, y, r]) => [X(x), Y(y), r * Q] as P3), lift), dome = (x: number, y: number, rx: number, ry: number, l: number, t = 0) => c.dome(X(x), Y(y), rx * Q, ry * Q, l * Q, -t * k);
  // A heap of stone cloud under her feet.
  for (let i = 0; i < 13; i++) dome(-10 + i * 18 + 6 * Math.sin(i * 2.6), 1016 - 26 * Math.sin((i / 12) * 3.1) - 8 * Math.sin(i * 1.9), 30, 25, 26);
  // Cloth flying behind.
  if (k > 0) for (let i = 0; i < 5; i++) rope([[150 - i * 6, 600 - i * 8, 6], [196 + i * 4, 556 - i * 16, 11], [246 + i * 5, 520 - i * 15, 13], [288 + i * 4, 566 - i * 9, 13], [276 + i * 5, 650 + i * 4, 12], [232 + i * 3, 704 + i * 10, 7]], 1.05);
  else for (let i = 0; i < 4; i++) rope([[84 - i * 6, 590 + i * 14, 7], [40 - i * 9, 530 + i * 16, 12], [-14 - i * 6, 486 + i * 24, 13], [-60, 500 + i * 30, 9]], 1.05);
  // The body, then the skirt's deep folds fanning out from the belt.
  rope([[120, 548, 36], [116, 584, 42], [118, 626, 33], [122, 668, 46], [114, 750, 60], [104, 840, 64], [92, 920, 56], [92, 966, 46]], 0.7);
  for (let i = 0; i < 8; i++) { const f = i / 7; rope([[90 + f * 58, 632, 4], [66 + f * 104, 710, 8 + 2 * Math.sin(i * 2)], [46 + f * 122 + 7 * Math.sin(i * 1.7), 820, 11], [28 + f * 134 + 8 * Math.sin(i * 1.3), 906, 10.5], [34 + f * 118, 968 - 12 * Math.abs(f - 0.5), 6]], 1.15); }
  for (let i = 0; i < 3; i++) rope([[78 + i * 5, 644 + i * 6, 5], [104 + i * 6, 700 + i * 20, 9], [150 + i * 2, 690 + i * 22, 9], [172 + i * 4, 646 + i * 10, 5]], 1.05);
  // Bodice, bust and sash.
  dome(98, 582, 24, 21, 9); dome(138, 582, 23, 21, 9);
  for (let i = 0; i < 6; i++) rope([[72 + i * 15, 550 - 3 * i, 5], [84 + i * 13, 588 + 4 * Math.sin(i * 2), 7.5], [98 + i * 7, 628, 4.5]], 1.1);
  for (let i = 0; i < 3; i++) rope([[164 - i * 8, 552 + i * 9, 5], [124 - i * 4, 588 + i * 11, 7], [82 + i * 2, 606 + i * 9, 4.5]], 1);
  rope([[76, 630, 8], [116, 640, 10], [156, 626, 8]], 1.2); dome(114, 640, 15, 12, 15);
  // The loops of cloth from her raised hand, and the end of it curling back at her knees.
  for (let i = 0; i < 4; i++) rope([[226 - i * 5, 654 + i * 7, 5], [250 - i * 11, 722 + i * 16, 10], [206 - i * 9, 792 + i * 14, 11.5], [146 - i * 4, 752 + i * 16, 10], [106, 682 + i * 14, 5]], 1.15);
  for (let i = 0; i < 4; i++) rope([[178 + i * 6, 822 + i * 6, 6], [234 + i * 5, 792 - i * 9, 11], [268 + i * 3, 850 + i * 6, 12], [214 - i * 3, 908 + i * 9, 10], [156, 884 + i * 10, 6]], 1.1);
  // Shoulders, arms and hands.
  rope([[60, 560, 16], [92, 542, 18], [122, 538, 16], [152, 544, 17], [174, 562, 15]], 0.95);
  rope([[172, 560, 15.5], [190, 594, 14], [194, 622, 12], [214, 640, 10], [234, 654, 8]], 1.25); rope([[230, 652, 7], [242, 662, 5], [248, 674, 3]], 1.2);
  rope([[60, 562, 15.5], [42, 604, 14.5], [36, 644, 12], [54, 672, 10], [80, 684, 7.5]], 1.25);
  // Head in profile: brow, nose and chin; then curls, a band and a bun.
  rope([[116, 540, 14], [120, 514, 13], [122, 494, 14]], 1.2);
  dome(120, 464, 30, 36, 30); rope([[142, 440, 8], [156, 456, 6.5], [164, 470, 5.6], [154, 477, 5], [154, 488, 5.4], [146, 500, 8]], 1);
  for (let i = 0; i < 15; i++) { const a = 2.4 + i * 0.29, r = 31 + 4 * Math.sin(i * 2.4); dome(112 + Math.cos(a) * r, 454 + Math.sin(a) * r * 0.92, 12, 10, 15, a); }
  for (let i = 0; i < 6; i++) dome(100 + 16 * Math.cos(i * 1.9), 444 + 14 * Math.sin(i * 1.5), 12, 9, 12, i);
  rope([[86, 474, 5], [102, 444, 5.4], [134, 428, 5]], 1.8);
  for (let i = 0; i < 7; i++) dome(70 + 13 * Math.cos(i * 0.9), 484 + 12 * Math.sin(i * 0.9), 11, 9, 13, i * 0.9);
}

function carving(c: Clay) {
  c.each([-90, -600, 1690, 1000], (px, py) => 0.5 * noise(px / 60, py / 60));
  // The cornice over everything, and the framed panels of the side walls.
  for (const [y0, y1, z] of [[-60, -34, 46], [-34, -24, 38], [-24, -10, 30], [-10, -4, 20]]) c.each([-90, y0, 1690, y1], (px) => (Math.abs(px - AX) < 392 ? 0 : z));
  for (const k of [-1, 1]) {
    const X = (x: number) => AX + k * (AX - x * 1.0316);
    const bar = (a: number, y0: number, b: number, y1: number, z: number) => c.each([Math.min(a, b), y0, Math.max(a, b), y1], (px, py) => z * Math.sin(clamp((px - Math.min(a, b)) / Math.abs(b - a)) * 3.14) ** 0.5 * Math.sin(clamp((py - y0) / (y1 - y0)) * 3.14) ** 0.5);
    for (const [q, w, z] of [[0, 11, 9], [17, 5, 5]]) { bar(X(-80), 40 + q, X(262 - q), 40 + q + w, z); bar(X(262 - q), 40 + q, X(262 - q - w), 960, z); }
    // Pilaster with a sunk panel, a garland on it.
    c.each([Math.min(X(282), X(406)), -10, Math.max(X(282), X(406)), 268], (px, py) => { const u = Math.abs(px - X(344)), e = Math.max(u - 48, 26 - py, py - 262); return e < 0 ? 12 - 5 * smooth(0, -7, e) : 14; });
    const gx = X(337);
    wreath(c, gx, 82, 30, 38, 19, 11);
    for (let i = 0; i < 10; i++) { const y = 138 + i * 12; for (const q of [-1, 1]) leafAt(c, gx, y, 1.57 + q * (0.85 + 0.3 * Math.sin(i)), 26 + 8 * Math.sin(i * 0.9), 11, 10); if (i % 3 === 1) c.dome(gx, y, 9, 9, 12); }
    for (const q of [-1, 1]) { c.rope([[gx, 178, 3], [gx + q * 26, 206, 3], [gx + q * 30, 240, 3], [gx + q * 12, 262, 2]], 1.3); }
    block(c, Math.min(X(250), X(456)), Math.max(X(250), X(456)));
    c.each([Math.min(X(284), X(428)), 350, Math.max(X(284), X(428)), 905], () => -10);
    column(c, X(309)); column(c, X(400));
    c.each([Math.min(X(256), X(452)), 902, Math.max(X(256), X(452)), 1000], (px, py) => 24 + (py < 912 ? 8 : 0));
    wreath(c, X(118), 128, 54, 60, 28, 13);
    spandrel(c, X(462), 34, k);
  }
  // The arch: rounded mouldings, then the coffered vault running away behind it.
  c.each([AX - 392, -60, AX + 392, AY + 60], (px, py) => {
    const d = Math.hypot(px - AX, Math.min(0, py - AY)), side = Math.abs(px - AX);
    if (d > 388 || d < 312 || (py > 268 && side > 345)) return d <= 312 ? 0 : undefined;
    const q = (d - 312) / 76;
    return 30 + 9 * Math.sin(clamp(q / 0.16) * 3.14) + 7 * Math.sin(clamp((q - 0.2) / 0.3) * 3.14) + 5 * Math.sin(clamp((q - 0.56) / 0.12) * 3.14) + 10 * Math.sin(clamp((q - 0.74) / 0.26) * 3.14);
  });
  c.each([AX - 312, 30, AX + 312, 700], (px, py) => {
    const at = (s: number) => Math.hypot(px - AX, Math.min(0, py - AY - 60 * s)) - (312 - 170 * s);
    if (at(0) > 0 || at(1) < 0) return at(0) > 0 ? undefined : -60;
    let a = 0, b = 1;
    for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (at(m) < 0) a = m; else b = m; }
    const u = (Math.atan2(-Math.min(0, py - AY - 60 * a), px - AX) / Math.PI) * 11, v = a ** 0.86 * 5.2, e = Math.max(Math.abs(u - Math.floor(u) - 0.5) / 0.5, Math.abs(v - Math.floor(v) - 0.5) / 0.5), deep = 1 - 0.5 * a;
    const step = (at0: number, h: number) => h * (1 - smooth(at0 - 0.1, at0, e));
    return -40 - 40 * a - (step(0.76, 9) + step(0.56, 8) + (e < 0.2 ? -6 * (1 - e / 0.2) : 0)) * deep;
  });
  // The keystone's scroll.
  c.each([AX - 32, -46, AX + 32, 26], (px, py) => (Math.abs(px - AX) < 30 - (py + 46) * 0.08 ? 16 + 8 * Math.cos((px - AX) * 0.3) : undefined));
  for (const k of [-1, 1]) c.rope(Array.from({ length: 12 }, (_, i) => [AX + k * (15 - i) * Math.cos(i * 0.6) * 0.8, 8 + (13 - i) * Math.sin(i * 0.6) * 0.9, 3.4] as P3), 1);
}

function paint(s: Scene, o: Live) {
  const { x, t, look } = s, lift = clamp(o.sun, 0, 2), day = t * 0.12;
  const marble = s.relief("arch", [-60, -560, 1660, 960], carving), left = s.relief("left", [-90, 240, 330, 960], (c) => figure(c, -1)), right = s.relief("right", [1280, 240, 1700, 960], (c) => figure(c, 1));
  // The sun comes in from the upper left and moves slowly; a lamp follows the pointer.
  let sx = -0.62 + 0.3 * Math.sin(day), sy = -0.6 + 0.14 * Math.cos(day * 0.8), sz = 0.5; const l = Math.hypot(sx, sy, sz); sx /= l; sy /= l; sz /= l;
  const P = s.pointer, lamp = s.near(P.x, P.y, 1) * clamp(o.lamp, 0, 2);
  const lit = (q: Spot, base: number, sun: number, edge: number) => {
    let v = base + sun * lift * Math.max(0, q.nx * sx + q.ny * sy + q.nz * sz) + edge * q.ridge;
    if (lamp > 0.01) { const dx = P.x - q.x, dy = P.y - q.y, d = dx * dx + dy * dy, m = 1 / Math.sqrt(d + 9000); v += lamp * 0.55 * Math.max(0, (q.nx * dx + q.ny * dy + q.nz * 95) * m) / (1 + d / 42000) - lamp * 0.05; }
    return Math.round(clamp(v) * 127);
  };
  const ink = (c: Float32Array, k: RGB) => { c[0] = k[0]; c[1] = k[1]; c[2] = k[2]; };
  s.light(marble, (q, c) => ink(c, q.z < -20 ? VAULT[lit(q, 0.27, 0.52, 0.22)] : STONE[lit(q, 0.38, 0.52, 0.22)]));
  // Shadows the carving throws on the wall, then window light lying over it.
  s.put(s.layer("shadows", (b) => {
    for (const k of [-1, 1]) {
      const X = (q: number) => AX + k * (AX - q * 1.0316), ink = "#6B4527";
      const soft = (px: number, py: number, w: number, h: number, a: number) => { b.save(); b.translate(px, py); b.scale(w, h); glow(b, 0, 0, 1, ink, a); b.restore(); };
      soft(X(355), 368, 130, 34, 0.4); soft(X(355), 540, 34, 260, 0.34); soft(X(262), 620, 40, 320, 0.22); soft(X(176), 700, 190, 330, 0.5); soft(X(150), 470, 90, 110, 0.4); soft(X(120), 200, 90, 90, 0.16); soft(X(120), 930, 260, 60, 0.3); soft(X(500), 330, 60, 90, 0.2);
    }
    b.fillStyle = blend(b, 0, 40, 0, 240, [[0, "rgba(120,78,44,.42)"], [1, "rgba(120,78,44,0)"]]); b.beginPath(); b.arc(AX, AY, 312, Math.PI, 0); b.fill();
  }));
  s.put(s.layer("light", (b) => {
    b.globalCompositeOperation = "lighter";
    for (const [x0, y0, w, h, a] of [[-60, 330, 230, 300, 0.2], [60, 96, 130, 210, 0.16], [330, 520, 60, 380, 0.22], [1290, 30, 120, 330, 0.2], [1230, 560, 50, 330, 0.2], [1420, 380, 150, 260, 0.14]]) { b.fillStyle = blend(b, x0, y0, x0 + w, y0 + h, [[0, rgba("#FFE2B4", 0)], [0.4, rgba("#FFE2B4", a)], [0.62, rgba("#FFE9C6", a)], [1, rgba("#FFE2B4", 0)]]); b.beginPath(); b.moveTo(x0 + w * 0.45, y0); b.lineTo(x0 + w, y0); b.lineTo(x0 + w * 0.55, y0 + h); b.lineTo(x0, y0 + h); b.fill(); }
  }), 34 * Math.sin(day) - look.x * 6, 10 * Math.cos(day), (0.75 + 0.25 * Math.sin(t * 0.3)) * clamp(lift));
  s.light(left, (q, c) => ink(c, STATUE[lit(q, 0.2, 0.78, 0.42)])); s.light(right, (q, c) => ink(c, STATUE[lit(q, 0.2, 0.78, 0.42)]));
  // Day pouring through the arch.
  s.put(s.layer("day", (b) => s.shade(b, [AX - 420, 180, AX + 420, 960], (px, py, c) => {
    const u = Math.abs(px - AX), round = 1 - Math.hypot(u / 372, Math.min(0, py - 560) / 330), down = smooth(400, 600, py) * smooth(396, 312, u);
    c[0] = 253; c[1] = 248; c[2] = 241; c[3] = 0.97 * Math.max(smooth(0, 0.5, round), down);
  })), 0, 0, 0.97 + 0.03 * Math.sin(t * 0.5));
  // Dust turning over in the light.
  for (let i = 0; i < 54; i++) {
    const h = s.c.hash(i, 1), g = s.c.hash(i, 2), f = (h + t * (0.006 + 0.008 * g)) % 1, side = i % 2 ? 1 : -1, px = AX + side * (330 + 460 * g) + 26 * Math.sin(t * 0.23 + i), py = 860 - f * 820, a = Math.sin(f * 3.14) * (0.45 + 0.55 * Math.sin(t * 0.9 + i * 2.2) ** 2);
    glow(x, px, py, 8 + 6 * h, "#FFFDF6", a * 0.9);
  }
}

export default function MarbleArch(props: MarbleArchProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint);
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.stoneColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.stoneColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own ? 0 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A cream marble arch with a coffered vault, Corinthian columns, laurel wreaths and two draped statues, drawn in warm text characters"} />
    </div>
  );
}
