"use client";
// AsciiUI · River cabin · https://asciiui.site/animations/river-cabin
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, clouds, curve, foliage, fontOf, glow, grass, groundOf, lerp, noise, paintedField, pine, RAMPS, random, rgba, rock, smooth, trace, tree, under, type Brush, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "river-cabin",
  name: "River cabin",
  job: "Hero backgrounds",
  use: "A log cabin above a winding river in autumn",
  description: "An autumn valley painted like an old travel poster in coloured characters: a log cabin with lit windows and a smoking chimney, scarlet and amber trees, blue hills, and a river that glitters as it runs past. The sky stays calm for your headline.",
  tags: ["cabin", "river", "autumn", "travel", "forest", "nature", "cosy", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4,
  fps: 60,
  layers: ["Scene"],
} as const;

export type RiverCabinProps = PieceProps & {
  /** How hard the wind blows in the trees and the leaves, 0 to 2. */
  wind?: number;
  /** How fast the river runs, 0 (still) to 2. */
  flow?: number;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The sky behind the characters. */
  skyColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { wind: 1, flow: 1, wash: 0.5, skyColor: "#FAF3E6" };

type Live = RiverCabinProps & typeof defaults;

const SCARLET = ["#4E0F0C", "#97200F", "#D43E1C", "#F46C32", "#FFB070"], AMBER = ["#6A3206", "#B4620C", "#EA9A1C", "#FFC848", "#FFEE9E"], RUST = ["#5E2208", "#A84A10", "#E2781F", "#FFA64A", "#FFD894"], OLIVE = ["#2E3E0E", "#6A7A18", "#A9A828", "#DCCB46", "#F8EE94"], SPRUCE = ["#0A2118", "#16382A", "#2C5A3C", "#5E8450", "#A3A85E"], MIST = ["#2E5A5E", "#4E7C78", "#7DA192", "#B3BE9E"], TURF = ["#24441A", "#56701C", "#9A9A24", "#DCC03C", "#FBE886"];
const farHill = curve([[640, 640], [740, 622], [830, 596], [893, 583], [960, 596], [1030, 598], [1120, 580], [1200, 556], [1253, 548], [1310, 562], [1390, 584], [1500, 600], [1700, 596]]), midHill = curve([[560, 640], [640, 610], [720, 606], [820, 616], [920, 634], [1020, 664], [1140, 684], [1300, 690], [1700, 680]]), wood = curve([[600, 700], [720, 692], [860, 700], [1000, 696], [1200, 690], [1700, 700]]);
const left = curve([[-100, 668], [0, 676], [120, 668], [270, 652], [400, 662], [520, 682], [645, 704], [800, 726], [930, 744], [1060, 764], [1120, 776]]), right = curve([[700, 826], [760, 804], [860, 788], [980, 776], [1120, 764], [1291, 748], [1420, 732], [1700, 704]]);
/** The river, bank to bank, from the far bend to our feet. */
const BANKS: readonly (readonly [number, number])[] = [[1032, 754], [968, 762], [840, 780], [690, 792], [560, 802], [508, 822], [520, 860], [470, 905], [430, 940], [1480, 940], [1400, 898], [1210, 872], [1010, 858], [830, 838], [762, 822], [800, 804], [930, 786], [1060, 772], [1140, 758], [1090, 751]];

function cabin(s: Scene, b: Brush) {
  const quad = (ink: string | CanvasGradient, ...p: number[]) => { b.fillStyle = ink; b.beginPath(); for (let i = 0; i < p.length; i += 2) b.lineTo(p[i], p[i + 1]); b.closePath(); b.fill(); }, r = random(4);
  glow(b, 380, 690, 190, "#26401A", 0.7, 0.12);
  quad("#4A2E1E", 268, 626, 402, 620, 402, 678, 270, 680); quad(blend(b, 400, 0, 494, 0, [[0, "#B0764A"], [1, "#7E4E30"]]), 402, 620, 446, 566, 492, 622, 492, 690, 402, 690);
  for (let i = 0; i < 8; i++) { b.strokeStyle = "rgba(36,18,10,.7)"; b.lineWidth = 2.4; b.beginPath(); b.moveTo(268, 628 + i * 7.4); b.lineTo(402, 624 + i * 8); b.lineTo(492, 624 + i * 9); b.stroke(); b.strokeStyle = "rgba(226,166,110,.42)"; b.beginPath(); b.moveTo(268, 631 + i * 7.4); b.lineTo(402, 627 + i * 8); b.lineTo(492, 627 + i * 9); b.stroke(); }
  quad("#8A7F78", 318, 540, 346, 540, 346, 592, 318, 592); quad("#B9AEA4", 318, 540, 330, 540, 330, 592, 318, 592); quad("#5A524E", 313, 534, 351, 534, 351, 543, 313, 543);
  quad(blend(b, 0, 566, 0, 634, [[0, "#7A8688"], [0.5, "#4E5A60"], [1, "#2E3840"]]), 304, 570, 448, 560, 408, 628, 252, 636); quad("#3A2A24", 448, 558, 456, 562, 508, 630, 496, 634, 447, 574, 410, 632, 400, 628);
  for (let i = 0; i < 90; i++) { const u = r(), v = r(); b.fillStyle = r() > 0.5 ? "rgba(190,206,204,.4)" : "rgba(20,28,34,.4)"; b.fillRect(304 - 50 * v + u * (146 + 8 * v), 572 + 58 * v - 9 * u, 11, 3); }
  for (const [q, y, w, h] of [[302, 640, 30, 24], [430, 634, 34, 38], [438, 590, 16, 16]]) { quad("#2A1810", q - 3, y - 3, q + w + 3, y - 3, q + w + 3, y + h + 3, q - 3, y + h + 3); quad(blend(b, 0, y, 0, y + h, [[0, "#FFF0A8"], [1, "#FFB03A"]]), q, y, q + w, y, q + w, y + h, q, y + h); b.fillStyle = "rgba(70,34,14,.85)"; b.fillRect(q + w / 2 - 1.5, y, 3, h); b.fillRect(q, y + h / 2 - 1.5, w, 3); }
  b.strokeStyle = "#6E4A2E"; b.lineWidth = 4; for (let i = 0; i < 13; i++) { const q = 396 + i * 21, y = 690 + i * 2.7; b.beginPath(); b.moveTo(q, y - 20); b.lineTo(q, y + 3); b.stroke(); } b.lineWidth = 3.4; for (const d of [-16, -7]) { b.beginPath(); b.moveTo(388, 689 + d); b.lineTo(656, 723 + d); b.stroke(); }
}

function paint(s: Scene, o: Live) {
  const { x, t, look, c } = s, wind = clamp(o.wind, 0, 2), flow = clamp(o.flow, 0, 2), P = s.pointer;
  s.put(s.layer("sky", (b) => {
    s.shade(b, [-90, -900, 1690, 720], (px, py, k) => { const teal = Math.exp(-(((px + 60) / 620) ** 2) - ((py + 40) / 420) ** 2), warm = Math.exp(-(((px - 1500) / 640) ** 2) - ((py - 520) / 330) ** 2), low = smooth(200, 640, py), dot = 0.5 + 0.5 * Math.sin((px + py * 0.5) / 5.2) * Math.sin((py - px * 0.2) / 6.4); k[0] = 249 - 70 * teal * (0.8 + 0.4 * dot) + 4 * warm; k[1] = 243 - 22 * teal * (0.8 + 0.4 * dot) - 14 * low - 26 * warm * (0.8 + 0.4 * dot); k[2] = 232 - 6 * teal - 34 * low - 62 * warm * (0.8 + 0.4 * dot); k[3] = 1; });
    glow(b, 1280, 580, 420, "#FFD79A", 0.7, 0.5); glow(b, 820, 250, 520, "#FFFAF0", 0.7, 0.6);
  }), -look.x * 3);
  s.put(s.layer("cloud left", (b) => { clouds(s, b, [[150, 236, 100, 50], [220, 250, 90, 40], [70, 300, 130, 56], [250, 300, 80, 30], [20, 330, 130, 60], [160, 330, 130, 36]], ["#E3CFBE", "#FBEEDC", "#FFFDF6"], { seed: 3, grain: 66 }); }), 40 * Math.sin(t * 0.035 * (0.4 + wind)) - look.x * 6);
  s.put(s.layer("cloud right", (b) => { clouds(s, b, [[1560, 400, 130, 60], [1450, 440, 120, 44], [1360, 470, 100, 34], [1230, 500, 120, 32], [1130, 520, 70, 18], [1500, 480, 200, 40]], ["#EBB88E", "#FCDDB8", "#FFF9EA"], { seed: 5, grain: 60 }); clouds(s, b, [[900, 548, 130, 16], [1010, 556, 90, 14], [800, 560, 80, 12]], ["#F3D3B4", "#FBE6CC", "#FFF8EA"], { seed: 7, grain: 40, ragged: 1.4, alpha: 0.85 }); }), -46 * Math.sin(t * 0.03 * (0.4 + wind) + 0.4) - look.x * 9);
  s.put(s.layer("hills", (b) => {
    const r = random(6);
    for (const [f, x0, top, low, tone] of [[farHill, 640, "#A3A0B4", "#E8C6B0", "#8A89A6"], [midHill, 560, "#5E86A0", "#A9B9AE", "#3E6A86"]] as const) { under(b, f, x0, 1700, 760); b.fillStyle = blend(b, 0, 550, 0, 700, [[0, top], [1, low]]); b.fill(); b.save(); b.clip(); for (let i = 0; i < 520; i++) { const q = x0 + (1700 - x0) * r(), y = f(q) + 90 * r() ** 1.6; b.fillStyle = rgba(r() > 0.45 ? tone : "#F6DCC0", 0.28); b.beginPath(); b.ellipse(q, y, 12, 4, 0.3, 0, 6.3); b.fill(); } b.restore(); }
    under(b, (q) => wood(q) - 6 * noise(q / 14, 3), 600, 1700, 800); b.fillStyle = "#6E9488"; b.fill(); foliage(b, r, Array.from({ length: 60 }, (_, i) => { const q = 620 + i * 18; return [q, wood(q) - 5 - 8 * r(), 15, 17] as const; }), MIST, { leaf: 5, light: [0.5, -0.8] }); for (const [q, h] of [[646, 60], [668, 76], [690, 54], [1224, 66], [1252, 88], [1276, 70], [1298, 56]]) pine(b, r, q, 716, h, h * 0.52, ["#1E4644", "#356660", "#6A9078"], 0.8);
    b.fillStyle = blend(b, 0, 706, 0, 780, [[0, "#C9C268"], [1, "#8E9A34"]]); under(b, (q) => 720 + 10 * noise(q / 60, 1) + 14 * smooth(1000, 760, q), 700, 1500, 800); b.fill(); grass(b, r, 700, [720, 1440], (q) => 722 + 14 * smooth(1000, 760, q), 780, TURF, 7, () => 0.8);
  }), -look.x * 7);

  // Trees stirring on both sides, the far ones first.
  const stand = (key: string, seed: number, foot: number, high: number, par: number, k: number, fn: (b: Brush, r: () => number) => void) => s.warp(s.layer(key, (b) => fn(b, random(seed))), (y) => wind * (Math.sin(t * 0.75 + seed) * k + Math.sin(t * 1.9 + y / 32 + seed) * 0.9) * smooth(foot, foot - high, y) - look.x * par);
  stand("behind", 11, 660, 260, 11, 3.4, (b, r) => { tree(b, r, 10, 660, 220, 290, RUST, { n: 22, leaf: 8, light: [0.6, -0.75], bark: "#3E2412" }); tree(b, r, 352, 640, 156, 172, OLIVE, { n: 17, leaf: 7.4, light: [0.6, -0.75], bark: "#3E2C14" }); tree(b, r, 262, 660, 160, 180, SCARLET, { n: 17, leaf: 7.4, light: [0.6, -0.75], bark: "#3E1A12" }); pine(b, r, 520, 676, 96, 52, SPRUCE, 0.8); foliage(b, r, [[566, 660, 34, 38], [540, 676, 40, 24], [500, 664, 34, 30]], OLIVE, { leaf: 6 }); foliage(b, r, [[236, 640, 50, 40], [200, 650, 50, 34]], ["#4E2A0C", "#8E5612", "#C98A24", "#EFC055"], { leaf: 6.6 }); pine(b, r, 143, 672, 340, 220, SPRUCE, 0.8); });
  s.put(s.layer("left hill", (b) => {
    const r = random(13);
    under(b, left, -90, 1120, 1000); b.fillStyle = blend(b, 0, 650, 0, 900, [[0, "#D6B93A"], [0.35, "#8F9226"], [1, "#2A4A1A"]]); b.fill(); grass(b, r, 4200, [-60, 1110], left, 920, TURF, 11, (px, py) => 0.92 - 0.75 * smooth(20, 200, py - left(px)) + 0.5 * (noise(px / 120, (py - left(px)) / 24) - 0.5));
    for (const [q, y, w] of [[260, 742, 260], [90, 790, 230], [520, 748, 190], [360, 800, 200], [760, 758, 130]]) glow(b, q, y, w, "#1E3A14", 0.62, 0.075); for (const [q, y, w] of [[440, 716, 230], [640, 734, 190], [200, 716, 160]]) glow(b, q, y, w, "#FFE77A", 0.5, 0.06);
  }), -look.x * 13);
  s.put(s.layer("cabin", (b) => cabin(s, b)), -look.x * 13);
  for (let i = 0; i < 16; i++) { const f = (i / 16 + t * 0.045) % 1, w = 26 * wind * f; glow(x, 332 - look.x * 13 + w * 2.2 + 12 * Math.sin(f * 7 + t * 0.4), 532 - 170 * f, 11 + 40 * f, "#F6EDE6", 0.62 * (1 - f) * smooth(0, 0.08, f)); }
  glow(x, 317 - look.x * 13, 652, 40, "#FFC65A", 0.32 + 0.06 * Math.sin(t * 2.3)); glow(x, 447 - look.x * 13, 654, 52, "#FFC65A", 0.36 + 0.06 * Math.sin(t * 1.9 + 1));
  stand("front left", 15, 730, 200, 15, 3, (b, r) => { tree(b, r, 590, 712, 156, 176, AMBER, { n: 18, leaf: 7.4, light: [0.6, -0.75], trunk: 0.24, bark: "#3E2412" }); tree(b, r, 790, 730, 126, 112, AMBER, { n: 14, leaf: 6.6, light: [0.6, -0.75], trunk: 0.22, bark: "#3E2412" }); pine(b, r, 936, 752, 66, 46, SPRUCE, 0.8); glow(b, 118, 742, 110, "#1E3A14", 0.7, 0.12); tree(b, r, 116, 744, 204, 178, SCARLET, { n: 20, leaf: 7.8, light: [0.6, -0.75], trunk: 0.18, bark: "#3A1610" }); foliage(b, r, [[214, 722, 40, 28], [256, 744, 40, 24], [298, 762, 30, 18]], SCARLET, { leaf: 6.4, light: [0.6, -0.75] }); foliage(b, r, [[330, 760, 40, 24], [366, 778, 30, 18]], AMBER, { leaf: 6.4, light: [0.6, -0.75] }); });

  // The river: sky and dark water drawn out along the current, with the sun breaking on it.
  x.save(); trace(x, BANKS, true); x.clip();
  s.shade(x, [420, 740, 1500, 900], (px, py, k) => { const d = (py - 750) / 150, run = t * flow * (0.5 + 1.1 * d), n = noise(px / (34 + 96 * d) - run * 0.5, py / (2.6 + 8 * d) - run * 0.25), m = noise(px / 30 + run, py / (3 + 4 * d) + 9), dark = smooth(0.48, 0.7, n), f = smooth(0.74, 0.92, noise(px / (18 + 30 * d) - run * 1.3, py / (2.6 + 3 * d) + 30)) * (0.4 + 0.6 * m); k[0] = lerp(218, 54, dark * 0.86) + 150 * f; k[1] = lerp(230, 92, dark * 0.86) + 130 * f; k[2] = lerp(226, 104, dark * 0.86) + 100 * f; k[3] = 1; });
  x.restore();
  if (P.inside && P.y > 750) { x.save(); trace(x, BANKS, true); x.clip(); for (const q of [0, 0.5]) { const f = (t * 0.8 + q) % 1; x.strokeStyle = `rgba(255,250,232,${0.9 * (1 - f) * s.near(P.x, P.y, 1)})`; x.lineWidth = 4; x.beginPath(); x.ellipse(P.x, P.y, 10 + 90 * f, 3 + 24 * f, 0, 0, 6.3); x.stroke(); } x.restore(); }
  s.put(s.layer("banks", (b) => {
    const r = random(17);
    // The right bank, then the near left one, each with a dark wet edge.
    b.beginPath(); b.moveTo(1140, 757); for (const [q, y] of [[1060, 772], [930, 786], [800, 804], [762, 822], [830, 838], [1010, 858], [1210, 872], [1400, 898], [1480, 940], [1700, 940], [1700, 690]] as const) b.lineTo(q, y); for (let q = 1700; q >= 1140; q -= 20) b.lineTo(q, right(q)); b.closePath(); b.fillStyle = blend(b, 0, 712, 0, 900, [[0, "#C9B038"], [0.4, "#82892A"], [1, "#22401A"]]); b.fill(); b.strokeStyle = "rgba(34,44,18,.8)"; b.lineWidth = 6; b.beginPath(); for (const [q, y] of [[930, 787], [800, 805], [762, 823], [830, 840], [1010, 860], [1210, 874], [1400, 900]] as const) b.lineTo(q, y); b.stroke();
    const edge = curve([[760, 834], [830, 846], [1010, 866], [1210, 880], [1400, 908], [1700, 960]]), top = (q: number) => Math.max(right(q), q < 800 ? 814 : 0);
    grass(b, r, 3600, [770, 1660], top, (q) => Math.min(918, edge(q) - 6), TURF, 11, (px, py) => 0.95 - 0.72 * smooth(10, 130, py - right(px)) + 0.5 * (noise(px / 110, (py - right(px)) / 22) - 0.5)); grass(b, r, 520, [764, 1420], (q) => edge(q) - 6, edge, ["#22380F", "#5E6A1C", "#C9AE44"], 14, () => 0.5); for (const [q, y, w] of [[1240, 790, 210], [1420, 800, 200], [1100, 806, 150], [1540, 850, 170]]) glow(b, q, y, w, "#1C3812", 0.62, 0.07);
    grass(b, r, 1100, [-60, 520], (q) => 850 + 0.05 * Math.max(0, q), 930, ["#122A10", "#28481A", "#5E7222", "#A9A034"], 17, () => 0.42);
    const stone = (cx: number, cy: number, w: number, h: number, seed: number) => { b.fillStyle = "rgba(20,34,30,.55)"; b.beginPath(); b.ellipse(cx, cy + h * 0.9, w * 1.12, h * 0.34, 0, 0, 6.3); b.fill(); trace(b, [[cx - w, cy + h * 0.9], [cx - w * 0.86, cy - h * 0.1], [cx - w * 0.36, cy - h * 0.84], [cx + w * 0.24, cy - h], [cx + w * 0.8, cy - h * 0.3], [cx + w, cy + h * 0.9]], true); rock(s, b, [cx - w - 4, cy - h - 4, cx + w + 4, cy + h + 4], ["#3A3230", "#74665E", "#B7A392", "#F3DCC0"], { grain: Math.max(12, w * 0.5), seed, light: [0.5, -0.85], base: 0.5 }); };
    stone(434, 856, 88, 48, 3); stone(464, 812, 32, 15, 4); stone(806, 794, 20, 9, 5); stone(1086, 852, 40, 17, 6); stone(1202, 862, 28, 11, 7); stone(1266, 852, 46, 22, 8); stone(1344, 872, 36, 15, 9); stone(560, 884, 26, 11, 10);
  }), -look.x * 18);
  stand("right", 19, 750, 280, 20, 4, (b, r) => { glow(b, 1480, 760, 190, "#1A3410", 0.75, 0.1); tree(b, r, 1590, 736, 150, 200, SCARLET, { n: 14, leaf: 7.6, light: [-0.6, -0.75] }); pine(b, r, 1576, 720, 214, 110, SPRUCE, -0.8); pine(b, r, 1490, 756, 328, 218, SPRUCE, -0.8); tree(b, r, 1360, 768, 172, 206, SCARLET, { n: 20, leaf: 7.8, light: [-0.6, -0.75], trunk: 0.24, bark: "#3A1610" }); foliage(b, r, [[1470, 742, 60, 28], [1420, 756, 44, 22], [1540, 744, 50, 24]], SCARLET, { leaf: 6.8, light: [-0.6, -0.75] }); foliage(b, r, [[1310, 776, 40, 22]], RUST, { leaf: 6.4, light: [-0.6, -0.75] }); });
  s.warp(s.layer("flowers", (b) => { const r = random(23); for (let i = 0; i < 60; i++) { const q = -30 + 240 * r() ** 1.2, h = 50 + 150 * r(); b.strokeStyle = "#3E4A16"; b.lineWidth = 3; b.beginPath(); b.moveTo(q, 910); b.quadraticCurveTo(q + 6, 900 - h * 0.5, q + 16 * (r() - 0.4), 900 - h); b.stroke(); for (let j = 0; j < 5; j++) { b.fillStyle = [RUST[3], AMBER[3], SCARLET[3], AMBER[2]][Math.floor(r() * 4)]; b.beginPath(); b.ellipse(q + 26 * (r() - 0.4), 900 - h + 34 * r(), 5 + 4 * r(), 4 + 3 * r(), 0, 0, 6.3); b.fill(); } } }), (y) => (wind * (Math.sin(t * 1.1 + y / 50) * 6 + Math.sin(t * 2.4) * 2) + 22 * s.near(110, 830, 240) * (P.x > 110 ? -1 : 1)) * smooth(910, 740, y) - look.x * 34);
  // Leaves on the air.
  for (let i = 0; i < 34; i++) { const h = c.hash(i, 1), g = c.hash(i, 2), f = (h + t * (0.03 + 0.03 * g) * (0.5 + 0.5 * wind)) % 1, side = i % 2, q = (side ? 1240 : -20) + 420 * g + (side ? -1 : 1) * f * 300 * wind + 24 * Math.sin(f * 16 + i), y = 440 + 420 * f; x.globalAlpha = smooth(1, 0.85, f) * smooth(0, 0.06, f); x.fillStyle = [SCARLET[3], AMBER[3], RUST[3]][i % 3]; x.beginPath(); x.ellipse(q, y, 6.4, 2 + 3 * Math.abs(Math.sin(t * 3 + i)), t * 1.4 + i, 0, 6.3); x.fill(); } x.globalAlpha = 1;
}

export default function RiverCabin(props: RiverCabinProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { focus: 0.4, ink: 0.55 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.skyColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.skyColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own ? 0 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A log cabin with lit windows on a hill above a winding river, among red and gold autumn trees and dark spruces, drawn in coloured text characters"} />
    </div>
  );
}
