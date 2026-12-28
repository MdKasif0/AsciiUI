"use client";
// AsciiUI · Glass mind · https://asciiui.site/animations/glass-mind
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, fbm, fontOf, glow, groundOf, noise, paintedField, RAMPS, rgb, rgba, smooth, trace, under, type Brush, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "glass-mind",
  name: "Glass mind",
  job: "Hero backgrounds",
  use: "A brain of coloured glass with light passing through its folds",
  description: "A brain seen from the side, blown in thin coloured glass and painted in characters: every fold has its own light, thoughts run along the seams, and the fold under your pointer wakes up. Silk moves slowly underneath. For AI, research and anything that thinks.",
  tags: ["brain", "mind", "ai", "glass", "glow", "research", "abstract", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2.6,
  fps: 60,
  layers: ["Scene"],
} as const;

export type GlassMindProps = PieceProps & {
  /** How much goes on in it, 0 (asleep) to 2. */
  thought?: number;
  /** The warm colour deep inside the glass. */
  ember?: string;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The haze behind the characters. */
  airColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { thought: 1, ember: "#FF7A1E", wash: 0.55, airColor: "#FBF0EC" };

type Live = GlassMindProps & typeof defaults;

type P = readonly (readonly [number, number])[];
const HULL: P = [[476, 288], [490, 222], [544, 152], [628, 94], [732, 46], [858, 28], [984, 41], [1088, 85], [1172, 153], [1219, 240], [1235, 318], [1219, 376], [1182, 420], [1110, 436], [1000, 446], [860, 466], [720, 460], [650, 398], [576, 396], [523, 376], [487, 337]];
/** The folds, back to front: a closed curve, where its light sits, and how far it slides as you look round it. */
const FOLDS: { pts: P; k: number; x: number; y: number; rim: number }[] = [
  { k: 2, x: 1170, y: 260, rim: 0.7, pts: [[1064, 62], [1150, 128], [1208, 220], [1212, 312], [1164, 372], [1092, 404], [1040, 396], [1124, 330], [1160, 240], [1130, 150]] },
  { k: 3, x: 1090, y: 230, rim: 0.85, pts: [[900, 306], [984, 236], [1040, 150], [1112, 148], [1150, 214], [1120, 292], [1024, 344], [920, 342]] },
  { k: 3, x: 560, y: 280, rim: 0.95, pts: [[484, 272], [500, 218], [552, 172], [640, 138], [712, 176], [748, 280], [742, 338], [664, 368], [572, 354], [506, 328]] },
  { k: 4, x: 1000, y: 200, rim: 0.85, pts: [[770, 330], [842, 262], [930, 186], [1016, 150], [1090, 166], [1110, 216], [1062, 266], [950, 300], [850, 322]] },
  { k: 5, x: 640, y: 240, rim: 0.9, pts: [[560, 212], [586, 158], [660, 142], [710, 176], [740, 250], [750, 312], [734, 346], [660, 332], [590, 282]] },
  { k: 6, x: 840, y: 130, rim: 1, pts: [[688, 136], [716, 78], [800, 42], [896, 36], [968, 66], [1008, 132], [992, 196], [910, 226], [820, 290], [752, 340], [730, 262], [700, 200]] },
  { k: 7, x: 960, y: 410, rim: 0.9, pts: [[790, 420], [900, 374], [1010, 352], [1100, 326], [1186, 280], [1176, 356], [1090, 402], [980, 424], [880, 452], [790, 482]] },
  { k: 8, x: 770, y: 410, rim: 1, pts: [[744, 342], [840, 306], [950, 282], [1046, 294], [1120, 276], [1128, 318], [1040, 352], [920, 376], [820, 414], [770, 474], [712, 490], [664, 462], [655, 418], [686, 376]] },
];
// Creases inside the folds, all running out of the bright middle.
const CREASES: readonly [P, number][] = [[[[752, 336], [800, 240], [866, 158], [924, 92]], 1], [[[752, 336], [770, 260], [768, 190], [752, 140]], 0.5], [[[756, 334], [850, 246], [930, 190], [996, 172]], 0.7], [[[760, 334], [880, 280], [980, 250], [1060, 200]], 0.6], [[[744, 340], [690, 290], [640, 226], [622, 190]], 0.55], [[[742, 340], [660, 300], [580, 262], [536, 268]], 0.5], [[[740, 344], [650, 330], [560, 330], [520, 316]], 0.45], [[[800, 330], [920, 316], [1000, 300], [1052, 318]], 0.6], [[[690, 452], [790, 440], [900, 396], [1040, 372]], 0.6], [[[700, 470], [800, 430], [880, 400], [960, 392]], 0.4], [[[1010, 60], [1086, 120], [1140, 200], [1146, 280]], 0.45], [[[560, 180], [640, 116], [720, 84], [800, 60]], 0.5]];
const REAR: P = [[930, 466], [1000, 446], [1090, 456], [1152, 432], [1158, 462], [1134, 494], [1080, 506], [1000, 486]];
/** The light inside: warm at the middle, smoky in front, pale at the back. [x, y, radius, colour, strength] */
const LIGHTS: readonly [number, number, number, readonly [number, number, number], number][] = [[560, 250, 130, [150, 158, 168], 0.85], [1130, 230, 190, [226, 208, 216], 0.8], [840, 60, 170, [206, 172, 172], 0.85], [1010, 260, 190, [250, 214, 178], 0.9], [930, 410, 170, [246, 176, 122], 1], [860, 170, 150, [255, 168, 74], 0.95], [780, 230, 110, [255, 120, 22], 0.95], [890, 250, 130, [255, 224, 96], 1], [750, 416, 120, [248, 100, 14], 1.5], [850, 420, 80, [250, 132, 44], 0.9], [690, 296, 92, [255, 84, 6], 1.3], [616, 236, 72, [18, 20, 14], 1.5], [668, 190, 56, [70, 40, 22], 0.6], [690, 486, 40, [255, 196, 96], 0.8]];

/** A path through a crease, 0 to 1. */
function along(pts: P, u: number) {
  const n = pts.length - 1, i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i, h = (k: 0 | 1) => { const p0 = pts[Math.max(0, i - 1)][k], p1 = pts[i][k], p2 = pts[i + 1][k], p3 = pts[Math.min(n, i + 2)][k]; return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f); };
  return [h(0), h(1)] as const;
}
/** Glass: a soft fall of light inside the edge, then the edge itself, brightest up and to the left. */
function rim(b: Brush, pts: P, a: number, x0: number, y0: number, x1: number, y1: number) {
  b.save(); trace(b, pts, true); b.clip(); b.lineJoin = "round";
  for (const [w, k] of [[60, 0.035], [40, 0.05], [26, 0.09], [15, 0.2], [9, 0.36]] as const) { b.strokeStyle = blend(b, x0, y0, x1, y1, [[0, `rgba(255,250,244,${k * a})`], [1, `rgba(255,244,232,${k * a * 0.45})`]]); b.lineWidth = w; trace(b, pts, true); b.stroke(); }
  b.restore(); b.strokeStyle = blend(b, x0, y0, x1, y1, [[0, `rgba(255,255,255,${a})`], [0.55, `rgba(255,252,246,${a * 0.8})`], [1, `rgba(255,250,240,${a * 0.5})`]]); b.lineWidth = 5; trace(b, pts, true); b.stroke();
}

