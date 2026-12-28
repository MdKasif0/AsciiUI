"use client";
// AsciiUI · Summit trail · https://asciiui.site/animations/summit-trail
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, ease, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "summit-trail",
  name: "Summit trail",
  job: "Brand and content",
  use: "Your steps as a trail up a mountain, with you on it",
  description: "Your steps as flags on a path that winds up a snowy peak at dawn. The part behind you is lit, a climber with a lamp stands at the step you are on and walks when it changes, and the last flag goes up at the top. The steps are a real list. For onboarding checklists, product roadmaps, courses, launch plans and company stories.",
  tags: ["onboarding", "steps", "roadmap", "progress", "milestones", "mountain", "journey", "course", "timeline"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5.2,
  loopSeconds: null,
  fps: 60,
  layers: ["Mountain and sky", "Trail and flags"],
} as const;

export type SummitTrailProps = PieceProps & {
  /** Your steps, first to last, with a | or a new line between them. Three to six read best. */
  steps?: string;
  /** How many are done. 2.5 is half way to the third. */
  done?: number;
  /** The lit trail, the flags and the climber's lamp. */
  trail?: string;
  /** The light behind the mountain. */
  dawn?: string;
  /** Drifting cloud, 0 to 1. */
  cloud?: number;
  ariaLabel?: string;
};

export const defaults = { steps: "Create your account | Invite your team | Connect your data | Publish your first page | Go live", done: 3, trail: "#FFC94D", dawn: "#FF9A6B", cloud: 0.6 };

type Live = SummitTrailProps & typeof defaults;
type Point = [number, number];

/** Under the default look: everything in Round dots, the trail on its own layer so a style list can set it apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const PEAK = 0.17;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
const listOf = (steps: string) => steps.split(/\||\n/).map((s) => s.trim()).filter(Boolean).slice(0, 8);
/** Where each flag stands: from side to side up the face, the last one on the summit. x is in stage heights from the middle. */
const flagsOf = (n: number): Point[] => Array.from({ length: n }, (_, q) => {
  if (q === n - 1) return [0, PEAK + 0.012];
  const v = 0.8 - (q / Math.max(1, n - 1)) * 0.56; return [(q % 2 ? 1 : -1) * (0.09 + (v - PEAK) * 0.44), v];
});
/** The path as points: the way in from the left, then a gentle bend between each pair of flags. */
const pathOf = (flags: Point[]) => {
  const all: Point[] = [[-0.62, 0.95], ...flags], out: Point[] = [], at: number[] = [0];
  for (let q = 1; q < all.length; q++) { const [ax, ay] = all[q - 1], [bx, by] = all[q]; for (let k = q > 1 ? 1 : 0; k <= 24; k++) { const e = k / 24; out.push([ax + (bx - ax) * e + 0.012 * Math.sin(e * 19 + q), ay + (by - ay) * e + 0.034 * Math.sin(e * Math.PI) + 0.006 * Math.sin(e * 13)]); } at.push(out.length - 1); }
  return { out, at };
};

/** Soft noise, 0 to 1: one layer, and three. */
const soft = (c: FieldContext, x: number, y: number) => 0.5 + 0.5 * c.noise2(x, y);
const rough = (c: FieldContext, x: number, y: number) => 0.57 * soft(c, x, y) + 0.29 * soft(c, x * 2.03 + 7, y * 2.03) + 0.14 * soft(c, x * 4.1, y * 4.1 + 3);

