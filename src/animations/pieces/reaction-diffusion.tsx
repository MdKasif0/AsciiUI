"use client";
// AsciiUI · Reaction-diffusion · https://asciiui.site/animations/reaction-diffusion
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "reaction-diffusion",
  name: "Reaction-diffusion",
  job: "Interaction and states",
  use: "Living patterns that grow out of your name",
  description: "Two chemicals that feed and consume each other (Gray-Scott), seeded inside the letters of your text. Coral, spots, mazes or worms grow out of the words and spread across the frame, always new, never the same twice. The pointer paints more chemical where it moves. For biotech and generative brands.",
  tags: ["generative", "organic", "biotech", "simulation", "pattern", "text", "cursor"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4,
  loopSeconds: null,
  fps: 60,
  layers: ["Substrate", "Growth"],
} as const;

export type ReactionDiffusionProps = PieceProps & {
  /** The words the pattern grows out of. */
  text?: string;
  /** The kind of growth: feed and kill rates that make coral, spots, a maze or worms. */
  pattern?: "coral" | "spots" | "maze" | "worms";
  /** Change this number to restart from the text. */
  reset?: number;
  ariaLabel?: string;
};

export const defaults = { text: "AsciiUI", pattern: "coral" as "coral" | "spots" | "maze" | "worms", reset: 0 };

type Live = ReactionDiffusionProps & typeof defaults;

/** Feed and kill for each pattern (Pearson's classification). */
const PATTERNS = { coral: [0.0545, 0.062], spots: [0.0367, 0.0649], maze: [0.029, 0.057], worms: [0.078, 0.061] };
/** Simulation steps a second, and the most one frame may run (a seek replays from the start). */
const RATE = 300, CAP = 3000, DU = 0.2, DV = 0.1;
/** Low chemical in Round dots, the growth in a ramp of denser glyphs. */
const GROWTH = " .:;=+*#%";
const LAYER_STYLES: StyleSpec[] = ["dots", GROWTH];
const SUB = [10, 52, 46], MID = [64, 214, 176];

/** The text, rasterised onto the simulation grid: 1 inside the letters. */
function letters(text: string, gw: number, gh: number) {
  const out = new Uint8Array(gw * gh), cv = document.createElement("canvas");
  cv.width = gw; cv.height = gh;
  const x = cv.getContext("2d");
  if (!x || !text.trim()) return out;
  let size = gh * 0.42;
  const font = (s: number) => `700 ${s}px sans-serif`;
  x.font = font(size);
  while (size > 4 && x.measureText(text).width > gw * 0.82) { size *= 0.92; x.font = font(size); }
  x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#fff"; x.fillText(text, gw / 2, gh / 2);
  const px = x.getImageData(0, 0, gw, gh).data;
  for (let i = 0; i < gw * gh; i++) out[i] = px[i * 4 + 3] > 110 ? 1 : 0;
  return out;
}

