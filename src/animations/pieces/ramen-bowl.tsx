"use client";
// AsciiUI · Ramen bowl · https://asciiui.site/animations/ramen-bowl
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, fbm, fontOf, glow, groundOf, lerp, noise, paintedField, RAMPS, random, rgb, smooth, type Brush, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "ramen-bowl",
  name: "Ramen bowl",
  job: "Hero backgrounds",
  use: "A steaming bowl of ramen in front of one giant word",
  description: "A blue and white bowl of ramen, painted in coloured characters: noodles, pork, a soft egg, bamboo and fish cake in clear broth. Steam curls up and bends round your pointer, oil rings wander, and cherry petals fall. The word and the broth are yours, so one scene can serve a whole menu.",
  tags: ["ramen", "food", "noodles", "restaurant", "steam", "japan", "warm", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4,
  fps: 60,
  layers: ["Scene"],
} as const;

export type RamenBowlProps = PieceProps & {
  /** How much it steams, 0 (gone cold) to 2. */
  steam?: number;
  /** The colour of the broth. */
  broth?: string;
  /** The giant word behind the bowl, best at three to seven letters. Empty for none. */
  word?: string;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The warm paper behind the characters. */
  paperColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { steam: 1, broth: "#6A2408", word: "SHOYU", wash: 0.6, paperColor: "#F7DFC6" };

type Live = RamenBowlProps & typeof defaults;

const BX = 844, BY = 536, RX = 311, RY = 191, SX = 847, SY = 562, SRX = 264, SRY = 158; // the rim, and the soup inside it
const oval = (b: Brush, x: number, y: number, rx: number, ry: number, turn = 0) => { b.beginPath(); b.ellipse(x, y, rx, ry, turn, 0, 6.2832); };

/** Overlapping waves, three rings each, printed faintly on the paper. */
function waves(b: Brush, x0: number, y0: number, cols: number, rows: number, r: number, a: number, fade: (px: number, py: number) => number) {
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = x0 + (i + (j % 2) / 2) * r * 2, y = y0 + j * r * 0.52, k = fade(x, y); if (k < 0.04) continue; for (const [q, w] of [[1, 7], [0.66, 6.4], [0.32, 6]] as const) { b.strokeStyle = `rgba(255,240,220,${a * k})`; b.lineWidth = w; b.beginPath(); b.arc(x, y, r * q, Math.PI, 6.2832); b.stroke(); } }
}
function blossom(b: Brush, x: number, y: number, r: number, turn: number) {
  for (let i = 0; i < 5; i++) { const a = turn + (i / 5) * 6.283; b.save(); b.translate(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.46); b.rotate(a); b.fillStyle = blend(b, -r * 0.5, 0, r * 0.6, 0, [[0, "#EE9C9A"], [0.5, "#FBDAD2"], [1, "#FFF7F0"]]); oval(b, 0, 0, r * 0.56, r * 0.44); b.fill(); b.strokeStyle = "rgba(190,110,100,.5)"; b.lineWidth = 1.8; b.stroke(); b.restore(); }
  b.fillStyle = "#C8584E"; oval(b, x, y, r * 0.17, r * 0.16); b.fill(); for (let i = 0; i < 6; i++) { const a = turn + 0.5 + i; b.fillStyle = "#E9A63C"; oval(b, x + Math.cos(a) * r * 0.32, y + Math.sin(a) * r * 0.3, 2.4, 2.2); b.fill(); }
}

