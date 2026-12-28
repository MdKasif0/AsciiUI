"use client";
// AsciiUI · City park · https://asciiui.site/animations/city-park
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, clouds, crown, curve, cypress, foliage, fontOf, glow, grass, groundOf, lerp, limb, noise, paintedField, RAMPS, random, rgba, smooth, tree, twig, under, type Brush, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "city-park",
  name: "City park",
  job: "Hero backgrounds",
  use: "A sunny park with a fountain, cyclists and a city skyline",
  description: "A park on a perfect day, painted in coloured characters: cumulus over a glass skyline, a fountain playing in its pond, two cyclists riding round it, trees that sway together and a bench waiting in the sun. The blue sky is yours for a headline.",
  tags: ["park", "city", "skyline", "trees", "fountain", "sunny", "blue sky", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2,
  fps: 60,
  layers: ["Scene"],
} as const;

export type CityParkProps = PieceProps & {
  /** How hard the wind blows in the trees and the clouds, 0 to 2. */
  wind?: number;
  /** How high the fountain plays, 0 (off) to 2. */
  fountain?: number;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The sky behind the characters. */
  skyColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { wind: 1, fountain: 1, wash: 0.6, skyColor: "#BFE0F0" };

type Live = CityParkProps & typeof defaults;

const GREEN = ["#12300F", "#2A5A16", "#548A1C", "#93BC2C", "#DCE85E"], FRESH = ["#1F4A12", "#48821A", "#86B524", "#C4D83A", "#F4F27A"], DEEP = ["#081C10", "#12341C", "#205028", "#4A7A32"], HAZE = ["#3E6B58", "#5E8C68", "#86AE78", "#B5CB8E"], PINK = ["#9A3F5E", "#D6708E", "#F6A9BC", "#FFE0E6"], BLOOM = ["#B9A0A8", "#EBD3D8", "#FFF4F4", "#FFFFFF"], GOLD = ["#6E5A08", "#B39410", "#EFC61C", "#FFEF7A"], TURF = ["#1A4412", "#3C7A1A", "#74AC26", "#B7D640", "#ECF27C"];
const lawn = curve([[-100, 716], [200, 708], [500, 700], [800, 700], [980, 704], [1200, 700], [1700, 690]]);
const hill = curve([[560, 940], [680, 884], [800, 824], [930, 768], [1080, 716], [1200, 684], [1330, 640], [1450, 602], [1600, 560], [1700, 536]]);
// The loop two cyclists ride: an ellipse of path round the pond.
const ring = (a: number) => [566 + 342 * Math.cos(a), 752 + 56 * Math.sin(a)] as const;

function tower(b: Brush, r: () => number, x: number, w: number, h: number, glass: [string, string, string], base = 604) {
  const side = w * 0.3, top = base - h;
  b.fillStyle = blend(b, x, top, x + w, base, [[0, glass[2]], [0.5, glass[1]], [1, glass[0]]]); b.fillRect(x, top, w - side, h); b.fillStyle = glass[0]; b.beginPath(); b.moveTo(x + w - side, top); b.lineTo(x + w, top + 5); b.lineTo(x + w, base); b.lineTo(x + w - side, base); b.fill();
  b.fillStyle = "rgba(255,255,255,.34)"; for (let y = top + 7; y < base; y += 13) b.fillRect(x, y, w - side, 2.6); b.fillStyle = "rgba(10,50,90,.28)"; for (let q = x + 9; q < x + w - side; q += 13) b.fillRect(q, top, 2.6, h);
  for (let i = 0; i < 6; i++) { b.fillStyle = r() > 0.5 ? "rgba(255,255,255,.6)" : "rgba(255,236,180,.7)"; b.fillRect(x + 4 + r() * (w - side - 12), top + 8 + r() * (h - 20), 7, 6); }
}
function cyclist(x: Brush, px: number, py: number, k: number, t: number, shirt: string) {
  x.save(); x.translate(px, py); x.scale(k, 1); x.strokeStyle = "#0C0F12"; x.lineCap = "round"; x.lineWidth = 4;
  for (const q of [-19, 19]) { x.beginPath(); x.arc(q, -13, 13, 0, 6.3); x.stroke(); }
  x.lineWidth = 3; x.beginPath(); x.moveTo(-19, -13); x.lineTo(-6, -32); x.lineTo(14, -34); x.lineTo(19, -13); x.moveTo(-6, -32); x.lineTo(2, -14); x.lineTo(14, -33); x.moveTo(14, -34); x.lineTo(18, -41); x.stroke();
  const a = t * 6; for (const q of [0, 3.14]) { x.strokeStyle = q ? "#1C2A44" : "#2A3C5E"; x.lineWidth = 5.4; x.beginPath(); x.moveTo(-6, -40); x.lineTo(5 + 3 * Math.sin(a + q), -28 + 3 * Math.cos(a + q)); x.lineTo(2 + 5 * Math.cos(a + q), -14 + 5 * Math.sin(a + q)); x.stroke(); }
  x.fillStyle = shirt; limb(x, -7, -38, 5, -60, 13, 12); x.strokeStyle = "#D9A27C"; x.lineWidth = 4; x.beginPath(); x.moveTo(5, -56); x.lineTo(17, -42); x.stroke(); x.fillStyle = "#E0AC86"; x.beginPath(); x.arc(9, -67, 6, 0, 6.3); x.fill(); x.fillStyle = "#23262C"; x.beginPath(); x.arc(8, -70, 6.6, 3, 6.4); x.fill(); x.restore();
}
function person(x: Brush, px: number, py: number, h: number, top: string, leg: string, step = 0) { x.strokeStyle = leg; x.lineCap = "round"; x.lineWidth = h * 0.14; x.beginPath(); x.moveTo(px - step, py); x.lineTo(px, py - h * 0.46); x.lineTo(px + step, py); x.stroke(); x.fillStyle = top; limb(x, px, py - h * 0.42, px, py - h * 0.8, h * 0.26, h * 0.3); x.fillStyle = "#D9A27C"; x.beginPath(); x.arc(px, py - h * 0.92, h * 0.1, 0, 6.3); x.fill(); }
function lamp(b: Brush, px: number, py: number, h: number) { b.fillStyle = "#12241C"; b.fillRect(px - 2.6, py - h, 5.2, h); b.fillRect(px - 6, py - 9, 12, 9); b.fillStyle = "#FFF1BE"; b.beginPath(); b.moveTo(px - 8, py - h - 18); b.lineTo(px + 8, py - h - 18); b.lineTo(px + 5, py - h); b.lineTo(px - 5, py - h); b.fill(); b.fillStyle = "#12241C"; b.beginPath(); b.moveTo(px - 11, py - h - 17); b.lineTo(px, py - h - 27); b.lineTo(px + 11, py - h - 17); b.fill(); }

/** The bench: warm slats on curled black iron. */
function bench(b: Brush) {
  b.save(); b.fillStyle = "rgba(14,34,20,.5)"; b.beginPath(); b.moveTo(1214, 820); b.lineTo(1470, 776); b.lineTo(1540, 800); b.lineTo(1300, 840); b.fill(); b.restore();
  b.strokeStyle = "#10151A"; b.lineCap = "round";
  const iron = (q: number, y: number) => { b.lineWidth = 11; b.beginPath(); b.moveTo(q + 52, y - 74); b.bezierCurveTo(q + 40, y - 20, q + 34, y + 10, q + 44, y + 26); b.stroke(); b.lineWidth = 10; b.beginPath(); b.moveTo(q - 4, y + 18); b.quadraticCurveTo(q + 22, y + 30, q + 44, y + 24); b.stroke(); b.lineWidth = 9; b.beginPath(); b.moveTo(q - 2, y + 20); b.bezierCurveTo(q - 14, y + 44, q + 10, y + 56, q - 4, y + 84); b.moveTo(q + 44, y + 28); b.bezierCurveTo(q + 60, y + 50, q + 48, y + 66, q + 66, y + 92); b.stroke(); b.lineWidth = 8; b.beginPath(); b.moveTo(q + 46, y - 26); b.bezierCurveTo(q + 20, y - 34, q - 14, y - 34, q - 14, y - 12); b.bezierCurveTo(q - 14, y + 2, q, y + 4, q, y + 20); b.stroke(); b.lineWidth = 6; b.beginPath(); b.moveTo(q - 4, y + 84); b.lineTo(q - 14, y + 86); b.moveTo(q + 66, y + 92); b.lineTo(q + 78, y + 93); b.stroke(); };
  iron(1420, 704);
  const slat = (x0: number, y0: number, w: number, drop: number, thick: number, tone: number) => { b.fillStyle = blend(b, 0, y0 - drop, 0, y0 + thick, [[0, ["#E9A765", "#D98F4C", "#C67B3A"][tone % 3]], [1, "#8E4F22"]]); b.beginPath(); b.moveTo(x0, y0); b.lineTo(x0 + w, y0 - drop); b.lineTo(x0 + w, y0 - drop + thick); b.lineTo(x0, y0 + thick); b.fill(); };
  for (let i = 0; i < 4; i++) slat(1282 + (3 - i) * 4 - 6, 648 + i * 19, 210, 34, 13, i); for (let i = 0; i < 4; i++) slat(1226 + (3 - i) * 14, 732 + i * 8 - 8, 212, 30, 7, i + 1);
  iron(1234, 738);
}

function paint(s: Scene, o: Live) {
  const { x, t, look, c } = s, wind = clamp(o.wind, 0, 2), P = s.pointer;
  s.put(s.layer("sky", (b) => { b.fillStyle = blend(b, 0, -500, 0, 620, [[0, "#03417F"], [0.36, "#0A5CA8"], [0.6, "#2D86CC"], [0.78, "#79BCE4"], [0.92, "#D3EAF0"], [1, "#F6EEDC"]]); b.fillRect(-90, -1000, 1800, 1720); }));
  const heap = ["#8FB4D6", "#DCE8F0", "#FFFFFF"] as const;
  s.put(s.layer("clouds left", (b) => { clouds(s, b, [[210, 372, 150, 96], [300, 430, 170, 70], [110, 420, 150, 70], [40, 470, 160, 60], [420, 492, 150, 40], [520, 516, 110, 26]], heap, { seed: 3, grain: 88 }); clouds(s, b, [[146, 246, 62, 22], [196, 270, 40, 14], [40, 336, 80, 18], [404, 380, 60, 18]], heap, { seed: 13, grain: 40, ragged: 1.6, soft: 0.45 }); }), 46 * Math.sin(t * 0.03 * wind) - look.x * 6);
  s.put(s.layer("clouds right", (b) => { clouds(s, b, [[1470, 290, 170, 108], [1580, 250, 130, 110], [1390, 366, 150, 70], [1560, 380, 170, 90], [1290, 460, 170, 60], [1420, 476, 180, 66], [1190, 506, 130, 34]], heap, { seed: 5, grain: 92 }); clouds(s, b, [[1276, 344, 70, 22], [1190, 384, 50, 14], [1350, 280, 40, 12], [1590, 178, 50, 24]], heap, { seed: 15, grain: 40, ragged: 1.6, soft: 0.45 }); }), -52 * Math.sin(t * 0.026 * wind + 0.5) - look.x * 9);

  s.put(s.layer("city", (b) => {
    const r = random(4), blue: [string, string, string] = ["#2C6AA6", "#5E9ED2", "#A9D6F2"], pale: [string, string, string] = ["#7E98B2", "#B4C8D8", "#E9F2F6"], sand: [string, string, string] = ["#A86E50", "#D6A07A", "#F6D2AC"];
    for (let i = 0; i < 26; i++) tower(b, r, 600 + i * 25, 30, 26 + 34 * r(), pale); for (const [q, w, h, k] of [[632, 64, 100, 0], [712, 70, 74, 0], [794, 48, 80, 0], [842, 36, 74, 0], [888, 40, 96, 0], [928, 38, 110, 0], [964, 40, 86, 1], [846, 40, 34, 1], [972, 54, 40, 1], [1014, 40, 62, 1], [1034, 40, 52, 1], [1070, 26, 92, 0], [1088, 24, 70, 0], [1118, 40, 78, 0], [1174, 46, 56, 2], [1184, 18, 88, 2]]) tower(b, r, q, w, h, [blue, pale, sand][k]);
    b.fillStyle = blend(b, 0, 540, 0, 616, [[0, "rgba(214,232,238,0)"], [1, "rgba(222,236,236,.8)"]]); b.fillRect(590, 540, 700, 80);
  }), -look.x * 8);
  for (let i = 0; i < 9; i++) { const f = Math.max(0, Math.sin(t * 0.5 + i * 2.1)) ** 8; if (f > 0.02) glow(x, 650 + 60 * i - look.x * 8, 520 + 40 * c.hash(i, 3), 16, "#FFFBE0", f); }

  s.put(s.layer("woods", (b) => {
    const r = random(6);
    b.fillStyle = blend(b, 0, 610, 0, 720, [[0, "#3C6E3E"], [1, "#5E9430"]]); under(b, (q) => 628 + 8 * noise(q / 40, 2), -90, 1300, 760); b.fill(); foliage(b, r, Array.from({ length: 24 }, (_, i) => [-60 + i * 20, 640 + 12 * r(), 30, 30] as const), DEEP, { leaf: 7 });
    foliage(b, r, Array.from({ length: 60 }, (_, i) => { const q = 380 + i * 21; return [q, 604 + 6 * r() - 26 * smooth(1220, 1600, q) - 16 * smooth(640, 420, q), 26, 22] as const; }), HAZE, { leaf: 6, light: [0, -1] });
    cypress(b, r, 318, 704, 74, 26, DEEP); foliage(b, r, crown(r, 474, 604, 92, 70, 10), PINK, { leaf: 6 }); foliage(b, r, crown(r, 676, 622, 74, 74, 9), PINK, { leaf: 6 }); foliage(b, r, crown(r, 718, 640, 70, 56, 9), BLOOM, { leaf: 6 });
    foliage(b, r, Array.from({ length: 36 }, (_, i) => [420 + i * 20, 676 + 14 * r(), 30, 30] as const), DEEP, { leaf: 7 });
    for (const [q, y, w, h, k] of [[640, 708, 120, 124, 0], [820, 700, 104, 96, 0], [912, 698, 112, 98, 0], [1140, 690, 136, 118, 1], [1006, 700, 124, 106, 1], [548, 712, 150, 134, 1]]) tree(b, r, q, y, w, h, k ? FRESH : GREEN, { n: 12, leaf: 7, light: [0.5, -0.8] });
  }), -look.x * 12);

  s.put(s.layer("lawn", (b) => {
    const r = random(8);
    under(b, lawn, -90, 1700, 1000); b.fillStyle = blend(b, 0, 696, 0, 900, [[0, "#A6CE3E"], [0.35, "#6FA828"], [1, "#2C6216"]]); b.fill(); grass(b, r, 3600, [-60, 1300], lawn, 910, TURF, 12, (px, py) => 0.72 + 0.6 * (noise(px / 110, py / 26) - 0.5) - 0.3 * smooth(760, 900, py));
    // The path round the pond, and the one that leaves it for the trees.
    b.strokeStyle = "#B99B78"; b.lineCap = "round"; b.lineJoin = "round"; const loop = (w: number, ink: string) => { b.strokeStyle = ink; b.lineWidth = w; b.beginPath(); for (let i = 0; i <= 60; i++) b.lineTo(...ring((i / 60) * 6.283)); b.stroke(); b.beginPath(); b.moveTo(880, 724); b.bezierCurveTo(960, 716, 990, 706, 956, 694); b.bezierCurveTo(930, 686, 900, 690, 880, 694); b.stroke(); };
    loop(40, "#C7A983"); loop(32, "#EBD3AE"); for (let i = 0; i < 420; i++) { const [q, y] = ring(r() * 6.283); b.fillStyle = r() > 0.5 ? "rgba(255,244,216,.6)" : "rgba(150,112,80,.35)"; b.fillRect(q + (r() - 0.5) * 30, y + (r() - 0.5) * 24, 9 * r() + 4, 2.4); }
    b.fillStyle = "#E9DEC8"; b.beginPath(); b.ellipse(726, 744, 246, 33, 0, 0, 6.3); b.fill();
    foliage(b, r, Array.from({ length: 13 }, (_, i) => [268 + i * 15, 702 + 6 * r(), 17, 15] as const), GOLD, { leaf: 6 }); foliage(b, r, Array.from({ length: 12 }, (_, i) => [446 + i * 14, 700 + 6 * r(), 16, 13] as const), PINK, { leaf: 6 });
  }), -look.x * 14);
  // The pond and its fountain.
  const px0 = -look.x * 14;
  s.shade(x, [484 + px0, 716, 968 + px0, 775], (px, py, k) => {
    const u = (px - 726 - px0) / 236, v = (py - 744) / 28; if (u * u + v * v > 1) return;
    const n = noise(px / 34 + t * 0.4, py / 5 - t * 0.7), d = Math.hypot(px - 700 - px0, (py - 746) * 4), ringed = 0.5 + 0.5 * Math.sin(d / 9 - t * 4), g = 0.55 * smooth(0.66, 0.95, n) + 0.42 * ringed * Math.exp(-d / 110);
    k[0] = lerp(46, 118, n) + 150 * g; k[1] = lerp(124, 188, n) + 90 * g; k[2] = lerp(178, 222, n) + 50 * g; k[3] = 1;
  });
  s.put(s.layer("basin", (b) => { b.fillStyle = "#9C9A8E"; b.beginPath(); b.ellipse(700, 756, 66, 13, 0, 0, 6.3); b.fill(); b.fillStyle = "#F6F1E2"; b.beginPath(); b.ellipse(700, 749, 66, 12, 0, 0, 6.3); b.fill(); b.fillStyle = "#5EA6CC"; b.beginPath(); b.ellipse(700, 747, 56, 8, 0, 0, 6.3); b.fill(); }), px0);
  for (let i = 0; i < 150; i++) { const h = c.hash(i, 31), g = c.hash(i, 32), f = (h + t * (0.7 + 0.2 * g)) % 1, jet = i % 5, up = [74, 50, 50, 34, 34][jet] * (0.86 + 0.14 * Math.sin(t * 1.3 + jet)) * clamp(o.fountain, 0, 2), a = [0, -0.3, 0.3, -0.62, 0.62][jet] + (g - 0.5) * 0.16; const q = 700 + px0 + Math.sin(a) * 58 * f * 1.5, y = 744 - 4 * up * f * (1 - f); x.fillStyle = rgba("#FFFFFF", 0.95 - 0.5 * f); x.beginPath(); x.ellipse(q, y, 2.4 + 2.2 * f, 4.4, 0, 0, 6.3); x.fill(); } glow(x, 700 + px0, 712, 52, "#FFFFFF", 0.4 * clamp(o.fountain));

  s.put(s.layer("things", (b) => {
    // The gazebo: dark posts under a pale eight-sided roof.
    b.save(); b.translate(772, 712); b.scale(1.34, 1.34); b.fillStyle = "rgba(16,38,22,.6)"; b.beginPath(); b.ellipse(0, 1, 52, 7, 0, 0, 6.3); b.fill(); b.fillStyle = "#1E3A26"; b.fillRect(-32, -46, 64, 42); b.fillStyle = "#4A2F22"; for (const q of [-34, -16, 11, 29]) b.fillRect(q, -46, 5, 44); b.fillRect(-34, -20, 68, 4); for (let q = -30; q < 32; q += 6) b.fillRect(q, -20, 2.4, 15); b.fillStyle = "#E9E0D0"; b.fillRect(-38, -6, 76, 6);
    for (const [x0, x1, ink] of [[-44, -16, "#C9C6C0"], [-16, 14, "#FFFFFF"], [14, 44, "#9AA0A6"]] as const) { b.fillStyle = ink; b.beginPath(); b.moveTo(x0, -44); b.lineTo(x1, -44); b.lineTo(x1 * 0.28, -68); b.lineTo(0, -78); b.lineTo(x0 * 0.28, -68); b.fill(); } b.fillStyle = "#5E6468"; b.fillRect(-2, -88, 4, 12); b.restore();
    lamp(b, 448, 716, 72); lamp(b, 288, 726, 86); lamp(b, 828, 712, 48); lamp(b, 888, 694, 34);
  }), px0);
  for (const [q, y, h, a, b, v] of [[940, 712, 27, "#C9483A", "#2A3450", 1], [951, 713, 26, "#F2EEE6", "#3A4660", 1.2]] as const) person(x, q + 14 * Math.sin(t * 0.1) + px0, y, h, a, b, 3.4 * Math.sin(t * 3.4 * v));
  for (const [k, shirt, off] of [[1, "#1F4F96", 0], [1, "#D8432F", 0.3]] as const) { const a = 1.95 - off + t * 0.085, [q, y] = ring(a), dir = -Math.sin(a) > 0 ? 1 : -1; if (y > 716) { x.fillStyle = "rgba(60,50,40,.35)"; x.beginPath(); x.ellipse(q + px0, y + 4, 46, 6, 0, 0, 6.3); x.fill(); x.save(); x.translate(q + px0, y + 4); x.scale(1.5, 1.5); cyclist(x, 0, 0, k * dir, t, shirt); x.restore(); } }

  // The trees at the sides, all leaning a little together.
  const lean = (key: string, seed: number, foot: number, high: number, fn: (b: Brush, r: () => number) => void, k = 4, par = 20) => s.warp(s.layer(key, (b) => fn(b, random(seed))), (y) => wind * (Math.sin(t * 0.8 + seed) * k + Math.sin(t * 2 + y / 32 + seed) * 1) * smooth(foot, foot - high, y) - look.x * par);
  lean("big tree", 11, 706, 240, (b, r) => tree(b, r, 218, 706, 224, 246, FRESH, { n: 26, leaf: 8.6, light: [0.5, -0.8], trunk: 0.32, bark: "#4A3420" }), 4, 16);
  lean("cypresses", 12, 740, 340, (b, r) => { cypress(b, r, 377, 696, 206, 76, DEEP, [0.8, -0.4]); cypress(b, r, 421, 700, 172, 50, DEEP, [0.8, -0.4]); cypress(b, r, 88, 742, 330, 84, DEEP, [0.8, -0.4]); cypress(b, r, 30, 752, 372, 98, DEEP, [0.8, -0.4]); cypress(b, r, 170, 776, 188, 94, DEEP, [0.8, -0.4]); }, 5, 22);

  s.put(s.layer("hill", (b) => {
    const r = random(14);
    foliage(b, r, Array.from({ length: 26 }, (_, i) => { const q = 1210 + i * 18; return [q, hill(q) - 8 - 10 * r(), 26, 24] as const; }), HAZE, { leaf: 6.4, light: [0, -1] });
    under(b, hill, 560, 1700, 1000); b.fillStyle = blend(b, 1000, 600, 1100, 900, [[0, "#B4D846"], [0.45, "#7DB42C"], [1, "#2F6A18"]]); b.fill(); grass(b, r, 3800, [620, 1660], hill, 910, TURF, 13, (px, py) => 0.8 - 0.62 * smooth(30, 190, py - hill(px)) + 0.5 * (noise(px / 120, py / 34) - 0.5));
    // Flagstones under the bench.
    b.beginPath(); b.moveTo(860, 910); b.lineTo(1010, 812); b.lineTo(1210, 754); b.lineTo(1700, 760); b.lineTo(1700, 800); b.lineTo(1480, 868); b.lineTo(1400, 910); b.closePath(); b.fillStyle = blend(b, 900, 900, 1600, 760, [[0, "#4E5A60"], [0.5, "#8A9094"], [1, "#B5B2AC"]]); b.fill(); b.save(); b.clip(); for (let i = 0; i < 60; i++) { const q = 860 + 820 * r(), y = 752 + 150 * r(); b.fillStyle = r() > 0.5 ? "rgba(220,220,214,.3)" : "rgba(40,48,56,.28)"; b.beginPath(); b.moveTo(q, y); b.lineTo(q + 62, y - 6); b.lineTo(q + 46, y + 14); b.lineTo(q - 18, y + 20); b.fill(); } b.strokeStyle = "rgba(48,60,58,.6)"; b.lineWidth = 2.6; for (let i = 0; i < 9; i++) { b.beginPath(); b.moveTo(800, 772 + i * 18); b.lineTo(1700, 742 + i * 20); b.stroke(); } for (let i = 0; i < 16; i++) { b.beginPath(); b.moveTo(900 + i * 60, 740); b.lineTo(760 + i * 62, 910); b.stroke(); } b.restore();
  }), -look.x * 20);
  person(x, 1466 - look.x * 20, 598, 38, "#3E6E9E", "#1E2A3C"); person(x, 1490 - look.x * 20, 596, 37, "#F2EFE6", "#2A3A54"); x.fillStyle = "#B8433A"; x.beginPath(); x.ellipse(1338 - look.x * 20, 650, 30, 4, -0.2, 0, 6.3); x.fill(); person(x, 1328 - look.x * 20, 652, 23, "#2E4A6E", "#1E2A3C"); person(x, 1348 - look.x * 20, 648, 23, "#E9C45A", "#3A2A3C");
  lean("hill tree", 15, 634, 300, (b, r) => { b.fillStyle = "#4A3522"; limb(b, 1582, 636, 1530, 520, 30, 17, 14); limb(b, 1532, 526, 1450, 440, 15, 6, -8); limb(b, 1536, 520, 1560, 400, 14, 5, 6); limb(b, 1530, 520, 1500, 400, 12, 5, -4); foliage(b, r, crown(r, 1504, 436, 330, 214, 34, 0.18), FRESH, { leaf: 9.4, light: [-0.4, -0.85] }); }, 5, 26);
  s.put(s.layer("bench", bench), -look.x * 30);

  // The corner nearest us: broom and white roses, then a branch overhead.
  lean("roses", 17, 910, 200, (b, r) => {
    foliage(b, r, [[40, 690, 90, 60], [10, 740, 90, 60], [96, 730, 50, 40]], ["#4A5A0C", "#8E9A14", "#D9C61E", "#FFF06A"], { leaf: 9, light: [0.5, -0.8] }); foliage(b, r, [[60, 830, 150, 70], [170, 870, 120, 50], [-20, 800, 80, 80], [260, 890, 70, 30]], ["#0B2410", "#1B4618", "#3A7222", "#7EA83A"], { leaf: 11, light: [0.4, -0.85] });
    for (let i = 0; i < 26; i++) { const q = -20 + 320 * r(), y = 772 + 120 * r() + q * 0.1, k = 9 + 13 * r() * (1 - q / 500); for (const [f, ink] of [[1, "#D9D2B4"], [0.78, "#FFFFFF"], [0.44, "#FFF3C6"]] as const) { b.fillStyle = ink; b.beginPath(); b.ellipse(q, y - (1 - f) * k * 0.4, k * f, k * 0.78 * f, 0, 0, 6.3); b.fill(); } }
  }, 5, 44);
  x.save(); x.translate(-30 - look.x * 46, -160 - look.y * 14); x.rotate(0.02 * wind * (Math.sin(t * 0.8) + 0.4 * Math.sin(t * 2.1))); x.translate(30, 160);
  s.put(s.layer("branch", (b) => { const r = random(19), inks = ["#2C5210", "#5E8A18", "#A8BE22", "#F2EC4A"]; twig(b, r, -80, -210, 252, 76, 15, 50, inks, { thick: 10, bend: 24 }); twig(b, r, 40, -110, 148, 116, 9, 46, inks); twig(b, r, -60, -160, 160, -96, 10, 48, inks); twig(b, r, -60, -80, 60, 30, 7, 46, inks); }, [-140, -560, 380, 200])); x.restore();
  // Warm air under the pointer, and pollen everywhere.
  if (P.inside) { x.save(); x.globalCompositeOperation = "soft-light"; glow(x, P.x, P.y, 210, "#FFF7C8", 0.8, 0.6); x.restore(); }
  for (let i = 0; i < 26; i++) { const h = c.hash(i, 41), g = c.hash(i, 42), f = (h + t * 0.01 * (0.5 + g) * (0.4 + 0.6 * wind)) % 1; glow(x, -30 + 1680 * f, 600 + 280 * g + 20 * Math.sin(t * 0.6 + i), 5 + 4 * h, "#FFFBD8", 0.85); }
}

export default function CityPark(props: CityParkProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { focus: 0.5, ink: 0.5 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.skyColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.skyColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own ? 0 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A sunny city park with a fountain, two cyclists on a curving path, blossoming trees, a wooden bench and a glass skyline under big white clouds, drawn in coloured text characters"} />
    </div>
  );
}