function createField() {
  let key = "", sizeKey = "", gw = 0, gh = 0, oldW = 0, oldH = 0, steps = 0, grown = "";
  let u = new Float32Array(0), v = new Float32Array(0), u2 = new Float32Array(0), v2 = new Float32Array(0), seed = new Uint8Array(0);
  let lastPx = -1, lastPy = -1;

  const start = (c: FieldContext) => {
    u.fill(1); v.fill(0);
    for (let i = 0; i < gw * gh; i++) if (seed[i]) { u[i] = 0.5; v[i] = 0.25 + 0.1 * c.hash(i % gw, (i / gw) | 0, c.seed + 3); }
    steps = 0;
  };

  /** One Gray-Scott step (5-point Laplacian, edges clamped); feed and kill drift slowly by step, so it never settles. */
  const step = (F0: number, K0: number, c: FieldContext) => {
    const s = steps / RATE, F = F0 + 0.0025 * Math.sin(s * 0.11), K = K0 + 0.0012 * Math.sin(s * 0.07 + 1);
    for (let y = 0; y < gh; y++) {
      const ym = (y > 0 ? y - 1 : y) * gw, yp = (y < gh - 1 ? y + 1 : y) * gw, row = y * gw;
      for (let x = 0; x < gw; x++) {
        const i = row + x, xm = x > 0 ? i - 1 : i, xp = x < gw - 1 ? i + 1 : i;
        const uu = u[i], vv = v[i], uvv = uu * vv * vv;
        const lu = u[xm] + u[xp] + u[ym + x] + u[yp + x] - 4 * uu, lv = v[xm] + v[xp] + v[ym + x] + v[yp + x] - 4 * vv;
        u2[i] = uu + DU * lu - uvv + F * (1 - uu);
        v2[i] = vv + DV * lv + uvv - (F + K) * vv;
      }
    }
    let t = u; u = u2; u2 = t; t = v; v = v2; v2 = t;
    steps++;
    // If the growth dies out, seed the letters again.
    if (steps % 120 === 0) { let m = 0; for (let i = 0; i < gw * gh; i += 7) m += v[i]; if (m < 0.002 * (gw * gh) / 7) { const k = steps; start(c); steps = k; } }
  };

  return (c: FieldContext, o: Live) => {
    const { cols, rows, lum, r, g, b, layer, depth, pointer } = c;
    // One grid point a cell: at half resolution a stripe (about ten points) swallows the letters.
    gw = Math.max(16, cols); gh = Math.max(9, rows);
    const k = `${o.text}|${o.reset}|${c.seed}`, size = `${gw}x${gh}`;
    if (k !== key || size !== sizeKey) {
      const n = gw * gh, ou = u, ov = v, ow = oldW, oh = oldH;
      u = new Float32Array(n); v = new Float32Array(n); u2 = new Float32Array(n); v2 = new Float32Array(n);
      seed = letters(o.text ?? "", gw, gh);
      // A new size (a resize, or adaptive quality) carries the pattern over; new text or a reset starts again.
      if (k === key && ou.length) {
        for (let y = 0, i = 0; y < gh; y++) for (let x = 0; x < gw; x++, i++) { const j = (((y * oh) / gh) | 0) * ow + (((x * ow) / gw) | 0); u[i] = ou[j]; v[i] = ov[j]; }
      } else start(c);
      key = k; sizeKey = size; oldW = gw; oldH = gh;
    }
    const [F0, K0] = PATTERNS[o.pattern] ?? PATTERNS.coral;
    // Steps follow the clock, so a frame at time t always shows the same state; going back in time replays from the text.
    // So does a new pattern on a stopped stage: a running one grows it out of the old.
    const target = Math.floor(Math.max(0, c.t) * RATE);
    if (target < steps || (c.still && o.pattern !== grown)) start(c);
    grown = o.pattern;
    for (let n = Math.min(CAP, target - steps); n > 0; n--) step(F0, K0, c);
    if (target - steps > CAP) steps = target;
    // The pointer paints chemical along its path.
    if (pointer.inside) {
      const qx = pointer.x, qy = pointer.y, moved = lastPx < 0 || Math.hypot(qx - lastPx, qy - lastPy) > 0.3;
      if (moved) for (let y = Math.max(0, (qy - 2) | 0); y <= Math.min(gh - 1, (qy + 2) | 0); y++) for (let x = Math.max(0, (qx - 2) | 0); x <= Math.min(gw - 1, (qx + 2) | 0); x++) {
        if ((x - qx) ** 2 + (y - qy) ** 2 < 4) { const i = y * gw + x; v[i] = Math.max(v[i], 0.35); u[i] = Math.min(u[i], 0.5); }
      }
      lastPx = qx; lastPy = qy;
    } else lastPx = -1;

    // Draw: one grid point a cell, glyph and colour by how much of the second chemical is there.
    for (let y = 0, i = 0; y < rows; y++) {
      const y0 = Math.min(y, gh - 1);
      for (let x = 0; x < cols; x++, i++) {
        const val = v[y0 * gw + Math.min(x, gw - 1)], l = c.smoothstep(0.04, 0.5, val);
        lum[i] = l;
        const m = Math.sqrt(l);
        r[i] = SUB[0] + (MID[0] - SUB[0]) * m; g[i] = SUB[1] + (MID[1] - SUB[1]) * m; b[i] = SUB[2] + (MID[2] - SUB[2]) * m;
        layer[i] = l < 0.42 ? 0 : 1; depth[i] = 1 - l;
      }
    }
  };
}

export default function ReactionDiffusion(props: ReactionDiffusionProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? `An organic pattern growing outward from the words ${p.text}`} />
    </div>
  );
}