/** The bowl: a white foot and body, a rim, and blue waves up its inside wall. */
function bowl(s: Scene, b: Brush) {
  b.beginPath(); b.moveTo(BX - RX, BY + 4); b.bezierCurveTo(BX - RX + 8, 690, 680, 752, 742, 772); b.quadraticCurveTo(744, 800, 848, 802); b.quadraticCurveTo(948, 800, 952, 772); b.bezierCurveTo(1010, 752, BX + RX - 6, 690, BX + RX, BY + 4); b.closePath(); b.save(); b.clip();
  s.shade(b, [530, 530, 1160, 806], (px, py, k) => { const u = (px - BX) / RX, v = (py - BY) / 260, l = clamp(0.98 - 0.36 * smooth(-0.2, 1.05, u) - 0.42 * smooth(0.3, 1, v) - 0.3 * smooth(-0.86, -1.02, u) + 0.12 * Math.exp(-(((u + 0.52) / 0.16) ** 2)) - 0.22 * Math.exp(-(((py - 768) / 10) ** 2)) - 0.2 * smooth(0.5, 0.2, v) * smooth(0.98, 0.9, (u * u + ((py - BY) / RY) ** 2))), w = 0.22 * smooth(0.55, 1, v); k[0] = lerp(108, 255, l) + 20 * w; k[1] = lerp(84, 250, l) - 10 * w; k[2] = lerp(74, 240, l) - 40 * w; k[3] = 1; });
  b.restore(); b.strokeStyle = "#5672B4"; b.lineWidth = 5; b.beginPath(); b.ellipse(BX, BY + 13, RX - 3, RY, 0, 0.12, Math.PI - 0.12); b.stroke();
  oval(b, BX, BY, RX, RY); b.fillStyle = blend(b, BX - RX, 0, BX + RX, 0, [[0, "#FFFFFF"], [0.6, "#FBF4EA"], [1, "#E2D3C4"]]); b.fill();
  oval(b, BX, BY + 2, RX - 11, RY - 9); b.save(); b.clip();
  s.shade(b, [530, 340, 1160, 740], (px, py, k) => {
    const a = Math.atan2((py - BY) / RY, (px - BX) / RX), d = Math.hypot((px - BX) / RX, (py - BY) / RY), row = (1 - d) * 11, j = Math.floor(row), q = ((a / 6.2832) * 46 + (j % 2) / 2) % 1, e = Math.hypot((((q + 1) % 1) - 0.5) * 2, (row - j) * 0.9), ring = 0.5 + 0.5 * Math.cos(e * 13), side = 0.72 + 0.28 * smooth(1, -0.8, Math.cos(a) * 0.8 - Math.sin(a) * 0.5), deep = smooth(1, 0.8, d) * 0.14;
    const m = ring * side; k[0] = lerp(58, 238, m) * (1 - deep); k[1] = lerp(88, 240, m) * (1 - deep); k[2] = lerp(160, 248, m) * (1 - deep); k[3] = 1;
  });
  b.restore(); b.strokeStyle = "rgba(120,92,78,.45)"; b.lineWidth = 3.4; oval(b, BX, BY + 2, RX - 11, RY - 9); b.stroke(); b.strokeStyle = "rgba(255,255,255,.95)"; b.lineWidth = 5; b.beginPath(); b.ellipse(BX, BY, RX - 4, RY - 3, 0, 2.6, 5.2); b.stroke();
}

