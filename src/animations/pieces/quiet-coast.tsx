"use client";
// AsciiUI · Quiet coast · https://asciiui.site/animations/quiet-coast
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, clouds, curve, flower, foliage, fontOf, glow, grass, groundOf, lerp, noise, paintedField, RAMPS, random, rgba, rock, smooth, trace, under, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "quiet-coast",
  name: "Quiet coast",
  job: "Hero backgrounds",
  use: "A bay at sunset with rolling surf and a lighthouse",
  description: "A quiet bay as the sun goes down, painted in coloured characters: swells rise, break and run up the sand, a lighthouse turns its lamp, clouds glow pink, and gorse and lavender move in the wind in front. The sky and the sea stay calm for your headline.",
  tags: ["coast", "sea", "sunset", "beach", "lighthouse", "travel", "landscape", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 6,
  fps: 60,
  layers: ["Scene"],
} as const;

export type QuietCoastProps = PieceProps & {
  /** How high and fast the waves come in, 0 (flat calm) to 2. */
  swell?: number;
  /** How hard the wind blows in the flowers and the clouds, 0 to 2. */
  wind?: number;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The night behind the characters. */
  nightColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { swell: 1, wind: 1, wash: 0.72, nightColor: "#131C2B" };

type Live = QuietCoastProps & typeof defaults;

const STONE = ["#3B2A36", "#6E4C52", "#A87468", "#DFA27F", "#FBD0A0"];
const TURF = ["#0C1810", "#1E3517", "#43571E", "#7E822C", "#D2AE52"];
const LAVENDER = ["#8E5CC2", "#6B3FA0", "#F6E7A0"] as const, GORSE = ["#FFC52E", "#E08E12", "#7A3E08"] as const;
const shore = curve([[-200, 690], [200, 674], [463, 661], [753, 636], [1076, 580], [1291, 524], [1378, 482], [1700, 482]]);
const slope = curve([[560, 716], [690, 694], [800, 680], [970, 642], [1130, 622], [1290, 588], [1420, 545], [1500, 504], [1540, 470], [1600, 428], [1700, 390]]);
const near = curve([[-100, 566], [60, 586], [180, 624], [320, 650], [470, 686], [640, 716], [760, 744], [900, 782], [1080, 840], [1200, 910], [1700, 1100]]);
const cape = curve([[850, 414], [880, 404], [960, 397], [1080, 398], [1240, 400]]);
const cliff = curve([[1108, 440], [1140, 424], [1185, 404], [1240, 391], [1291, 377], [1360, 370], [1460, 364], [1700, 346]]);

function paint(s: Scene, o: Live) {
  const { x, t, look } = s, wind = clamp(o.wind, 0, 2), sea = clamp(o.swell, 0, 2);
  s.put(s.layer("sky", (b) => s.shade(b, [-80, -700, 1680, 470], (px, py, c) => {
    // Night above, fire along the horizon, brightest behind the headland.
    const h = clamp((py + 120) / 545), d = Math.hypot((px - 1160) / 620, (py - 400) / 300), warm = clamp(1.12 - d) * smooth(0.1, 0.9, h + 0.1), k = h ** 1.35, mauve = smooth(0.35, 0.85, h);
    c[0] = lerp(24, 74, k) + 92 * mauve * (0.45 + 0.55 * smooth(-200, 900, px)) + 150 * warm; c[1] = lerp(44, 66, k) + 26 * mauve + 108 * warm * warm; c[2] = lerp(74, 96, k) - 8 * mauve - 34 * warm; c[3] = 1;
  })));
  glow(x, 1155, 398, 230 + 10 * Math.sin(t * 0.4), "#FFC45C", 0.55, 0.6); glow(x, 1155, 402, 90, "#FFE9A8", 0.8, 0.5);
  s.put(s.layer("clouds", (b) => {
    const pink = ["#7A5468", "#D98A6C", "#FFC792"] as const, gold = ["#A05F5A", "#F29C66", "#FFD592"] as const, dusk = ["#4A4A66", "#86606E", "#C78677"] as const;
    const wisp = (cx: number, cy: number, w: number, h: number, inks: readonly [string, string, string], seed: number, a = 1) => clouds(s, b, [[cx, cy, w, h], [cx - w * 0.6, cy + h * 0.4, w * 0.7, h * 0.55], [cx + w * 0.7, cy + h * 0.2, w * 0.6, h * 0.6]], inks, { seed, grain: 40 + h, ragged: 1.7, soft: 0.5, alpha: a });
    wisp(1400, 146, 90, 46, pink, 2); wisp(1470, 176, 70, 22, pink, 12); wisp(1210, 214, 96, 28, pink, 3); wisp(1370, 236, 74, 22, pink, 13); wisp(1062, 120, 62, 18, pink, 4, 0.9); wisp(1500, 296, 130, 34, gold, 5); wisp(1560, 236, 90, 30, pink, 15);
    wisp(1096, 300, 120, 18, gold, 6, 0.9); wisp(880, 280, 86, 18, gold, 16, 0.8); wisp(1290, 322, 110, 16, gold, 17, 0.9); wisp(560, 200, 130, 22, dusk, 7, 0.7); wisp(740, 236, 90, 18, dusk, 18, 0.7); wisp(330, 290, 150, 20, dusk, 19, 0.6);
  }), 46 * Math.sin(t * 0.03 * (0.5 + 0.5 * wind)) - look.x * 6);

  // The sea: long swells that rise, break and run up the sand.
  const pulse = 6 * sea * Math.sin(t * 0.55), top = 425, P = s.pointer;
  s.shade(x, [-40, top - 2, 1392, 700], (px, py, c) => {
    const y = py + 1.6 * Math.sin(px / 40 + t), ys = shore(px) + pulse * smooth(1390, 900, px), d = ys - y;
    if (d < 0 || py < top || (px > 1290 && y < 466 + 10 * noise(px / 20, 3))) return;
    const far = clamp((ys - y) / (ys - top)), near01 = 1 - far, scale = 0.25 + near01, n = noise(px / (70 * scale), y / (9 * scale) - t * 0.22 * sea), fine = noise(px / (22 * scale) + t * 0.3, y / (4.2 * scale) + t * 0.5);
    const sun = Math.exp(-(((px - 1060) / 330) ** 2)) * smooth(0.35, 1, far) + 0.35 * Math.exp(-(((px - 820) / 260) ** 2)) * smooth(0.5, 1, far);
    let r = lerp(30, 58, near01) + 26 * n, g = lerp(56, 96, near01) + 32 * n, b = lerp(84, 112, near01) + 26 * n;
    const glint = sun * smooth(0.5, 0.86, 0.6 * n + 0.4 * fine) * 1.2; r += 215 * glint; g += 120 * glint; b += 40 * glint;
    // Breakers: each has its own broken line of foam, thicker near the beach, and a dark face in front.
    let foam = 0;
    for (let i = 0; i < 5; i++) {
      const p = (((i / 5 - t * 0.022 * (0.4 + 0.6 * sea)) % 1) + 1) % 1, at = 0.03 + 0.62 * p ** 1.4, wob = 0.012 * Math.sin(px / 90 + i * 2.1) + 0.02 * (noise(px / 130, i * 7.7) - 0.5), q = (far - at - wob) / (0.028 + 0.085 * (1 - p) ** 1.4), broken = smooth(0.3, 0.52, noise(px / 210 + i * 9.3, i * 3.1 + t * 0.05) + 0.22 * (1 - p));
      if (q > 0 && q < 1) foam = Math.max(foam, broken * smooth(1, 0.25, q) * (0.7 + 0.45 * fine)); else if (q > -1.2 && q <= 0) { const k = 0.32 * broken * (1 + q / 1.2); r *= 1 - k; g *= 1 - k; b *= 1 - k * 0.8; }
    }
    // Lace left on the shallows, and the last thin edge on the sand.
    const lace = smooth(64, 0, d) * smooth(0.12, 0.02, Math.abs(noise(px / 26 + 0.4 * Math.sin(t * 0.5), y / 9 - t * 0.12) - 0.5)); foam = Math.max(foam, lace * 0.85, smooth(7, 1, d) * 0.9);
    if (P.inside) { const e = Math.hypot(px - P.x, (py - P.y) * 2.4); foam = Math.max(foam, smooth(16, 0, Math.abs(e - 40 - 14 * Math.sin(t * 2))) * 0.5 * s.near(P.x, P.y, 1)); }
    const lit = 0.72 + 0.28 * smooth(200, 1200, px); foam = clamp(foam);
    c[0] = lerp(r, 255 * lit, foam); c[1] = lerp(g, 226 * lit, foam); c[2] = lerp(b, 206 * lit, foam); c[3] = 1;
  });

  s.put(s.layer("land", (b) => {
    const r = random(4);
    // The far headland and the near cliffs, turf on top, the evening sun on their left faces.
    under(b, cape, 852, 1230, 442); rock(s, b, [850, 390, 1240, 444], STONE, { grain: 34, seed: 1, light: [0.8, -0.5], base: 0.36 });
    b.fillStyle = "#26371C"; under(b, (q) => cape(q) - 2, 876, 1230, 408); b.fill(); grass(b, r, 260, [872, 1230], (q) => cape(q) - 3, 410, ["#1C2C18", "#48561F", "#A08A3A"], 6, () => 0.5);
    under(b, (q) => cliff(q) + 12 * noise(q / 17, 2), 1108, 1700, 474); rock(s, b, [1100, 350, 1700, 480], STONE, { grain: 58, seed: 4, light: [-0.85, -0.45], base: 0.5, contrast: 1.25 });
    b.fillStyle = blend(b, 0, 420, 0, 478, [[0, "rgba(40,22,34,0)"], [1, "rgba(40,22,34,.55)"]]); under(b, cliff, 1108, 1700, 476); b.fill();
    const scrub = Array.from({ length: 46 }, (_, i) => { const q = 1236 + i * 10; return [q, cliff(q) + 5 + 10 * r(), 15, 9] as const; }); foliage(b, r, scrub, ["#0F1C12", "#25401C", "#5C6E28", "#C0A245"], { leaf: 6, light: [-0.8, -0.6] });
    for (let i = 0; i < 26; i++) { const q = 985 + 150 * r(), y = 446 + 14 * r(), k = 8 + 13 * r(); b.beginPath(); b.ellipse(q, y, k, k * 0.5, 0, 0, 6.3); rock(s, b, [q - k, y - k, q + k, y + k], ["#251B26", "#57404A", "#B07A66"], { grain: 20, seed: i, light: [-0.6, -0.8], base: 0.4 }); }
  }));
  // The lighthouse, its lamp sweeping round.
  const beam = Math.sin(t * 0.7) , lamp = 0.35 + 0.65 * Math.max(0, Math.cos(t * 0.7)) ** 6;
  for (const [k, a] of [[1, Math.max(0, beam)], [-1, Math.max(0, -beam)]]) { x.fillStyle = blend(x, 1002, 0, 1002 + k * 420, 0, [[0, rgba("#FFF0C0", 0.5 * a)], [1, rgba("#FFF0C0", 0)]]); x.beginPath(); x.moveTo(1002, 334); x.lineTo(1002 + k * 420, 300); x.lineTo(1002 + k * 420, 370); x.fill(); }
  s.put(s.layer("lighthouse", (b) => {
    b.fillStyle = blend(b, 990, 0, 1016, 0, [[0, "#FFF8EA"], [0.45, "#F8E2CA"], [1, "#9A7480"]]); b.beginPath(); b.moveTo(993, 346); b.lineTo(1011, 346); b.lineTo(1017, 402); b.lineTo(987, 402); b.fill();
    b.fillStyle = "#8A2F2A"; b.fillRect(990, 364, 24, 10); b.fillStyle = "#241A24"; b.fillRect(987, 341, 30, 6); b.beginPath(); b.moveTo(992, 328); b.lineTo(1002, 314); b.lineTo(1012, 328); b.fill();
    b.fillStyle = "#F3DFCB"; b.fillRect(1022, 382, 46, 20); b.fillStyle = "#93382E"; b.beginPath(); b.moveTo(1016, 384); b.lineTo(1028, 370); b.lineTo(1062, 370); b.lineTo(1074, 384); b.fill(); b.fillStyle = "#FFD27A"; b.fillRect(1030, 389, 8, 8); b.fillRect(1050, 389, 8, 8);
  }, [960, 300, 1100, 410]));
  x.fillStyle = "#FFF3C4"; x.fillRect(994, 328, 16, 13); glow(x, 1002, 334, 34 + 50 * lamp, "#FFE79A", 0.5 + 0.5 * lamp);

  s.put(s.layer("beach", (b) => {
    const r = random(6);
    b.beginPath(); b.moveTo(1388, 474); for (let q = 1378; q >= 420; q -= 10) b.lineTo(q, shore(q) - 3); b.lineTo(420, 760); for (let q = 560; q <= 1600; q += 10) b.lineTo(q, slope(q) + 14); b.lineTo(1600, 462); b.lineTo(1450, 462); b.closePath();
    b.fillStyle = blend(b, 700, 700, 1480, 470, [[0, "#A9714E"], [0.5, "#D99C6B"], [0.85, "#F2BE88"], [1, "#E0A676"]]); b.fill(); b.save(); b.clip();
    for (let i = 0; i < 900; i++) { const q = 460 + 1100 * r(), y = lerp(shore(q), slope(q), r()); b.fillStyle = r() > 0.5 ? "rgba(255,222,170,.4)" : "rgba(110,66,48,.28)"; b.fillRect(q, y, 6 + 10 * r(), 2.4); }
    b.lineWidth = 15; b.strokeStyle = "rgba(92,58,58,.55)"; b.beginPath(); for (let q = 1384; q >= 420; q -= 10) b.lineTo(q, shore(q) + 3); b.stroke(); b.lineWidth = 7; b.strokeStyle = "rgba(240,170,130,.45)"; b.beginPath(); for (let q = 1384; q >= 420; q -= 10) b.lineTo(q, shore(q) + 13); b.stroke(); b.restore();
  }), 0, 0);
  // Two people out for a walk.
  for (const [k, ink, h] of [[0, "#2A1F2C", 19], [11, "#5A2F38", 17]] as const) { const q = 1352 + k + 26 * Math.sin(t * 0.05), y = 528 - 0.4 * q + 540, st = 3 * Math.sin(t * 3 + k); x.strokeStyle = ink; x.lineWidth = 4.6; x.beginPath(); x.moveTo(q, y - h + 5); x.lineTo(q, y - 6); x.stroke(); x.lineWidth = 2.4; x.beginPath(); x.moveTo(q - st, y); x.lineTo(q, y - 7); x.lineTo(q + st, y); x.stroke(); x.fillStyle = "#E9B48C"; x.beginPath(); x.arc(q, y - h, 3, 0, 6.3); x.fill(); }

  s.put(s.layer("slope", (b) => {
    const r = random(8);
    under(b, slope, 560, 1700, 1000); b.fillStyle = blend(b, 0, 430, 0, 900, [[0, "#8A8A34"], [0.35, "#566F24"], [0.7, "#2A4A1B"], [1, "#12260F"]]); b.fill(); b.save(); b.clip();
    for (const [cx, cy, q, a] of [[1430, 566, 230, 0.6], [1120, 660, 260, 0.5], [1560, 640, 200, 0.4], [860, 712, 200, 0.35]]) glow(b, cx, cy, q, "#F3C75A", a, 0.22);
    grass(b, r, 3600, [560, 1660], slope, 920, TURF, 14, (px, py) => 0.72 - 0.9 * smooth(0, 260, py - slope(px)) + 0.2 * Math.sin(px / 60 + py / 30)); b.restore(); grass(b, r, 420, [600, 1660], (q) => slope(q) - 3, (q) => slope(q) + 5, ["#4F5B22", "#B0963A", "#F6CF77"], 10, () => 0.6);
    // Drifts of heather across the slope.
    for (const [cx, cy, w, n] of [[1470, 556, 60, 30], [1160, 684, 90, 46], [1050, 654, 60, 26], [1480, 600, 90, 40], [960, 690, 60, 20], [1240, 640, 50, 16], [1110, 712, 60, 22]]) for (let i = 0; i < n; i++) { const q = cx + (r() - 0.5) * 2 * w, y = cy + (r() - 0.5) * w * 0.36, k = 3.6 + 3 * r(); b.fillStyle = ["#A06BD0", "#C79AE8", "#7A48AE"][i % 3]; b.beginPath(); b.ellipse(q, y, k * 1.2, k, 0, 0, 6.3); b.fill(); }
    // The sandy path down from the fence.
    trace(b, [[740, 712], [900, 726], [1070, 742], [1190, 772], [1330, 826], [1500, 876], [1700, 940], [1640, 1000], [1420, 960], [1280, 880], [1160, 812], [1020, 768], [860, 742]]); b.fillStyle = blend(b, 800, 710, 1500, 920, [[0, "#A87A54"], [0.5, "#D3A077"], [1, "#B98560"]]); b.fill(); b.save(); b.clip(); for (let i = 0; i < 500; i++) { b.fillStyle = r() > 0.5 ? "rgba(255,226,180,.45)" : "rgba(80,48,34,.4)"; b.fillRect(740 + 960 * r(), 710 + 250 * r(), 8 + 16 * r(), 3); } b.restore();
    grass(b, r, 500, [900, 1660], (q) => 742 + 0.24 * (q - 1100), (q) => 772 + 0.24 * (q - 1100), TURF, 16, () => 0.45);
  }), -look.x * 10);
  s.put(s.layer("fence", (b) => {
    const r = random(12), foot = (q: number) => 790 + (q - 1280) * 0.03;
    b.strokeStyle = "#54414A"; b.lineWidth = 8; for (const h of [36, 104]) { b.beginPath(); b.moveTo(1284, foot(1284) - h); b.lineTo(1690, foot(1690) - h - 5); b.stroke(); }
    for (let i = 0; i < 19; i++) { const q = 1282 + i * 21.5, post = i % 6 === 0, w = post ? 18 : 10.5, h = (post ? 158 : 134) + 8 * r(), y = foot(q) + 8 * r(); b.fillStyle = blend(b, q, 0, q + w, 0, [[0, "#F6CDA8"], [0.45, "#B48C7A"], [1, "#54404A"]]); b.beginPath(); b.moveTo(q, y); b.lineTo(q, y - h + 9); b.lineTo(q + w / 2, y - h - (post ? 0 : 7)); b.lineTo(q + w, y - h + 9); b.lineTo(q + w, y); b.fill(); }
    grass(b, r, 260, [1260, 1660], (q) => foot(q) - 12, (q) => foot(q) + 16, TURF, 22, () => 0.42);
  }), -look.x * 16);

  // The near dune: dark grass, gorse and lavender, moving in the wind and leaning from the pointer.
  s.put(s.layer("dune", (b) => { const r = random(14); under(b, near, -100, 1300, 1000); b.fillStyle = blend(b, 0, 560, 0, 900, [[0, "#3E5A22"], [0.3, "#28451C"], [0.7, "#1B3216"], [1, "#122410"]]); b.fill(); grass(b, r, 2600, [-60, 1250], near, 930, ["#0E1E0C", "#24421A", "#4A6A22", "#9AA03A", "#E0B85A"], 26, (px, py) => 0.72 - 0.42 * smooth(0, 150, py - near(px)) + 0.3 * (noise(px / 80, py / 40) - 0.5)); }), -look.x * 26);
  const blooms = (key: string, seed: number, list: [number, number, number, number, readonly [string, string, string], number][], k: number) => s.warp(s.layer(key, (b) => {
    const r = random(seed);
    for (const [cx, cy, w, n, inks, size] of list) for (let i = 0; i < n; i++) {
      const q = cx + (r() - 0.5) * 2 * w, y = cy + (r() - 0.5) * w * 0.7, h = size * (0.7 + 0.6 * r());
      b.strokeStyle = i % 2 ? "#1E3A18" : "#34551D"; b.lineWidth = 3; b.beginPath(); b.moveTo(q, y); b.quadraticCurveTo(q + 4, y + 30, q - 5, y + 66); b.stroke();
      flower(b, q, y, h, inks[0], inks[1], inks[2], { turn: r() * 6, squash: 0.65 + 0.3 * r() }); if (r() > 0.6) glow(b, q - h * 0.2, y - h * 0.3, h * 0.8, "#FFF3D0", 0.35);
    }
  }), (y) => k * wind * (Math.sin(t * 1.1 + y / 46) + 0.4 * Math.sin(t * 2.3 + y / 20)) * smooth(980, 640, y) - look.x * 34);
  blooms("back blooms", 21, [[60, 604, 90, 44, GORSE, 11], [190, 652, 70, 28, GORSE, 9], [150, 690, 70, 22, LAVENDER, 9], [300, 690, 80, 16, GORSE, 7]], 4);
  blooms("near blooms", 22, [[20, 766, 60, 26, LAVENDER, 15], [90, 836, 100, 34, LAVENDER, 16], [330, 862, 60, 16, GORSE, 14], [470, 872, 70, 14, GORSE, 12], [690, 878, 80, 18, LAVENDER, 11], [900, 880, 70, 16, LAVENDER, 11], [1030, 876, 40, 10, GORSE, 11], [1240, 862, 120, 36, LAVENDER, 12], [1420, 882, 60, 10, GORSE, 9]], 6);
  // Pollen and the first fireflies.
  for (let i = 0; i < 30; i++) { const h = s.c.hash(i, 1), g = s.c.hash(i, 2), q = 1600 * h + 40 * Math.sin(t * 0.3 + i), y = 620 + 250 * g + 18 * Math.sin(t * 0.5 + i * 2); glow(x, q, y, 9, "#FFE08A", 0.9 * Math.max(0, Math.sin(t * (0.6 + g) + i * 1.7)) ** 3); }
}

export default function QuietCoast(props: QuietCoastProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { focus: 0.72 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.nightColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.nightColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own ? 0 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A sandy bay at sunset with rolling surf, cliffs, a small white lighthouse, a picket fence and wild flowers, drawn in coloured text characters"} />
    </div>
  );
}
