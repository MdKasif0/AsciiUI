"use client";
// AsciiUI · Lone tree · https://asciiui.site/animations/lone-tree
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, clouds, curve, fontOf, glow, groundOf, lerp, limb, noise, paintedField, ramp, RAMPS, random, smooth, under, type Box, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "lone-tree",
  name: "Lone tree",
  job: "Hero backgrounds",
  use: "One autumn tree on a hill under a pale, open sky",
  description: "A lone tree on a hillside, half green and half on fire, painted leaf by leaf in coloured characters. The crown stirs in the wind, leaves swing down and settle, light runs over the grass, and leaves flutter away from your pointer. The sky is almost empty, for a clear headline and a quiet product.",
  tags: ["tree", "autumn", "hill", "halftone", "calm", "minimal", "nature", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4,
  fps: 60,
  layers: ["Scene"],
} as const;

export type LoneTreeProps = PieceProps & {
  /** How hard the wind blows in the tree and over the grass, 0 to 2. */
  wind?: number;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The pale sky behind the characters. */
  paperColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { wind: 1, wash: 0.5, paperColor: "#FCF3E8" };

type Live = LoneTreeProps & typeof defaults;

// The crown turns from green in the shade to red and gold in the sun.
const GREEN = ramp(["#0B1608", "#1B3410", "#35591A", "#6A8A26", "#B8B23C", "#E9CF63"], 40), FIRE = ramp(["#3E0F05", "#8A2406", "#D2420A", "#F76A14", "#FFA02C", "#FFD673"], 40);
const FIELD = ramp(["#0C1608", "#1F3A12", "#41641C", "#7F9128", "#D0A832", "#FFD56A"], 40), EMBER = ramp(["#2A0E06", "#7A2A0A", "#C9480E", "#F2801C", "#FFB53A", "#FFE39A"], 40);
const hill = curve([[-100, 868], [0, 854], [200, 828], [420, 801], [600, 779], [756, 762], [950, 746], [1150, 727], [1350, 710], [1500, 699], [1700, 690]]);
const far = curve([[-100, 742], [0, 724], [70, 706], [140, 701], [214, 712], [290, 733], [350, 720], [404, 716], [470, 726], [560, 744], [680, 752], [820, 758]]);
const near = curve([[-100, 782], [0, 774], [110, 763], [190, 764], [280, 776], [400, 788], [520, 800], [640, 812]]);
// Masses of leaves, [x, y, half width, half height], from the back of the crown to the front.
const MASSES = [[740, 474, 58, 28], [806, 470, 62, 30], [686, 506, 66, 30], [872, 498, 62, 32], [778, 512, 84, 34], [624, 552, 46, 32], [700, 556, 62, 30], [800, 560, 70, 28], [916, 546, 60, 34], [964, 574, 32, 20], [604, 592, 30, 17], [656, 606, 50, 23], [862, 602, 64, 26], [936, 624, 50, 23], [752, 600, 34, 14], [630, 648, 44, 17], [692, 638, 30, 14], [884, 658, 50, 18], [962, 662, 26, 12]] as const;

/** How far the land and the tree sit below the artboard, so a hero's buttons clear the crown. */
const DROP = 26;

function paint(s: Scene, o: Live) {
  const { x, t, look, c, view } = s, wind = clamp(o.wind, 0, 2), P = { ...s.pointer, y: s.pointer.y - DROP }, lit = (px: number, py: number) => clamp((px - 770) / 210 - (py - 560) / 330, -1, 1);
  s.put(s.layer(`air ${o.paperColor}`, (b) => { glow(b, 60, 470, 520, "#D9D3D6", 0.6, 0.8); glow(b, 800, 700, 620, "#FFE9D2", 0.9, 0.5); glow(b, 1500, 620, 420, "#FFDCC4", 0.5, 0.5); }));

  // Halftone moons: every other character, thinning away from a rim that breathes.
  const kx = c.cols / view.w, ky = c.rows / view.h, moon = (cx: number, cy: number, r: number, deep: number, box: Box, a: number, side: number) => s.shade(x, box, (px, py, k) => {
    const q = Math.floor((px - view.x) * kx), j = Math.floor((py - view.y) * ky); if ((q + j) & 1) return;
    const dx = px - cx, dy = py - cy, d = r - Math.sqrt(dx * dx + dy * dy); if (d < 0 || d > deep) return;
    const f = 1 - d / deep, v = f * f * smooth(0, 0.9, -dy / r) * smooth(-0.34, 0.62, (dx / r) * side) * (0.82 + 0.18 * Math.sin(d / 13 - t * 0.9)); if (v < 0.04) return;
    k[0] = 176; k[1] = 160; k[2] = 134; k[3] = Math.min(0.92, v * a);
  });
  moon(320, 520, 392, 190, [-60, 120, 480, 520], 0.9, -1); moon(1440, 430, 430, 420, [1010, -20, 1690, 430], 0.72, 0.8); moon(1390, 640, 276, 160, [1110, 350, 1690, 640], 0.8, 0.25);

  // Clouds, blushing at the bottom, that slide along the horizon.
  x.translate(0, DROP);
  const cloud = (key: string, dx: number, m: readonly (readonly [number, number, number, number])[], seed: number, a: number) => s.put(s.layer(key, (b) => clouds(s, b, m, ["#E9B9A0", "#FBDCC6", "#FFFDF6"], { seed, light: [0.35, -0.9], grain: 66, soft: 0.2, ragged: 0.95, alpha: a })), dx);
  cloud("clouds right", 22 * Math.sin(t * 0.03 + 2) - look.x * 5, [[1200, 676, 160, 44], [1290, 660, 110, 52], [1400, 676, 130, 40], [1110, 690, 100, 26], [1510, 692, 120, 26]], 9, 0.86);
  cloud("clouds left", 26 * Math.sin(t * 0.04) - look.x * 7, [[210, 594, 160, 96], [320, 626, 140, 78], [120, 640, 150, 70], [400, 640, 110, 66], [470, 676, 130, 50], [40, 662, 130, 56], [250, 680, 260, 60]], 4, 1);

  // Two misty hills, printed in dots.
  s.put(s.layer("hills", (b) => {
    b.fillStyle = blend(b, 0, 700, 0, 800, [[0, "#A9B7A6"], [0.6, "#C9CFC0"], [1, "#EADFD0"]]); under(b, far, -90, 820, 880); b.fill();
    b.save(); b.clip(); b.fillStyle = "rgba(255,250,240,.5)"; for (let j = 0; j < 14; j++) for (let i = 0; i < 120; i++) { b.beginPath(); b.arc(-80 + i * 8 + (j % 2) * 4, 704 + j * 8, 1.3 + 0.12 * j, 0, 6.3); b.fill(); } b.restore();
    b.fillStyle = blend(b, 0, 760, 0, 860, [[0, "#6F8A7C"], [0.5, "#86A092"], [1, "#B9C6B4"]]); under(b, near, -90, 700, 900); b.fill(); b.save(); b.clip(); b.fillStyle = "rgba(235,240,226,.34)"; for (let j = 0; j < 14; j++) for (let i = 0; i < 100; i++) { b.beginPath(); b.arc(-80 + i * 8 + (j % 2) * 4, 768 + j * 8, 1.2 + 0.1 * j, 0, 6.3); b.fill(); } b.restore();
    b.fillStyle = blend(b, 380, 0, 760, 0, [[0, "rgba(251,238,224,0)"], [1, "rgba(251,238,224,.96)"]]); b.fillRect(380, 690, 460, 130);
  }), -look.x * 9);

  // The slope: gold along the ridge, green in the hollow, embers towards the right, and the long shadow of the tree.
  s.put(s.layer("slope", (b) => {
    const r = random(11); under(b, hill, -90, 1700, 1000); b.fillStyle = blend(b, 0, 760, 0, 910, [[0, "#C98A28"], [0.24, "#8E8A28"], [0.6, "#3E5E1C"], [1, "#2A4414"]]); b.fill(); b.save(); b.clip();
    const cast = (px: number, py: number) => { const d = py - hill(px), a = (px - 744 + d * 1.1) / 330, e = (d - 34 - 0.05 * Math.abs(px - 760)) / 40; return clamp(1.25 * Math.exp(-a * a * 1.1 - e * e) + 0.9 * Math.exp(-(((px - 756) / 40) ** 2) - (d / 22) ** 2)); };
    for (let i = 0; i < 15000; i++) {
      const px = -90 + 1790 * r(), top = hill(px), d = 205 * r() ** 1.15, py = top + d, k = 2.6 + 2.6 * (d / 200) + 1.4 * r(), sh = cast(px, py), sun = 0.86 * Math.exp(-d / 26) + 0.5 * smooth(0.45, 0.8, noise(px / 170 + 3, d / 34)) * smooth(0, 60, d), warm = smooth(0.3, 0.75, 0.62 * Math.exp(-d / 34) + 0.6 * smooth(1000, 1600, px) * smooth(30, 150, d) + 0.34 * (noise(px / 90, py / 30) - 0.3) + 0.3 * smooth(300, -50, px)), v = clamp(0.24 + 0.62 * sun - 0.6 * sh + 0.52 * (r() - 0.5));
      b.fillStyle = (r() < warm ? EMBER : FIELD)[Math.round(v * 39)]; b.beginPath(); b.ellipse(px, py, k * 1.25, k * 0.86, 0, 0, 6.3); b.fill();
    }
    b.restore();
    for (let i = 0; i < 560; i++) { const px = -80 + 1760 * r(), y = hill(px); b.strokeStyle = r() > 0.4 ? EMBER[22 + Math.floor(16 * r())] : FIELD[18 + Math.floor(18 * r())]; b.lineWidth = 2.4; b.beginPath(); b.moveTo(px, y + 5); b.lineTo(px + 5 * (r() - 0.4), y - 4 - 6 * r()); b.stroke(); }
  }), -look.x * 14);
  // Wind that runs over the grass as light, and the glow of the pointer.
  x.save(); under(x, hill, -90, 1690, 910); x.clip(); x.globalCompositeOperation = "soft-light";
  for (let i = 0; i < 5; i++) { const f = (t * 0.045 * (0.4 + 0.6 * wind) + i / 5) % 1, q = -200 + 2000 * f; x.save(); x.translate(q, hill(q) + 80); x.rotate(-0.1); glow(x, 0, 0, 170, "#FFF3C0", 0.85 * Math.sin(f * 3.14) * Math.min(1, 0.3 + wind), 0.3); x.restore(); }
  if (P.inside) glow(x, P.x, P.y, 230, "#FFF0B4", 1, 0.5); x.restore();

  // Trunk and limbs, then the crown in five parts that each move on their own.
  const sway = (y: number, k: number) => wind * (Math.sin(t * 0.72 + k) * 5 + Math.sin(t * 1.7 + k * 2 + y / 46) * 1.6) * smooth(762, 470, y) - look.x * 15;
  s.warp(s.layer("trunk", (b) => {
    const wood = (ink: string, dx: number, k: number) => { b.fillStyle = ink; limb(b, 757 + dx, 766, 768 + dx, 668, 25 * k, 17 * k, -9); limb(b, 767 + dx, 674, 772 + dx, 560, 16 * k, 8 * k, 6); limb(b, 768 + dx, 676, 700 + dx, 596, 12 * k, 5 * k, -8); limb(b, 770 + dx, 670, 852 + dx, 590, 13 * k, 5 * k, 10); limb(b, 772 + dx, 610, 744 + dx, 510, 8 * k, 4 * k, -5); limb(b, 772 + dx, 600, 826 + dx, 516, 8 * k, 4 * k, 6); limb(b, 722 + dx, 622, 640 + dx, 616, 6 * k, 3 * k, 7); limb(b, 818 + dx, 624, 914 + dx, 640, 7 * k, 3 * k, -9); limb(b, 736 + dx, 640, 676 + dx, 652, 5 * k, 2.6 * k, 5); limb(b, 836 + dx, 606, 930 + dx, 574, 5 * k, 3 * k, 6); };
    b.fillStyle = "#1A0F08"; b.beginPath(); b.moveTo(736, 772); b.quadraticCurveTo(748, 760, 748, 738); b.lineTo(768, 738); b.quadraticCurveTo(770, 758, 784, 768); b.fill(); wood("#1E1209", 0, 1.1); wood("#6B3A18", 4, 0.42); wood("#C67A34", 6.4, 0.16);
  }), (y) => sway(y, 0));
  const part = (key: string, pick: readonly number[], phase: number) => s.warp(s.layer(`crown ${key}`, (b) => {
    const r = random(31 + phase * 7);
    for (const i of pick) { const [cx, cy, rx, ry] = MASSES[i]; for (let q = 0, n = Math.round(rx * ry * 0.094); q < n; q++) {
      // First the dark inside of the mass, then its leaves, brightest where they face the sun.
      const f = q / n, a = r() * 6.283, d = Math.sqrt(r()) * (f < 0.3 ? 0.86 : 0.84 + 0.44 * r() ** 2), u = Math.cos(a) * d, v = Math.sin(a) * d, px = cx + u * rx, py = cy + v * ry + (f < 0.3 ? 5 : 0), side = lit(px, py), k = 4 + 3.4 * r();
      const tone = clamp((f < 0.3 ? 0.06 : 0.3) + 0.16 * side + 0.34 * (u * 0.55 - v * 0.85) + 0.16 * f + 0.42 * (r() - 0.5)), set = r() < 0.08 + 0.92 * smooth(-0.62, 0.66, side + 1.1 * (noise(px / 30, py / 22) - 0.5)) ? FIRE : GREEN;
      b.fillStyle = set[Math.round(tone * 39)]; b.beginPath(); b.ellipse(px, py, k, k * 0.68, r() * 3.14, 0, 6.3); b.fill();
    } }
  }), (y) => sway(y, phase));
  part("back", [0, 1, 3], 0.4); part("left", [2, 5, 6, 10], 1.1); part("right", [4, 7, 8, 9], 2.2); part("low left", [11, 15, 16, 14], 1.7); part("low right", [12, 13, 17, 18], 2.9);
  // Leaves that catch the sun, and that flutter away from the pointer.
  for (let i = 0; i < 230; i++) {
    const [cx, cy, rx, ry] = MASSES[Math.floor(c.hash(i, 1) * MASSES.length)], a = c.hash(i, 2) * 6.283, d = Math.sqrt(c.hash(i, 3)) * 1.04; let px = cx + Math.cos(a) * d * rx, py = cy + Math.sin(a) * d * ry; const side = lit(px, py), g = s.near(px, py, 130), on = 0.5 + 0.5 * Math.sin(t * (0.8 + 1.4 * c.hash(i, 4)) * (0.4 + 0.6 * wind) + i);
    if (g < 0.02 && on < 0.45) continue; px += sway(py, 1.8) + (px - P.x) * 0.5 * g; py += (py - P.y) * 0.5 * g + 5 * g * Math.sin(t * 9 + i);
    x.fillStyle = (side > -0.24 ? FIRE : GREEN)[Math.round(clamp(0.62 + 0.3 * side + 0.2 * on) * 39)]; x.beginPath(); x.ellipse(px, py, 6.4, 3 + 2 * on, i + t * (0.3 + 4 * g), 0, 6.3); x.fill();
  }
  // And the ones it lets go: they swing down and come to rest on the grass.
  for (let i = 0; i < 46; i++) {
    const h = c.hash(i, 11), g = c.hash(i, 12), f = (h + t * (0.026 + 0.02 * g) * (0.35 + 0.65 * wind)) % 1, x0 = 640 + 330 * c.hash(i, 13), y0 = 540 + 120 * c.hash(i, 14), fall = Math.min(1, f / 0.74), q = x0 + (150 + 330 * g) * fall * wind * 0.8 + 34 * Math.sin(fall * 13 + i), ground = hill(q) + 14 + 90 * c.hash(i, 15), y = lerp(y0, ground, fall ** 1.25) - 12 * Math.abs(Math.cos(fall * 13 + i)) * (1 - fall);
    x.globalAlpha = smooth(0, 0.05, f) * smooth(1, 0.9, f); x.fillStyle = FIRE[Math.round(16 + 22 * c.hash(i, 16))]; x.beginPath(); x.ellipse(q - look.x * 14, y, 6.6, fall < 1 ? 1.8 + 3.4 * Math.abs(Math.sin(fall * 17 + i)) : 3, fall * 11 + i, 0, 6.3); x.fill();
  }
  x.globalAlpha = 1;
}

export default function LoneTree(props: LoneTreeProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { focus: 0.49, ink: 0.55 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.paperColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.paperColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own ? 0 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A lone autumn tree, green on its shaded side and orange in the sun, on a golden hillside with misty hills and pink clouds, drawn in coloured text characters"} />
    </div>
  );
}