/** What is in the soup, from the back to the front. */
function toppings(s: Scene, b: Brush) {
  const r = random(8);
  // Noodles: long, combed strands with a shine on each.
  b.save(); oval(b, SX, SY, SRX - 4, SRY - 4); b.clip(); b.lineCap = "round";
  for (let i = 0; i < 12; i++) { const f = i / 11, y = 556 + 112 * f, w = 178 * Math.sqrt(Math.max(0, 1 - ((y - 606) / 66) ** 2)), x0 = 842 - w + 26 * r(), x1 = 842 + w - 26 * r(), b0 = 34 * (r() - 0.5), b1 = 34 * (r() - 0.5); if (w < 26) continue; for (const [q, ink, d] of [[13, "#7A430E", 5], [8, ["#F2C75C", "#E0AC3E", "#F9DA7E"][i % 3], 0], [3, "#FFF6C0", -2]] as const) { b.strokeStyle = ink; b.lineWidth = q; b.beginPath(); b.moveTo(x0, y + d); b.bezierCurveTo(x0 + w * 0.5, y + b0 + d, x1 - w * 0.7, y - b0 + d, 842, y + b1 * 0.4 + d); b.bezierCurveTo(842 + w * 0.4, y + b1 + d, x1 - w * 0.4, y - b1 + d, x1, y + d); b.stroke(); } }
  b.restore();
  // Nori, standing at the back.
  const sheet = () => { b.beginPath(); b.moveTo(800, 294); b.lineTo(1008, 318); b.lineTo(990, 432); b.lineTo(786, 412); b.closePath(); }; b.save(); sheet(); b.clip(); s.shade(b, [780, 290, 1012, 436], (px, py, k) => { const n = noise(px / 9, py / 8), m = noise(px / 4 + 9, py / 5), v = clamp(0.02 + 0.4 * n * m + 0.7 * smooth(0.6, 0.86, m) - 0.1 * (py - 294) / 130); k[0] = 10 + 96 * v; k[1] = 18 + 116 * v; k[2] = 12 + 52 * v; k[3] = 1; }); b.restore(); b.strokeStyle = "rgba(142,160,96,.8)"; b.lineWidth = 3; b.beginPath(); b.moveTo(800, 294); b.lineTo(1008, 318); b.stroke();
  // Chashu: two rolled slices with seams of fat.
  for (const [cx, cy, rx, ry, a] of [[790, 446, 88, 55, -0.12], [908, 458, 116, 62, 0.08]] as const) {
    b.fillStyle = "rgba(40,10,2,.6)"; oval(b, cx + 5, cy + 13, rx, ry, a); b.fill(); b.fillStyle = "#6E3413"; oval(b, cx, cy + 5, rx, ry, a); b.fill();
    b.save(); oval(b, cx, cy, rx, ry, a); b.clip(); s.shade(b, [cx - rx, cy - ry, cx + rx, cy + ry], (px, py, k) => { const u = (px - cx) / rx, v = (py - cy) / ry, d = Math.hypot(u, v), q = Math.atan2(v, u), coil = 0.5 + 0.5 * Math.cos((d * 3.1 - q / 6.283 + 0.35 * noise(u * 3 + cx, v * 3)) * 6.283), fat = smooth(0.8, 0.98, coil) * smooth(0.16, 0.3, d) * smooth(0.95, 0.8, d), crust = smooth(0.86, 0.97, d), g = 0.9 + 0.2 * noise(px / 8, py / 5), l = (1.02 - 0.12 * v - 0.08 * u) * g; k[0] = lerp(lerp(222, 255, fat), 150, crust) * l; k[1] = lerp(lerp(158, 232, fat), 84, crust) * l; k[2] = lerp(lerp(128, 206, fat), 40, crust) * l; k[3] = 1; }); b.restore();
  }
  // Menma: five planks of bamboo.
  for (const [x0, y0, x1, y1] of [[1000, 486, 1092, 560], [966, 490, 1070, 582], [1032, 490, 1100, 546], [950, 530, 1052, 604], [936, 552, 1026, 618]] as const) { b.lineCap = "butt"; for (const [w, ink, d] of [[27, "rgba(50,16,2,.6)", 9], [25, "#8E5418", 4], [23, "#D69A4C", 0], [9, "#F2C684", -5], [2.6, "#A9692A", 5]] as const) { b.strokeStyle = ink; b.lineWidth = w; b.beginPath(); b.moveTo(x0, y0 + d); b.lineTo(x1, y1 + d); b.stroke(); } }
  // Half an egg, its yolk just set.
  b.fillStyle = "rgba(40,10,2,.6)"; oval(b, 696, 546, 80, 54, -0.16); b.fill(); b.fillStyle = "#C98C4C"; oval(b, 693, 534, 79, 56, -0.16); b.fill(); b.fillStyle = blend(b, 640, 480, 740, 580, [[0, "#FFFDF4"], [0.7, "#FBF0DA"], [1, "#E9CFA6"]]); oval(b, 692, 526, 76, 52, -0.16); b.fill();
  const g = b.createRadialGradient(684, 508, 4, 692, 520, 48); g.addColorStop(0, "#FFC34A"); g.addColorStop(0.45, "#FF8E1E"); g.addColorStop(0.86, "#E8560C"); g.addColorStop(1, "#F6A83E"); b.fillStyle = g; oval(b, 692, 519, 46, 33, -0.1); b.fill(); b.fillStyle = "rgba(255,240,200,.9)"; oval(b, 676, 506, 13, 6, -0.3); b.fill();
  // Scallions: a heap of little green rings.
  for (let i = 0; i < 66; i++) { const a = r() * 6.283, d = Math.sqrt(r()), x = 852 + Math.cos(a) * d * 82, y = 536 + Math.sin(a) * d * 44 - (1 - d) * 16, k = 9 + 7 * r(), q = r() * 3; b.fillStyle = "rgba(20,50,6,.4)"; oval(b, x + 2, y + 5, k, k * 0.74, q); b.fill(); b.fillStyle = ["#2F7A1C", "#4C9E24", "#79C032", "#A8DA54"][Math.floor(r() * 4)]; oval(b, x, y, k, k * 0.74, q); b.fill(); b.fillStyle = r() > 0.4 ? "#DDF2A6" : "#2E6A18"; oval(b, x, y, k * 0.56, k * 0.4, q); b.fill(); }
  // Naruto: two scalloped fish cakes, each with its pink whirl.
  for (const [cx, cy, k, turn] of [[800, 652, 55, 0.3], [892, 654, 57, 2.4]] as const) { const edge = (dy: number) => { b.beginPath(); for (let i = 0; i <= 80; i++) { const a = (i / 80) * 6.283, q = k * (1 + 0.055 * Math.cos(a * 14)); b.lineTo(cx + Math.cos(a) * q, cy + dy + Math.sin(a) * q * 0.78); } b.closePath(); }; b.fillStyle = "rgba(40,10,2,.6)"; edge(13); b.fill(); b.fillStyle = "#D8C2B0"; edge(7); b.fill(); b.fillStyle = blend(b, cx - k, cy - k, cx + k, cy + k, [[0, "#FFFFFF"], [1, "#F6E9DE"]]); edge(0); b.fill(); b.strokeStyle = "#E84F7C"; b.lineWidth = 7.6; b.lineCap = "round"; b.beginPath(); for (let i = 0; i <= 46; i++) { const f = i / 46, a = turn + f * 11.2, q = k * (0.1 + 0.58 * f); b.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.78); } b.stroke(); }
}