function paint(s: Scene, o: Live) {
  const { x, t, look, c } = s, live = clamp(o.thought, 0, 2), ptr = s.pointer, ember = rgb(o.ember);
  s.put(s.layer("air", (b) => {
    s.shade(b, [-90, -900, 1690, 900], (qx, qy, k) => { const n = fbm(qx / 480 + 3, qy / 420, 4) - 0.5; k[0] = 252 + 8 * n; k[1] = 241 + 12 * n; k[2] = 236 + 14 * n; k[3] = 1; });
    glow(b, 850, 250, 700, "#DDBDB6", 0.72, 0.72); glow(b, 900, 560, 380, "#FFC08E", 0.6, 0.5); glow(b, 540, 90, 280, "#C6B4B2", 0.55, 0.8); glow(b, 1300, 60, 260, "#FFE6C0", 0.55, 0.9);
  }), -look.x * 4);
  // A thin ring behind the head, with a light going round.
  x.strokeStyle = blend(x, 300, 0, 1300, 760, [[0, "rgba(255,255,255,.95)"], [0.45, "rgba(255,255,255,.45)"], [1, "rgba(255,244,228,.95)"]]); x.lineWidth = 4.4; x.beginPath(); x.ellipse(772 - look.x * 8, 352, 482, 390, 0.1, 0, 6.3); x.stroke();
  const ra = t * 0.16; glow(x, 772 - look.x * 8 + 482 * Math.cos(ra) * 0.995 - 39 * Math.sin(ra), 352 + 388 * Math.sin(ra) + 48 * Math.cos(ra), 22, "#FFB45E", 0.9);

  // Silk below, breathing.
  const wave = (a: number, b0: number, c0: number, k: number) => (q: number) => a + b0 * Math.sin(q / 300 + k + t * 0.17) + c0 * Math.sin(q / 170 - t * 0.12 + k * 2);
  for (const [f, x0, top, low] of [[wave(798, 34, 10, 1.9), -90, "#FFF6EE", "#F8D9C4"], [wave(838, 30, 14, 4.2), -90, "#FFEFE2", "#F3CDB4"], [(q: number) => 936 - 240 * smooth(840, 1700, q) + 14 * Math.sin(q / 200 + t * 0.2), 820, "#FFDDB4", "#E9C4B4"]] as const) {
    x.fillStyle = blend(x, 0, 740, 0, 910, [[0, rgba(top, 0.9)], [1, rgba(low, 0.95)]]); under(x, f, x0, 1690, 1000, 16); x.fill(); x.strokeStyle = "rgba(255,255,255,.95)"; x.lineWidth = 6; x.beginPath(); for (let q = x0; q <= 1690; q += 16) x.lineTo(q, f(q)); x.stroke();
  }
  glow(x, 1130, 800, 220, "#FFD488", 0.6, 0.3);

  // The head.
  const breath = 1 + 0.006 * Math.sin(t * 0.9);
  x.save(); x.translate(850 - look.x * 14, 300 - look.y * 8); x.scale(breath, breath); x.translate(-850, -300);
  s.put(s.layer("stem", (b) => {
    glow(b, 1010, 540, 170, "#6E6660", 0.7, 0.85); glow(b, 890, 500, 130, o.ember, 0.6, 0.9);
    b.save(); trace(b, [[782, 470], [880, 450], [1000, 460], [1010, 520], [980, 600], [962, 640], [912, 576], [858, 524]], true); b.clip(); b.fillStyle = blend(b, 840, 450, 960, 640, [[0, "rgba(255,150,70,.95)"], [0.45, "rgba(246,188,150,.7)"], [1, "rgba(250,226,212,0)"]]); b.fillRect(700, 400, 400, 300); b.restore();
    b.lineCap = "round"; b.lineWidth = 5; for (const [pts, a] of [[[[790, 478], [858, 522], [908, 570], [956, 632]], 0.95], [[[930, 470], [922, 520], [938, 580], [958, 632]], 0.6], [[[860, 474], [890, 520], [924, 570]], 0.5]] as const) { b.strokeStyle = blend(b, 0, 470, 0, 634, [[0, `rgba(255,250,242,${a})`], [1, "rgba(255,250,242,0)"]]); trace(b, pts); b.stroke(); }
    b.save(); trace(b, REAR, true); b.clip(); b.fillStyle = blend(b, 940, 440, 1140, 500, [[0, "rgba(246,170,110,.9)"], [0.5, "rgba(212,190,184,.85)"], [1, "rgba(248,220,204,.8)"]]); b.fillRect(900, 400, 300, 140); b.restore(); rim(b, REAR, 0.95, 940, 440, 1140, 500); b.strokeStyle = "rgba(255,250,244,.6)"; b.lineWidth = 3.4; for (const d of [0, 14, 27]) { trace(b, [[950, 464 + d * 0.6], [1040, 468 + d], [1146, 448 + d * 0.9]]); b.stroke(); }
  }));
  // One light field through the whole head, drawn out in silky strands from the bright middle.
  s.put(s.layer("light", (b) => {
    b.save(); trace(b, HULL, true); b.clip(); s.shade(b, [470, 20, 1244, 500], (qx, qy, k) => {
      const dx = qx - 750, dy = (qy - 338) * 1.25, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy), silk = noise(a * 9 + 20, d / 150) - 0.5, fine = noise(a * 24 + 50, d / 90 + 9) - 0.5, wx = qx + 60 * silk, wy = qy + 44 * silk;
      let r = 240, g = 216, bl = 210;
      for (const [lx, ly, q, ink, w] of LIGHTS) { const e = clamp(w * Math.exp(-(((wx - lx) / q) ** 2) - ((wy - ly) / q) ** 2)), warm = ink[0] > 240 && ink[1] < 125; r += ((warm ? ember[0] : ink[0]) - r) * e; g += ((warm ? ember[1] * 0.86 : ink[1]) - g) * e; bl += ((warm ? ember[2] * 0.6 : ink[2]) - bl) * e; }
      const v = 1 + 0.34 * fine * smooth(30, 160, d); k[0] = r * v; k[1] = g * v; k[2] = bl * v; k[3] = 0.96 - 0.4 * smooth(1010, 1230, qx) - 0.25 * smooth(560, 480, qx);
    }); b.restore();
  }));
  s.put(s.layer("hull", (b) => rim(b, HULL, 1, 600, 60, 1230, 420)));
  FOLDS.forEach((f, i) => {
    const at = s.near(f.x - look.x * 14, f.y, 150), n = Math.max(0, Math.sin(t * (0.5 + 0.06 * i) + i * 2.4)) ** 6 * live, d = f.k * 1.1;
    s.put(s.layer(`fold ${i}`, (b) => {
      // A little shade behind the edge lifts each fold off the one below.
      b.save(); b.lineJoin = "round"; for (const [w, a] of [[34, 0.05], [20, 0.08], [12, 0.12]] as const) { b.strokeStyle = `rgba(150,50,6,${i > 3 ? a : a * 0.25})`; b.lineWidth = w; trace(b, f.pts, true); b.stroke(); }
      trace(b, f.pts, true); b.clip(); glow(b, f.x - 60, f.y - 50, 170, "#FFFFFF", 0.12); b.restore(); rim(b, f.pts, f.rim, f.x - 170, f.y - 110, f.x + 170, f.y + 110);
    }), -look.x * d, -look.y * d * 0.7);
    const lit = clamp(n * 0.55 + at * 0.8); if (lit > 0.02) s.put(s.layer(`lit ${i}`, (b) => { b.save(); trace(b, f.pts, true); b.clip(); glow(b, f.x, f.y, 180, "#FFE9A0", 0.9); glow(b, f.x, f.y, 90, "#FFFFFF", 0.8); b.restore(); b.strokeStyle = "rgba(255,255,255,.9)"; b.lineWidth = 8; trace(b, f.pts, true); b.stroke(); }), -look.x * d, -look.y * d * 0.7, lit);
  });
  s.put(s.layer("creases", (b) => { b.lineCap = "round"; for (const [pts, a] of CREASES) { const [x0, y0] = pts[0], [x1, y1] = pts[pts.length - 1]; for (const [w, k, ink] of [[15, 0.2, "255,236,190"], [4, 0.95, "255,253,244"]] as const) { b.strokeStyle = blend(b, x0, y0, x1, y1, [[0, `rgba(${ink},${a * k})`], [0.7, `rgba(${ink},${a * k * 0.6})`], [1, `rgba(${ink},0)`]]); b.lineWidth = w; trace(b, pts); b.stroke(); } } }), -look.x * 7, -look.y * 5);
  // The white-hot seam where every fold meets.
  s.put(s.layer("seam", (b) => { glow(b, 756, 336, 90, "#FFB03A", 0.8, 0.6); b.save(); b.translate(838, 312); b.rotate(-0.24); glow(b, 0, 0, 210, "#FFEB8E", 0.95, 0.2); glow(b, -24, 2, 140, "#FFFFFA", 1, 0.13); b.restore(); }), -look.x * 7, -look.y * 5, 0.84 + 0.16 * Math.sin(t * 1.3));
  // Thoughts: quick lights along the creases, each with a short tail.
  if (live) CREASES.forEach(([pts], i) => { const f = (t * (0.16 + 0.05 * c.hash(i, 1)) * live + c.hash(i, 2)) % 1.5; for (let k = 5; k >= 0; k--) { const u = f - k * 0.03; if (u < 0 || u > 1) continue; const [qx, qy] = along(pts, u); glow(x, qx - look.x * 7, qy, 19 - k * 2.4, k ? "#FFEBA6" : "#FFFFFF", 0.95 * (1 - k / 6) * (1 - 0.5 * u)); } });
  x.restore();
  // Motes drifting up through the light.
  for (let i = 0; i < 22; i++) { const h = c.hash(i, 7), g = c.hash(i, 8), f = (h + t * (0.012 + 0.014 * g)) % 1, q = 420 + 900 * g + 26 * Math.sin(t * 0.5 + i), y = 760 - 860 * f; glow(x, q, y, 6 + 7 * h * h, i % 3 ? "#FFB066" : "#FFFFFF", 0.85 * Math.sin(f * 3.14)); }
  if (ptr.inside) glow(x, ptr.x, ptr.y, 130, "#FFF3D6", 0.3 * s.near(ptr.x, ptr.y, 1));
}

export default function GlassMind(props: GlassMindProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { focus: 0.55, ink: 0.9 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.airColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.airColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own ? 0 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A translucent glass brain seen from the side, its folds glowing orange and yellow, above soft silk waves, drawn in coloured text characters"} />
    </div>
  );
}
