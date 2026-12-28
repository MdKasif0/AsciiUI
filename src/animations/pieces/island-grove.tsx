"use client";
// AsciiUI · Island grove · https://asciiui.site/animations/island-grove
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, clouds, curve, cypress, foliage, fontOf, glow, grass, groundOf, lerp, limb, noise, paintedField, RAMPS, random, smooth, tree, under, type Brush, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "island-grove",
  name: "Island grove",
  job: "Hero backgrounds",
  use: "A white cottage under autumn trees, mirrored in a still lake",
  description: "An autumn grove on the shore of a lake, painted leaf by leaf in coloured characters: every tree stirs by itself, the water carries the whole scene upside down in moving ripples, and your pointer sends out rings. The left side stays open for your headline.",
  tags: ["lake", "autumn", "trees", "reflection", "cottage", "boat", "nature", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4,
  fps: 60,
  layers: ["Scene"],
} as const;

export type IslandGroveProps = PieceProps & {
  /** How hard the wind blows in the trees and the reeds, 0 to 2. */
  wind?: number;
  /** How far the ripples break the reflection, 0 (a mirror) to 2. */
  ripple?: number;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The sky behind the characters. */
  skyColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { wind: 1, ripple: 1, wash: 0.5, skyColor: "#FBF1E4" };

type Live = IslandGroveProps & typeof defaults;

const LINE = 662, DROP = 38; // the water's edge, and the mirror; how far the whole view sits below the artboard
const SCARLET = ["#4A0F0B", "#8E1C10", "#CC331A", "#F0562C", "#FF9458"], AMBER = ["#6E3E06", "#B0740E", "#E0A21A", "#F7C93C", "#FFE98A"], EMBER = ["#6B1E0B", "#B83A14", "#E85F26", "#FF8A44", "#FFC07E"], GREEN = ["#1F3D16", "#3D6A22", "#6E9A34", "#A9C555", "#DDE58C"], TEAL = ["#17402F", "#2F6A4C", "#5C9A70", "#9CC79A"], DARK = ["#0B2016", "#173B26", "#2D5C36", "#5E8746"], TURF = ["#2C4F18", "#5C8424", "#9DB238", "#DFDB6E"];
const bank = curve([[400, 661], [470, 655], [560, 648], [700, 640], [820, 632], [960, 628], [1120, 628], [1300, 630], [1700, 634]]);

/** The trees that stir, each painted from its own foot: also painted once together for the mirror in the lake. */
const TREES: [string, number, number, number, (b: Brush, r: () => number) => void][] = [
  ["scarlet", 7, 1282, 618, (b, r) => tree(b, r, 1282, 618, 366, 400, SCARLET, { n: 34, leaf: 9, light: [-0.55, -0.75], trunk: 0.3, thick: 0.09, bark: "#3A1A12" })],
  ["amber", 8, 1052, 634, (b, r) => tree(b, r, 1052, 634, 236, 316, AMBER, { n: 24, leaf: 8.4, light: [-0.6, -0.7], trunk: 0.26, bark: "#4A2F12" })],
  ["green", 9, 1458, 634, (b, r) => tree(b, r, 1458, 634, 290, 296, GREEN, { n: 28, leaf: 8.6, light: [-0.3, -0.85], trunk: 0.36, thick: 0.1, bark: "#4A3420" })],
  ["ember", 10, 1276, 634, (b, r) => tree(b, r, 1276, 634, 166, 178, EMBER, { n: 17, leaf: 7.4, light: [-0.6, -0.7], trunk: 0.24, bark: "#4A2012" })],
];

function house(s: Scene, b: Brush) {
  const quad = (ink: string | CanvasGradient, ...p: number[]) => { b.fillStyle = ink; b.beginPath(); for (let i = 0; i < p.length; i += 2) b.lineTo(p[i], p[i + 1]); b.closePath(); b.fill(); };
  quad(blend(b, 952, 0, 1092, 0, [[0, "#CFC4B8"], [1, "#B7ABA4"]]), 952, 574, 1090, 580, 1090, 624, 952, 632); quad(blend(b, 872, 0, 956, 0, [[0, "#FFF6E4"], [1, "#F3E2CC"]]), 872, 588, 912, 528, 956, 576, 956, 632, 872, 626);
  b.strokeStyle = "rgba(150,132,118,.35)"; b.lineWidth = 1.6; for (let i = 0; i < 6; i++) { b.beginPath(); b.moveTo(872, 594 + i * 6); b.lineTo(956, 588 + i * 8); b.lineTo(1090, 588 + i * 7); b.stroke(); }
  quad("#8C2F1E", 1018, 500, 1042, 500, 1042, 546, 1018, 546); quad("#F2E4D2", 1020, 502, 1034, 502, 1034, 544, 1020, 544); quad("#5A2A20", 1016, 497, 1044, 497, 1044, 504, 1016, 504);
  quad(blend(b, 0, 524, 0, 588, [[0, "#6A5B5E"], [1, "#3A3238"]]), 908, 522, 1068, 530, 1098, 584, 952, 580); quad("#4B4046", 912, 520, 866, 592, 872, 594, 914, 534, 954, 582, 960, 578); b.strokeStyle = "rgba(255,226,200,.28)"; for (let i = 1; i < 6; i++) { b.beginPath(); b.moveTo(910 + 8 * i, 524 + 10 * i); b.lineTo(1068 + 5 * i, 531 + 9.4 * i); b.stroke(); }
  for (const [px, py, w, h] of [[898, 592, 13, 17], [914, 593, 13, 18], [976, 592, 18, 20], [1038, 592, 14, 18], [905, 560, 11, 13]]) { quad("#5C4A3E", px - 2, py - 2, px + w + 2, py - 2, px + w + 2, py + h + 2, px - 2, py + h + 2); quad(blend(b, 0, py, 0, py + h, [[0, "#FFE59A"], [1, "#F4A83C"]]), px, py, px + w, py, px + w, py + h, px, py + h); }
}
/** Everything on the bank that stands still. */
function ground(s: Scene, b: Brush, behind: boolean) {
  const r = random(behind ? 21 : 22);
  if (behind) { cypress(b, r, 930, 634, 372, 104, DARK); cypress(b, r, 872, 632, 236, 74, DARK); foliage(b, r, [[1150, 560, 62, 56], [1140, 590, 60, 40]], TEAL, { leaf: 7.4 }); foliage(b, r, Array.from({ length: 24 }, (_, i) => [1120 + i * 22, 606 + 8 * r(), 26, 22] as const), DARK, { leaf: 7 }); return; }
  house(s, b);
  foliage(b, r, [[1192, 588, 58, 42], [1160, 604, 46, 28], [1232, 604, 50, 30]], GREEN, { leaf: 7.4, light: [-0.4, -0.85] }); foliage(b, r, [[822, 594, 36, 30], [806, 612, 30, 18], [846, 612, 28, 16]], AMBER, { leaf: 6 });
  under(b, bank, 400, 1700, LINE + 4); b.fillStyle = blend(b, 0, 626, 0, 666, [[0, "#B9C44A"], [0.5, "#7E9C2E"], [1, "#4A6E20"]]); b.fill(); grass(b, r, 1500, [420, 1660], (q) => bank(q) - 1, LINE + 2, TURF, 7, (px, py) => 0.9 - 0.8 * smooth(0, 30, py - bank(px)));
  foliage(b, r, Array.from({ length: 34 }, (_, i) => { const q = 640 + i * 29; return [q, bank(q) - 5 - 5 * r(), 16 + 8 * r(), 9 + 5 * r()] as const; }), ["#1D3A18", "#3C6420", "#7E9A34", "#C9CB5A"], { leaf: 5, light: [-0.4, -0.9] });
  grass(b, r, 420, [420, 1660], () => LINE - 8, LINE + 6, ["#3C5E1C", "#8C9C34", "#E8DC86"], 13, () => 0.55);
}

function paint(s: Scene, o: Live) {
  const { x, t, look, c } = s, wind = clamp(o.wind, 0, 2), calm = clamp(o.ripple, 0, 2), P = { ...s.pointer, y: s.pointer.y - DROP };
  x.translate(0, DROP);
  const sky = s.layer("sky", (b) => s.shade(b, [-90, -900, 1690, 700], (px, py, k) => { const u = smooth(200, 1700, px - 0.4 * py), h = smooth(660, -200, py); k[0] = lerp(255, lerp(246, 204, h), u); k[1] = lerp(lerp(240, 247, h), lerp(232, 221, h), u); k[2] = lerp(lerp(218, 236, h), lerp(222, 232, h), u); k[3] = 1; }));
  const cloud = s.layer("clouds", (b) => { clouds(s, b, [[1330, 116, 210, 96], [1220, 176, 170, 62], [1470, 150, 170, 80], [1560, 104, 120, 60], [1130, 214, 130, 34]], ["#C9C2CC", "#F6E8DE", "#FFFDF8"], { seed: 4, grain: 92 }); clouds(s, b, [[1052, 150, 66, 26], [1450, 32, 60, 18], [1480, 226, 90, 24], [960, 246, 110, 22]], ["#DDD0CE", "#FBEDE0", "#FFFDF8"], { seed: 5, grain: 56, soft: 0.5 }); });
  const hills = s.layer("hills", (b) => {
    for (const [f, top, low] of [[curve([[-100, 600], [120, 594], [280, 608], [420, 600], [560, 612], [700, 604], [860, 618], [1100, 620], [1700, 606]]), "#D9CFC2", "#EFE3D2"], [curve([[-100, 606], [40, 602], [120, 618], [250, 634], [420, 642], [640, 636], [900, 640], [1500, 612], [1600, 600], [1700, 596]]), "#A9B09A", "#D8D2BA"]] as const) { under(b, f, -90, 1700, LINE); b.fillStyle = blend(b, 0, 594, 0, LINE, [[0, top], [1, low]]); b.fill(); }
    foliage(b, random(3), [[1590, 626, 50, 14], [1640, 622, 60, 18]], ["#4F6E40", "#7E9A58", "#B9C27E"], { leaf: 5 });
  });
  const still = [s.layer("behind", (b) => ground(s, b, true)), s.layer("front", (b) => ground(s, b, false))];
  s.put(sky); s.put(cloud, 40 * Math.sin(t * 0.04) - look.x * 8); s.put(hills, -look.x * 4);
  const p = -look.x * 10;
  s.put(still[0], p);
  for (const [name, seed, cx, foot, fn] of TREES) s.warp(s.layer(name, (b) => fn(b, random(seed)), [cx - 260, 160, cx + 260, foot + 12]), (y) => p + wind * (Math.sin(t * 0.8 + seed) * 4 + Math.sin(t * 2 + y / 34 + seed) * 1.1) * smooth(foot, foot - 330, y));
  s.put(still[1], p);

  // The lake: the same scene upside down, drawn out and broken by ripples.
  x.fillStyle = blend(x, 0, LINE, 0, 900, [[0, "#F2E2CC"], [0.3, "#C9C3B8"], [0.7, "#6F7F84"], [1, "#2F434B"]]); x.fillRect(-90, LINE, 1800, 260);
  const wave = (y: number) => { const d = (y - LINE) / 238; return (2 + 15 * d) * calm * (Math.sin(y * (0.62 - 0.36 * d) - t * 1.7) + 0.6 * Math.sin(y * 0.23 + t * 0.9)); }, from = (y: number) => 2 * LINE - y - (y - LINE) * 0.42 - 4 * calm * Math.sin(y * 0.5 - t * 1.3);
  const mirror = s.layer("mirror", (b) => { ground(s, b, true); for (const [, seed, , , fn] of TREES) fn(b, random(seed)); ground(s, b, false); });
  s.warp(cloud, wave, { from, y0: LINE, y1: 900, alpha: 0.4 }); s.warp(hills, wave, { from, y0: LINE, y1: 760, alpha: 0.8 }); s.warp(mirror, (y) => p + wave(y), { from, y0: LINE + 2, y1: 900, alpha: 0.92 });
  s.put(s.layer("depth", (b) => { b.fillStyle = blend(b, 0, LINE, 0, 900, [[0, "rgba(26,52,58,0)"], [0.4, "rgba(26,52,58,.2)"], [1, "rgba(18,38,46,.72)"]]); b.fillRect(-90, LINE, 1800, 260); b.fillStyle = blend(b, 300, 0, 1500, 0, [[0, "rgba(18,44,48,0)"], [1, "rgba(18,44,48,.3)"]]); b.fillRect(-90, LINE, 1800, 260); }));
  // Light on the ripples, and rings: from the pointer, from fish and from leaves that land.
  s.shade(x, [-90, LINE + 1, 1690, 900], (px, py, k) => {
    const d = (py - LINE) / 238, n = noise(px / (60 + 90 * d) + 3, py / (3.6 + 8 * d) - t * 0.35 * calm), m = noise(px / 26, py / 5 + t * 0.5), g = smooth(0.7, 0.9, n) * (0.35 + 0.65 * m) * (0.75 - 0.35 * d) + 0.9 * smooth(6, 0, py - LINE);
    let a = g * 0.75;
    for (let i = 0; i < 4; i++) { const at = Math.floor(t / 3.7 + i / 4), age = (t / 3.7 + i / 4 - at) * 3.7, cx = 80 + 900 * c.hash(at, i, 5), cy = LINE + 40 + 170 * c.hash(at, i, 6), e = Math.hypot(px - cx, (py - cy) * 3.4) - age * 34; a += Math.exp(-((e / 9) ** 2)) * Math.exp(-age * 1.1) * 0.9; }
    if (P.inside && P.y > LINE) { const e = Math.hypot(px - P.x, (py - P.y) * 3.2); a += Math.exp(-e / 120) * smooth(0.35, 1, Math.sin(e / 9 - t * 5)) * 0.9; }
    if (a > 0.02) { k[0] = 255; k[1] = 246; k[2] = 226; k[3] = Math.min(0.9, a); }
  });
  // Someone out in a white boat, rocking, and the boat's own reflection.
  const bx = 336 + 26 * Math.sin(t * 0.07), by = 712 + 1.8 * Math.sin(t * 0.9), boat = s.layer("boat", (b) => {
    const hull = () => { b.beginPath(); b.moveTo(202, 176); b.quadraticCurveTo(300, 196, 398, 178); b.quadraticCurveTo(384, 214, 346, 222); b.lineTo(246, 222); b.quadraticCurveTo(214, 212, 202, 176); };
    b.fillStyle = "#5A3820"; b.beginPath(); b.ellipse(300, 184, 92, 9, 0, 0, 6.3); b.fill();
    b.fillStyle = "#1E2C38"; limb(b, 298, 200, 296, 142, 40, 33); limb(b, 282, 146, 268, 182, 12, 9); limb(b, 312, 146, 326, 182, 12, 9); b.fillStyle = "#33485A"; limb(b, 309, 190, 306, 146, 9, 8);
    b.fillStyle = "#C98F68"; b.beginPath(); b.ellipse(296, 124, 10, 14, 0, 0, 6.3); b.fill(); b.fillStyle = "#1A1512"; b.beginPath(); b.ellipse(295, 116, 12.5, 11, 0, 0, 6.3); b.fill();
    b.fillStyle = blend(b, 0, 180, 0, 222, [[0, "#FFFFFF"], [0.55, "#EFE6D6"], [1, "#7F776E"]]); hull(); b.fill(); b.strokeStyle = "#7A4A28"; b.lineWidth = 6; b.beginPath(); b.moveTo(202, 176); b.quadraticCurveTo(300, 196, 398, 178); b.stroke(); b.strokeStyle = "rgba(40,48,52,.75)"; b.lineWidth = 5; b.beginPath(); b.moveTo(238, 222); b.lineTo(352, 222); b.stroke();
  }, [180, 90, 420, 236]);
  x.save(); x.globalAlpha = 0.6; x.translate(bx - 300, by + 222); x.scale(1, -0.86); s.put(boat, 2 * Math.sin(t * 1.6)); x.restore(); glow(x, bx, by + 2, 130, "#22343C", 0.5, 0.09); x.save(); x.translate(bx, by); x.rotate(0.02 * Math.sin(t * 0.8)); x.translate(-300, -222); s.put(boat); x.restore(); glow(x, bx, by + 8, 120, "#FFFFFF", 0.5, 0.04);
  // Leaves letting go of the trees.
  for (let i = 0; i < 26; i++) { const h = c.hash(i, 21), g = c.hash(i, 22), f = (h + t * (0.035 + 0.02 * g) * (0.5 + 0.5 * wind)) % 1, q = 980 + 560 * g - f * 340 * wind + 30 * Math.sin(f * 18 + i), y = 330 + 380 * f + 100 * h; x.fillStyle = [SCARLET[3], AMBER[3], EMBER[3], AMBER[2]][i % 4]; x.globalAlpha = smooth(1, 0.85, f); x.beginPath(); x.ellipse(q, y, 6.5, 2 + 3 * Math.abs(Math.sin(t * 3 + i)), t * 1.5 + i, 0, 6.3); x.fill(); } x.globalAlpha = 1;
  // Reeds close by, out of the way of the words.
  s.warp(s.layer("reeds", (b) => { const r = random(33); for (let i = 0; i < 66; i++) { const left = i < 30, q = left ? -60 + 230 * r() ** 1.3 : 1660 - 300 * r() ** 1.3, h = 60 + 170 * r() * (1 - Math.min(1, (left ? q + 60 : 1660 - q) / 330) * 0.6), k = left ? 1 : -1; b.fillStyle = blend(b, 0, 905 - h, 0, 905, [[0, "#DDD866"], [0.3, "#8EA832"], [0.75, "#3E6420"], [1, "#1C3A18"]]); limb(b, q, 920, q + k * 54 * (0.3 + r()), 905 - h, 13, 1.4, -k * 20 * r()); } }), (y) => (wind * (Math.sin(t * 0.9 + y / 70) * 9 + Math.sin(t * 2.1) * 2.6) + 24 * s.near(P.x, 880, 1)) * smooth(930, 700, y) - look.x * 44);
}

export default function IslandGrove(props: IslandGroveProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { focus: 0.76, ink: 0.45 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.skyColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.skyColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own ? 0 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Scarlet, amber and green trees round a white cottage on a lake shore, mirrored in rippling water with a person in a white rowing boat, drawn in coloured text characters"} />
    </div>
  );
}
