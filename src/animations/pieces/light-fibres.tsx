"use client";
// AsciiUI · Light fibres · https://asciiui.site/animations/light-fibres
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, fbm, fontOf, glow, groundOf, lerp, paintedField, ramp, RAMPS, rgb, rgba, smooth, under, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "light-fibres",
  name: "Light fibres",
  job: "Hero backgrounds",
  use: "A bundle of glass fibres with light burning at the tips",
  description: "A thick bundle of dark ribbed fibres hangs in warm haze, painted in coloured characters. Light runs down each one and flares at its tip, the bundle sways, and the fibres near your pointer lean towards it. The left side stays open for a bold headline. Change the light, and the whole bundle takes the colour.",
  tags: ["fibre", "light", "glow", "gold", "technology", "ai", "abstract", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3,
  fps: 60,
  layers: ["Scene"],
} as const;

export type LightFibresProps = PieceProps & {
  /** How fast light runs down the fibres, 0 (none) to 3. */
  flow?: number;
  /** How far the fibres swing, 0 to 2. */
  sway?: number;
  /** The colour of the light in the fibres. */
  light?: string;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The haze behind the characters. */
  airColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { flow: 1, sway: 1, light: "#FFB21E", wash: 0.55, airColor: "#FBEEE4" };

type Live = LightFibresProps & typeof defaults;

/** Every fibre: where it comes from, where its tip hangs, how thick it is and how silver its back is. Far ones first. */
const FIBRES = ([
  [700, 20, 1064, 620, 23, 0.1], [760, 10, 1100, 634, 24, 0.1], [860, 0, 1184, 574, 25, 0.2], [820, 0, 1152, 590, 25, 0.15], [660, 40, 1022, 560, 22, 0.1], [640, 60, 1030, 616, 26, 0.15], [900, -10, 1212, 488, 27, 0.35], [560, 60, 936, 700, 27, 0.2],
  [580, 40, 806, 728, 26, 0.25], [560, 30, 760, 706, 26, 0.3], [830, 0, 1144, 456, 25, 0.3], [790, 0, 1106, 486, 26, 0.3], [700, 20, 1068, 554, 30, 0.35], [600, 30, 986, 602, 30, 0.3], [530, 20, 756, 656, 27, 0.45],
  [720, 0, 1052, 486, 31, 0.4], [520, 10, 902, 514, 28, 0.4], [800, -20, 1110, 418, 31, 0.6], [470, 20, 858, 606, 30, 0.75], [560, 10, 912, 442, 29, 0.55], [860, -30, 1168, 408, 33, 0.95], [430, 10, 870, 426, 29, 1], [390, -30, 1028, 366, 31, 1],
] as const).map(([sx, sy, x1, y1, r, silver], i) => { const x0 = sx - 90, y0 = sy - 150, a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0); return { x0, y0, x1, y1, r, silver, i, ax: x0 + Math.cos(a - 0.2) * l * 0.42, ay: y0 + Math.sin(a - 0.2) * l * 0.42, bx: x1 - Math.cos(a + 0.34) * l * 0.36, by: y1 - Math.sin(a + 0.34) * l * 0.36 }; });
/** A light colour, deeper (p over 1) or closer to white-hot (p under 1), as glass glows. */
const burn = (h: string, p: number, k = 1) => `#${rgb(h).map((v) => Math.round(255 * k * (v / 255) ** p).toString(16).padStart(2, "0")).join("")}`;
const SILVER = ["#2A1A12", "#6B5A50", "#C9BEB6", "#FFFFFF"], N = 15;
const px = new Float32Array(N + 1), py = new Float32Array(N + 1), nx = new Float32Array(N + 1), ny = new Float32Array(N + 1);

