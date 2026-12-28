"use client";
// AsciiUI · Grumpy pup · https://asciiui.site/animations/grumpy-pup
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, curve, fbm, fontOf, glow, groundOf, lerp, noise, paintedField, ramp, RAMPS, random, shades, smooth, trace, type Box, type Brush, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "grumpy-pup",
  name: "Grumpy pup",
  job: "Hero backgrounds",
  use: "A deeply unimpressed puppy whose eyes follow the pointer",
  description: "A big fluffy puppy in a red knitted sweater, every hair painted in coloured characters. It breathes, blinks and twitches its nose, its eyes follow your pointer, and its ears lift when you come near. It is not impressed. For games, brands with a character and pages that dare to be funny.",
  tags: ["dog", "puppy", "character", "mascot", "fur", "red", "playful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2,
  fps: 60,
  layers: ["Scene"],
} as const;

export type GrumpyPupProps = PieceProps & {
  /** How low the lids and brows sit, 0 (merely tired) to 1 (furious). */
  grump?: number;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The room behind the characters. */
  roomColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { grump: 1, wash: 0.68, roomColor: "#3A080A" };

type Live = GrumpyPupProps & typeof defaults;

const CREAM = ramp(["#6E3A2C", "#AE7658", "#DDB28E", "#F4D9B8", "#FFF0DA", "#FFFDF6"], 48), TAN = ramp(["#3E1408", "#7E3C14", "#B96A2A", "#DE964A", "#F6C688", "#FFE6BE"], 48), KNIT = shades(["#2A0406", "#6A0A0E", "#B4151A", "#DC2C26", "#FF7A5A"], 64);
const HX = 805, HY = 354, AX = 250, AY = 247; // the head
const patchEdge = curve([[100, 990], [160, 934], [200, 892], [250, 854], [300, 834], [350, 828], [380, 838], [402, 868], [424, 930], [440, 1010], [452, 1090]]);
/** 0 in the middle of the head, 1 on its outline. */
const out = (px: number, py: number) => (Math.abs((px - HX) / AX) ** 2.7 + Math.abs((py - HY) / AY) ** 2.7) ** (1 / 2.7);
const EYES = [{ x: 702, y: 392, pts: [[648, 365], [700, 372], [754, 385], [750, 404], [728, 422], [700, 428], [668, 417], [652, 394]], lid: [644, 363, 758, 387] }, { x: 912, y: 388, pts: [[970, 361], [916, 370], [858, 384], [862, 403], [886, 418], [914, 424], [948, 412], [966, 390]], lid: [974, 359, 852, 386] }] as const;

/** Hair: n strokes over a shape, longest and lightest on top. */
function fur(b: Brush, r: () => number, n: number, at: (i: number) => readonly number[] | null, way: (px: number, py: number) => number, ink: (px: number, py: number, k: number) => string, len: number, w: number) {
  b.lineCap = "round";
  for (let i = 0; i < n; i++) { const p = at(i); if (!p) continue; const a = way(p[0], p[1]) + (r() - 0.5) * 0.5, l = len * (0.6 + 0.8 * r()), q = (r() - 0.5) * l * 0.4; b.strokeStyle = ink(p[0], p[1], r()); b.lineWidth = w * (0.7 + 0.6 * r()); b.beginPath(); b.moveTo(p[0], p[1]); b.quadraticCurveTo(p[0] + Math.cos(a) * l * 0.5 - Math.sin(a) * q, p[1] + Math.sin(a) * l * 0.5 + Math.cos(a) * q, p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l); b.stroke(); }
}
const pick = (inks: string[], v: number) => inks[Math.round(clamp(v) * (inks.length - 1))];

/** One floppy ear, hung from the top of the head: k is -1 for the left one, 1 for the right one. */
function ear(b: Brush, k: number) {
  const r = random(k > 0 ? 5 : 6), X = (v: number) => HX + k * v, shape = () => { b.beginPath(); b.moveTo(X(96), 118); b.bezierCurveTo(X(210), 70, X(330), 150, X(404), 270); b.bezierCurveTo(X(446), 350, X(400), 500, X(330), 540); b.bezierCurveTo(X(280), 560, X(250), 480, X(236), 400); b.bezierCurveTo(X(226), 290, X(190), 190, X(96), 118); };
  shape(); b.fillStyle = blend(b, X(130), 120, X(330), 540, [[0, "#C27430"], [0.4, "#A45A22"], [1, "#6E3412"]]); b.fill();
  const inside = (u: number, v: number) => { const cx = lerp(140, 318, u ** 0.72) + 34 * Math.sin(u * 3.1), cy = lerp(118, 526, u ** 1.12) - 26 * Math.sin(u * 3.1), w = 34 + 82 * Math.sin(Math.min(1, u * 1.06 + 0.06) * 2.9) ** 0.8; return [X(cx + v * w * 0.86), cy - v * w * 0.34, v] as const; };
  let v = 0, u = 0; fur(b, r, 5200, (i) => { u = 1 - (i / 5200) ** 0.8 + 0.05 * (r() - 0.5); if (u < 0 || u > 1) return null; v = (r() * 2 - 1) * 1.02; return inside(u, v); }, (px, py) => { const f = clamp((py - 110) / 420); return k > 0 ? lerp(0.3, 1.75, f) + v * -0.35 : Math.PI - lerp(0.3, 1.75, f) + v * 0.35; }, (px, py, q) => { const f = clamp((py - 110) / 420), rim = smooth(0.62, 1, v) * 0.42 + smooth(0.86, 1, f) * 0.25; return pick(TAN, 0.42 + 0.2 * smooth(0.5, 0.05, f) - 0.24 * smooth(0.1, -0.8, v) - 0.12 * f + rim + 0.3 * (q - 0.5) + 0.12 * Math.sin(v * 9 + f * 4)); }, 40, 4.4);
}

function face(b: Brush) {
  const r = random(9);
  b.beginPath(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * 6.2832, c0 = Math.cos(a), s0 = Math.sin(a); b.lineTo(HX + AX * 0.985 * Math.sign(c0) * Math.abs(c0) ** 0.74, HY + AY * 0.985 * Math.sign(s0) * Math.abs(s0) ** 0.74); } b.fillStyle = "#D9AE8C"; b.fill();
  const pts = Array.from({ length: 15000 }, () => { let px = 0, py = 0, d = 2; while (d > 1) { px = HX + (r() * 2 - 1) * AX; py = HY + (r() * 2 - 1) * AY; d = out(px, py); } return [px, py, Math.hypot(px - 797, (py - 432) * 1.1)] as const; }).sort((p, q) => q[2] - p[2]);
  fur(b, r, pts.length, (i) => pts[i], (px, py) => Math.atan2(py - 424, px - 797) + 0.18 * Math.sin(px / 60) , (px, py, q) => {
    const d = out(px, py), tan = smooth(-9, 9, px - patchEdge(py) + 16 * (noise(px / 16, py / 16) - 0.5)) * smooth(462, 440, py), nx = (px - HX) / AX, ny = (py - HY) / AY;
    const socket = Math.exp(-(((px - 704) / 72) ** 2) - ((py - 356) / 30) ** 2) + Math.exp(-(((px - 912) / 72) ** 2) - ((py - 350) / 30) ** 2), brow = Math.exp(-(((px - 704) / 64) ** 2) - ((py - 316) / 20) ** 2) + Math.exp(-(((px - 912) / 64) ** 2) - ((py - 310) / 20) ** 2), stop = Math.exp(-(((px - 800) / 30) ** 2) - ((py - 352) / 50) ** 2), puff = Math.exp(-(((px - 728) / 66) ** 2) - ((py - 496) / 44) ** 2) + Math.exp(-(((px - 870) / 66) ** 2) - ((py - 494) / 44) ** 2), chin = Math.exp(-(((px - 797) / 60) ** 2) - ((py - 532) / 16) ** 2), bridge = Math.exp(-(((px - 797) / 34) ** 2) - ((py - 400) / 26) ** 2);
    const l = 0.58 - 0.13 * ny - 0.3 * nx * nx - 0.16 * d ** 5 - 0.3 * socket + 0.17 * brow - 0.16 * stop + 0.17 * puff - 0.2 * chin + 0.16 * bridge + 0.1 * Math.exp(-(((px - 760) / 120) ** 2) - ((py - 220) / 80) ** 2) + 0.34 * smooth(0.88, 1, d) + 0.2 * (q - 0.5) + 0.08 * (noise(px / 24, py / 40) - 0.5);
    return pick(tan > 0.5 ? TAN : CREAM, l - (tan > 0.5 ? 0.04 : 0));
  }, 25, 4);
}

function sweater(s: Scene, b: Brush) {
  const knit = (path: () => void, box: Box, light: (px: number, py: number) => number, rib: (px: number, py: number) => number) => { b.save(); path(); b.clip(); s.shade(b, box, (px, py, k) => { const v = clamp(light(px, py) + rib(px, py)), m = KNIT[Math.round(v * 63)]; k[0] = m[0]; k[1] = m[1]; k[2] = m[2]; k[3] = 1; }); b.restore(); };
  knit(() => { b.beginPath(); b.moveTo(498, 920); b.bezierCurveTo(528, 790, 590, 730, 660, 690); b.lineTo(936, 690); b.bezierCurveTo(972, 760, 990, 840, 1004, 920); b.closePath(); }, [490, 680, 1010, 910], (px, py) => { const u = (px - 760) / 250, arm = Math.exp(-(((py - (742 + 0.0011 * (px - 560) ** 2)) / 13) ** 2)) * smooth(860, 780, px) * smooth(540, 600, px); return 0.56 - 0.42 * u * u  - 0.32 * Math.exp(-(((py - 728) / 26) ** 2)) - 0.3 * arm + 0.14 * Math.exp(-(((px - 640 - (py - 700) * 0.1) / 60) ** 2)) + 0.3 * smooth(0.86, 1.02, Math.abs(u)); }, (px, py) => 0.15 * Math.sin((px + 5 * Math.abs(((py / 9) % 2) - 1)) * 0.52));
  knit(() => { b.beginPath(); b.moveTo(676, 588); b.bezierCurveTo(664, 640, 640, 660, 648, 694); b.bezierCurveTo(720, 744, 860, 756, 934, 726); b.bezierCurveTo(944, 690, 916, 640, 906, 588); b.closePath(); }, [630, 586, 950, 756], (px, py) => { const u = (px - 792) / 150, roll = Math.exp(-(((py - 700 - 22 * (1 - u * u)) / 22) ** 2)); return 0.6 - 0.36 * u * u - 0.5 * smooth(650, 596, py) + 0.2 * roll - 0.2 * Math.exp(-(((py - 668 - 16 * (1 - u * u)) / 9) ** 2)) + 0.22 * smooth(0.84, 1, Math.abs(u)); }, (px, py) => 0.17 * Math.sin((px - 792) * 0.44 + (py - 660) * 0.02 * ((px - 792) / 60)));
}

function paint(s: Scene, o: Live) {
  const { x, t, look, c } = s, P = s.pointer, mood = s.follow("grump", clamp(o.grump, 0, 1)), calm = 1 - mood;
  s.put(s.layer("room", (b) => {
    s.shade(b, [-90, -900, 1690, 900], (px, py, k) => { const d = Math.hypot((px - 860) / 820, (py - 330) / 620), n = fbm(px / 420, py / 420, 4) - 0.5, beam = Math.exp(-(((px - 1290 - (440 - py) * 0.75) / 210) ** 2)) * smooth(760, 120, py), arc = Math.exp(-(((Math.hypot(px - 1680, py - 700) - 210) / 60) ** 2)), l = Math.exp(-d * d * 1.5) + 0.38 * beam + 0.26 * arc + 0.12 * n; k[0] = 40 + 172 * l; k[1] = 8 + 40 * l + 14 * l * l; k[2] = 10 + 28 * l; k[3] = 1; });
    // A paw on the wall, out of focus.
    for (const [q, y, rx, ry, a] of [[1424, 158, 52, 44, 0.2], [1374, 84, 28, 36, -0.3], [1444, 62, 28, 37, 0.1], [1496, 102, 25, 33, 0.6]] as const) for (const [k, al] of [[1.24, 0.16], [1.1, 0.3], [0.94, 0.6]] as const) { b.fillStyle = `rgba(226,58,44,${al})`; b.beginPath(); b.ellipse(q, y, rx * k, ry * k, a, 0, 6.3); b.fill(); }
  }), -look.x * 5);
  const warm = 0.9 + 0.1 * Math.sin(t * 0.8); glow(x, 805, 380, 560, "#FF5A38", 0.3 * warm, 0.9); glow(x, 805, 600, 320, "#FF8A50", 0.3 * warm, 0.5);
  for (let i = 0; i < 22; i++) { const h = c.hash(i, 1), g = c.hash(i, 2), f = (h + t * (0.01 + 0.012 * g)) % 1; glow(x, 1600 * g + 40 * Math.sin(t * 0.3 + i), 900 - 1000 * f, 7 + 13 * h * h, i % 3 ? "#FF7A52" : "#FFD9A8", 0.7 * Math.sin(f * 3.14)); }

  const breath = Math.sin(t * 1.4), sway = 0.012 * Math.sin(t * 0.5), hx = look.x * 15, hy = look.y * 9 + 2.4 * breath;
  x.save(); x.translate(792, 900); x.scale(1 + 0.004 * breath, 1 + 0.008 * breath); x.translate(-792, -900); s.put(s.layer("sweater", (b) => sweater(s, b), [480, 570, 1020, 930])); x.restore();
  glow(x, 792 + hx * 0.5, 612, 170, "#1E0204", 0.8, 0.2);
  x.save(); x.translate(HX + hx, 600 + hy); x.rotate(sway + look.x * 0.022); x.translate(-HX, -600);
  // Ears: they swing late, and prick up when you come close.
  for (const k of [-1, 1]) { const at = s.near(HX + k * 310, 340, 190); x.save(); x.translate(HX + k * 130, 150); x.rotate(k * (0.03 * Math.sin(t * 0.9 + k) - 0.1 * at - 0.02 * Math.max(0, Math.sin(t * 0.37 + k * 2)) ** 30 * Math.sin(t * 30)) - sway * 1.4); x.translate(-(HX + k * 130), -150); s.put(s.layer(k < 0 ? "ear left" : "ear right", (b) => ear(b, k), k < 0 ? [350, 50, 740, 600] : [870, 50, 1260, 600])); x.restore(); }
  s.put(s.layer("face", (b) => face(b), [520, 70, 1090, 650]));
  // A mouth that turns down. The best you will get out of him is a straight one, with a hint at the corners.
  const my = 482 + 8 * calm, me = 512 - 32 * calm; x.lineCap = "round"; for (const [w, ink] of [[15, "rgba(110,54,36,.24)"], [6, "rgba(70,26,18,.78)"]] as const) { x.strokeStyle = ink; x.lineWidth = w; x.beginPath(); x.moveTo(797, 462); x.lineTo(797, my); x.moveTo(732, me); x.quadraticCurveTo(752, my, 797, my); x.quadraticCurveTo(842, my, 864, me - 2); x.stroke(); }

  // The eyes follow you. The lids stay where they are: he has seen better.
  const blink = Math.max(0, 1 - Math.abs(((t + 1.4) % 4.7) - 0.12) / 0.12), gx = P.inside ? clamp((P.x - 805) / 420, -1) * 15 : 7 * Math.sin(t * 0.33) + 4, gy = P.inside ? clamp((P.y - 390) / 300, -1) * 7 : 1.5 * Math.sin(t * 0.21);
  EYES.forEach((e, i) => {
    const [lx0, ly0, lx1, inner] = e.lid, ly1 = inner - 20 * calm, drop = blink * 52 + 3 - 10 * calm;
    x.save(); trace(x, e.pts.map(([q, y], n) => [q, y - calm * [4, 17, 21, 6, 0, 0, 0, 0][n]] as const), true); x.clip(); x.fillStyle = blend(x, 0, e.y - 28, 0, e.y + 36, [[0, "#C9A898"], [0.35, "#FFF6EC"], [1, "#E9CDBE"]]); x.fillRect(e.x - 90, e.y - 60, 180, 120);
    const ix = e.x + gx + (i ? -4 : 10), iy = e.y - 4 + gy; x.fillStyle = "#2A0C0A"; x.beginPath(); x.arc(ix, iy, 31, 0, 6.3); x.fill(); const g = x.createRadialGradient(ix, iy + 10, 3, ix, iy, 28); g.addColorStop(0, "#C4663A"); g.addColorStop(0.6, "#7E3022"); g.addColorStop(1, "#3E130F"); x.fillStyle = g; x.beginPath(); x.arc(ix, iy, 27, 0, 6.3); x.fill(); x.fillStyle = "#0A0405"; x.beginPath(); x.arc(ix, iy, 17, 0, 6.3); x.fill(); x.fillStyle = "#FFFFFF"; x.beginPath(); x.ellipse(ix - 9, iy - 8, 6.4, 6, 0, 0, 6.3); x.fill(); x.fillStyle = "rgba(255,220,200,.7)"; x.beginPath(); x.ellipse(ix + 10, iy + 12, 5, 3.4, 0, 0, 6.3); x.fill();
    x.fillStyle = i ? "#B06428" : "#DDB596"; x.beginPath(); x.moveTo(lx0, ly0 - 40); x.lineTo(lx1, ly1 - 40); x.lineTo(lx1, ly1 + drop); x.lineTo(lx0, ly0 + drop); x.fill(); x.restore();
    x.lineCap = "round"; x.strokeStyle = "#2E0F0A"; x.lineWidth = 9; x.beginPath(); x.moveTo(lx0, ly0 + Math.min(drop, 30)); x.quadraticCurveTo((lx0 + lx1) / 2, (ly0 + ly1) / 2 - 3 + drop, lx1, ly1 + Math.min(drop, 16)); x.stroke(); x.strokeStyle = "rgba(60,20,14,.6)"; x.lineWidth = 4; x.beginPath(); x.moveTo(e.pts[7][0], e.pts[7][1]); x.quadraticCurveTo(e.x - (i ? -8 : 8), e.y + 44, e.pts[3][0], e.pts[3][1]); x.stroke();
    x.strokeStyle = i ? "rgba(74,30,10,.75)" : "rgba(140,84,60,.7)"; x.lineWidth = 7; x.beginPath(); x.moveTo(lx0, ly0 - 28 + 4 * calm); x.quadraticCurveTo(e.x, e.y - 46 - 26 * calm, lx1, ly1 - 7 - 16 * calm); x.stroke();
  });
  // Nose: wet, warm, unimpressed.
  const twitch = 1.6 * Math.max(0, Math.sin(t * 0.9)) ** 12 * Math.sin(t * 26);
  s.light(s.relief("nose", [745, 398, 850, 482], (k) => { k.dome(797, 430, 39, 26, 30); k.dome(797, 448, 25, 22, 18); }), (q, k) => { const d = clamp(0.28 - 0.62 * q.ny + 0.3 * q.nz), h = Math.max(0, 0.66 * q.nz - 0.72 * q.ny + 0.24 * q.nx) ** 22, w = Math.max(0, q.ny) * 0.4, hole = Math.exp(-(((Math.abs(q.x - 797) - 16) / 7) ** 2) - ((q.y - 446) / 7) ** 2); k[0] = (54 + 96 * d + 250 * h + 70 * w) * (1 - 0.85 * hole); k[1] = (18 + 44 * d + 240 * h + 20 * w) * (1 - 0.85 * hole); k[2] = (16 + 36 * d + 226 * h + 14 * w) * (1 - 0.85 * hole); }, twitch);
  x.restore();
}

export default function GrumpyPup(props: GrumpyPupProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { focus: 0.503, zoom: 1.85 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.roomColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.roomColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own ? 0 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A fluffy cream and tan puppy with half-closed, unimpressed eyes, wearing a red knitted turtleneck, drawn in coloured text characters"} />
    </div>
  );
}