function paint(s: Scene, o: Live) {
  const { x, t, look, c } = s, steam = clamp(o.steam, 0, 2), P = s.pointer, soup = rgb(o.broth).map((v, i) => s.follow(`broth ${i}`, v));
  s.put(s.layer("paper", (b) => {
    s.shade(b, [-90, -900, 1690, 900], (px, py, k) => { const d = Math.hypot((px - 820) / 900, (py - 360) / 640), n = fbm(px / 300, py / 260, 4) - 0.5, l = 1 - 0.1 * d * d + 0.045 * n; k[0] = 250 * l; k[1] = 226 * l - 9 * d * d; k[2] = 200 * l - 20 * d * d; k[3] = 1; });
    waves(b, -50, 176, 3, 4, 64, 0.62, (q) => smooth(260, 20, q)); waves(b, -60, 660, 2, 4, 60, 0.6, (q) => smooth(150, -20, q)); waves(b, 1420, 176, 3, 4, 66, 0.66, (q) => smooth(1370, 1600, q)); waves(b, 1470, 660, 3, 4, 62, 0.62, (q) => smooth(1420, 1620, q));
  }), -look.x * 4);
  const word = o.word.trim().toUpperCase(); if (word) s.put(s.layer(`word ${word}`, (b) => { b.font = "900 400px Impact, Haettenschweiler, 'Anton', 'Arial Narrow', 'Helvetica Neue', sans-serif"; const m = b.measureText(word), h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; b.save(); b.translate(536, 152); b.scale(622 / w, 246 / h); b.fillStyle = blend(b, 0, 0, 0, h, [[0, "#BC7A3E"], [0.5, "#D09858"], [1, "#E6BC8E"]]); b.fillText(word, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent); b.restore(); }), -look.x * 9);

  // A round wooden table, its edge lost in the light.
  s.put(s.layer("table", (b) => {
    b.save(); b.beginPath(); b.ellipse(900, 1010, 560, 384, 0, 0, 6.3); b.clip(); s.shade(b, [330, 610, 1470, 905], (px, py, k) => { const n = noise(px / 150 + 4, py / 5.4), m = noise(px / 40, py / 3.6 + 40), l = clamp(0.62 + 0.36 * (n - 0.5) + 0.22 * (m - 0.5) - 0.12 * smooth(640, 900, py)), a = smooth(400, 620, px) * smooth(1420, 1130, px); k[0] = lerp(92, 206, l); k[1] = lerp(56, 158, l); k[2] = lerp(34, 116, l); k[3] = a * smooth(616, 640, py + 40 * a); }); b.restore();
    glow(b, 980, 768, 320, "#4A2612", 0.72, 0.2); glow(b, 866, 798, 190, "#2E1206", 0.85, 0.13);
  }), -look.x * 11);
  s.put(s.layer("bowl", (b) => bowl(s, b)), -look.x * 14);
  // The soup: clear, dark at the wall, with rings of oil that wander and a sheen that moves.
  const bx = -look.x * 14; x.save(); oval(x, SX + bx, SY, SRX, SRY); x.clip();
  s.shade(x, [SX - SRX + bx, SY - SRY, SX + SRX + bx, SY + SRY], (px, py, k) => { const u = (px - bx - SX) / SRX, v = (py - SY) / SRY, d = u * u + v * v, n = noise(px / 46 + t * 0.1, py / 24 - t * 0.07), sheen = smooth(0.62, 0.9, noise(px / 60 - t * 0.16, py / 16 + t * 0.05)), l = 0.72 + 0.5 * (n - 0.4) - 0.34 * smooth(0.7, 1, d) + 0.3 * smooth(-0.4, -1, v); k[0] = soup[0] * l * 1.25 + 90 * sheen; k[1] = soup[1] * l * 1.2 + 52 * sheen; k[2] = soup[2] * l * 1.1 + 18 * sheen; k[3] = 1; });
  for (let i = 0; i < 64; i++) { const a = c.hash(i, 1) * 6.283, d = Math.sqrt(0.34 + 0.6 * c.hash(i, 2)), k = 5 + 9 * c.hash(i, 3) ** 2, q = SX + bx + Math.cos(a + 0.03 * Math.sin(t * 0.2 + i)) * d * SRX, y = SY + Math.sin(a + 0.03 * Math.sin(t * 0.2 + i)) * d * SRY + 1.5 * Math.sin(t * 0.7 + i); x.strokeStyle = `rgba(255,190,96,${0.5 + 0.3 * Math.sin(t + i)})`; x.lineWidth = 2.6; oval(x, q, y, k, k * 0.66); x.stroke(); x.fillStyle = "rgba(255,226,160,.75)"; oval(x, q - k * 0.3, y - k * 0.24, 2.4, 1.8); x.fill(); }
  x.restore();
  s.put(s.layer("toppings", (b) => toppings(s, b)), bx, 0.8 * Math.sin(t * 0.9));
  // The front lip of the bowl, over the soup.
  s.put(s.layer("lip", (b) => { b.strokeStyle = "rgba(60,22,8,.5)"; b.lineWidth = 6; b.beginPath(); b.ellipse(SX, SY, SRX, SRY, 0, 0.1, 3.04); b.stroke(); }), bx);
  // Chopsticks on their rest.
  s.put(s.layer("sticks", (b) => {
    glow(b, 700, 862, 110, "#2E1408", 0.6, 0.18); for (const [d, ink] of [[0, "#8A5030"], [1, "#C08250"]] as const) { b.fillStyle = ink; b.beginPath(); if (d) { b.moveTo(654, 768); b.lineTo(712, 772); b.lineTo(704, 806); b.lineTo(636, 800); } else { b.moveTo(636, 800); b.lineTo(704, 806); b.lineTo(696, 864); b.lineTo(634, 856); } b.fill(); } b.fillStyle = "#6E3C22"; b.beginPath(); b.moveTo(712, 772); b.lineTo(704, 806); b.lineTo(696, 864); b.lineTo(716, 820); b.fill();
    b.lineCap = "round"; for (const [y0, y1] of [[776, 922], [792, 962]] as const) { for (const [w, ink, d] of [[15, "rgba(40,14,4,.45)", 12], [12.5, "#5E2C16", 2], [9, "#A5603A", 0], [3.4, "#E2A67A", -3]] as const) { b.strokeStyle = ink; b.lineWidth = w; b.beginPath(); b.moveTo(616, y0 + d); b.lineTo(1190, y1 + d); b.stroke(); } }
  }), -look.x * 20);
  // Steam, bent by the pointer.
  if (steam) s.shade(x, [560, -40, 1120, 470], (px, py, k) => { const up = (470 - py) / 510, drift = P.inside ? clamp((P.x - px) / 300, -1) * -46 * s.near(px, py, 1) * Math.exp(-(((P.x - px) / 170) ** 2) - ((P.y - py) / 170) ** 2) : 0, q = px + drift + 34 * Math.sin(py / 90 + t * 0.5) * up, col = Math.exp(-(((q - 700 - 26 * Math.sin(t * 0.17)) / (56 + 90 * up)) ** 2)) + 0.8 * Math.exp(-(((q - 930 + 20 * Math.sin(t * 0.21)) / (60 + 90 * up)) ** 2)), n = fbm(q / 74, py / 118 + t * 0.42, 3), v = col * smooth(0.36, 0.78, n) * smooth(0, 0.2, up) * smooth(1, 0.35, up); k[0] = 255; k[1] = 247; k[2] = 236; k[3] = clamp(0.86 * v * steam, 0, 0.9); });

  // Cherry blossom, upper right, and the petals it lets go.
  x.save(); x.translate(1560 - look.x * 30, 150 - look.y * 10); x.rotate(0.016 * Math.sin(t * 0.6) + 0.006 * Math.sin(t * 1.7)); x.translate(-1560, -150);
  s.put(s.layer("blossom", (b) => { b.lineCap = "round"; const twigs: readonly [number, number, number, number, number, number, number][] = [[1640, 176, 1560, 150, 1436, 110, 13], [1436, 110, 1360, 150, 1290, 142, 9], [1290, 142, 1220, 122, 1172, 92, 5], [1366, 142, 1300, 186, 1198, 254, 6.4], [1450, 114, 1400, 104, 1372, 88, 5], [1270, 206, 1290, 190, 1312, 212, 4]]; for (const [x0, y0, qx, qy, x1, y1, w] of twigs) for (const [k, ink, d] of [[1, "#4E2E20", 0], [0.4, "#A8785A", -2]] as const) { b.strokeStyle = ink; b.lineWidth = Math.max(2.4, w * k); b.beginPath(); b.moveTo(x0, y0 + d); b.quadraticCurveTo(qx, qy + d, x1, y1 + d); b.stroke(); } for (const [q, y, k, a] of [[1158, 104, 24, 0.2], [1220, 86, 25, 1], [1264, 100, 19, 2], [1338, 138, 32, 0.6], [1364, 184, 24, 1.4], [1242, 206, 27, 0.4], [1288, 204, 20, 2.2], [1376, 92, 20, 0.1], [1266, 172, 18, 1.8]] as const) blossom(b, q, y, k, a); for (const [q, y] of [[1192, 92], [1310, 112], [1204, 246], [1222, 236], [1420, 104]] as const) { b.fillStyle = "#EFA6A0"; oval(b, q, y, 6.4, 5); b.fill(); } })); x.restore();
  for (let i = 0; i < 18; i++) { const h = c.hash(i, 21), g = c.hash(i, 22), f = (h + t * (0.026 + 0.022 * g)) % 1, q = 1500 - 1200 * f * (0.5 + 0.7 * g) + 30 * Math.sin(f * 14 + i), y = 80 + 800 * f; x.save(); x.globalAlpha = smooth(1, 0.86, f) * smooth(0, 0.06, f); x.translate(q, y); x.rotate(t * 1.1 + i * 2); x.fillStyle = i % 2 ? "#FFF4EE" : "#FBD0C8"; oval(x, 0, 0, 10, 2 + 4.6 * Math.abs(Math.sin(t * 1.7 + i))); x.fill(); x.restore(); }
}

export default function RamenBowl(props: RamenBowlProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { focus: 0.527, zoom: 1.75, ink: 0.55 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.paperColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.paperColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own ? 0 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A steaming blue and white bowl of ramen with noodles, pork, egg, scallions and fish cake on a wooden table under cherry blossom, drawn in coloured text characters"} />
    </div>
  );
}
