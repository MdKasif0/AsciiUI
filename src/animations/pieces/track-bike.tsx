"use client";
// AsciiUI · Track bike · https://asciiui.site/animations/track-bike
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, fbm, fontOf, glow, groundOf, lerp, paintedField, ramp, RAMPS, rgb, rgba, shades, smooth, type Brush, type RGB, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "track-bike",
  name: "Track bike",
  job: "Hero backgrounds",
  use: "A chrome track bike in front of one giant word",
  description: "A polished track bike with red tyres stands in front of one giant word, painted in coloured characters. The wheels turn with the wind, silk ribbons fly past, and the light on the chrome follows your pointer. Chrome, gold or black: the finish, the paint and the word are yours.",
  tags: ["bike", "bicycle", "chrome", "product", "red", "wind", "launch", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3,
  fps: 60,
  layers: ["Scene"],
} as const;

export type TrackBikeProps = PieceProps & {
  /** The wind on the Beaufort scale, 0 (calm) to 12: ribbons, streaks and wheels. */
  wind?: number;
  /** What the frame is made of. */
  finish?: "chrome" | "gold" | "black";
  /** The giant word behind the bike, best at four to six letters. Empty for none. */
  word?: string;
  /** The colour of the tyres, the tape, the ribbons and the word. */
  paint?: string;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The studio wall behind the characters. */
  wallColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { wind: 8, finish: "chrome" as "chrome" | "gold" | "black", word: "TEMPO", paint: "#C4201C", wash: 0.6, wallColor: "#FAEBE2" };

type Live = TrackBikeProps & typeof defaults;

type P3 = [number, number, number];
/** What the tubes mirror, from the floor up to the lamp, for each finish. */
const MIRROR: Record<string, RGB[]> = { chrome: shades(["#8F7C74", "#F6E9E2", "#B9A79F", "#3A3A42", "#17181E", "#6B7078", "#D9DEE4", "#FFFFFF", "#FFFFFF"], 128), gold: shades(["#7A5418", "#F6DFA0", "#B98A32", "#4A2E0A", "#2A1804", "#A8741C", "#F0C658", "#FFF2BE", "#FFFFFF"], 128), black: shades(["#3A2E2C", "#7E706A", "#2E2A2C", "#0E0E12", "#060609", "#1E2026", "#5E646E", "#D6DCE4", "#FFFFFF"], 128) };
const REAR = [596, 566, 137, 166] as const, FRONT = [1028, 606, 160, 176] as const;
const LEFT_BAR: P3[] = [[936, 330, 8], [968, 326, 8.4], [1000, 342, 8.6], [1015, 376, 9]], LEFT_GRIP: P3[] = [[1015, 376, 11], [1010, 408, 12], [984, 430, 12], [944, 431, 12]], RIGHT_BAR: P3[] = [[936, 330, 8], [990, 316, 8.4], [1040, 298, 8.6], [1088, 306, 8.8], [1116, 340, 9], [1118, 366, 9]], RIGHT_GRIP: P3[] = [[1118, 366, 11], [1108, 392, 12], [1080, 402, 12], [1054, 396, 12]];

/** A length of silk that twists as it runs: lit where it faces the light, dark where it turns over. */
function silk(x: Brush, at: (u: number) => readonly [number, number, number, number], n: number, inks: string[], fade: number) {
  let prev = at(0);
  for (let i = 1; i <= n; i++) {
    const u = i / n, p = at(u), k = clamp(0.5 + 0.5 * Math.sin(p[3])), a = fade > 0 ? smooth(1, 1 - fade, u) : 1;
    x.fillStyle = inks[Math.round(k * (inks.length - 1))]; x.globalAlpha = a; x.beginPath(); x.moveTo(prev[0], prev[1] - prev[2]); x.lineTo(p[0] + 1.5, p[1] - p[2]); x.lineTo(p[0] + 1.5, p[1] + p[2]); x.lineTo(prev[0], prev[1] + prev[2]); x.fill(); prev = p;
  }
  x.globalAlpha = 1;
}

function paint(s: Scene, o: Live) {
  const { x, t, look, c } = s, gale = s.follow("gale", clamp(o.wind, 0, 12) / 12), P = s.pointer, env = MIRROR[o.finish] ?? MIRROR.chrome, red = o.paint, deep = shades(["#5E0A10", red, "#FF8A78"], 24).map((k) => `rgb(${k.map(Math.round).join()})`);
  s.put(s.layer("room", (b) => {
    s.shade(b, [-90, -900, 1690, 900], (px, py, k) => { const d = Math.hypot((px - 800) / 1050, (py - 380) / 620), n = fbm(px / 500, py / 380, 3) - 0.5, f = smooth(600, 860, py), l = 1 - 0.085 * d * d + 0.03 * n + 0.018 * f; k[0] = 252 * l; k[1] = 238 * l - 4 * d; k[2] = 230 * l - 6 * d; k[3] = 1; });
  }), -look.x * 3);
  // The word, as tall as the wheels, printed on the wall behind.
  const word = o.word.trim().toUpperCase(); if (word) s.put(s.layer(`word ${word} ${red}`, (b) => {
    b.save(); b.font = "900 400px Impact, Haettenschweiler, 'Anton', 'Arial Narrow', 'Helvetica Neue', sans-serif"; b.textBaseline = "alphabetic"; const m = b.measureText(word), h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    b.translate(364, 142); b.scale(872 / w, 394 / h); b.fillStyle = blend(b, 0, 0, 0, h, [[0, deep[8]], [0.45, red], [0.8, deep[15]], [1, deep[18]]]); b.fillText(word, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent); b.restore();
  }), -look.x * 9);

  // Silk on the wind, upper left and lower right.
  const T = s.run("silk", 0.35 + 1.1 * gale), am = 0.45 + 0.9 * gale, silks = ramp(["#6E0B12", "#A8161C", red, "#E8564A", "#F6A698"], 24);
  silk(x, (u) => [-40 + 400 * u, 236 - 150 * u ** 1.5 + am * (20 * Math.sin(u * 5 - T * 1.6) + 6 * Math.sin(u * 11 - T * 2.6)), 6 + 30 * Math.abs(Math.cos(u * 3.4 - 0.4 + 0.5 * Math.sin(T * 0.7))) * (1 - 0.6 * u), u * 7.5 - T + 0.6], 60, silks, 0.55);
  silk(x, (u) => [1690 - 620 * u, 736 + 220 * u ** 1.25 + am * (18 * Math.sin(u * 6 + T * 1.5) + 6 * Math.sin(u * 12 + T * 2.4)), 10 + 58 * Math.abs(Math.cos(u * 2.6 - 0.5 + 0.4 * Math.sin(T * 0.6))), u * 6.5 + T + 1.4], 70, silks, 0.3);
  // Streaks of air, faster and longer as it blows harder.
  const air = s.run("air", 0.05 + 0.5 * gale);
  for (let i = 0; i < 26; i++) { const h = c.hash(i, 1), g = c.hash(i, 2), f = (h + air * (0.6 + 0.8 * g)) % 1, y = 60 + 700 * g + 10 * Math.sin(f * 9 + i), l = 60 + 260 * gale * (0.5 + h), q = 1750 - 1980 * f; x.strokeStyle = blend(x, q, 0, q + l, 0, [[0, rgba(red, 0.5 * gale + 0.08)], [1, rgba(red, 0)]]); x.lineWidth = 3; x.beginPath(); x.moveTo(q, y); x.quadraticCurveTo(q + l / 2, y - 7, q + l, y + 2); x.stroke(); }

  // Its shadow: tight under the tyres, long and soft across the floor.
  s.put(s.layer("shadow", (b) => {
    glow(b, 470, 786, 430, "#9A786C", 0.5, 0.085); glow(b, 330, 800, 300, "#9A786C", 0.3, 0.07); glow(b, 820, 806, 420, "#8E6A5E", 0.45, 0.075); glow(b, 1120, 806, 220, "#8E6A5E", 0.4, 0.09); glow(b, 596, 738, 110, "#3E2620", 0.85, 0.09); glow(b, 1036, 788, 130, "#3E2620", 0.9, 0.09);
    for (const [q, y, r, a, k] of [[380, 778, 150, 0.34, 0.05], [560, 800, 170, 0.32, 0.045], [720, 786, 140, 0.26, 0.05], [900, 822, 170, 0.3, 0.05]] as const) glow(b, q, y, r, "#6E4A40", a, k);
  }));

  // Wheels: spokes first, then rim, red wall and black tread. They turn with the wind.
  const roll = -s.run("roll", 0.15 + 2.6 * gale * gale), chain = s.run("chain", 26 * gale);
  const wheel = ([cx, cy, rx, ry]: readonly [number, number, number, number], phase: number, skew: number) => {
    x.lineCap = "butt"; for (let i = 0; i < 32; i++) { const a = roll + phase + (i / 32) * 6.283, b = a + (i % 4 < 2 ? 0.34 : -0.34), l = 0.5 + 0.5 * Math.sin(a * 2 + 0.8); x.strokeStyle = `rgba(${lerp(92, 206, l) | 0},${lerp(80, 196, l) | 0},${lerp(80, 192, l) | 0},.72)`; x.lineWidth = 2.2; x.beginPath(); x.moveTo(cx + skew + Math.cos(b) * 11, cy + Math.sin(b) * 13); x.lineTo(cx + Math.cos(a) * (rx - 20), cy + Math.sin(a) * (ry - 20)); x.stroke(); }
    const hoop = (d: number, w: number, ink: string | CanvasGradient) => { x.strokeStyle = ink; x.lineWidth = w; x.beginPath(); x.ellipse(cx, cy, rx - d, ry - d, 0, 0, 6.3); x.stroke(); }, m = (i: number) => `rgb(${env[i].map(Math.round).join()})`;
    hoop(3.5, 9, "#17110F"); hoop(11, 9, blend(x, cx - rx, cy - ry, cx + rx, cy + ry, [[0, deep[17]], [0.4, red], [1, deep[7]]])); hoop(20.5, 11, blend(x, cx - rx, cy - ry, cx + rx * 0.6, cy + ry, [[0, m(120)], [0.22, m(98)], [0.4, m(70)], [0.55, m(112)], [0.75, m(88)], [1, m(124)]])); hoop(26, 2.4, "rgba(70,50,46,.55)"); hoop(6, 2, "rgba(255,255,255,.35)");
    const v = roll + phase + 0.1; x.fillStyle = "#2A2220"; x.beginPath(); x.arc(cx + Math.cos(v) * (rx - 30), cy + Math.sin(v) * (ry - 30), 4.6, 0, 6.3); x.fill();
    for (let i = 0; i < 2; i++) { const a = -2.2 + i * 2.9 + look.x * 0.3; x.strokeStyle = "rgba(255,255,255,.85)"; x.lineWidth = 6; x.beginPath(); x.ellipse(cx, cy, rx - 20.5, ry - 20.5, 0, a, a + 0.26); x.stroke(); }
  };
  wheel(REAR, 0, 8); 

  // Chrome, lit by a lamp that follows the pointer.
  const lx = P.inside ? clamp((P.x - 800) / 800, -1) * s.near(P.x, P.y, 1) : 0.12 * Math.sin(t * 0.4);
  const chrome = (key: string, box: readonly [number, number, number, number], tubes: P3[][], lift = 1) => s.light(s.relief(key, box, (k) => { for (const q of tubes) k.rope(q, lift); }), (q, k) => {
    const v = clamp(0.6 - 0.42 * q.ny - (0.34 - 0.5 * lx) * q.nx + 0.13 * q.nz + 0.05 * Math.sin(q.x / 40 + q.y / 60)), m = env[Math.round(v * 127)], hot = Math.max(0, 0.42 * lx * q.nx - 0.62 * q.ny + 0.66 * q.nz) ** 26, bounce = 0.32 * smooth(0.25, 0.8, q.ny) * smooth(560, 760, q.y);
    k[0] = m[0] + 190 * hot + 60 * bounce; k[1] = m[1] + 190 * hot - 20 * bounce; k[2] = m[2] + 190 * hot - 24 * bounce;
  });
  chrome("far side", [540, 340, 1080, 640], [[[690, 372, 5], [640, 480, 5], [607, 556, 5]], [[746, 612, 6], [610, 560, 6]], [[962, 430, 8], [1000, 520, 7], [1022, 572, 6], [1040, 602, 5]]]);
  // Chain and cog.
  x.setLineDash([4.6, 3.4]); x.strokeStyle = "#5A4F4A"; x.lineWidth = 5.4; x.lineDashOffset = chain; x.beginPath(); x.moveTo(572, 556); x.lineTo(750, 566); x.stroke(); x.beginPath(); x.moveTo(574, 578); x.lineTo(740, 658); x.stroke(); x.setLineDash([]); x.fillStyle = "#6E645E"; x.beginPath(); x.ellipse(574, 567, 13, 15, 0, 0, 6.3); x.fill();
  chrome("frame", [530, 280, 1080, 680], [[[687, 370, 10], [574, 566, 7.5]], [[746, 612, 9], [574, 568, 7]], [[662, 292, 8], [690, 372, 11], [746, 612, 12.5]], [[688, 374, 11], [946, 384, 12.5]], [[953, 412, 14.5], [852, 510, 14.5], [746, 612, 13.5]]]);
  wheel(FRONT, 0.4, -10);
  chrome("fork", [900, 290, 1080, 660], [[[958, 424, 9.5], [978, 510, 9], [994, 570, 7.5], [1016, 611, 6.5]], [[938, 344, 13.5], [958, 428, 15]], [[934, 330, 10], [940, 350, 11]]]);
  // Chainring and crank, turning.
  const spin = roll * 0.42; x.strokeStyle = blend(x, 700, 570, 790, 660, [[0, "#FFFFFF"], [0.4, "#8C8480"], [0.7, "#E9DFD8"], [1, "#6E645E"]]); x.lineWidth = 9; x.beginPath(); x.ellipse(746, 612, 38, 44, 0, 0, 6.3); x.stroke(); x.setLineDash([3.6, 3.6]); x.strokeStyle = "#4A403C"; x.lineWidth = 4; x.lineDashOffset = -chain; x.beginPath(); x.ellipse(746, 612, 44, 50, 0, 0, 6.3); x.stroke(); x.setLineDash([]);
  for (let i = 0; i < 5; i++) { const a = spin + (i / 5) * 6.283; x.strokeStyle = i % 2 ? "#D9CFC8" : "#A79C96"; x.lineWidth = 7; x.beginPath(); x.moveTo(746, 612); x.lineTo(746 + Math.cos(a) * 36, 612 + Math.sin(a) * 42); x.stroke(); }
  const ca = 0.52 + (gale > 0 ? 0.5 * Math.sin(t * 0.5) : 0), ex = 746 + 78 * Math.cos(ca), ey = 612 + 78 * Math.sin(ca); x.lineCap = "round"; for (const [w, ink, d] of [[17, "#57504C", 1.6], [13, "#D9D2CC", 0], [5, "#FFFFFF", -3]] as const) { x.strokeStyle = ink; x.lineWidth = w; x.beginPath(); x.moveTo(746, 612 + d); x.lineTo(ex, ey + d); x.stroke(); } x.strokeStyle = "#2A2422"; x.lineWidth = 11; x.beginPath(); x.moveTo(ex - 14, ey + 7); x.lineTo(ex + 16, ey + 6); x.stroke(); x.strokeStyle = "#E9E2DC"; x.lineWidth = 4; x.beginPath(); x.moveTo(ex - 12, ey + 3); x.lineTo(ex + 14, ey + 2); x.stroke();
  for (const [q, y, r] of [[746, 612, 13], [574, 566, 9], [606, 558, 8], [1016, 612, 11], [1036, 602, 9]] as const) { x.fillStyle = "#4A433F"; x.beginPath(); x.arc(q, y, r, 0, 6.3); x.fill(); x.fillStyle = "#F4EEE8"; x.beginPath(); x.arc(q - r * 0.2, y - r * 0.25, r * 0.6, 0, 6.3); x.fill(); x.fillStyle = "#3A3330"; x.beginPath(); x.arc(q, y, r * 0.26, 0, 6.3); x.fill(); }
  // Bars, taped red at the drops.
  const grip = rgb(red), tape = (key: string, pts: P3[]) => s.light(s.relief(key, [900, 270, 1150, 460], (k) => k.rope(pts, 1)), (q, k) => { const d = clamp(0.16 - 0.5 * q.ny + 0.55 * q.nz + 0.3 * lx * q.nx), sh = Math.max(0, 0.7 * q.nz - 0.7 * q.ny) ** 14, w = 0.86 + 0.14 * Math.sin((q.x - q.y) / 3.4); k[0] = grip[0] * d * 1.3 * w + 150 * sh; k[1] = grip[1] * d * 1.3 * w + 130 * sh; k[2] = grip[2] * d * 1.3 * w + 120 * sh; });
  chrome("bar right", [900, 270, 1150, 460], [RIGHT_BAR]); tape("grip right", RIGHT_GRIP); chrome("stem", [900, 280, 1020, 370], [[[934, 328, 10], [968, 324, 10], [996, 318, 10]]]); chrome("bar left", [900, 270, 1150, 460], [LEFT_BAR]); tape("grip left", LEFT_GRIP);
  // The saddle.
  s.light(s.relief("saddle", [570, 240, 760, 320], (k) => { k.rope([[616, 268, 21], [640, 272, 20], [672, 274, 13], [704, 275, 10], [724, 278, 8]], 0.9); k.rope([[604, 262, 13], [622, 262, 15]], 0.9); }), (q, k) => { const d = clamp(0.12 - 0.5 * q.ny + 0.3 * q.nz), sh = Math.max(0, 0.62 * q.nz - 0.76 * q.ny + 0.2 * lx * q.nx) ** 16; k[0] = 20 + 66 * d + 150 * sh; k[1] = 18 + 62 * d + 146 * sh; k[2] = 20 + 64 * d + 146 * sh; });
  x.strokeStyle = "#5E5652"; x.lineWidth = 4.4; x.beginPath(); x.moveTo(628, 290); x.quadraticCurveTo(660, 306, 700, 288); x.stroke();
}

export default function TrackBike(props: TrackBikeProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { focus: 0.51, zoom: 1.85, ink: 0.55 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.wallColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.wallColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own ? 0 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A chrome track bike with red tyres and red bar tape in front of a giant red word, with silk ribbons blowing past, drawn in coloured text characters"} />
    </div>
  );
}
