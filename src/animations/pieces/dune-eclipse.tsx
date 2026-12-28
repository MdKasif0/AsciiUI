"use client";
// AsciiUI · Dune eclipse · https://asciiui.site/animations/dune-eclipse
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, curve, fontOf, glow, groundOf, lerp, noise, paintedField, RAMPS, rgb, smooth, type RGB, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "dune-eclipse",
  name: "Dune eclipse",
  job: "Hero backgrounds",
  use: "A dark planet rising over glowing violet dunes",
  description: "A planet eclipses its sun above a desert of violet sand, painted in coloured characters. The first light slides along the rim towards your pointer, dune crests catch fire, sand smokes off them, and a small moon follows its orbit. The dark disc is made to hold a headline.",
  tags: ["eclipse", "planet", "space", "dunes", "desert", "night", "purple", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3,
  fps: 60,
  layers: ["Scene"],
} as const;

export type DuneEclipseProps = PieceProps & {
  /** How strong the hidden sun is, 0 to 2. */
  light?: number;
  /** How much sand blows off the crests, 0 to 2. */
  wind?: number;
  /** The colour of the sunlight. */
  glowColor?: string;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The night behind the characters. */
  nightColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { light: 1, wind: 1, glowColor: "#FF9E72", wash: 0.74, nightColor: "#07060D" };

type Live = DuneEclipseProps & typeof defaults;

const CX = 800, CY = 785, R = 715; // the planet
const front = curve([[-100, 486], [0, 501], [110, 517], [212, 538], [320, 562], [424, 586], [540, 607], [660, 620], [785, 624], [920, 615], [1061, 594], [1170, 568], [1273, 542], [1380, 518], [1485, 505], [1600, 501], [1700, 503]]);
const back = curve([[-100, 300], [0, 322], [100, 344], [212, 377], [320, 414], [446, 462], [560, 506], [700, 560]]), side = curve([[1000, 590], [1100, 540], [1199, 499], [1300, 470], [1416, 447], [1510, 436], [1600, 433], [1700, 438]]);
const spur = curve([[640, 706], [785, 668], [900, 640], [1010, 612], [1100, 588], [1180, 566]]);

function paint(s: Scene, o: Live) {
  const { x, t, look, c } = s, heat = rgb(o.glowColor), P = s.pointer, power = clamp(o.light, 0, 2);
  // The sun hides behind the planet and swings slowly from one side to the other. Your pointer pulls it along.
  const swing = clamp(-0.74 * Math.cos(t * 0.06) + 0.9 * look.x, -1, 1), sun = -Math.PI / 2 + swing * 1.02, sx = CX + Math.cos(sun) * R, sy = CY + Math.sin(sun) * R, L = 0.55 + 0.45 * smooth(0.5, -0.9, swing), Q = 0.55 + 0.45 * smooth(-0.5, 0.9, swing), warm = (k: number, a: number) => `rgba(${lerp(heat[0], 255, k) | 0},${lerp(heat[1], 255, k) | 0},${lerp(heat[2], 255, k) | 0},${clamp(a)})`;
  s.put(s.layer("sky", (b) => { b.fillStyle = blend(b, 0, -540, 0, 520, [[0, "#0A0914"], [0.4, "#121022"], [0.56, "#251C3E"], [0.72, "#4E3768"], [0.84, "#935C86"], [0.94, "#DE9698"], [1, "#FFC6A2"]]); b.fillRect(-90, -900, 1800, 1700); b.fillStyle = blend(b, 300, 0, 1300, 0, [[0, "rgba(14,12,28,0)"], [0.5, "rgba(14,12,28,.5)"], [1, "rgba(20,18,58,.34)"]]); b.fillRect(-90, -900, 1800, 1500); }));
  for (let i = 0; i < 130; i++) { const q = 1700 * c.hash(i, 1) - 50, y = -500 + 860 * c.hash(i, 2) ** 0.8, k = c.hash(i, 3); if (Math.hypot(q - CX, y - CY) < R + 12) continue; x.fillStyle = `rgba(255,240,250,${(0.25 + 0.75 * k) * (0.6 + 0.4 * Math.sin(t * (0.6 + 2 * k) + i)) * smooth(400, 180, y)})`; const d = k > 0.9 ? 6 : 3.6; x.fillRect(q - look.x * 4, y, d, d); }
  // Light spilling round the planet, strongest where the sun is.
  x.save(); x.globalCompositeOperation = "lighter"; glow(x, CX, CY - 80, R + 250, "#4A3A80", 0.55); glow(x, sx, sy, 480, o.glowColor, 0.36 * power); glow(x, sx, sy, 190, "#FFC8A4", 0.4 * power); glow(x, 90, 356, 420, "#FFA184", 0.34 * L * power, 0.36); glow(x, 1540, 440, 420, "#FFA184", 0.34 * Q * power, 0.36); x.restore();

  // A dotted orbit, with a small moon on it.
  const orbit = 824, moon = -2.62 + 2.1 * ((t * 0.018 + 0.32) % 1);
  for (let i = 0; i < 118; i++) { const a = -2.66 + 2.18 * (((i + t * 0.22) % 118) / 118), f = Math.sin((a + 2.66) / 2.18 * 3.14), low = smooth(0.24, 0.62, Math.abs(a + 1.571)), q = CX + Math.cos(a) * orbit, y = CY + 16 + Math.sin(a) * orbit, near = Math.exp(-(((a - moon) / 0.12) ** 2)); x.fillStyle = `rgba(255,226,236,${clamp(0.34 + 0.36 * (1 - f) + near) * low})`; const d = 4 + 3 * near; x.fillRect(q - d / 2, y - d / 2, d, d); }
  { const q = CX + Math.cos(moon) * orbit, y = CY + 16 + Math.sin(moon) * orbit; const low = smooth(0.24, 0.62, Math.abs(moon + 1.571)); glow(x, q, y, 34, "#FFDCE4", 0.8 * low); x.fillStyle = `rgba(255,246,240,${low})`; x.beginPath(); x.arc(q, y, 7, 0, 6.3); x.fill(); }

  // The planet: black, with a skin of violet air inside its rim.
  x.fillStyle = "#0A0912"; x.beginPath(); x.arc(CX, CY, R, 0, 6.2832); x.fill();
  x.save(); x.clip(); s.shade(x, [84, 66, 1516, 640], (px, py, k) => {
    const dx = px - CX, dy = py - CY, d = R - Math.sqrt(dx * dx + dy * dy), a = Math.exp(-(((px - sx) / 420) ** 2) - ((py - sy) / 420) ** 2), air = Math.exp(-d / 34) * (0.55 + 0.6 * a) + 0.62 * Math.exp(-d / 120) * (0.4 + 0.8 * a), haze = smooth(330, 640, py) * (L * Math.exp(-(((px - 250) / 300) ** 2)) + Q * Math.exp(-(((px - 1370) / 270) ** 2))) * power, low = 0.3 * smooth(420, 640, py) * power, g = 0.9 + 0.2 * noise(px / 7, py / 5);
    k[0] = (10 + 92 * air * (1 + 0.5 * a) + heat[0] * 0.72 * haze + 74 * low) * g; k[1] = (9 + 66 * air + heat[1] * 0.56 * haze + 34 * low) * g; k[2] = (18 + 122 * air + heat[2] * 0.62 * haze + 52 * low) * g; k[3] = 1;
  }); x.restore();
  // Its rim, in short arcs: a thin line that swells and whitens by the sun.
  for (let i = 0; i < 96; i++) { const a = -2.72 + (i / 96) * 2.3, d = a + 0.012 - sun, b = Math.exp(-((d / 0.42) ** 2)) * power, top = 0.5 + 0.3 * Math.cos((a + 1.571) * 1.4); for (const [w, k, e] of [[15, 0.1, 0.2], [6 + 5 * b, 0.6, 0.5], [3.6, 0.92, 0.7]] as const) { x.strokeStyle = b > 0.3 || k > 0.8 ? warm(k, e * (top + b)) : `rgba(196,160,240,${clamp(e * (top + b))})`; x.lineWidth = w; x.beginPath(); x.arc(CX, CY, R + 1, a, a + 0.027); x.stroke(); } }
  // The diamond, where the sun shows first.
  const pulse = Math.min(1, (0.8 + 0.2 * Math.sin(t * 1.3)) * power); glow(x, sx, sy, 92, "#FFC99C", 0.72 * pulse); glow(x, sx, sy, 34, "#FFF0D8", pulse); glow(x, sx, sy, 300, "#FFD2A8", 0.5 * pulse, 0.022);

  // Dunes: a crest of light, then grain and wind ripples falling into the dark.
  const dune = (top: (q: number) => number, x0: number, x1: number, bottom: number, glowAt: (q: number) => number, reach: number, fade: (q: number, d: number) => number, body: RGB, seed: number) => {
    s.shade(x, [x0, Math.min(top(x0), top((x0 + x1) / 2), top(x1)) - 8, x1, bottom], (px, py, k) => {
      const d = py - top(px); if (d < -5) return;
      const g = noise(px / 5 + seed, py / 4), rip = 0.5 + 0.5 * Math.sin((py * 0.9 + px * 0.16 + 22 * noise(px / 90 + seed, py / 40)) / 4.6), e = glowAt(px) * power, lit = e * (Math.exp(-(((d - 2) / 7) ** 2)) * 1.3 + 0.5 * Math.exp(-d / (reach * 0.24)) * (0.5 + 0.9 * g)), shade = Math.exp(-d / reach) * (0.2 + 0.52 * g + 0.2 * rip) * (0.52 + 0.48 * e), p = s.near(px, py, 190) * (0.3 + 0.6 * g + 0.3 * rip);
      k[0] = 7 + body[0] * shade + heat[0] * lit + 190 * p; k[1] = 6 + body[1] * shade + heat[1] * lit + 110 * p; k[2] = 13 + body[2] * shade + heat[2] * lit + 130 * p; k[3] = fade(px, d);
    });
  };
  const atLeft = (q: number) => L * Math.exp(-(((q - 200) / 210) ** 2)) + 0.22, atRight = (q: number) => Q * Math.exp(-(((q - 1400) / 240) ** 2)) + 0.22;
  dune(back, -60, 640, 640, atLeft, 130, (q, d) => smooth(620, 330, q) * smooth(-5, 3, d), [124, 66, 116], 3);
  dune(side, 1010, 1660, 640, atRight, 110, (q, d) => smooth(1040, 1290, q) * smooth(-5, 3, d), [120, 64, 118], 9);
  // Sand smoking off the crests.
  const smoke = (top: (q: number) => number, x0: number, x1: number, n: number, seed: number, a: number) => { for (let i = 0; i < n; i++) { const h = c.hash(i, seed), f = (h + t * (0.05 + 0.05 * c.hash(i, seed + 1)) * (0.3 + 0.7 * o.wind)) % 1, q = lerp(x0, x1, f), y = top(q) - 4 - 26 * c.hash(i, seed + 2) * Math.abs(Math.sin(f * 9 + i)) * o.wind; x.fillStyle = `rgba(255,214,190,${a * Math.sin(f * 3.14) * (0.4 + 0.6 * c.hash(i, seed + 3))})`; x.fillRect(q, y, 13, 2.4); } };
  smoke(back, -60, 520, 60, 51, 0.55); smoke(side, 1060, 1660, 60, 61, 0.55);
  const low = (q: number) => 0.92 * L * Math.exp(-(((q - 330) / 240) ** 2)) + 0.8 * Q * Math.exp(-(((q - 1110) / 220) ** 2)) + 0.24;
  dune(front, -60, 1660, 910, low, 150, (_, d) => smooth(-5, 3, d), [96, 58, 126], 5);
  dune(spur, 650, 1190, 800, (q) => 0.62 * Q * smooth(660, 1080, q) + 0.06, 60, (q, d) => smooth(690, 900, q) * smooth(1190, 1130, q) * smooth(-5, 4, d) * smooth(120, 30, d), [110, 64, 132], 15);
  smoke(front, -60, 1660, 130, 71, 0.6);
  x.fillStyle = blend(x, 0, 660, 0, 860, [[0, "rgba(7,6,13,0)"], [1, "rgba(7,6,13,.9)"]]); x.fillRect(-60, 660, 1720, 250);
  if (P.down) glow(x, P.x, P.y, 160, o.glowColor, 0.5);
}

export default function DuneEclipse(props: DuneEclipseProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { ink: 0.62 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.nightColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.nightColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own && p.glow === undefined ? 0.25 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A huge dark planet with a bright rim eclipsing its sun above rim-lit violet sand dunes under a starry sky, drawn in coloured text characters"} />
    </div>
  );
}