function createField() {
  let key = "", way: Point[] = [], at: number[] = [], flags: Point[] = [], walked = -1, from = 0, went = 0, to = -1, moving = 0;
  let near = new Float32Array(0), along = new Float32Array(0), still = new Float32Array(0), stillKey = "";
  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c, wide = aspect * (cols / rows), z = Math.min(1, wide / 1.78), n = listOf(o.steps).length || 1;
    const k = `${cols}x${rows}|${n}`;
    if (k !== key) {
      key = k; flags = flagsOf(n); ({ out: way, at } = pathOf(flags)); near = new Float32Array(cols * rows).fill(9); along = new Float32Array(cols * rows);
      for (let q = 1; q < way.length; q++) { // distance to the path, and how far along it, near each stretch
        const [ax, ay] = way[q - 1], [bx, by] = way[q], pad = 0.03;
        for (let y = Math.max(0, Math.floor((Math.min(ay, by) - pad) * rows)); y < Math.min(rows, (Math.max(ay, by) + pad) * rows); y++) for (let x = Math.max(0, Math.floor(((Math.min(ax, bx) - pad) * z / wide + 0.5) * cols)); x < Math.min(cols, ((Math.max(ax, bx) + pad) * z / wide + 0.5) * cols); x++) {
          const u = ((x + 0.5) / cols - 0.5) * wide / z, v = (y + 0.5) / rows, dx = bx - ax, dy = by - ay, e = Math.min(1, Math.max(0, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy + 1e-9))), d = Math.hypot(u - ax - dx * e, v - ay - dy * e), i = y * cols + x;
          if (d < near[i]) { near[i] = d; along[i] = q - 1 + e; }
        }
      }
    }
    // The climber sets off from the bottom when first seen, then walks whenever the number changes (on a stopped stage, is there at once).
    const target = c.clamp(o.done, 0, n), whole = Math.floor(target), goal = c.mix(at[whole], at[Math.min(n, whole + 1)], target - whole);
    if (to < 0) { from = 0; went = 0; to = goal; } else if (to !== goal) { from = walked; went = c.still ? -99 : t; to = goal; }
    const trip = 0.9 + Math.abs(to - from) * 0.022, e0 = c.clamp((t - went) / trip); walked = c.mix(from, to, ease(e0)); moving = e0 < 1 ? 1 : 0;
    const T = rgb(o.trail), D = rgb(o.dawn), top = walked >= at[n] - 0.5 ? 1 : 0, thick = Math.max(0.0055, 0.62 / rows);

    // The mountain and the still sky, worked out once per size and colour: light, r, g, b and how near.
    if (stillKey !== `${key}|${o.dawn}`) { stillKey = `${key}|${o.dawn}`; still = new Float32Array(cols * rows * 5); for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide / z, v = (y + 0.5) / rows, warm = Math.exp(-((v - 0.72) ** 2) * 7) * Math.exp(-(u * u) * 0.5);
      // Sky: night above, dawn low down.
      let l = 0.07 + 0.36 * warm + 0.05 * v, R = c.mix(44, D[0], c.clamp(warm * 1.15)), G = c.mix(56, D[1], c.clamp(warm * 1.15)), B = c.mix(104, D[2], c.clamp(warm * 1.05)), z0 = 0.95;
      // Two far ranges, then the mountain: a lit left face, a shadowed right one, rock ribs and a ragged snow line.
      const ridge = (f: number, s: number) => rough(c, u * f + s, s) - 0.5, r1 = 0.6 + 0.24 * ridge(2.2, 11), r2 = 0.7 + 0.2 * ridge(2.9, 31);
      if (v > r1) { l = 0.13 + 0.05 * (1 - c.clamp((v - r1) * 6)); R = c.mix(78, D[0], 0.35); G = c.mix(84, D[1], 0.3); B = 132; z0 = 0.85; }
      if (v > r2) { l = 0.1; R = 58; G = 66; B = 108; z0 = 0.8; }
      const rise = v - PEAK, half = rise * 0.94 + 0.05 * (rough(c, v * 9 + (u > 0 ? 40 : 0), 3) - 0.5) * c.clamp(rise * 9);
      if (rise > 0 && Math.abs(u) < half) {
        const spine = 0.07 * Math.sin(rise * 13) * c.clamp(rise * 3) + 0.05 * (soft(c, v * 14, 5) - 0.5), lit = u < spine ? 1 : 0, rib = rough(c, u * 9 + v * 5 * (lit ? 1 : -1), v * 6), snow = rise < 0.2 + 0.16 * (rough(c, u * 10, 7) - 0.5) + 0.12 * (rib - 0.5) ? 1 : c.smoothstep(0.62, 0.7, rib) * c.clamp(1.25 - rise * 2);
        l = lit ? 0.36 + 0.26 * rib : 0.17 + 0.14 * rib; R = lit ? 176 : 84; G = lit ? 146 : 92; B = lit ? 152 : 148;
        if (snow > 0.05) { l = c.mix(l, lit ? 0.92 - 0.34 * (rib < 0.42 ? 1 : 0) : 0.36, snow); R = c.mix(R, lit ? 255 : 142, snow); G = c.mix(G, lit ? 240 : 164, snow); B = c.mix(B, lit ? 232 : 220, snow); }
        l *= 1 - 0.35 * c.smoothstep(0.45, 0.76, rise); z0 = 0.5;
      }
      still.set([l, R, G, B, z0], i * 5);
    } }
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide / z, v = (y + 0.5) / rows, S = i * 5; let l = still[S], R = still[S + 1], G = still[S + 2], B = still[S + 3], z0 = still[S + 4];
      if (z0 > 0.9) { // the sky moves: stars, and rays once the summit is reached
        const ray = top && Math.max(0, Math.sin(Math.atan2(v - PEAK - 0.1, u) * 16 + t * 0.35)) * Math.exp(-Math.hypot(u, v - PEAK) * 2.6) * 0.5; l += ray; R = c.mix(R, D[0], ray); G = c.mix(G, D[1], ray); B = c.mix(B, D[2], ray);
        if (v < 0.5 && c.hash(x, y, 9) > 0.9945) { l = 0.35 + 0.45 * Math.sin(t * (1 + 2 * c.hash(x, y)) + x) ** 2; R = 226; G = 232; B = 255; }
      }
      // Cloud that drifts across the lower slopes, and pines at the foot.
      const fog = v < 0.28 || v > 0.96 || !o.cloud ? 0 : o.cloud * c.smoothstep(0.5, 0.75, rough(c, u * 1.7 - t * 0.055, v * 6.5 + t * 0.012)) * Math.exp(-(((v - 0.62) / 0.13) ** 2)); if (fog > 0.02) { l = c.mix(l, 0.5, fog * 0.75); R = c.mix(R, c.mix(190, D[0], 0.4), fog); G = c.mix(G, c.mix(196, D[1], 0.4), fog); B = c.mix(B, 214, fog); }
      const px = ((((u + 0.02 * Math.floor(v * 3)) / 0.066) % 1) + 1) % 1 - 0.5, id = Math.floor(u / 0.066), tall = 0.075 + 0.075 * c.hash(id + 50, 4), py = (v - (0.98 - tall)) / tall, tooth = 0.42 * py * (0.72 + 0.28 * (1 - ((py * 5) % 1)));
      if ((py > 0 && Math.abs(px) < tooth) || v > 0.965) { l = 0.12; R = 40; G = 92; B = 92; z0 = 0.15; }
      const d = near[i];
      if (d < thick && z0 > 0.2) {
        const s = along[i], lit = s <= walked, dash = (s * 0.55) % 1 < 0.5;
        if (lit) { const run = Math.exp(-(((((s - t * 16) % 70) + 70) % 70) ** 2) / 26); l = 0.8 + 0.2 * run; R = c.mix(T[0], 255, run * 0.8); G = c.mix(T[1], 255, run * 0.8); B = c.mix(T[2], 255, run * 0.8); } else if (dash) { l = 0.8; R = 226; G = 230; B = 250; }
        if (lit || dash) { lum[i] = l; r[i] = R; g[i] = G; b[i] = B; layer[i] = 1; depth[i] = 0.2; continue; }
      } else if (d < 0.028 && along[i] <= walked && z0 > 0.2) { const h = (1 - d / 0.028) ** 2 * 0.4; l += h; R = c.mix(R, T[0], h * 1.6); G = c.mix(G, T[1], h * 1.6); B = c.mix(B, T[2], h * 1.6); }
      lum[i] = c.clamp(c.paper && z0 > 0.7 ? l * 0.35 : l); r[i] = R; g[i] = G; b[i] = B; layer[i] = 0; depth[i] = z0; // on a light page the sky thins out, for the words
    }
    const put = (u: number, v: number, l: number, C: readonly number[], ly = 1) => { const x = Math.floor(((u * z) / wide + 0.5) * cols), y = Math.floor(v * rows); if (x < 0 || y < 0 || x >= cols || y >= rows) return; const i = y * cols + x; lum[i] = l; r[i] = C[0]; g[i] = C[1]; b[i] = C[2]; layer[i] = ly; depth[i] = 0.1; }, du = (wide / cols) / z, dv = 1 / rows;
    // Flags: lit and flying once you have passed, furled and dim before.
    flags.forEach(([fx, fy], q) => {
      const past = walked >= at[q + 1] - 0.6, big = q === n - 1 ? 1.35 : 1, tall = 0.085 * big;
      for (let v = 0; v < tall; v += dv * 0.9) put(fx, fy - v, past ? 0.95 : 0.55, past ? [255, 250, 236] : [170, 178, 204]);
      if (past) for (let a = 0; a < 0.068 * big; a += du * 0.8) for (let h = 0; h < 0.034 * big * (1 - a / (0.085 * big)); h += dv * 0.8) { const w = Math.sin(a * 70 - t * 7 + q) * 0.006 * (a / 0.05); put(fx + a + du, fy - tall + h + w, 0.75 + 0.25 * Math.sin(a * 70 - t * 7 + q), T); }
      else for (let h = 0; h < 0.03; h += dv * 0.8) put(fx + du, fy - tall + h, 0.5, [150, 158, 186]);
    });
    // The climber: a pack, a stride, and a lamp that lights the ground.
    const w0 = Math.min(way.length - 1.001, Math.max(0, walked)), q0 = Math.floor(w0), [cx, cy] = [c.mix(way[q0][0], way[q0 + 1][0], w0 - q0), c.mix(way[q0][1], way[q0 + 1][1], w0 - q0)], face = way[q0 + 1][0] >= way[q0][0] ? 1 : -1, step = moving ? Math.sin(t * 11) : 0, bob = moving ? Math.abs(Math.cos(t * 11)) * 0.004 : 0.0015 * Math.sin(t * 2), lx = cx + face * 0.034, ly = cy - 0.04;
    for (let y = Math.max(0, Math.floor((ly - 0.11) * rows)); y < Math.min(rows, (ly + 0.11) * rows); y++) for (let x = Math.max(0, Math.floor((((lx - 0.11) * z) / wide + 0.5) * cols)); x < Math.min(cols, (((lx + 0.11) * z) / wide + 0.5) * cols); x++) {
      const u = ((x + 0.5) / cols - 0.5) * wide / z, v = (y + 0.5) / rows, i = y * cols + x, X = (u - cx) * face, Y = v - cy + bob, halo = Math.exp(-(((u - lx) ** 2 + (v - ly) ** 2) / 0.0016)) * (0.85 + 0.15 * Math.sin(t * 9));
      const leg = Y > -0.026 && Y < 0.002 && (Math.abs(X - step * 0.011 * (1 + Y / 0.026)) < du * 0.75 || Math.abs(X + step * 0.011 * (1 + Y / 0.026)) < du * 0.75), body = Y <= -0.026 && Y > -0.058 && Math.abs(X) < 0.0095 + du * 0.2, pack = Y < -0.03 && Y > -0.056 && X < -0.006 && X > -0.021, head = Math.hypot(X - 0.001, Y + 0.068) < 0.0115, arm = Math.abs(Y + 0.046) < dv * 0.6 && X > 0 && X < 0.031, lamp = Math.hypot(u - lx, v - ly) < 0.0085;
      if (lamp) { lum[i] = 1; r[i] = 255; g[i] = 246; b[i] = 214; } else if (head || leg || arm) { lum[i] = 0.92; r[i] = 255; g[i] = 236; b[i] = 214; } else if (pack) { lum[i] = 0.85; r[i] = 236; g[i] = 88; b[i] = 70; } else if (body) { lum[i] = 0.85; r[i] = 92; g[i] = 170; b[i] = 240; } else { if (halo > 0.05 && lum[i] < halo) { lum[i] = c.clamp(lum[i] + 0.55 * halo); r[i] = c.mix(r[i], T[0], halo); g[i] = c.mix(g[i], T[1], halo); b[i] = c.mix(b[i], T[2], halo); } continue; }
      layer[i] = 1; depth[i] = 0.05;
    }
  };
}

