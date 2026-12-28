"use client";
// AsciiUI · Misty valley · https://asciiui.site/animations/misty-valley
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, clouds, crown, foliage, fontOf, glow, grass, groundOf, limb, paintedField, pine, RAMPS, random, rgba, rock, smooth, trace, twig, under, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "misty-valley",
  name: "Misty valley",
  job: "Hero backgrounds",
  use: "A sunlit valley with misty hills and an old tree in the wind",
  description: "A bright morning valley painted leaf by leaf, then drawn in fine, colourful characters: an old tree sways, mist lies between the hills, clouds and birds drift, and sunlight follows your pointer over the grass. The sky stays calm for your headline.",
  tags: ["landscape", "nature", "valley", "trees", "morning", "light", "colourful", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4,
  fps: 60,
  layers: ["Scene"],
} as const;

export type MistyValleyProps = PieceProps & {
  /** How hard the wind blows in the trees, the grass and the clouds, 0 to 2. */
  wind?: number;
  /** How much mist lies between the hills, 0 to 2. */
  mist?: number;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The sky behind the characters. */
  skyColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { wind: 1, mist: 1, wash: 0.5, skyColor: "#EAF2F4" };

type Live = MistyValleyProps & typeof defaults;

const LEAF = ["#16341A", "#2C5A1E", "#4F8424", "#8DB030", "#D2D65A"];
const WOOD = ["#17351F", "#24502B", "#3D7436", "#6F9A3E", "#A9BE55"];
const meadow = (x: number) => 658 + 138 * smooth(0, 1010, x) - 22 * smooth(1060, 1600, x) + 5 * Math.sin(x / 90);

function paint(s: Scene, o: Live) {
  const { x, t, look } = s, wind = clamp(o.wind, 0, 2), sway = (p: number, a = 1) => wind * a * (Math.sin(t * 0.9 + p) + 0.4 * Math.sin(t * 2.1 + p * 2.3));

  s.put(s.layer("sky", (b) => {
    b.fillStyle = blend(b, 0, -300, 0, 620, [[0, "#A9CBE0"], [0.35, "#CFE3EC"], [0.65, "#F0F4F1"], [0.88, "#FFF1DC"], [1, "#FFE9CC"]]);
    b.fillRect(-200, -900, 2000, 1900);
    glow(b, 760, 330, 620, "#FFFFFF", 0.75, 0.55);
  }));
  s.put(s.layer("clouds left", (b) => {
    clouds(s, b, [[200, 262, 130, 96], [290, 330, 170, 70], [120, 300, 110, 50], [420, 372, 120, 34]], ["#B9CDD9", "#F4EFE6", "#FFFFFF"], { seed: 3 });
    clouds(s, b, [[70, 210, 100, 30], [400, 560, 230, 60], [560, 592, 200, 30]], ["#E0D6CC", "#FAEBD8", "#FFFAF0"], { seed: 5, alpha: 0.8 });
  }), 40 * Math.sin(t * 0.05 * wind) - look.x * 8);
  s.put(s.layer("clouds right", (b) => {
    clouds(s, b, [[1500, 250, 210, 150], [1380, 330, 190, 66], [1610, 200, 150, 140], [1300, 362, 120, 30]], ["#B4C9D7", "#F2ECE3", "#FFFFFF"], { seed: 8 });
    clouds(s, b, [[1480, 60, 190, 60], [1590, 20, 140, 50]], ["#C4D7E2", "#EEF3F3", "#FFFFFF"], { seed: 9, alpha: 0.75 });
    clouds(s, b, [[1500, 520, 260, 70], [1370, 566, 190, 40]], ["#DCD0C2", "#FCEAD2", "#FFF9EA"], { seed: 11, alpha: 0.9 });
  }), -48 * Math.sin(t * 0.043 * wind + 0.4) - look.x * 12);

  s.put(s.layer("far", (b) => {
    const ridge = (pts: [number, number][], top: string, low: string, y0: number) => { trace(b, pts, false); b.lineTo(1700, 900); b.lineTo(-100, 900); b.closePath(); b.fillStyle = blend(b, 0, y0, 0, y0 + 190, [[0, top], [1, low]]); b.fill(); };
    ridge([[-100, 612], [120, 596], [240, 594], [352, 577], [470, 612], [560, 622], [660, 648], [760, 640], [872, 625], [985, 650], [1100, 662], [1700, 640]], "#A9C0CC", "#F2EFE6", 577);
    ridge([[-100, 584], [60, 590], [150, 604], [262, 622], [400, 606], [520, 646], [640, 668], [760, 690], [900, 700], [1700, 720]], "#93AFBC", "#EDEEE6", 590);
  }), -look.x * 5);
  s.put(s.layer("hill", (b) => {
    const r = random(5);
    trace(b, [[560, 760], [680, 732], [800, 700], [930, 668], [1040, 640], [1130, 612], [1205, 602], [1290, 618], [1390, 624], [1500, 634], [1700, 630]], false); b.lineTo(1700, 900); b.lineTo(560, 900); b.closePath();
    b.fillStyle = blend(b, 0, 600, 0, 800, [[0, "#6E969C"], [0.55, "#93B4B4"], [1, "#C9DAD3"]]); b.fill();
    b.save(); b.clip();
    // The wood on the hill: rounded crowns that fade into the haze below.
    for (let i = 0; i < 900; i++) { const px = 600 + r() * 1040, py = 600 + r() * 190, f = clamp((py - 600) / 190); b.fillStyle = rgba(f < 0.5 ? "#4C7A80" : "#7FA5A3", 0.16 + 0.2 * r()); b.beginPath(); b.ellipse(px, py, 9 + 9 * r(), 6 + 5 * r(), 0, 3.14, 6.28); b.fill(); }
    b.restore();
    for (let i = 0; i < 150; i++) { const px = 700 + i * 6.2, f = (px - 700) / 930, y = 726 - 124 * smooth(0, 0.53, f) + 24 * smooth(0.53, 1, f); b.fillStyle = "#6C949A"; b.beginPath(); b.ellipse(px, y + 3, 7 + 5 * r(), 6 + 7 * r(), 0, 0, 6.28); b.fill(); }
  }), -look.x * 9);
  // Mist drifting along the valley floor.
  for (let i = 0; i < 7; i++) glow(x, 420 + i * 150 + 60 * Math.sin(t * 0.07 * wind + i * 1.9), 694 + 16 * Math.sin(i * 2.4), 230, "#FBF7EC", 0.42 * clamp(o.mist, 0, 2), 0.13);
  s.put(s.layer("woods", (b) => {
    const r = random(9);
    b.fillStyle = "#3E7165"; under(b, (q) => 748 + 30 * smooth(430, 700, q) - 10 * smooth(1100, 1400, q), 400, 1420, 860); b.fill();
    const belt = (y: (px: number) => number, x0: number, x1: number, n: number, size: number, inks: string[]) => { for (let i = 0; i < n; i++) { const px = x0 + ((x1 - x0) * (i + r())) / n, q = size * (0.6 + 0.8 * r()); foliage(b, r, [[px, y(px) - q * 0.5, q, q * 0.9]], inks, { leaf: 6, light: [0.2, -0.9], density: 0.8 }); } };
    belt((q) => 716 + 26 * smooth(380, 640, q), 390, 1010, 46, 26, ["#5E8784", "#719994", "#8CAEA2", "#A9C2AD"]);
    belt((q) => 744 + 30 * smooth(430, 700, q) - 10 * smooth(1100, 1400, q), 400, 1420, 74, 27, ["#2F5F55", "#41756A", "#5D8C74", "#86A982"]);
    foliage(b, r, crown(r, 566, 706, 84, 74, 9), ["#2F5A3C", "#4B7A48", "#74984F", "#A5B862"], { leaf: 7, light: [0.5, -0.8] });
  }), -look.x * 14);

  // The trees of the middle distance, each bending a little from its own foot.
  const tree = (key: string, cx: number, foot: number, w: number, h: number, n: number, seed: number, phase: number) => s.warp(s.layer(key, (b) => {
    const r = random(seed), top = foot - h;
    b.fillStyle = "#3A2C1B"; limb(b, cx, foot + 4, cx + 2, top + h * 0.42, w * 0.07, w * 0.035, 2);
    for (const [u, v] of [[-0.3, 0.38], [0.3, 0.34], [-0.12, 0.22], [0.16, 0.2]]) limb(b, cx, foot - h * 0.3, cx + u * w, top + v * h, w * 0.03, w * 0.012, u * 8);
    foliage(b, r, crown(r, cx, top + h * 0.4, w, h * 0.78, n, 0.24), WOOD, { leaf: 7.5, light: [0.5, -0.8] });
  }, [cx - w, foot - h - 30, cx + w, foot + 14]), (y) => sway(phase, 3.5) * smooth(foot, foot - h, y) - look.x * 18);
  tree("tree a", 118, 690, 128, 118, 13, 11, 0.5); tree("tree b", 243, 716, 84, 84, 9, 12, 1.4); tree("tree c", 330, 722, 138, 122, 14, 13, 2.2);
  tree("tree d", 1058, 798, 116, 100, 13, 14, 3.1); tree("tree e", 1276, 786, 176, 152, 17, 15, 4.4);
  s.warp(s.layer("pines", (b) => {
    const r = random(21), inks = ["#0F2C22", "#1C4230", "#33633A", "#6B9142", "#A9B855"];
    pine(b, r, 1168, 782, 116, 72, ["#2A5145", "#3F6C55", "#5F8960", "#8FAE6E"]); pine(b, r, 1584, 770, 214, 120, ["#1B3F35", "#2E5A42", "#4B7A48"]); pine(b, r, 1506, 786, 292, 226, inks);
    foliage(b, r, [[1330, 772, 44, 22], [1380, 758, 52, 34], [1420, 772, 40, 24], [1560, 776, 70, 24]], ["#1F4523", "#3F6E2A", "#7C9E38", "#B9C552"], { leaf: 7.5, light: [-0.3, -0.9] });
  }), (y) => sway(5.2, 3) * smooth(780, 480, y) - look.x * 18);

  s.put(s.layer("meadow", (b) => {
    const r = random(31), pts: [number, number][] = []; for (let q = -100; q <= 1700; q += 50) pts.push([q, meadow(q)]);
    trace(b, pts, false); b.lineTo(1700, 1100); b.lineTo(-100, 1100); b.closePath();
    b.fillStyle = blend(b, 0, 650, 0, 900, [[0, "#A9BE3C"], [0.28, "#6E9A2C"], [0.6, "#356A22"], [1, "#0F2F1B"]]); b.fill();
    b.save(); b.clip();
    b.fillStyle = blend(b, 0, 0, 1600, 0, [[0, "rgba(12,44,20,0)"], [0.35, "rgba(12,44,20,.25)"], [0.62, "rgba(10,38,22,.6)"], [1, "rgba(12,44,20,.12)"]]); b.fillRect(-100, 600, 1800, 500);
    // Sun lying along the slope, then the blades.
    for (const [cx, cy, rr, a] of [[190, 700, 250, 0.85], [420, 742, 230, 0.6], [70, 690, 170, 0.7], [1400, 786, 230, 0.55], [660, 782, 170, 0.35]]) glow(b, cx, cy, rr, "#E6DC58", a, 0.13);
    grass(b, r, 5200, [-60, 1660], meadow, 930, ["#0C2A16", "#1F4F1C", "#4A7F22", "#97B034", "#E4DE68"], 15, (px, py) => 0.86 - 1.15 * smooth(0, 190, py - meadow(px)) + 0.16 * Math.sin(px / 70 + py / 24));
    b.restore();
    grass(b, r, 1300, [-60, 1660], (q) => meadow(q) - 3, 1000, ["#5B8D24", "#A9BE3C", "#EFE67E"], 8, () => 0.55);
  }), -look.x * 24);
  // Gusts: soft light running down the slope, and sun wherever the pointer is.
  x.save(); x.beginPath(); x.moveTo(-100, meadow(-100)); for (let q = -50; q <= 1700; q += 50) x.lineTo(q, meadow(q)); x.lineTo(1700, 1000); x.lineTo(-100, 1000); x.clip(); x.globalCompositeOperation = "soft-light";
  for (let i = 0; i < 4; i++) { const f = (t * 0.045 * wind + i / 4) % 1, px = -200 + f * 2000; glow(x, px, meadow(px) + 60, 240, "#FFF6B0", 0.75 * Math.sin(f * 3.14), 0.42); }
  if (s.pointer.inside) glow(x, s.pointer.x, s.pointer.y, 200, "#FFF9C4", 0.9, 0.5);
  x.restore();

  // The old tree on the left: trunk and limbs, then its crown in three parts that move on their own.
  s.put(s.layer("trunk", (b) => {
    const r = random(41); b.fillStyle = "#4A3621";
    limb(b, 44, 668, 84, 520, 46, 25, -9); limb(b, 82, 530, 108, 396, 24, 11, 6); limb(b, 78, 540, 14, 430, 17, 6, -8); limb(b, 84, 520, 196, 452, 16, 6, 10); limb(b, 196, 452, 286, 440, 6, 3, 4); limb(b, 104, 420, 176, 330, 11, 4, 6); limb(b, 104, 410, 62, 320, 10, 4, -4); limb(b, 150, 484, 214, 560, 7, 3, -4); limb(b, 40, 474, -10, 520, 8, 3, 3);
    for (let i = 0; i < 90; i++) { const f = r(), px = 44 + 40 * f + (r() - 0.5) * 32 * (1 - f * 0.45); b.strokeStyle = r() > 0.5 ? "rgba(214,164,92,.55)" : "rgba(24,16,8,.6)"; b.lineWidth = 1.6; b.beginPath(); b.moveTo(px, 666 - 146 * f); b.lineTo(px + 6, 648 - 146 * f); b.stroke(); }
    b.fillStyle = "rgba(230,180,96,.5)"; limb(b, 62, 664, 94, 522, 7, 4, -9);
  }), -look.x * 28);
  const crownPart = (key: string, seed: number, phase: number, clumps: [number, number, number, number][]) => s.warp(s.layer(key, (b) => {
    const r = random(seed);
    foliage(b, r, clumps, LEAF, { leaf: 9.5, light: [0.5, -0.82] });
    // Loose sprays round the edge, so the outline stays open and leafy.
    for (const [cx, cy, rx, ry] of clumps) for (let i = 0; i < 9; i++) { const a = r() * 6.28; foliage(b, r, [[cx + Math.cos(a) * rx * 1.05, cy + Math.sin(a) * ry * 1.05, 13, 9]], LEAF.slice(1), { leaf: 7, density: 1.3, light: [0.5, -0.8] }); }
  }, [-120, 180, 420, 640]), (y) => sway(phase, 5) * smooth(660, 260, y) + sway(phase * 3 + y / 40, 1.1) - look.x * 28);
  crownPart("crown back", 51, 0.4, [[20, 330, 62, 44], [-14, 420, 60, 46], [70, 420, 62, 40], [-20, 500, 48, 34], [150, 400, 60, 40]]);
  crownPart("crown top", 52, 1.1, [[126, 258, 56, 34], [70, 292, 60, 40], [178, 304, 58, 38], [118, 326, 66, 40], [40, 366, 58, 38], [204, 366, 50, 34], [132, 380, 56, 34]]);
  crownPart("crown low", 53, 2.3, [[232, 402, 56, 34], [292, 440, 52, 30], [240, 458, 60, 32], [172, 446, 52, 28], [318, 476, 36, 20], [206, 544, 44, 26], [236, 520, 40, 22], [10, 552, 46, 28], [-20, 592, 40, 26]]);

  // Birds gliding over the far trees, wings beating now and then.
  x.strokeStyle = "#34454A"; x.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const f = (t * 0.012 * (0.7 + 0.3 * wind) + 0.16 + i * 0.05) % 1, k = 24 - 3 * i, px = 1720 - f * 1500 + 22 * i, py = 470 - 90 * f + (i % 2) * 44 + 12 * i - 50 * +(i === 2) + 8 * Math.sin(t * 0.6 + i), up = k * (0.3 + 0.35 * Math.sin(t * 6 + i * 2) * smooth(-0.2, 0.6, Math.sin(t * 0.8 + i * 1.7)));
    x.lineWidth = 4.4; x.beginPath(); x.moveTo(px - k, py - up); x.quadraticCurveTo(px - k * 0.45, py - up * 1.7 - 3, px, py); x.quadraticCurveTo(px + k * 0.45, py - up * 1.7 - 3, px + k, py - up); x.stroke();
  }

  // The near ground: boulders and daisies.
  s.put(s.layer("near", (b) => {
    const r = random(61);
    const boulder = (pts: [number, number][], seed: number) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); trace(b, pts); rock(s, b, [Math.min(...xs) - 6, Math.min(...ys) - 6, Math.max(...xs) + 6, 940], ["#1C1F1A", "#4A4A42", "#8A877A", "#CFC8B4", "#F4EBD2"], { grain: 46, seed, light: [0.35, -0.95], base: 0.44 }); };
    boulder([[150, 905], [160, 856], [186, 822], [228, 802], [272, 812], [306, 846], [326, 910]], 3); boulder([[30, 915], [52, 874], [98, 842], [152, 850], [194, 884], [214, 915]], 5);
    grass(b, r, 420, [-40, 360], () => 868, 930, ["#0C2A16", "#1F4F1C", "#4A7F22"], 20, () => 0.35);
  }), -look.x * 34);
  s.warp(s.layer("daisies", (b) => {
    const r = random(71);
    for (let i = 0; i < 58; i++) {
      const right = i > 36, px = right ? 1500 + r() * 120 : -20 + r() * 176, py = right ? 806 + r() * 80 : 770 + r() * 96, k = 5 + 4.5 * r();
      b.strokeStyle = "#2F5E22"; b.lineWidth = 2.4; b.beginPath(); b.moveTo(px, py); b.quadraticCurveTo(px + 4, py + 24, px - 3, py + 52); b.stroke();
      b.fillStyle = "#FFFFFF"; for (let p = 0; p < 6; p++) { b.beginPath(); b.ellipse(px + Math.cos(p * 1.05) * k * 0.8, py + Math.sin(p * 1.05) * k * 0.55, k * 0.62, k * 0.42, p * 1.05, 0, 6.28); b.fill(); }
      b.fillStyle = "#F2C53A"; b.beginPath(); b.arc(px, py, k * 0.42, 0, 6.28); b.fill();
    }
  }), (y) => sway(y / 50, 3) * smooth(900, 780, y) - look.x * 38);

  // A leafy branch in the corner, and a few leaves let go by the wind.
  x.save(); x.translate(-40 - look.x * 40, -150 - look.y * 16); x.rotate(0.025 * sway(0.2)); x.translate(40, 150);
  s.put(s.layer("branch", (b) => {
    const r = random(81), inks = ["#1F4A1C", "#3F7022", "#7FA02C", "#C9CF52"];
    twig(b, r, -80, -190, 210, -104, 12, 44, inks, { thick: 8 }); twig(b, r, -60, -150, 128, 4, 11, 46, inks, { thick: 7 }); twig(b, r, -60, -96, 104, 84, 10, 44, inks); twig(b, r, 40, -160, 300, -140, 9, 40, inks); twig(b, r, 70, -90, 158, -24, 5, 40, inks, { thick: 3 });
  }, [-120, -560, 380, 160]));
  x.restore();
  for (let i = 0; i < 7; i++) {
    const f = (t * (0.03 + 0.012 * s.c.hash(i, 3)) * (0.4 + 0.6 * wind) + s.c.hash(i, 1)) % 1, px = 120 + f * (500 + 260 * s.c.hash(i, 2)) + 40 * Math.sin(f * 14 + i), py = 330 + f * 520 + 18 * Math.sin(f * 22 + i);
    x.fillStyle = i % 2 ? "#8FAF34" : "#C9C04A"; x.beginPath(); x.ellipse(px, py, 8, 3.6 + 2 * Math.sin(t * 4 + i), t * 1.4 + i, 0, 6.28); x.fill();
  }
}

export default function MistyValley(props: MistyValleyProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { focus: 0.36, ink: 0.45 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.skyColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.skyColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own ? 0 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A sunlit green valley with a large old tree, misty blue hills, drifting clouds, birds and daisies, drawn in coloured text characters"} />
    </div>
  );
}
