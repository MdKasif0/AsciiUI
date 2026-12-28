"use client";
// AsciiUI · Pendant lamp · https://asciiui.site/animations/pendant-lamp
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, fbm, fontOf, glow, groundOf, leaf, lerp, limb, noise, paintedField, ramp, RAMPS, random, rgb, shades, smooth, twig, type Box, type Brush, type RGB, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "pendant-lamp",
  name: "Pendant lamp",
  job: "Hero backgrounds",
  use: "A sunlit room with a glowing alabaster lamp",
  description: "A sage green room painted in coloured characters: an alabaster lamp swings gently over a glass panel with four small lamps, leaves throw moving shadows in the window light, and a bouclé chair catches the glow. Turn the sun down and the lamps take over.",
  tags: ["lamp", "light", "room", "interior", "furniture", "shop", "plants", "green", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4,
  fps: 60,
  layers: ["Scene"],
} as const;

export type PendantLampProps = PieceProps & {
  /** How bright the lamps are, 0 (off) to 2. */
  lamp?: number;
  /** How much daylight comes in, 0 (evening) to 2. */
  sun?: number;
  /** The colour of the lamplight. */
  lampColor?: string;
  /** Draws the glass panel on the wall and its four small lamps. */
  panel?: boolean;
  /** Which of the small lamps burns brightest, 1 to 4; 0 for all the same. */
  pick?: number;
  /** How much lower the big lamp hangs: 180 keeps it clear of a card on a phone. */
  drop?: number;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The wall behind the characters. */
  roomColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { lamp: 1, sun: 1, lampColor: "#FFD9A0", panel: true, pick: 0, drop: 0, wash: 0.62, roomColor: "#647D5E" };

type Live = PendantLampProps & typeof defaults;

const PANEL = [185, 145, 1414, 718, 74] as const; // the board on the wall: its corners and how round they are
const LX = 786, RIM = 224; // the big lamp: where it hangs, and the height of its rim
// The four small lamps on the board: kind, x, y of the bulb.
const SMALL = [["globe", 478, 584], ["disc", 759, 588], ["ribbed", 955, 582], ["blown", 1180, 584]] as const;
const LIT = shades(["#7E3F16", "#BC6F30", "#E8A25C", "#FACB8C", "#FFE8BE", "#FFFBE8"], 128), OFF = shades(["#3E3528", "#6E6250", "#94886F", "#B5AB92", "#CDC4AC", "#DDD5C0"], 128), CLOTH = shades(["#4A1A0A", "#8A3A1A", "#B4582C", "#CF7746", "#EDA474"], 128);

const box = (b: Brush, x0: number, y0: number, x1: number, y1: number, r: number) => { b.beginPath(); b.moveTo(x0 + r, y0); b.arcTo(x1, y0, x1, y1, r); b.arcTo(x1, y1, x0, y1, r); b.arcTo(x0, y1, x0, y0, r); b.arcTo(x0, y0, x1, y0, r); b.closePath(); };
/** Half the width of the big shade at height v, 0 (its cap) to 1 (its rim). */
const dome = (v: number) => 121 * (0.2 + 0.8 * Math.pow(1 - (1 - clamp(v)) ** 2.5, 0.56));

/** One small lamp: cord, cap, then its glass, lit or off. */
function bulb(s: Scene, b: Brush, kind: string, cx: number, cy: number, glass: RGB[]) {
  const top = kind === "disc" ? -28 : kind === "ribbed" ? -50 : -46;
  b.strokeStyle = "#3A2C1C"; b.lineWidth = 3; b.beginPath(); b.moveTo(cx, 487); b.lineTo(cx, cy + top - 12); b.stroke();
  b.fillStyle = blend(b, cx - 11, 0, cx + 11, 0, [[0, "#5A3F1E"], [0.4, "#D8B06A"], [1, "#6E4E26"]]); b.fillRect(cx - 5, cy + top - 22, 10, 14); b.fillRect(cx - 12, cy + top - 9, 24, 9);
  if (kind === "disc") { b.fillStyle = "#23221C"; b.beginPath(); b.ellipse(cx, cy, 77, 18, -0.03, 0, 6.3); b.fill(); b.strokeStyle = "#9A8A62"; b.lineWidth = 3; b.beginPath(); b.ellipse(cx, cy - 1, 76, 17, -0.03, 3.3, 6.1); b.stroke(); b.fillStyle = "#D9A860"; b.beginPath(); b.ellipse(cx, cy + 1, 42, 9, 0, 0, 6.3); b.fill(); }
  s.shade(b, [cx - 62, cy - 56, cx + 62, cy + 56], (px, py, k) => {
    let u = (px - cx) / 48, v = (py - cy) / 47, e = 1, rib = 0;
    if (kind === "disc") { u = (px - cx) / 28; v = (py - cy - 6) / 26; }
    else if (kind === "ribbed") { const q = (py - cy) / 52, half = 41 * (q < -0.2 ? Math.sqrt(Math.max(0, 1 - ((q + 0.2) / 0.82) ** 2)) : 1 - 0.62 * smooth(-0.2, 1.02, q) ** 1.5); u = (px - cx) / Math.max(1, half); v = Math.abs(q) > 1 ? 9 : q * 0.5; rib = 0.5 + 0.5 * Math.cos(Math.asin(clamp(u, -1, 1)) * 13); }
    else if (kind === "blown") { const a = ((px - cx - 6) / 48) ** 2 + ((py - cy - 4) / 42) ** 2, m = ((px - cx + 30) / 27) ** 2 + ((py - cy + 20) / 25) ** 2; e = Math.min(1, 1 / Math.max(0.01, 1 / (a * a) + 1 / (m * m)) ** 0.25); u = (px - cx - 6) / 60; v = (py - cy) / 56; if (e >= 1) return; }
    const d = kind === "blown" ? e : Math.sqrt(u * u + v * v); if (d > 1) return;
    const l = clamp(0.88 - 0.5 * d ** 2.4 + 0.14 * v - 0.34 * rib + (kind === "blown" ? 0.34 * (fbm(px / 26, py / 20, 3) - 0.5) : 0)), q = glass[Math.round(l * 127)]; k[0] = q[0]; k[1] = q[1]; k[2] = q[2]; k[3] = smooth(1, 0.93, d);
  });
}

/** The big lamp: an alabaster dome with its veins, a brass cap, and the light seen through its mouth. */
function shade(s: Scene, b: Brush, glass: RGB[], mouth: readonly [string, string, string]) {
  b.fillStyle = blend(b, LX - 30, 0, LX + 30, 0, [[0, "#5A3C1C"], [0.35, "#E0B878"], [0.6, "#A87A42"], [1, "#50341A"]]); b.fillRect(LX - 7, 74, 14, 18); box(b, LX - 28, 88, LX + 28, 106, 7); b.fill();
  s.shade(b, [LX - 124, 102, LX + 124, RIM + 4], (px, py, k) => {
    const v = (py - 103) / (RIM - 103), half = dome(v), u = (px - LX) / half; if (Math.abs(u) > 1 || v < 0 || v > 1.03) return;
    const a = Math.asin(u), n = fbm(a * 0.8 + 4, v * 6.4 - 0.9 * a * a + 0.9 * noise(a * 1.7, v * 5), 4), vein = Math.exp(-(((n - 0.46) / 0.03) ** 2)) + 0.8 * Math.exp(-(((n - 0.57) / 0.022) ** 2)), l = clamp(0.54 + 0.26 * v - 0.32 * u ** 4 - 0.36 * vein + 0.16 * Math.exp(-((u / 0.5) ** 2)) - 0.2 * smooth(0.14, 0, v)), q = glass[Math.round(l * 127)]; k[0] = q[0]; k[1] = q[1]; k[2] = q[2]; k[3] = smooth(1, 0.975, Math.abs(u));
  });
  b.fillStyle = mouth[2]; b.beginPath(); b.ellipse(LX, RIM, 121, 19, 0, 0, 6.3); b.fill(); const g = b.createRadialGradient(LX, RIM + 2, 4, LX, RIM + 2, 112); g.addColorStop(0, mouth[0]); g.addColorStop(1, mouth[1]); b.fillStyle = g; b.beginPath(); b.ellipse(LX, RIM + 1, 110, 13.5, 0, 0, 6.3); b.fill();
}

/** Leaves on arching stalks from [x, y], each stalk [angle, length]. */
function plant(b: Brush, seed: number, x: number, y: number, stalks: readonly (readonly [number, number])[], size: number, inks: string[]) {
  const r = random(seed), tones = ramp(inks);
  for (const [a, l] of stalks) { const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l + l * 0.16; b.fillStyle = inks[1]; limb(b, x, y, x1, y1, 6, 2.4, -l * 0.12); for (let i = 1; i <= 5; i++) { const f = i / 5, q = x + (x1 - x) * f, w = y + (y1 - y) * f - l * 0.1 * Math.sin(f * 3), side = i === 5 ? 0 : i % 2 ? 1 : -1, tone = 0.3 + 0.5 * r(); leaf(b, q, w, a + side * (0.7 + 0.3 * r()) + 0.35 * f, size * (0.8 + 0.4 * r()), size * 0.46, tones[Math.round(clamp(tone + 0.24) * 23)], tones[Math.round(clamp(tone - 0.22) * 23)]); } }
}

function paint(s: Scene, o: Live) {
  const { x, t, look } = s, P = s.pointer, lamp = s.follow("lamp", clamp(o.lamp, 0, 2)), sun = s.follow("sun", clamp(o.sun, 0, 2)), [lr, lg, lb] = rgb(o.lampColor).map((v, i) => s.follow(`light${i}`, v)), light = (a: number) => `rgba(${lr | 0},${lg | 0},${lb | 0},${clamp(a)})`, day = Math.min(1, sun);
  const halo = (cx: number, cy: number, r: number, a: number, squash = 1) => { x.save(); x.translate(cx, cy); x.scale(1, squash); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); for (const [at, k] of [[0, 1], [0.25, 0.68], [0.5, 0.32], [0.75, 0.09], [1, 0]]) g.addColorStop(at, light(a * k)); x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r); x.restore(); };

  // The wall: plaster, brighter by the window on the left.
  const wall = rgb(o.roomColor);
  s.put(s.layer(`wall ${o.roomColor}`, (b) => s.shade(b, [-90, -900, 1690, 990], (px, py, k) => { const l = 1.1 - 0.28 * smooth(100, 1600, px) - 0.1 * smooth(200, 900, py) - 0.14 * smooth(100, -500, py) + 0.07 * (fbm(px / 130, py / 110, 4) - 0.5) + 0.05 * (noise(px / 5, py / 5) - 0.5); k[0] = wall[0] * l; k[1] = wall[1] * l; k[2] = wall[2] * l; k[3] = 1; })), -look.x * 3);
  // Sunlight through the window, crossed by its bars and by leaves that move.
  s.put(s.layer("sun", (b) => {
    for (const [y0, h, x1, a] of [[60, 190, 215, 0.95], [292, 170, 215, 1], [500, 170, 250, 0.95], [708, 190, 380, 0.8]] as const) { b.fillStyle = blend(b, -90, 0, x1, 0, [[0, `rgba(255,236,170,${a})`], [0.6, `rgba(250,226,158,${a * 0.82})`], [1, "rgba(240,216,150,0)"]]); for (let i = 0; i < 2; i++) { const q = -90 + i * 146; b.beginPath(); b.moveTo(q, y0 + i * 52); b.lineTo(q + 132, y0 + i * 52 + 47); b.lineTo(q + 132, y0 + i * 52 + 47 + h * 0.86); b.lineTo(q, y0 + i * 52 + h * 0.86); b.fill(); } }
    glow(b, 0, 420, 460, "#FFE9A8", 0.4, 1.3);
  }), -look.x * 3, 0, 0.86 * day);
  s.warp(s.layer("shade", (b) => { b.globalAlpha = 0.62; plant(b, 3, -60, 120, [[0.5, 230], [0.9, 260], [0.2, 180]], 62, ["#4E6236", "#5E7242", "#6E8250"]); plant(b, 4, -70, 470, [[0.1, 260], [-0.3, 220], [0.6, 250]], 66, ["#4E6236", "#5E7242", "#6E8250"]); plant(b, 5, -40, 700, [[0.2, 260], [-0.2, 240]], 60, ["#4E6236", "#5E7242", "#6E8250"]); }), (y) => 9 * Math.sin(t * 0.6 + y / 160) + 26 - look.x * 3, { alpha: 0.75 * day });

  // The board: smoked sage glass, a paler rail on the left and a wall of rust on the right.
  if (o.panel) s.put(s.layer("board", (b) => {
    const [x0, y0, x1, y1, r] = PANEL; for (let i = 12; i > 0; i--) { b.fillStyle = "rgba(18,28,12,.055)"; box(b, x0 - i * 3 + 14, y0 - i * 2 + 20, x1 + i * 5 + 10, y1 + i * 5 + 16, r + i * 4); b.fill(); }
    box(b, x0, y0, x1, y1, r); b.save(); b.clip(); s.shade(b, [x0, y0, x1, y1], (px, py, k) => { const l = 1.04 - 0.16 * smooth(y0, y1, py) + 0.03 * (noise(px / 7, py / 6) - 0.5) - 0.05 * smooth(500, 1140, px); k[0] = 181 * l; k[1] = 192 * l; k[2] = 164 * l; k[3] = 1; });
    b.fillStyle = "rgba(222,230,206,.5)"; box(b, x0 - 60, y0, x0 + 130, y1, 60); b.fill();
    s.shade(b, [1140, y0, x1, y1], (px, py, k) => { const l = 1.06 - 0.32 * smooth(y0, y1, py) - 0.12 * smooth(1160, 1414, px) + 0.05 * (fbm(px / 40, py / 60, 3) - 0.5); k[0] = 190 * l; k[1] = 98 * l; k[2] = 46 * l; k[3] = 1; }); b.fillStyle = blend(b, 1140, 0, 1176, 0, [[0, "rgba(70,24,6,.45)"], [1, "rgba(70,24,6,0)"]]); b.fillRect(1140, y0, 40, y1 - y0); b.restore();
    box(b, x0 + 2, y0 + 2, x1 - 2, y1 - 2, r); b.strokeStyle = blend(b, 0, y0, 0, y1, [[0, "rgba(255,255,240,.85)"], [0.3, "rgba(255,255,240,.28)"], [1, "rgba(255,255,240,.5)"]]); b.lineWidth = 4; b.stroke();
  })); // it stays put, so a page can lay its own words on it

  // An armchair in bouclé: every loop of the wool is carved, then lit from the window and the lamp.
  const wool = s.relief("wool", [60, 750, 590, 910], (clay) => clay.each([60, 750, 590, 910], (px, py) => { const u = (px - 326) / 236, top = 768 + 118 * (1 - (1 - Math.min(1, Math.abs(u) / 1.02) ** 3.4) ** 0.5), d = py - top; if (Math.abs(u) > 1.02 || d < 0) return; const e = Math.min(1, d / 50), g = Math.min(1, (1.02 - Math.abs(u)) * 6), h = Math.sin((Math.min(e, g) * Math.PI) / 2); return 54 * h + 5.4 * noise(px / 7, py / 7) + 4 * noise(px / 4 + 9, py / 5); }));
  s.light(wool, (p, k) => { const l = clamp(0.4 - 0.34 * p.ny * (0.6 + 0.4 * lamp) - 0.26 * p.nx * day + 0.1 * p.nz + 0.3 * p.ridge + 0.3 * s.near(p.x, p.y, 200) - 0.26 * smooth(790, 900, p.y)), q = CLOTH[Math.round(l * 127)]; k[0] = q[0]; k[1] = q[1]; k[2] = q[2]; k[3] = 1; }, -look.x * 15);
  s.put(s.layer("furniture", (b) => {
    const r = random(6);
    b.fillStyle = blend(b, 0, 830, 0, 900, [[0, "#E9C08A"], [1, "#A97C4C"]]); box(b, -120, 832, 92, 1000, 26); b.fill(); for (let i = 0; i < 260; i++) { b.fillStyle = r() > 0.5 ? "rgba(255,232,190,.7)" : "rgba(140,96,52,.5)"; b.fillRect(-90 + 180 * r(), 838 + 60 * r(), 5, 4); }
    // The cane chair: a bent frame round a woven back you can see through.
    const weave = () => box(b, 780, 814, 1070, 1100, 40); weave(); b.save(); b.clip(); b.fillStyle = "#E4CD9C"; b.fillRect(780, 810, 300, 100); b.fillStyle = "#6F7F52"; for (let j = 0; j < 9; j++) for (let i = 0; i < 24; i++) { b.beginPath(); b.ellipse(786 + i * 13 + (j % 2) * 6.5, 822 + j * 11, 4.3, 3.7, 0, 0, 6.3); b.fill(); } b.restore();
    for (const [w, ink, d] of [[30, "#2E170A", 2], [24, "#6B3A1C", 0], [9, "#B87444", -5], [3, "#F0BE8C", -8]] as const) { b.strokeStyle = ink; b.lineWidth = w; b.beginPath(); b.moveTo(768, 920); b.lineTo(766 , 846 + d); b.quadraticCurveTo(768, 798 + d, 822, 796 + d); b.lineTo(1030, 796 + d); b.quadraticCurveTo(1082, 798 + d, 1084, 846 + d); b.lineTo(1084, 920); b.stroke(); }
    // The table, its vase and two books.
    b.fillStyle = blend(b, 0, 850, 0, 900, [[0, "#CDB48C"], [1, "#8F7650"]]); box(b, 1204, 846, 1900, 886, 20); b.fill(); b.fillStyle = blend(b, 1200, 0, 1700, 0, [[0, "#F6E8CA"], [1, "#D9C49C"]]); b.beginPath(); b.ellipse(1480, 850, 276, 22, 0, 0, 6.3); b.fill(); glow(b, 1462, 852, 90, "#5A4526", 0.7, 0.12);
    for (const [x0, y0, w, ink] of [[1500, 832, 190, "#B9A78C"], [1522, 811, 170, "#D8C8AC"]] as const) { b.fillStyle = "#F7EFDD"; b.fillRect(x0 + 6, y0 + 4, w, 17); b.fillStyle = ink; b.fillRect(x0, y0, w, 6); b.fillRect(x0, y0, 9, 23); b.fillRect(x0, y0 + 18, w, 5); }
    s.shade(b, [1396, 742, 1488, 852], (px, py, k) => { const v = (py - 744) / 104, half = v < 0.2 ? 20 + 3 * Math.cos(v * 20) : 20 + 22 * Math.sin(clamp((v - 0.2) / 0.8) * 2.6) ** 0.7, u = (px - 1441) / half; if (Math.abs(u) > 1 || v < 0) return; const l = clamp(0.98 - 0.5 * smooth(-0.1, 1, u) - 0.16 * smooth(-0.6, -1, u) - 0.16 * smooth(0.7, 1, v) + 0.1 * (noise(px / 6, py / 5) - 0.5)); k[0] = lerp(120, 246, l); k[1] = lerp(92, 232, l); k[2] = lerp(58, 200, l); k[3] = 1; });
  }), -look.x * 15);
  s.warp(s.layer("branch", (b) => { const r = random(12); for (const [x1, y1, bend] of [[1500, 610, -12], [1546, 640, 14], [1410, 690, -14]] as const) twig(b, r, 1441, 748, x1, y1, 7, 40, ["#26361A", "#4A6430", "#7C9450", "#C2CC8A"], { bark: "#5A4A2A", bend, thick: 4 }); }), (y) => (3 + 1.6 * Math.sin(t * 1.3)) * Math.sin(t * 0.7) * smooth(748, 610, y) - look.x * 15);

  // The plant by the window.
  const green = ["#16240F", "#2B4420", "#4F7234", "#8FAE54", "#D8DE92"]; for (const [key, seed, px, py, stalks, size] of [["plant top", 21, -40, 175, [[-0.1, 100], [0.45, 96], [1.1, 90]], 62], ["plant mid", 22, -30, 325, [[-0.2, 74], [0.3, 60]], 34], ["plant low", 23, -46, 420, [[-0.2, 150], [0.35, 170], [0.85, 130], [0.05, 190]], 66]] as const) s.warp(s.layer(key, (b) => plant(b, seed, px, py, stalks, size, green)), (y) => 5 * Math.sin(t * 0.7 + seed + y / 120) - look.x * 22);
  // Evening: everything but the lamps goes blue and quiet.
  if (day < 1) { x.save(); x.globalCompositeOperation = "multiply"; x.fillStyle = `rgba(66,78,92,${0.78 * (1 - day)})`; x.fillRect(-200, -900, 2000, 1900); x.restore(); }

  // Lamplight on the board and the wall.
  const swing = 0.014 * Math.sin(t * 0.9) + 0.034 * look.x, tip = LX - Math.sin(swing) * 620, rim = RIM + o.drop, flick = lamp * (0.985 + 0.015 * Math.sin(t * 7.3) * Math.sin(t * 3.1));
  halo(tip, rim + 60, 440, 0.36 * flick, 0.8); halo(tip, rim + 26, 230, 0.4 * flick, 0.72); glow(x, tip + 178, rim + 70, 150, "#56613F", 0.34 * Math.min(1, flick), 0.5);
  const some = s.follow("some", o.pick > 0 ? 1 : 0);
  if (o.panel) SMALL.forEach(([kind, cx, cy], i) => {
    const pick = s.follow(`pick ${i}`, o.pick === i + 1 ? 1 : 0), g = Math.max(s.near(cx, cy, 110), 0.9 * pick), a = 0.03 * Math.sin(t * 0.8 + i * 1.9) + 0.1 * (g - 0.7 * pick) * Math.sin(t * 3 + i), on = clamp(flick * 0.9 * (1 - 0.45 * some * (1 - pick)) + 0.7 * g, 0, 1.7), at: Box = [cx - 90, 480, cx + 90, 650];
    halo(cx + 10, cy + 16, 140 + 40 * g, 0.42 * on);
    x.save(); x.translate(cx, 487); x.rotate(a); x.translate(-cx, -487); s.put(s.layer(`${kind} off`, (b) => bulb(s, b, kind, cx, cy, OFF), at)); s.put(s.layer(kind, (b) => bulb(s, b, kind, cx, cy, LIT), at), 0, 0, clamp(on * 1.2)); x.globalCompositeOperation = "lighter"; halo(cx, cy + 4, 46, 0.2 * on); x.restore();
  });

  // The big lamp swings from the ceiling.
  x.save(); x.translate(LX, rim - 620); x.rotate(swing); x.translate(-LX, 620 - RIM);
  for (const [w, ink] of [[4.6, "#3A2A18"], [1.8, "#A07A48"]] as const) { x.strokeStyle = ink; x.lineWidth = w; x.beginPath(); x.moveTo(LX, -1000); x.lineTo(LX, 82); x.stroke(); }
  s.put(s.layer("lamp off", (b) => shade(s, b, OFF, ["#8E846C", "#6E6550", "#A89E86"]))); s.put(s.layer("lamp on", (b) => shade(s, b, LIT, ["#FFFFFF", "#FFE9B8", "#D99E5C"])), 0, 0, clamp(flick * 1.15));
  x.globalCompositeOperation = "lighter"; halo(LX, RIM - 36, 130, 0.12 * flick, 0.7); halo(LX, RIM + 8, 150, 0.42 * flick, 0.2); x.restore();

  // Dust turning in the light.
  for (let i = 0; i < 34; i++) { const f = (s.c.hash(i, 1) + t * 0.012 * (0.5 + s.c.hash(i, 2))) % 1, q = 330 * s.c.hash(i, 3) + 20 * Math.sin(t * 0.3 + i); x.fillStyle = `rgba(255,244,206,${0.9 * day * Math.sin(f * 3.14) * smooth(330, 160, q)})`; x.fillRect(q, 100 + 760 * f, 4, 3.4); }
  if (P.inside) { x.save(); x.globalCompositeOperation = "soft-light"; halo(P.x, P.y, 200, 0.5); x.restore(); }
}

export default function PendantLamp(props: PendantLampProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { focus: 0.49, ink: 0.55 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.roomColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.roomColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own ? 0 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A glowing alabaster pendant lamp in a sage green room, over a wall panel with four small lamps, with a rust armchair, a cane chair, plants and sunlight, drawn in coloured text characters"} />
    </div>
  );
}