function paint(s: Scene, o: Live) {
  const { x, t, look, c } = s, P = s.pointer, flow = clamp(o.flow, 0, 3), sway = clamp(o.sway, 0, 2), hot = `#${rgb(o.light).map((v, i) => Math.round(s.follow(`light ${i}`, v)).toString(16).padStart(2, "0")).join("")}`, back = ramp(SILVER, 24);
  const ember = burn(hot, 2.5, 0.6), coal = burn(hot, 1.75, 0.88), flame = burn(hot, 1.3, 0.97), warm = burn(hot, 0.62), pale = burn(hot, 0.3), white = burn(hot, 0.12);
  s.put(s.layer("air", (b) => {
    s.shade(b, [-90, -900, 1690, 900], (qx, qy, k) => { const n = fbm(qx / 520, qy / 420, 4) - 0.5, u = smooth(500, 1700, qx), v = smooth(-200, 900, qy); k[0] = 252 - 10 * u + 8 * n; k[1] = 240 - 11 * u - 4 * v + 10 * n; k[2] = 230 - 7 * u - 6 * v + 14 * n; k[3] = 1; });
    // The bundle's own shadow and warmth in the haze.
    b.save(); b.translate(760, 220); b.rotate(0.84); for (const [r, ink, a, q] of [[560, "#B79A8A", 0.62, 0.5], [420, "#8A6248", 0.6, 0.46]] as const) glow(b, 0, 0, r, ink, a, q); b.restore();
    glow(b, 700, -100, 420, "#A8968E", 0.55, 0.4); glow(b, 1480, 200, 340, "#DCD0CC", 0.6, 1);
  }), -look.x * 5);
  glow(x, 990, 540, 400, burn(hot, 0.7, 0.98), 0.5, 0.74); glow(x, 800, 250, 330, coal, 0.3, 0.8);
  // The silk that sweeps through the corner.
  const silk = (q: number, k: number) => 838 - 118 * smooth(1000, 1640, q) * k + 34 * Math.sin(q / 230 + t * 0.22 + k * 2) * smooth(900, 1300, q) + 60 * smooth(1240, 980, q);
  for (const [k, top, low, a] of [[1.5, "#FFF4DC", "#F3D9BC", 0.75], [1, "#FFE6B8", "#E9C7A6", 0.85], [0.35, "#FFF6E6", "#D9B49A", 0.9]] as const) {
    const f = (q: number) => silk(q, k); x.fillStyle = blend(x, 1200, 700, 1360, 900, [[0, rgba(top, a)], [1, rgba(low, a)]]); under(x, f, 960, 1690, 1000, 16); x.fill();
    x.strokeStyle = "rgba(255,252,238,.95)"; x.lineWidth = 6; x.beginPath(); for (let q = 960; q <= 1690; q += 16) x.lineTo(q, f(q)); x.stroke();
  }
  // Two rings of fine gold wire, with a light running round each.
  for (const [cx, cy, rx, ry, turn, w] of [[770, 312, 524, 500, 0.35, 4.4], [690, 260, 480, 610, 0.25, 3.4]] as const) {
    x.strokeStyle = blend(x, cx - rx, cy + ry, cx + rx, cy - ry, [[0, "rgba(232,176,92,0)"], [0.35, "rgba(238,186,104,.55)"], [0.7, "rgba(255,214,140,.95)"], [1, "rgba(236,196,132,.1)"]]); x.lineWidth = w; x.beginPath(); x.ellipse(cx - look.x * 10, cy, rx, ry, turn, -1.1, 1.9); x.stroke();
    const a = -1.1 + 3 * ((t * 0.07 * flow + turn) % 1), ca = Math.cos(turn), sa = Math.sin(turn); glow(x, cx - look.x * 10 + rx * Math.cos(a) * ca - ry * Math.sin(a) * sa, cy + rx * Math.cos(a) * sa + ry * Math.sin(a) * ca, 26, pale, 1);
  }

  x.lineCap = "round"; x.lineJoin = "round";
  for (const f of FIBRES) {
    // Each one hangs, swings on its own and leans to the pointer.
    const near = s.near(f.x1, f.y1, 260), w1 = t * (0.5 + 0.05 * (f.i % 5)) + f.i * 1.7, lean = near * 0.16, dx = sway * (9 * Math.sin(w1) + 4 * Math.sin(w1 * 2.3)) + lean * clamp(P.x - f.x1, -120, 120) - look.x * (8 + f.i), dy = sway * 7 * Math.cos(w1 * 0.9) + lean * clamp(P.y - f.y1, -120, 120);
    const tx = f.x1 + dx, ty = f.y1 + dy, bx = f.bx + dx * 0.75, by = f.by + dy * 0.75, ax = f.ax + dx * 0.2, ay = f.ay + dy * 0.2, beat = (t * 0.24 * flow + c.hash(f.i, 3)) % 1, flare = Math.exp(-(((beat + 0.02) % 1) * 9)) * Math.min(1, flow) + near * 0.8;
    for (let i = 0; i <= N; i++) {
      const u = i / N, v = 1 - u, gx = 3 * v * v * (ax - f.x0) + 6 * v * u * (bx - ax) + 3 * u * u * (tx - bx), gy = 3 * v * v * (ay - f.y0) + 6 * v * u * (by - ay) + 3 * u * u * (ty - by), l = Math.hypot(gx, gy) || 1, r = f.r * (0.62 + 0.38 * smooth(0, 0.7, u));
      px[i] = v * v * v * f.x0 + 3 * v * v * u * ax + 3 * v * u * u * bx + u * u * u * tx; py[i] = v * v * v * f.y0 + 3 * v * v * u * ay + 3 * v * u * u * by + u * u * u * ty; nx[i] = (gy / l) * r; ny[i] = (-gx / l) * r;
    }
    const along = (stops: [number, string][]) => blend(x, f.x0, f.y0, tx, ty, stops), line = (k: number) => { x.beginPath(); for (let i = 0; i <= N; i++) x.lineTo(px[i] + nx[i] * k, py[i] + ny[i] * k); x.stroke(); };
    // The dark body, burning up towards the tip.
    x.fillStyle = along([[0, "rgba(70,54,50,0)"], [0.12, "rgba(54,40,36,.72)"], [0.34, "#1A110E"], [0.62, "#2E1608"], [0.8, ember], [0.9, coal], [0.96, hot], [1, pale]]);
    x.beginPath(); for (let i = 0; i <= N; i++) x.lineTo(px[i] + nx[i], py[i] + ny[i]); for (let i = N; i >= 0; i--) x.lineTo(px[i] - nx[i], py[i] - ny[i]); x.fill();
    // Its ribs: silver where the light rakes across, ember lower down.
    for (let j = 0; j < 7; j++) {
      const k = 0.94 - (j / 6) * 1.88, lit = clamp(0.12 + 0.88 * smooth(-0.9, 0.95, k) * (j % 2 ? 0.45 : 1)) * (0.35 + 0.65 * f.silver), ink = back[Math.min(23, Math.round(lit * 23))], a = (j % 2 ? 0.28 : 0.42) + 0.5 * f.silver * lit;
      x.strokeStyle = along([[0, "rgba(255,255,255,0)"], [0.16, ink.replace("rgb", "rgba").replace(")", `,${(a * 0.75).toFixed(2)})`)], [0.5, ink.replace("rgb", "rgba").replace(")", `,${a.toFixed(2)})`)], [0.66, ink.replace("rgb", "rgba").replace(")", `,${(a * 0.7).toFixed(2)})`)], [0.8, rgba(j % 2 ? ember : coal, 0.75)], [0.93, rgba(j % 2 ? flame : warm, 0.9)], [1, white]]);
      x.lineWidth = f.r * (j % 2 ? 0.16 : 0.2); line(k);
    }
    // Light on its way down.
    const u = beat * beat * (3 - 2 * beat), i = Math.min(N - 1, Math.floor(u * N)), q = u * N - i, lx = lerp(px[i], px[i + 1], q), ly = lerp(py[i], py[i + 1], q);
    if (flow) { glow(x, lx, ly, f.r * 1.5, hot, 0.75 * smooth(0.05, 0.4, u)); glow(x, lx, ly, f.r * 0.7, white, 0.95 * smooth(0.05, 0.4, u)); }
    // The tip: white-hot glass in a halo.
    const big = f.r * (1.02 + 0.1 * flare);
    glow(x, tx, ty, f.r * (2.7 + flare), warm, 0.5 + 0.3 * flare); x.fillStyle = hot; x.beginPath(); x.arc(tx, ty, big, 0, 6.3); x.fill();
    const g = x.createRadialGradient(tx + big * 0.1, ty + big * 0.18, 0, tx, ty, big); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.42, white); g.addColorStop(0.78, warm); g.addColorStop(1, hot); x.fillStyle = g; x.beginPath(); x.arc(tx, ty, big, 0, 6.3); x.fill();
  }
  // Sparks that have come loose.
  for (let i = 0; i < 30; i++) { const h = c.hash(i, 1), g = c.hash(i, 2), f = (h + t * (0.012 + 0.02 * g) * (0.3 + flow)) % 1, q = 560 + 760 * c.hash(i, 5) + 40 * Math.sin(t * 0.4 + i), y = -40 + 840 * f, a = Math.sin(f * 3.14) * (0.65 + 0.35 * Math.sin(t * 1.6 + i * 2)); glow(x, q, y, 13 + 13 * g * g, hot, 0.8 * a); glow(x, q, y, 6 + 6 * g * g, "#FFFFFF", a); }
}

export default function LightFibres(props: LightFibresProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { focus: 0.56, ink: 0.5 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.airColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.airColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own ? 0 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A bundle of dark ribbed fibres with glowing golden tips hanging in warm haze, drawn in coloured text characters"} />
    </div>
  );
}
