"use client";
// AsciiUI · Shield dome · https://asciiui.site/animations/shield-dome
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, clouds, curve, fbm, fontOf, glow, grass, groundOf, lerp, limb, noise, paintedField, RAMPS, random, rgb, rgba, rock, smooth, under, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "shield-dome",
  name: "Shield dome",
  job: "Hero backgrounds",
  use: "A vast dome of cells above the clouds that stops what hits it",
  description: "A dome of hexagon cells stands in the clouds over a city at night. Streaks come in and burst on it, light runs out across the cells from every hit, the base glows red, and the cells under your pointer wake up. The night above it is yours for a headline.",
  tags: ["security", "shield", "dome", "hexagon", "night", "city", "technology", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5.4,
  fps: 60,
  layers: ["Scene"],
} as const;

export type ShieldDomeProps = PieceProps & {
  /** How hard the shell is hit, 0 (quiet) to 2. */
  threat?: number;
  /** The colour of the heat inside the dome. */
  alarm?: string;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The night behind the characters. */
  nightColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { threat: 1, alarm: "#FF3B3F", wash: 0.75, nightColor: "#060A12" };

type Live = ShieldDomeProps & typeof defaults;

const CX = 800, CY = 1046, R = 611, CELL = 0.05; // the dome's sphere, and a cell's size on it
const BEAT = 2.6; // seconds between two hits
const far = curve([[-100, 632], [60, 622], [200, 648], [330, 668], [520, 676], [700, 668], [900, 676], [1100, 668], [1290, 652], [1420, 640], [1560, 648], [1700, 640]]);
const hill = curve([[960, 912], [1060, 890], [1150, 880], [1230, 858], [1330, 842], [1430, 816], [1520, 796], [1700, 760]]);

/** Which cell of a hexagon grid a point is in (q, r), and how close it is to that cell's edge: 0 on the edge, 1 in the middle. */
function hex(u: number, v: number, o: { q: number; r: number; e: number }) {
  const sx = 1.7320508, ax = u - sx * Math.round(u / sx), ay = v - 3 * Math.round(v / 3), bx = u - sx * (Math.round(u / sx - 0.5) + 0.5), by = v - 3 * (Math.round(v / 3 - 0.5) + 0.5), first = ax * ax + ay * ay < bx * bx + by * by, x = Math.abs(first ? ax : bx), y = Math.abs(first ? ay : by);
  o.q = u - (first ? ax : bx); o.r = v - (first ? ay : by); o.e = 1 - Math.max(x, x * 0.5 + y * 0.8660254) / 0.8660254;
}
const h = { q: 0, r: 0, e: 0 };

function paint(s: Scene, o: Live) {
  const { x, t, look, c } = s, threat = clamp(o.threat, 0, 2), hot = rgb(o.alarm), P = s.pointer;
  s.put(s.layer("sky", (b) => {
    s.shade(b, [-80, -700, 1680, 960], (px, py, k) => {
      const f = clamp((py + 140) / 860), warm = Math.exp(-(((px - 1680) / 460) ** 2) - ((py - 590) / 130) ** 2), n = fbm(px / 420, py / 240, 4) - 0.5;
      k[0] = lerp(4, 38, f * f) + 18 * n * f + 190 * warm; k[1] = lerp(8, 58, f * f) + 22 * n * f + 96 * warm; k[2] = lerp(18, 82, f ** 1.5) + 26 * n * f + 58 * warm; k[3] = 1;
    });
    const red = ["#3A1A2A", "#A83A48", "#FF7F78"] as const, dim = ["#121C2A", "#203046", "#52667E"] as const;
    clouds(s, b, [[150, 422, 120, 40], [270, 448, 130, 44], [350, 476, 70, 22]], red, { seed: 3, grain: 56, ragged: 1.7, soft: 0.5 }); clouds(s, b, [[1400, 436, 150, 46], [1500, 400, 90, 34], [1310, 462, 80, 20]], red, { seed: 6, grain: 56, ragged: 1.7, soft: 0.5 });
    clouds(s, b, [[1300, 518, 70, 14], [1490, 456, 70, 20], [260, 540, 130, 18]], red, { seed: 8, grain: 40, ragged: 1.6, soft: 0.6, alpha: 0.75 }); clouds(s, b, [[1450, 598, 160, 22], [1560, 570, 110, 26], [120, 600, 230, 40]], dim, { seed: 9, grain: 70, soft: 0.6, alpha: 0.9 });
    const r = random(2); for (let i = 0; i < 150; i++) { const q = r(); b.fillStyle = rgba("#DDE8FF", 0.16 + 0.5 * q * q * q); b.fillRect(1600 * r(), -480 + 760 * r() ** 1.3, 2.4 + q, 3.4 + 2 * q); }
  }), -look.x * 5);

  // Light spilling off the shell: cold from the left, red from below and the right.
  glow(x, CX - 330, 560, 420, "#5C7FA6", 0.3, 0.8); glow(x, 1160, 600, 380, o.alarm, 0.36 + 0.05 * Math.sin(t * 0.8), 0.8); glow(x, 860, 700, 560, o.alarm, 0.3, 0.36);
  // The hits of the last few seconds: where, how long ago.
  const hits = [0, 1, 2].map((i) => { const n = Math.floor(t / BEAT) - i, a = -1.12 + 2.24 * c.hash(n, 3), b = 0.16 + 0.5 * c.hash(n, 4), up = Math.cos(b); return { age: t - n * BEAT, x: Math.sin(a) * up, y: -Math.cos(a) * up, z: Math.sin(b), n }; });
  const inner = P.inside ? s.near(P.x, P.y, 1) : 0, breathe = 0.86 + 0.14 * Math.sin(t * 0.9);
  s.shade(x, [CX - 520, CY - R - 16, CX + 520, 730], (px, py, k) => {
    const nx = (px - CX) / R, ny = (py - CY) / R, d2 = nx * nx + ny * ny, d = Math.sqrt(d2);
    if (d > 1.026) return;
    const rim = Math.exp(-(((d - 1) / 0.0052) ** 2)), halo = d > 1 ? Math.exp(-(d - 1) / 0.009) : 0, side = smooth(-0.1, 0.62, nx);
    let r = 0, g = 0, b = 0, a = 1;
    if (d < 1) {
      const nz = Math.sqrt(1 - d2), m = d > 1e-4 ? Math.acos(nz) / d : 1;
      hex((nx * m) / CELL, (ny * m) / CELL, h);
      const low = clamp((py - 470) / 220), id = c.hash(Math.round(h.q * 3), Math.round(h.r * 3)), heat = Math.exp(-(((px - 900) / 350) ** 2)) * low ** 1.5 * 1.5 * breathe, line = smooth(0.17, 0.03, h.e), fres = (1 - nz) ** 3;
      // Every cell flickers a little by itself, and rings of light run out from each hit.
      let wave = 0;
      for (const q of hits) { const dd = Math.acos(clamp(nx * q.x + ny * q.y + nz * q.z, -1)), ring = Math.exp(-(((dd - q.age * 0.34) / 0.05) ** 2)) * Math.exp(-q.age * 0.85), spot = Math.exp(-((dd / 0.07) ** 2)) * Math.exp(-q.age * 2.4); wave += (ring * 0.95 + spot * 1.6) * threat; }
      if (inner) wave += inner * 0.9 * Math.exp(-(((px - P.x) / 110) ** 2) - ((py - P.y) / 90) ** 2) * (0.6 + 0.4 * id);
      const cold = 0.1 + 0.36 * fres + 0.14 * (1 - low) * (0.4 + 0.6 * id), blink = id > 0.93 ? 0.5 + 0.5 * Math.sin(t * 2 + id * 90) : 0;
      r = 12 + 10 * (id - 0.5) + 26 * cold; g = 19 + 10 * (id - 0.5) + 40 * cold; b = 31 + 12 * (id - 0.5) + 56 * cold;
      r += line * (120 * cold + 40); g += line * (140 * cold + 44) * (1 - 0.55 * low); b += line * (170 * cold + 54) * (1 - 0.55 * low);
      const glowIn = clamp(heat * (0.34 + 0.4 * id) + heat * heat * 0.4 + wave * (0.28 + 0.3 * id) + blink * 0.3 * low), glowLine = line * clamp(heat * 1.5 + wave * 1.3 + low * 0.3 * (id > 0.55 ? 1 : 0.3));
      r = lerp(r, hot[0], glowIn) + glowLine * 235; g = lerp(g, hot[1] * 0.85, glowIn) + glowLine * (100 + 70 * heat); b = lerp(b, hot[2] * 0.85, glowIn) + glowLine * (84 + 40 * heat);
      const foot = Math.exp(-(((py - 684) / 15) ** 2)) * Math.exp(-(((px - 930) / 260) ** 2)); r += 255 * foot; g += 150 * foot; b += 120 * foot;
    } else a = halo;
    const wr = lerp(214, 255, side), wg = lerp(234, 116, side), wb = lerp(255, 108, side), e = Math.max(rim, halo * 0.8);
    k[0] = lerp(r, wr, e); k[1] = lerp(g, wg, e); k[2] = lerp(b, wb, e); k[3] = a;
  });
  glow(x, CX - 10, CY - R + 2, 210, "#E9F3FF", 0.42, 0.12);
  // What is stopped: streaks that come in and burst on the shell.
  for (let i = 0; i < 4; i++) {
    const n = Math.floor(t / BEAT) + 1 - i, age = t - n * BEAT, a = -1.12 + 2.24 * c.hash(n, 3), up = Math.cos(0.16 + 0.5 * c.hash(n, 4)), hx = CX + Math.sin(a) * up * R, hy = CY - Math.cos(a) * up * R, dx = Math.sin(a * 0.7), dy = -Math.cos(a * 0.7);
    if (age < 0 && age > -0.75) { const f = -age * 520, l = 90; x.strokeStyle = blend(x, hx + dx * f, hy + dy * f, hx + dx * (f + l), hy + dy * (f + l), [[0, rgba("#FFD9CC", threat)], [0.3, rgba(o.alarm, 0.9 * threat)], [1, rgba(o.alarm, 0)]]); x.lineWidth = 5; x.beginPath(); x.moveTo(hx + dx * f, hy + dy * f); x.lineTo(hx + dx * (f + l), hy + dy * (f + l)); x.stroke(); }
    if (age >= 0 && age < 1.1) { const k = Math.exp(-age * 3.2) * threat; glow(x, hx, hy, 70 + 60 * age, "#FFB9A4", 0.85 * k); for (let j = 0; j < 9; j++) { const w = c.hash(n, j, 7) * 6.28, v = 60 + 130 * c.hash(n, j, 8); glow(x, hx + Math.cos(w) * v * age, hy + Math.sin(w) * v * age * 0.8 + 40 * age * age, 9, "#FFC9A8", 1.4 * k); } }
  }

  // The bank of cloud it stands in, lit red from inside.
  const bank = ["#050A12", "#142031", "#5A6C82"] as const;
  s.put(s.layer("bank back", (b) => { const m = Array.from({ length: 19 }, (_, i) => { const q = -80 + i * 98, r = random(i + 3); return [q, far(q) + 26 + 14 * r(), 92 + 50 * r(), 44 + 34 * r()] as const; }); clouds(s, b, m, bank, { seed: 12, grain: 74, light: [-0.2, -0.9], ragged: 1.6 }); }), 34 * Math.sin(t * 0.05) - look.x * 9);
  glow(x, 880, 706, 340, o.alarm, 0.62 * breathe, 0.16); glow(x, 560, 690, 150, o.alarm, 0.4 * breathe, 0.2); glow(x, 980, 698, 200, "#FF9A78", 0.55 * breathe, 0.1);
  s.put(s.layer("bank", (b) => {
    const m = Array.from({ length: 21 }, (_, i) => { const q = -80 + i * 90, r = random(i + 40); return [q, 724 + 26 * r() - 34 * Math.exp(-(((q - 700) / 90) ** 2)) - 28 * Math.exp(-(((q - 1360) / 120) ** 2)) - 34 * Math.exp(-(((q - 30) / 130) ** 2)), 108 + 44 * r(), 58 + 26 * r()] as const; });
    clouds(s, b, m, bank, { seed: 21, grain: 84, light: [-0.25, -0.9], ragged: 1.5 });
    b.fillStyle = blend(b, 0, 716, 0, 830, [[0, "rgba(9,16,26,0)"], [0.5, "rgba(9,16,26,.9)"], [1, "rgba(8,13,22,1)"]]); b.fillRect(-90, 716, 1800, 130);
  }), -44 * Math.sin(t * 0.037 + 1) - look.x * 14);
  x.save(); x.globalCompositeOperation = "soft-light"; glow(x, 860, 700, 380, "#FF5A50", 0.9 * breathe, 0.2); x.restore();

  // The city far below, its lights trembling.
  s.put(s.layer("city", (b) => { b.fillStyle = blend(b, 0, 816, 0, 902, [[0, "#0B1422"], [0.4, "#0A0F1A"], [1, "#04060B"]]); b.fillRect(-90, 816, 1800, 100); b.fillStyle = blend(b, 0, 806, 0, 824, [[0, "rgba(120,52,60,0)"], [0.6, "rgba(120,52,60,.5)"], [1, "rgba(120,52,60,0)"]]); b.fillRect(-90, 806, 1800, 18); }));
  for (let i = 0; i < 560; i++) {
    const g = c.hash(i, 1), q = c.hash(i, 2), y = 818 + 84 * q ** 2.1, px = -20 + 1640 * g + (q * 60) * Math.sin(i), f = clamp(0.55 + 0.45 * Math.sin(t * (0.6 + 2 * c.hash(i, 5)) + i * 1.7)), near = (y - 815) / 85;
    x.fillStyle = rgba(i % 5 ? (i % 3 ? "#FF6A4E" : "#FF9C62") : "#FFE0B8", (0.35 + 0.65 * near) * f); x.fillRect(px, y, 2.6 + 4 * near, 2.6 + 3.2 * near);
  }
  // Somebody watching from the hill.
  s.put(s.layer("hill", (b) => {
    const r = random(9); glow(b, 1560, 780, 380, o.alarm, 0.55, 0.5); glow(b, 1480, 800, 240, "#FF9C90", 0.4, 0.5);
    under(b, (q) => hill(q) + 7 * (noise(q / 16, 1) - 0.5) * 2, 960, 1700, 1000); rock(s, b, [950, 740, 1700, 1000], ["#020306", "#080A10", "#170E14", "#4A1D22"], { grain: 60, seed: 3, light: [-0.3, -0.9], base: 0.36 });
    b.strokeStyle = rgba(o.alarm, 0.6); b.lineWidth = 3; b.beginPath(); for (let q = 1180; q <= 1700; q += 9) b.lineTo(q, hill(q) + 7 * (noise(q / 16, 1) - 0.5) * 2 - 1); b.stroke();
    b.fillStyle = "#05060A"; const px = 1512, y = 802; limb(b, px - 6, y, px - 3, y - 30, 8, 9); limb(b, px + 7, y + 1, px + 4, y - 30, 8, 9); limb(b, px, y - 26, px, y - 52, 17, 21); limb(b, px - 10, y - 50, px - 13, y - 24, 7, 5); limb(b, px + 10, y - 50, px + 13, y - 24, 7, 5); b.beginPath(); b.ellipse(px, y - 62, 7.4, 9, 0, 0, 6.3); b.fill();
    b.strokeStyle = rgba("#FF8A78", 0.75); b.lineWidth = 2; b.beginPath(); b.moveTo(px - 13, y - 26); b.lineTo(px - 11, y - 50); b.lineTo(px - 5, y - 56); b.stroke(); grass(b, r, 160, [1200, 1660], (q) => hill(q) - 2, (q) => hill(q) + 8, ["#05060A", "#1A0D12", "#5E2228"], 9, () => 0.4);
  }), -look.x * 26);
  // Embers rising past the shell.
  for (let i = 0; i < 34; i++) { const a = c.hash(i, 11), f = (a + t * (0.02 + 0.03 * c.hash(i, 12))) % 1, px = 420 + 900 * c.hash(i, 13) + 30 * Math.sin(t * 0.5 + i), y = 720 - 420 * f; glow(x, px, y, 6 + 4 * a, i % 3 ? "#FF7A5E" : "#FFD0B0", 0.9 * Math.sin(f * 3.14) * (0.5 + 0.5 * Math.sin(t * 2 + i))); }
}

export default function ShieldDome(props: ShieldDomeProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint);
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.nightColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.nightColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own && p.glow === undefined ? 0.35 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A huge dome of hexagon cells glowing red at its base, standing in dark clouds above a city at night, with a person watching from a hill, drawn in text characters"} />
    </div>
  );
}