export default function SummitTrail(props: SummitTrailProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), steps = listOf(p.steps), flags = flagsOf(steps.length || 1);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      {/* The steps are a real list, each beside its flag. Without a background they take the page's colour. */}
      <ol style={{ listStyle: "none", margin: 0, padding: 0, pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", fontSize: "clamp(10.5px, 1.75cqw, 18px)", lineHeight: 1.2, color: p.transparent ? "currentColor" : "#F7F4EC", textShadow: p.transparent ? undefined : "0 0 6px #000, 0 0 2px #000, 0 1px 1px #000" }}>
        {steps.map((s, q) => {
          const [x, v] = flags[q], left = q !== steps.length - 1 && x < 0, edge = `calc(50% + ${(Math.abs(x) + (left ? 0.03 : 0.1)).toFixed(3)} * min(100cqh, 56.2cqw))`;
          const past = p.done >= q + 1, now = !past && p.done >= q;
          return <li key={q} aria-current={now ? "step" : undefined} style={{ position: "absolute", top: `${((v - 0.066) * 100).toFixed(1)}%`, ...(left ? { right: edge, textAlign: "right" as const } : { left: edge }), maxWidth: "34cqw", transform: "translateY(-50%)", fontWeight: now ? 700 : 500, opacity: past || now ? 1 : 0.72 }}>{s}<span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>{past ? " (done)" : ""}</span></li>;
        })}
      </ol>
    </div>
  );
}
