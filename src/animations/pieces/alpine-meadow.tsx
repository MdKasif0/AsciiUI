"use client";
// AsciiUI · Alpine meadow · https://asciiui.site/animations/alpine-meadow
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, curve, flower, foliage, fontOf, glow, grass, groundOf, lerp, limb, noise, paintedField, RAMPS, random, rock, smooth, tree, under, type Brush, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "alpine-meadow",
  name: "Alpine meadow",
  job: "Hero backgrounds",
  use: "Evening light on a mountain meadow full of wild flowers",
  description: "A high valley at golden hour in fine coloured characters: pink limestone peaks, a stone hut, golden oaks, and row upon row of daisies, scabious and poppies that sway in the wind and lean away from your pointer. The wide pale sky is yours for a short headline.",
  tags: ["mountain", "meadow", "flowers", "nature", "sunset", "calm", "landscape", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3,
  fps: 60,
  layers: ["Scene"],
} as const;

export type AlpineMeadowProps = PieceProps & {
  /** How hard the wind blows in the flowers and the trees, 0 to 2. */
  wind?: number;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The sky behind the characters. */
  skyColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { wind: 1, wash: 0.5, skyColor: "#F3E4E4" };

type Live = AlpineMeadowProps & typeof defaults;

const CRAG = ["#75667A", "#A08C96", "#CDB1AC", "#F2D2C2", "#FFEDE0"];
const LAWN = ["#1C3A17", "#3E6420", "#7D8F28", "#CDB13A", "#F7DC72"];
const SHADE = ["#142C16", "#28491F", "#456B2A", "#7F9440"];
const GOLD = ["#3A2612", "#6E4312", "#B06E18", "#E3A02C", "#FFD568"];
const peak = curve([[-100, 172], [0, 192], [36, 200], [70, 224], [104, 204], [128, 220], [146, 226], [172, 190], [200, 184], [222, 168], [246, 164], [270, 170], [296, 200], [318, 232], [352, 282], [388, 318], [420, 356], [452, 402], [474, 448], [496, 494], [530, 520], [556, 566], [574, 608], [600, 640]]);
const spur = curve([[-100, 236], [0, 252], [30, 268], [62, 300], [88, 344], [118, 392], [160, 430], [600, 640]]);
const slope = curve([[-100, 262], [0, 300], [70, 352], [130, 398], [210, 420], [300, 446], [390, 496], [470, 548], [560, 604], [660, 656], [760, 696], [830, 712], [960, 742], [1700, 780]]);
const range = curve([[800, 640], [850, 622], [905, 592], [960, 552], [1030, 534], [1100, 496], [1170, 468], [1240, 432], [1282, 418], [1312, 426], [1340, 440], [1366, 424], [1392, 416], [1440, 428], [1500, 470], [1700, 520]]);
const shoulder = curve([[930, 712], [1010, 676], [1080, 632], [1180, 580], [1280, 528], [1370, 466], [1450, 402], [1530, 352], [1600, 326], [1700, 300]]);
const right = curve([[700, 736], [800, 722], [900, 700], [1000, 690], [1080, 668], [1160, 634], [1260, 590], [1360, 556], [1480, 520], [1600, 470], [1700, 440]]);
const field = curve([[-100, 712], [200, 722], [500, 738], [800, 742], [1100, 752], [1400, 764], [1700, 756]]);

/** An open poppy: petals flaring to points round a dark heart, lit through from behind. */
function poppy(b: Brush, x: number, y: number, r: number, turn: number) {
  b.save(); b.translate(x, y); b.rotate(turn);
  const petal = (a: number, w: number, h: number, dark: string, mid: string, tip: string) => {
    b.save(); b.rotate(a); b.fillStyle = blend(b, 0, 0, 0, -h * r, [[0, dark], [0.45, mid], [1, tip]]);
    b.beginPath(); b.moveTo(0, r * 0.12); b.bezierCurveTo(-w * r * 0.7, 0, -w * r * 1.1, -h * r * 0.62, -w * r * 0.18, -h * r); b.quadraticCurveTo(w * r * 0.1, -h * r * 0.9, w * r * 0.3, -h * r * 0.94); b.bezierCurveTo(w * r * 1.1, -h * r * 0.6, w * r * 0.7, 0, 0, r * 0.12); b.fill();
    b.strokeStyle = "rgba(168,48,4,.55)"; b.lineWidth = Math.max(1.6, r * 0.045); b.stroke(); b.restore();
  };
  petal(-0.36, 0.42, 1, "#A83806", "#E8650F", "#FF9A30"); petal(0.4, 0.42, 1.04, "#A83806", "#E65F0C", "#FF962C"); petal(-0.9, 0.44, 1.02, "#C24407", "#FF7F18", "#FFB648"); petal(0.94, 0.44, 1.06, "#C24407", "#FF8620", "#FFC05A"); petal(0.02, 0.5, 0.72, "#D9520A", "#FF8A22", "#FFC462");
  b.fillStyle = "#4A2408"; b.beginPath(); b.ellipse(0, r * 0.02, r * 0.2, r * 0.13, 0, 0, 6.3); b.fill(); b.restore();
}
/** A scabious seen from the side: a cushion of small lilac petals. */
function scabious(b: Brush, r: () => number, x: number, y: number, k: number, tilt = 0) {
  b.save(); b.translate(x, y); b.rotate(tilt);
  b.fillStyle = "#3A5A2A"; b.beginPath(); b.ellipse(0, k * 0.24, k * 0.34, k * 0.34, 0, 0, 6.3); b.fill();
  for (let i = 0, n = Math.round(18 + k * 0.7); i < n; i++) { const u = r() * 2 - 1, v = r(); b.fillStyle = ["#6B4FB0", "#8E6FD2", "#B496EE", "#D9C4FF"][Math.min(3, Math.floor(v * 3 + 1.2 * (1 - Math.abs(u))))]; b.beginPath(); b.ellipse(u * k, -k * 0.34 * v * Math.sqrt(1 - u * u) + k * 0.1 * Math.abs(u), k * 0.24, k * 0.13, u * 0.9, 0, 6.3); b.fill(); }
  b.restore();
}

function paint(s: Scene, o: Live) {
  const { x, t, look, c } = s, wind = clamp(o.wind, 0, 2), P = s.pointer;
  s.put(s.layer("sky", (b) => { b.fillStyle = blend(b, 0, -400, 0, 640, [[0, "#A9C0E6"], [0.38, "#C6D4EC"], [0.58, "#E6DEE6"], [0.76, "#F9DDD0"], [0.9, "#FCCFAE"], [1, "#F9BE95"]]); b.fillRect(-90, -900, 1800, 1700); glow(b, 740, 600, 420, "#FFE3BE", 0.75, 0.5); glow(b, 780, 330, 420, "#FFF4EC", 0.5, 0.6); }));
  // Far ranges, violet in the haze.
  s.put(s.layer("range", (b) => {
    b.fillStyle = blend(b, 0, 590, 0, 650, [[0, "#D9A9A8"], [1, "#EBC0A4"]]); under(b, (q) => 606 + 10 * noise(q / 60, 4), 560, 1000, 660); b.fill();
    b.fillStyle = blend(b, 0, 410, 0, 640, [[0, "#A98FA4"], [0.6, "#C79F9F"], [1, "#E2B39C"]]); under(b, range, 800, 1700, 700); b.fill(); b.save(); b.clip(); for (let i = 0; i < 120; i++) { const q = 860 + 700 * noise(i, 1), y = range(q) + 90 * noise(i, 9) ** 2; b.strokeStyle = i % 2 ? "rgba(255,206,178,.35)" : "rgba(110,86,122,.3)"; b.lineWidth = 5; b.beginPath(); b.moveTo(q, y); b.lineTo(q + 26, y + 34); b.stroke(); } b.restore();
  }), -look.x * 5);
  s.put(s.layer("shoulder", (b) => { const r = random(3); b.fillStyle = blend(b, 0, 320, 0, 620, [[0, "#A48078"], [0.35, "#7E7A5E"], [1, "#5F7A44"]]); under(b, shoulder, 930, 1700, 760); b.fill(); grass(b, r, 900, [1100, 1680], (q) => shoulder(q) + 10, 640, ["#3E5A34", "#6A7F46", "#A79060"], 9, () => 0.45); }), -look.x * 7);
  // The limestone wall, its left faces in shade and its right ones pink with evening.
  s.put(s.layer("wall", (b) => {
    const r = random(5), y = (q: number) => peak(q) + 9 * (noise(q / 11, 3) - 0.5) + 7 * (noise(q / 5, 8) - 0.5);
    under(b, y, -90, 604, 700, 4); rock(s, b, [-90, 140, 606, 660], CRAG, { grain: 64, stretch: 0.55, seed: 2, light: [0.9, -0.35], base: 0.54, contrast: 1.05 });
    b.save(); under(b, y, -90, 604, 700, 4); b.clip(); for (const [px, py, q] of [[150, 330, 90], [250, 380, 80], [60, 300, 70], [330, 440, 70], [420, 500, 60]]) glow(b, px, py, q, "#4A5A36", 0.55, 1.5); b.restore();
    under(b, spur, -90, 200, 470); rock(s, b, [-90, 230, 170, 480], CRAG, { grain: 46, stretch: 0.7, seed: 7, light: [0.8, -0.5], base: 0.58, contrast: 1.3 }); foliage(b, r, [[30, 420, 26, 12], [96, 396, 20, 10], [140, 420, 20, 9]], SHADE, { leaf: 6 });
  }), -look.x * 9);
  s.put(s.layer("slope", (b) => {
    const r = random(7);
    under(b, slope, -90, 1000, 1000); b.fillStyle = blend(b, 0, 300, 0, 760, [[0, "#C9A93A"], [0.4, "#B9A934"], [0.72, "#8FA030"], [1, "#6C8E2C"]]); b.fill(); b.save(); b.clip();
    grass(b, r, 3400, [-60, 940], slope, 770, LAWN, 10, (px, py) => 0.72 - 0.34 * smooth(20, 130, py - slope(px)) + 0.5 * (noise(px / 130, py / 46) - 0.5));
    for (const [px, py, w, h] of [[330, 596, 230, 26], [470, 640, 200, 24], [120, 560, 160, 18], [560, 690, 210, 16], [40, 640, 150, 16]]) glow(b, px, py, w, "#23431A", 0.8, h / w); for (const [px, py, w, h] of [[250, 520, 200, 22], [90, 470, 130, 20], [430, 690, 260, 20], [700, 712, 170, 14]]) glow(b, px, py, w, "#FFE27A", 0.6, h / w);
    b.restore();
    for (let i = 0; i < 34; i++) { const q = 40 + 480 * r(), y = slope(q) + 14 + 130 * r() * (1 - q / 900), k = 5 + 11 * r(); foliage(b, r, [[q, y, k * 1.5, k]], ["#1F3516", "#3F5A20", "#7E7C28"], { leaf: 5, light: [0.7, -0.7] }); }
    for (let i = 0; i < 26; i++) { const q = 20 + 540 * r(), y = slope(q) + 20 + 110 * r(), k = 6 + 14 * r(); b.beginPath(); b.ellipse(q, y, k * 1.4, k * 0.7, -0.2, 0, 6.3); rock(s, b, [q - 30, y - 20, q + 30, y + 20], ["#7D6F74", "#C6B2AC", "#FFF0E2"], { grain: 16, seed: i, light: [0.7, -0.7], base: 0.62 }); }
  }), -look.x * 12);
  s.put(s.layer("right", (b) => {
    const r = random(9);
    b.fillStyle = blend(b, 0, 620, 0, 720, [[0, "#C9B24A"], [0.5, "#A9A83A"], [1, "#7E9A34"]]); under(b, (q) => 652 + 26 * Math.sin(q / 190 + 1) * smooth(620, 900, q) + 8 * noise(q / 70, 2), 640, 1300, 800); b.fill(); grass(b, r, 900, [660, 1280], (q) => 660 + 24 * Math.sin(q / 190 + 1) * smooth(620, 900, q), 740, LAWN, 8, (px, py) => 0.75 + 0.5 * (noise(px / 90, py / 20) - 0.5));
    for (let i = 0; i < 26; i++) { const q = 700 + 210 * r(), y = 648 + 12 * r(), k = 10 + 9 * r(); foliage(b, r, [[q, y - k * 0.6, k, k * 0.9]], ["#5A3E22", "#96612A", "#D69A48"], { leaf: 5, light: [-0.7, -0.6] }); }
    under(b, right, 700, 1700, 1000); b.fillStyle = blend(b, 700, 700, 1600, 460, [[0, "#7F9632"], [0.35, "#577A2C"], [0.7, "#3A5E28"], [1, "#4B6E34"]]); b.fill(); b.save(); b.clip();
    grass(b, r, 3200, [700, 1660], right, 790, ["#132B14", "#26491D", "#4C742A", "#9DA43A", "#EBD062"], 10, (px, py) => 0.4 + 0.5 * smooth(1160, 940, px) + 0.42 * (noise(px / 110, py / 34) - 0.5) - 0.1 * smooth(0, 100, py - right(px)));
    for (const [px, py, w, h] of [[980, 712, 190, 13], [1130, 690, 120, 14], [1290, 640, 130, 12]]) glow(b, px, py, w, "#FFE06A", 0.7, h / w); b.restore();
    for (let i = 0; i < 46; i++) { const f = r(), q = 1180 + 440 * f, y = right(q) - 14 + 150 * r(), k = 5 + 13 * r(); b.beginPath(); b.ellipse(q, y, k * 1.5, k * 0.7, -0.25, 0, 6.3); rock(s, b, [q - 30, y - 20, q + 30, y + 20], ["#6B7470", "#AEB4AE", "#F0ECE4"], { grain: 14, seed: i, light: [-0.6, -0.8], base: 0.6 }); }
    foliage(b, r, [[1400, 556, 60, 26], [1470, 534, 50, 26], [1530, 576, 90, 30], [1590, 560, 60, 34], [1340, 566, 30, 14]], ["#0F2412", "#1D3B1A", "#3A5E28", "#6C7F3A"], { leaf: 7, light: [-0.5, -0.8] });
  }), -look.x * 14);
  // The hut: stone walls, slate roof.
  s.put(s.layer("hut", (b) => {
    glow(b, 250, 652, 150, "#1D3A16", 0.75, 0.16);
    const wall = (p: [number, number][], seed: number, inks: string[], base: number) => { b.beginPath(); p.forEach(([px, py], i) => (i ? b.lineTo(px, py) : b.moveTo(px, py))); b.closePath(); rock(s, b, [130, 540, 320, 660], inks, { grain: 15, stretch: 1.6, seed, light: [0.6, -0.8], base, contrast: 0.75 }); };
    wall([[137, 600], [250, 600], [250, 646], [137, 640]], 3, ["#6E6470", "#A4949A", "#D6C2BC"], 0.45); wall([[250, 600], [286, 556], [309, 600], [309, 646], [250, 646]], 5, ["#A48A78", "#E9CBAE", "#FFF1D8"], 0.66);
    b.fillStyle = blend(b, 130, 552, 180, 604, [[0, "#6A5E6E"], [0.5, "#453D50"], [1, "#2E2838"]]); b.beginPath(); b.moveTo(124, 604); b.lineTo(150, 558); b.lineTo(288, 552); b.lineTo(252, 602); b.fill(); b.fillStyle = "#574A5A"; b.beginPath(); b.moveTo(288, 552); b.lineTo(318, 602); b.lineTo(310, 604); b.lineTo(284, 562); b.fill();
    b.strokeStyle = "rgba(190,170,190,.4)"; b.lineWidth = 2; for (let i = 1; i < 6; i++) { b.beginPath(); b.moveTo(124 + 26 * (1 - i / 6), 558 + (46 * i) / 6 - 2); b.lineTo(288 - 36 * (i / 6), 552 + (50 * i) / 6); b.stroke(); }
    b.fillStyle = "#2B2430"; for (const [px, py] of [[166, 614], [204, 616], [268, 612], [290, 612]]) b.fillRect(px, py, 11, 13); b.fillStyle = "#FFD37A"; b.fillRect(206, 618, 7, 9);
  }), -look.x * 13);
  // Oaks gone gold, each stirring by itself.
  const oak = (key: string, seed: number, cx: number, foot: number, w: number, h: number, n: number) => s.warp(s.layer(key, (b) => { const r = random(seed); glow(b, cx + w * 0.3, foot + 2, w * 0.9, "#1F3D18", 0.75, 0.12); tree(b, r, cx, foot, w, h, GOLD, { n, leaf: 7, light: [0.75, -0.55], trunk: 0.2, bark: "#33210F" }); }, [cx - w * 1.2, foot - h - 30, cx + w * 1.2, foot + 24]), (y) => wind * (Math.sin(t * 0.8 + seed) * 3 + Math.sin(t * 1.9 + y / 30) * 0.8) * smooth(foot, foot - h, y) - look.x * 15);
  oak("oak far", 31, 1010, 622, 52, 50, 7); oak("oak left", 32, 612, 668, 112, 118, 13); oak("oak left 2", 33, 668, 674, 76, 92, 10); oak("oak right", 34, 1118, 664, 148, 140, 18);
  // Cloud shadows crossing the slopes, and warm light under the pointer.
  x.save(); x.globalCompositeOperation = "multiply"; for (let i = 0; i < 3; i++) { const f = (t * 0.012 * (0.5 + 0.5 * wind) + i / 3) % 1; glow(x, -250 + 2100 * f, 640 - 60 * Math.cos(f * 6.28), 270, "#6D8A5A", 0.5 * Math.sin(f * 3.14), 0.26); } x.globalCompositeOperation = "soft-light"; if (P.inside && P.y > 420) glow(x, P.x, P.y, 220, "#FFF0B0", 0.9, 0.5); x.restore();

  // The meadow at our feet, row upon row of flowers, nearer ones larger and swaying further.
  s.put(s.layer("field", (b) => { const r = random(41); under(b, field, -90, 1700, 1000); b.fillStyle = blend(b, 0, 712, 0, 900, [[0, "#8E9A34"], [0.25, "#56792B"], [1, "#183216"]]); b.fill(); grass(b, r, 3400, [-60, 1660], (q) => field(q) - 5, 930, ["#12290F", "#2B4F1B", "#5C8428", "#B9B23F", "#F2DC7A"], 20, (px, py) => 0.7 - 0.5 * smooth(0, 150, py - field(px))); }), -look.x * 20);
  const row = (key: string, seed: number, y0: number, y1: number, n: number, k: number, far: number) => s.warp(s.layer(key, (b) => {
    const r = random(seed);
    for (let i = 0; i < n; i++) {
      const q = -60 + 1720 * r(), y = lerp(y0, y1, r()) + field(q) - 742, z = k * (0.7 + 0.6 * r()), kind = r(), tall = 22 + z * 1.6;
      b.strokeStyle = i % 2 ? "#2F5420" : "#557A2A"; b.lineWidth = Math.max(2, z * 0.16); b.beginPath(); b.moveTo(q, y); b.quadraticCurveTo(q + 4, y + tall * 0.6, q - 3, y + tall * 1.5); b.stroke();
      if (kind < 0.44) flower(b, q, y, z, "#FFFFFF", "#E6DDE6", "#F2B632", { n: 9, turn: r() * 6, squash: 0.5 + 0.3 * r(), wide: 0.24 }); else if (kind < 0.84) scabious(b, r, q, y, z * 0.86, (r() - 0.5) * 0.4); else poppy(b, q, y + z * 0.5, z * 1.1, (r() - 0.5) * 0.4);
    }
  }), (y) => wind * far * (Math.sin(t * 1.2 + y / 60 + seed) + 0.4 * Math.sin(t * 2.6 + y / 24)) * smooth(960, 700, y) - look.x * (20 + far * 4));
  row("row 1", 42, 742, 764, 190, 6, 0.8); row("row 2", 43, 762, 796, 130, 9, 1.4); row("row 3", 44, 796, 842, 76, 13, 2.4); row("row 4", 45, 846, 896, 40, 17, 3.4);
  const close = (key: string, at: number, lean: number, fn: (b: Brush, r: () => number) => void) => s.warp(s.layer(key, (b) => fn(b, random(at))), (y) => wind * lean * (Math.sin(t * 0.95 + at) + 0.35 * Math.sin(t * 2.2 + at * 2)) * smooth(960, 660, y) + 26 * s.near(at, 780, 190) * (at > P.x ? 1 : -1) * smooth(960, 660, y) - look.x * 46);
  const stem = (b: Brush, px: number, py: number, w = 7) => { b.fillStyle = "#47702A"; limb(b, px, py, px - 8, 930, w, w * 1.3, 8); };
  close("blades", 60, 10, (b, r) => { for (let i = 0; i < 46; i++) { const q = i < 26 ? -30 + 440 * r() : 1240 + 400 * r(), h = 70 + 190 * r() ** 1.6; b.fillStyle = blend(b, 0, 900 - h, 0, 900, [[0, "#C7B94A"], [0.35, "#6E9030"], [1, "#1C3C16"]]); limb(b, q, 920, q + 34 * (r() - 0.4), 900 - h, 11 + 5 * r(), 1.4, 14 * (r() - 0.5)); } });
  close("tall lilac", 442, 11, (b, r) => { stem(b, 442, 706); scabious(b, r, 442, 702, 38); stem(b, 466, 786, 9); scabious(b, r, 466, 782, 56, 0.06); stem(b, 206, 784); scabious(b, r, 206, 782, 24, -0.1); stem(b, 18, 750, 8); scabious(b, r, 14, 752, 40); });
  close("poppies left", 116, 12, (b) => { stem(b, 116, 752); poppy(b, 116, 760, 52, 0.1); stem(b, 318, 730); poppy(b, 320, 736, 42, -0.12); });
  close("big poppy", 642, 13, (b) => { stem(b, 646, 850, 11); poppy(b, 642, 860, 96, 0.05); stem(b, 1032, 866, 8); poppy(b, 1034, 872, 34, 0.2); stem(b, 1394, 794, 7); poppy(b, 1392, 802, 34, -0.1); });
  close("leaning lilac", 1180, 14, (b, r) => { stem(b, 1250, 752, 9); scabious(b, r, 1252, 748, 42, -0.12); stem(b, 1160, 800, 11); scabious(b, r, 1156, 798, 62, -0.08); });
  close("big daisy", 1390, 12, (b) => { stem(b, 1396, 830, 10); flower(b, 1390, 822, 122, "#FFFFFF", "#EADFE6", "#F0B22E", { n: 13, turn: 0.1, squash: 0.2, wide: 0.17 }); flower(b, 936, 806, 62, "#FFFDF8", "#EADFE6", "#F0B22E", { n: 11, turn: 0.3, squash: 0.2, wide: 0.19 }); });
  // Seeds and small wings in the low sun.
  for (let i = 0; i < 34; i++) { const h = c.hash(i, 1), g = c.hash(i, 2), f = (h + t * (0.008 + 0.012 * g) * (0.4 + 0.6 * wind)) % 1; glow(x, -40 + 1700 * f, 560 + 300 * g + 26 * Math.sin(t * 0.7 + i * 2), 5 + 5 * h, "#FFF6D8", 0.9); }
  for (let i = 0; i < 4; i++) { const a = t * (0.35 + 0.1 * i) + i * 2, q = 320 + i * 330 + 110 * Math.sin(a) + 30 * Math.sin(a * 2.7), y = 712 + 40 * Math.sin(a * 1.6 + i) - 14 * i, f = Math.abs(Math.sin(t * 9 + i)); x.fillStyle = i % 2 ? "#FFFDF4" : "#FFB13E"; for (const k of [-1, 1]) { x.beginPath(); x.ellipse(q + k * 6 * f, y - 3, 7 * f + 1.5, 8, k * 0.5, 0, 6.3); x.fill(); } }
}

export default function AlpineMeadow(props: AlpineMeadowProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { ink: 0.45 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.skyColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.skyColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own ? 0 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A mountain valley at golden hour with pink limestone peaks, a stone hut, golden trees and a meadow of poppies, daisies and lilac flowers, drawn in coloured text characters"} />
    </div>
  );
}
