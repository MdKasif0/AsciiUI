"use client";
// AsciiUI · Marble run · https://asciiui.site/animations/marble-run
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "marble-run",
  name: "Marble run",
  job: "Brand and content",
  use: "How it works, as a marble rolling through your steps",
  description: "The section every product page has, set in motion. Your steps are the runs of a wooden marble machine: a gold marble drops in at the first, plays a row of chimes, turns a paddle wheel, rings a bell, loops the loop, and is lifted back to the top. Each step lights up as the marble reaches it, so the eye reads them in order without being told to. Two to five steps, each with a line under it if you like.",
  tags: ["how it works", "steps", "process", "features", "onboarding", "marble", "machine", "explainer", "sequence"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5.05,
  loopSeconds: null,
  fps: 60,
  layers: ["Machine", "Marbles"],
} as const;

export type MarbleRunProps = PieceProps & {
  /** Your steps, divided by "|", each with a line under it after a colon if you like: "Sign up: It takes a minute | Invite your team". Two to five. */
  steps?: string;
  title?: string;
  /** Keep one step lit, counting from 1: where your visitor has got to. 0 lets the light follow the gold marble. */
  step?: number;
  /** How long the marble takes over one step, in seconds. */
  pace?: number;
  /** The leading marble, the others, the wood and the wall behind. */
  marble?: string;
  glass?: string;
  wood?: string;
  wall?: string;
};

export const defaults = { steps: "Tell us the job: A sentence is plenty | We match you: Three people who fit | You choose: Talk first, then decide | Work begins: Often the same week", title: "How it works", step: 0, pace: 2, marble: "#FFC53A", glass: "#63B8F0", wood: "#DDA164", wall: "#2F5560" };

type Live = MarbleRunProps & typeof defaults;

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
const TAU = Math.PI * 2;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** As many cells as divide the stage evenly, so the picture reaches both edges at any width: about 5px each, smaller on a phone. */
function useCells(box: RefObject<HTMLElement | null>) {
  const [cols, setCols] = useState(0);
  useEffect(() => {
    const look = new ResizeObserver(() => {
      const css = box.current?.clientWidth ?? 0, w = Math.round(css * Math.min(2, devicePixelRatio || 1)); if (!w) return;
      const small = Math.max(1, Math.floor(w / Math.min(240, Math.max(120, css / 5))));
      setCols(Math.floor(w / (w % small <= w % (small + 1) ? small : small + 1)));
    });
    if (box.current) look.observe(box.current);
    return () => look.disconnect();
  }, [box]);
  return cols || ("auto" as const);
}

const stepsOf = (s: string) => s.split("|").map((q) => { const [name, ...more] = q.split(":"); return { name: name.trim(), more: more.join(":").trim() }; }).filter((q) => q.name).slice(0, 5);

/* ── The machine ─────────────────────────────────────────────────────────── */

/** A run: where a marble lands on it and where it leaves (x, and the height of the wood there), and the ends of the wood. */
type Run = { x0: number; y0: number; x1: number; y1: number; from: number; to: number; at: number };
/** Rolling takes this much of a step, the drop to the next run the rest. */
const ROLL = 0.84;
/** Runs go right, then left, always an even number of them, so the last one ends at the lift. In stage heights. */
function machineOf(n: number, wide: number) {
  const tall = wide < 1.25, count = Math.max(2, n + (n % 2)), left = tall ? -wide * 0.46 : -Math.min(0.83, wide * 0.465), width = tall ? wide * 0.92 : Math.min(0.94, wide * 0.53), top = tall ? 0.13 : 0.2, foot = tall ? 0.52 : 0.87;
  const fall = 0.045 * Math.min(1, width / 0.9), gap = (foot - top - fall) / (count - 1), size = Math.min(1.25, gap / 0.205, width / 0.72), r = 0.027 * Math.min(1, Math.max(0.5, size)), X = (k: number) => left + k * width;
  const runs: Run[] = Array.from({ length: count }, (_, k) => {
    const y = top + k * gap, right = k % 2 === 0, last = k === count - 1, from = right ? 0.115 : 0.985, to = right ? 0.85 : last ? 0.085 : 0.25, x0 = right ? (k ? 0.185 : 0.14) : 0.915;
    const at = (q: number) => y + (fall * (q - from)) / (to - from); return { x0: X(x0), y0: at(x0), x1: X(to), y1: at(to), from: X(from), to: X(to), at: X([0.5, 0.79, 0.46, 0.56, 0.5][k] ?? 0.5) };
  });
  return { tall, runs, size, r, fall, gap, liftX: X(0.038), liftTop: top - 0.075 * Math.min(1, size + 0.2), liftFoot: foot + r * 0.2, left, right: X(1), top, foot, loop: 0.062 * size };
}
type Machine = ReturnType<typeof machineOf>;
/** What stands on a run: chimes, a paddle wheel, a bell, a loop, then chimes again. */
const GADGETS = ["chimes", "wheel", "bell", "loop", "chimes"];
/** How far along its run a marble is, 0 to 1, after a share p of the rolling time: it gathers speed. And the time it gets to a place. */
const rolled = (p: number) => 0.45 * p + 0.55 * p * p, timeAt = (s: number) => (-0.45 + Math.sqrt(0.2025 + 2.2 * s)) / 1.1;
const woodAt = (q: Run, x: number) => q.y0 + ((q.y1 - q.y0) * (x - q.x0)) / (q.x1 - q.x0);

/** Where a marble is, q seconds after it dropped in at the top: its centre, how far it has turned, and which run it is on. */
function marbleAt(m: Machine, q: number, pace: number, lift: number) {
  const k = Math.floor(q / pace), run = m.runs[k];
  if (!run) { // In a cup of the lift, then tipped out at the top.
    const f = Math.min(1, (q - m.runs.length * pace) / lift), out = Math.max(0, (f - 0.9) / 0.1), y = m.liftFoot + (m.liftTop - m.liftFoot) * Math.min(1, f / 0.9) - m.r; return { x: m.liftX + (m.runs[0].x0 - m.liftX) * out, y: y + (m.runs[0].y0 - m.r - y) * out * out, turn: 0, k: m.runs.length };
  }
  const p = (q / pace) % 1, dir = Math.sign(run.x1 - run.x0), next = m.runs[k + 1], loops = GADGETS[k] === "loop" ? m.loop : 0;
  if (p < ROLL) {
    const straight = Math.abs(run.x1 - run.x0), ring = TAU * (loops - m.r), before = Math.abs(run.at - run.x0), d = rolled(p / ROLL) * (straight + (loops ? ring : 0)), turn = (d / m.r) * dir;
    if (loops && d > before && d < before + ring) { const a = ((d - before) / ring) * TAU, R = loops - m.r; return { x: run.at + dir * Math.sin(a) * R, y: woodAt(run, run.at) - loops + Math.cos(a) * R, turn, k }; }
    const x = run.x0 + dir * (loops && d >= before + ring ? d - ring : d), land = p / ROLL, hop = k ? Math.max(0, Math.sin(Math.min(1, land / 0.1) * Math.PI)) * 0.012 + (land > 0.1 && land < 0.16 ? Math.sin(((land - 0.1) / 0.06) * Math.PI) * 0.004 : 0) : 0;
    return { x, y: woodAt(run, x) - m.r - hop * m.size, turn, k };
  }
  const f = (p - ROLL) / (1 - ROLL), nx = next ? next.x0 : m.liftX, ny = (next ? next.y0 : m.liftFoot) - m.r; return { x: run.x1 + (nx - run.x1) * f, y: run.y1 - m.r + (ny - run.y1 + m.r) * (0.12 * f + 0.88 * f * f), turn: ((Math.abs(run.x1 - run.x0) * dir) / m.r) + f * 3 * dir, k };
}

/** On a light page: things keep their real colours, with ink wherever they aren't white. The backdrop (depth 1) is only as strong as its light. */
function onPaper(c: FieldContext) {
  c.trueColour = true;
  const { lum, r, g, b, alpha, depth } = c;
  for (let i = 0; i < lum.length; i++) {
    const l = Math.min(1, lum[i]), back = depth[i] === 1, k = back ? 0.62 : 0.34 + 0.5 * Math.min(1, l * 1.7);
    if (back) { alpha[i] *= Math.min(1, l * 1.6); lum[i] = Math.min(1, l * 1.2); } else lum[i] = 1 - (l * Math.min(r[i], g[i], b[i]) * 0.95) / 255;
    r[i] *= k; g[i] *= k; b[i] *= k;
  }
}
/** Dots too dark to see are left out, thinning away rather than stopping at an edge: every dot costs the same to paint. */
function trim(c: FieldContext) {
  const { lum, r, g, b } = c;
  for (let i = 0; i < lum.length; i++) { const seen = lum[i] * Math.max(r[i], g[i], b[i]); if (seen < 20 && seen < 5 + 15 * c.hash(i, 5)) lum[i] = 0; }
}

const CHIMES = [[255, 107, 94], [255, 158, 72], [255, 210, 80], [126, 214, 120], [86, 196, 214], [104, 142, 246], [180, 126, 240]], BRASS = [246, 196, 98];

function createField() {
  let was = "", lit = -2;
  return (c: FieldContext, o: Live, n: number, place: (m: Machine, wide: number) => void, show: (step: number) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c, wide = aspect * (cols / rows), m = machineOf(n, wide), one = 1 / rows, count = m.runs.length;
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    /** Light falling on what is already there: brighter, and tinted by the lamp's colour. */
    const light = (i: number, l: number, C: readonly number[], tint = 0.6) => { if (l <= 0.004) return; const k = Math.min(1, l * tint * 1.6); lum[i] = Math.min(1, lum[i] + l); r[i] += (C[0] - r[i]) * k; g[i] += (C[1] - g[i]) * k; b[i] += (C[2] - b[i]) * k; };
    const each = (u0: number, u1: number, v0: number, v1: number, draw: (i: number, u: number, v: number) => void) => {
      const x0 = Math.max(0, Math.floor((u0 / wide + 0.5) * cols)), x1 = Math.min(cols - 1, Math.ceil((u1 / wide + 0.5) * cols)), y0 = Math.max(0, Math.floor(v0 * rows)), y1 = Math.min(rows - 1, Math.ceil(v1 * rows));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) draw(y * cols + x, ((x + 0.5) / cols - 0.5) * wide, (y + 0.5) / rows);
    };
    const key = `${n}|${wide.toFixed(3)}`; if (key !== was) { was = key; place(m, wide); }
    // Marbles set off one after another, evenly round the loop, so it never jumps. The first is the gold one.
    const pace = Math.max(0.6, o.pace), lift = pace * 1.1, round = count * pace + lift, many = Math.max(2, Math.round(round / (pace * 1.6))), ages = Array.from({ length: many }, (_, k) => (t + round * 4 - (k * round) / many) % round), marbles = ages.map((q) => marbleAt(m, q, pace, lift));
    const now = o.step > 0 ? o.step - 1 : Math.min(n - 1, marbles[0].k); if (now !== lit) { lit = now; show(now); }
    /** Seconds since any marble last passed a place on a run (a share of the way along it). */
    const since = (k: number, share: number) => { const when = (k + timeAt(share) * ROLL) * pace; return Math.min(...ages.map((q) => (q >= when ? q - when : 99))); };

    const D = rgb(o.wood), DARK = [D[0] * 0.62, D[1] * 0.56, D[2] * 0.52], WALL = rgb(o.wall), G = rgb(o.marble), S = rgb(o.glass), cx = (m.left + m.right) / 2, cy = (m.top + m.foot) / 2;
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) { const u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows, q = Math.exp(-(((u - cx + 0.06) / 0.86) ** 2) - ((v - cy + 0.12) / 0.66) ** 2); const thin = c.clamp(1.15 - 1.3 * (m.tall ? c.smoothstep(m.foot, 0.62, v) : c.smoothstep(m.right - 0.12, m.right + 0.05, u)) - 0.15 * c.hash(x, y, 3)); put(i, (0.2 + 0.46 * q + 0.025 * (c.hash(x, y) - 0.5)) * thin, WALL, 1, 1); }
    const grain = (u: number, v: number, seed: number) => 0.5 + 0.5 * Math.sin(v * 330 + 4 * c.noise2(u * 4 + seed, v * 9) + 2 * c.noise2(u * 17, seed));

    // Two posts and the foot they stand in.
    for (const x of [m.left + (m.right - m.left) * 0.31, m.left + (m.right - m.left) * 0.79]) each(x - 0.011, x + 0.011, m.top - 0.075, m.foot + 0.05, (i, u) => { const e = Math.abs(u - x) / 0.011; if (e < 1) put(i, 0.62 - 0.3 * e * e - 0.12 * (u > x ? 1 : 0), D, 0.86, 0.6); });
    each(m.left - 0.01, m.right + 0.01, m.foot + 0.045, m.foot + 0.082, (i, u, v) => { const y = (v - m.foot - 0.045) / 0.037; if (y > 0 && y < 1 && u > m.left - 0.01 && u < m.right + 0.01) put(i, y < 0.25 ? 0.92 : 0.4 + 0.16 * grain(u, v, 9), D, y < 0.25 ? 1.04 : 0.8, 0.4); });

    m.runs.forEach((run, k) => {
      const lo = Math.min(run.from, run.to), hi = Math.max(run.from, run.to), thick = 0.026 * Math.min(1, m.size + 0.1), dir = Math.sign(run.to - run.from), kind = k < n ? GADGETS[k] : "", surface = (u: number) => woodAt(run, u), at = surface(run.at), z = m.size;
      if (kind === "chimes") for (let j = 0; j < 7; j++) { // Tubes under the wood: each rings, brightens and swings as a marble goes over it.
        const x = c.mix(run.x0, run.x1, 0.11 + j * 0.072), ago = since(k, 0.11 + j * 0.072), ring = Math.exp(-ago * 2.3), long = (0.118 - j * 0.0098) * z, y0 = surface(x) + thick, w = 0.0145 * z, sway = 0.16 * Math.exp(-ago * 1.5) * Math.sin(ago * 13);
        each(x - 0.05 * z, x + 0.05 * z, y0, y0 + long + 0.03 * z, (i, u, v) => { const dy = v - y0, off = u - x - sway * dy; if (dy > 0.014 * z && dy < long + 0.014 * z && Math.abs(off) < w) { const e = off / w, end = dy > long + 0.006 * z || dy < 0.02 * z; put(i, c.clamp((0.72 - 0.42 * e * e + 0.3 * Math.exp(-(((e + 0.4) / 0.25) ** 2))) * (0.78 + 0.5 * ring) - (end ? 0.18 : 0)), CHIMES[j].map((q) => c.mix(q, 255, ring * 0.5)), 1, 0.25, ring > 0.4 ? 1 : 0); } else if (dy > 0 && dy <= 0.014 * z && Math.abs(off) < one * 0.6) put(i, 0.5, BRASS, 1, 0.3); else if (ring > 0.12 && Math.abs(off) < w * 2.6 && dy > 0) light(i, 0.3 * ring * (1 - Math.abs(off) / (w * 2.6)), CHIMES[j]); });
      }
      if (kind === "wheel") { // Six paddles: a marble leans on one and takes it through a sixth of a turn.
        const R = 0.086 * z, hy = at - R - 0.004, push = marbles.map((q) => (q.k === k ? (q.x - run.at) / (R * 0.72) : 9)).reduce((a, e) => (Math.abs(e) < Math.abs(a) ? e : a), 9), ago = since(k, (run.at + dir * R * 0.42 - run.x0) / (run.x1 - run.x0));
        const lean = Math.abs(push) < 0.5774 ? Math.atan(push) : TAU / 12 + dir * 0.16 * Math.exp(-ago * 2.4) * Math.sin(ago * 11), up = k ? woodAt(m.runs[k - 1], run.at) : at - R * 2.4;
        each(run.at - 0.006, run.at + 0.006, up, hy, (i, u, v) => { if (Math.abs(u - run.at) < Math.max(0.005, one * 0.8) && v > up + thick) put(i, 0.5, DARK, 1.1, 0.35); });
        each(run.at - R * 1.1, run.at + R * 1.1, hy - R * 1.1, hy + R * 1.1, (i, u, v) => {
          const x = u - run.at, y = v - hy, d = Math.hypot(x, y); if (d > R) return; const a = Math.atan2(x, y) - lean, near = Math.round(a / (TAU / 6)), off = Math.abs(Math.sin(a - near * (TAU / 6))) * d, red = ((near % 2) + 2) % 2 === 1;
          if (d < 0.017 * z) put(i, d < 0.0075 * z ? 0.35 : 0.98, BRASS, 1, 0.15); else if (Math.abs(d - R * 0.5) < Math.max(0.0052 * z, one * 0.75)) put(i, 0.8, D, 1, 0.3); else if (off < Math.max((d > R * 0.5 ? 0.0105 : 0.005) * z, one * 0.75)) put(i, 0.98 - 0.25 * (d / R), d > R * 0.5 ? (red ? [244, 98, 78] : [252, 242, 224]) : D, 1, 0.25);
        });
      }
      if (kind === "bell") { // A brass bell over the run, knocked as the marble goes under.
        const y0 = at - 0.138 * z, up = woodAt(m.runs[k - 1], run.at) + thick, ago = since(k, (run.at - run.x0) / (run.x1 - run.x0)), sw = 0.5 * Math.exp(-ago * 1.5) * Math.sin(ago * 9.5) * dir, cs = Math.cos(sw), sn = Math.sin(sw), H = 0.078 * z;
        each(run.at - 0.13 * z, run.at + 0.13 * z, up, at, (i, u, v) => {
          const x0 = u - run.at, y1 = v - y0, x = x0 * cs - y1 * sn, y = x0 * sn + y1 * cs, k1 = y / H, half = (0.018 + 0.021 * k1 ** 1.5 + 0.018 * c.smoothstep(0.78, 1, k1)) * z, clap = Math.hypot(x + sw * 0.03, y - H - 0.006 * z);
          if (y1 < -0.006 * z) { if (Math.abs(x0) < one * 0.6) put(i, 0.55, [226, 208, 178], 1, 0.35); } else if (Math.hypot(x, y + 0.004 * z) < 0.0085 * z) put(i, 0.8, BRASS, 1, 0.25);
          else if (k1 > 0 && k1 < 1 && Math.abs(x) < half * (k1 < 0.12 ? Math.sqrt(k1 / 0.12) : 1)) { const e = x / half; put(i, 0.62 - 0.3 * Math.max(0, e) + 0.5 * Math.exp(-(((e + 0.42) / 0.2) ** 2)) - (Math.abs(k1 - 0.8) < 0.05 ? 0.22 : 0), BRASS, 1, 0.2); }
          else if (clap < 0.0095 * z) put(i, 0.5, BRASS, 0.8, 0.2); else if (ago < 0.9) { const d = Math.hypot(x0, y1 - H * 0.6), arc = Math.exp(-(((d - (0.055 + ago * 0.07) * z) / 0.006) ** 2)) * (Math.abs(y1 - H * 0.6) < d * 0.6 ? 1 : 0); light(i, arc * 0.6 * (1 - ago / 0.9), BRASS); }
        });
      }
      if (kind === "loop") each(run.at - m.loop * 1.2, run.at + m.loop * 1.2, at - m.loop * 2.2, at + 0.01, (i, u, v) => { const d = Math.hypot(u - run.at, v - at + m.loop), w = Math.max(0.0125 * z, one * 1.7); if (d > m.loop - one * 0.2 && d < m.loop + w) put(i, 0.6 + 0.35 * c.clamp((run.at - u) / m.loop / 2 + (at - m.loop - v) / m.loop / 2 + 0.4), [236, 112, 84], 1, 0.3); });

      // The wood itself: a lit top edge, grain, a lip at the start so nothing rolls off backwards.
      each(lo - 0.02, hi + 0.02, Math.min(run.y0, run.y1) - 0.08, Math.max(run.y0, run.y1) + thick * 2.5, (i, u, v) => {
        const y = v - surface(u), back = (u - run.from) * dir, stop = k > 0 && back > -0.012 && back < 0.004 && y > -0.05 * z && y < thick; if (stop) { put(i, 0.7, D, 0.9, 0.3); return; } if (u < lo || u > hi || y < 0 || y > thick) return;
        const top = y < Math.max(0.0055, one), end = Math.min(u - lo, hi - u) < 0.008; put(i, top ? 1 : 0.5 + 0.2 * grain(u, y, k * 3) - 0.16 * (y / thick) - (end ? 0.14 : 0), D, top ? 1.08 : 0.86, 0.3);
      });
    });

    // The lift: a belt of cups round two pulleys. The cups keep time with the marbles.
    const speed = (m.liftFoot - m.liftTop) / (lift * 0.9), every = (round / many) * speed, lx = m.liftX, belt = 0.0155 * Math.min(1, m.size + 0.3), topY = m.liftTop + 0.012, footY = m.liftFoot + 0.022;
    each(lx - belt * 1.9, lx + belt * 1.9, topY - 0.045, m.foot + 0.05, (i, u, v) => { if (Math.abs(u - lx) < belt * 1.8 && v > topY - 0.04) put(i, 0.3 + 0.14 * grain(v * 0.6, u * 0.8, 5) + (u < lx - belt * 1.35 ? 0.2 : 0), DARK, 0.95, 0.55); });
    each(lx - 0.05, lx + 0.05, topY - 0.05, footY + 0.05, (i, u, v) => {
      const x = u - lx, d = Math.min(Math.hypot(x, v - topY), Math.hypot(x, v - footY)), wheel = d < belt * 1.25, strap = v > topY && v < footY && Math.abs(Math.abs(x) - belt) < Math.max(0.0042, one * 0.6);
      if (wheel) put(i, d < belt * 0.35 ? 0.9 : 0.5 - 0.12 * Math.cos(Math.atan2(v - (Math.abs(v - topY) < 0.03 ? topY : footY), x) * 3 + t * 4), d < belt * 0.35 ? BRASS : DARK, 1.2, 0.35); else if (strap) put(i, Math.floor((v * 90 + (x < 0 ? t * speed * 90 : -t * speed * 90))) % 2 ? 0.42 : 0.62, [214, 92, 74], 1, 0.35);
    });
    const cup0 = m.liftFoot - (((t + round * 4 - count * pace) * speed) % every); for (let y = cup0 + every; y > m.liftTop - 0.02; y -= every) if (y < footY) each(lx - 0.045, lx + 0.045, y - 0.03, y + 0.02, (i, u, v) => { const x = Math.abs(u - lx), dy = v - y, w = m.r * 1.12; if ((dy > -0.004 && dy < 0.009 && x < w) || (dy > -0.017 && dy <= -0.004 && x > w - Math.max(0.006, one) && x < w)) put(i, 0.86, BRASS, 1, 0.2); });

    // Shadows on the wall, down and to the right of everything in front of it. A light page is the wall itself, so there only the shadows are drawn.
    const sx = Math.max(1, Math.round(0.017 * rows / aspect)), sy = Math.max(1, Math.round(0.03 * rows));
    for (let y = rows - 1, i = rows * cols - 1; y >= 0; y--) for (let x = cols - 1; x >= 0; x--, i--) if (depth[i] === 1) {
      const shade = y >= sy && x >= sx && depth[i - sy * cols - sx] !== 1; if (c.paper) put(i, shade ? 0.26 : 0, [150, 150, 160], 1, 1); else if (shade) lum[i] *= 0.5;
    }

    // Glass marbles, a ribbon of white turning inside each. The gold one carries its own light.
    for (let k = many - 1; k >= 0; k--) { const q = marbles[k], C = k ? S : G, R = m.r; each(q.x - R * 4, q.x + R * 4, q.y - R * 4, q.y + R * 4, (i, u, v) => {
      const x = (u - q.x) / R, y = (v - q.y) / R, d = Math.hypot(x, y); if (d > 1) { if (!k) light(i, 0.34 * Math.exp(-((d - 1) / 1.1)), G, 0.7); return; }
      const a = q.turn, rx = x * Math.cos(a) + y * Math.sin(a), ry = -x * Math.sin(a) + y * Math.cos(a), swirl = Math.exp(-(((ry - 0.42 * Math.sin(rx * 2.6)) / 0.2) ** 2)) * (1 - d * d), z = Math.sqrt(1 - d * d), lamp = c.clamp(-x * 0.45 - y * 0.62 + z * 0.62), spot = Math.exp(-(((x + 0.36) ** 2 + (y + 0.42) ** 2) / 0.045)), under = c.clamp(x * 0.4 + y * 0.6) * (1 - z) * 0.7;
      const w = c.clamp(swirl * 0.75 + spot); put(i, 0.4 + 0.56 * lamp + 0.3 * swirl + spot + under, [c.mix(C[0], 255, w), c.mix(C[1], 255, w), c.mix(C[2], 255, w)], 1, 0.05, 1);
    }); }
    if (c.paper) onPaper(c); else trim(c);
  };
}

export default function MarbleRun(props: MarbleRunProps) {
  const p = { ...defaults, ...props } as Live, steps = useMemo(() => stepsOf(p.steps), [p.steps]), n = steps.length;
  const root = useRef<HTMLDivElement>(null), [draw] = useState(createField);
  const field = (c: FieldContext) => draw(c, p, Math.max(1, n), (m, wide) => {
    const box = root.current?.querySelector<HTMLElement>("[data-steps]"); if (!box) return;
    Object.assign(box.style, m.tall ? { left: "6%", right: "6%", top: "59%", bottom: "3%" } : { left: `${((m.right + 0.055) / wide + 0.5) * 100}%`, right: "3%", top: "0", bottom: "0" });
    box.querySelectorAll<HTMLElement>("li").forEach((el, k) => { const run = m.runs[k]; Object.assign(el.style, m.tall || !run ? { position: "static", translate: "none" } : { position: "absolute", top: `${((run.y0 + run.y1) / 2 + 0.01) * 100}%`, translate: "0 -50%" }); });
  }, (step) => root.current?.querySelectorAll<HTMLElement>("li").forEach((el, k) => { el.dataset.lit = k === step ? "true" : "false"; }));
  const stage = pieceStage(p, meta.defaultPreset), cells = useCells(root);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const pale = p.transparent, big = "clamp(12.5px, min(2.15cqw, 4.4cqh), 25px)";
  return (
    <div ref={root} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} cols={p.cols === undefined || p.cols === "auto" ? cells : p.cols} style={style} field={field} posterT={meta.posterT} />
      <style>{`.marble-run li{opacity:.74;transition:opacity .2s}.marble-run li[data-lit=true]{opacity:1}.marble-run li>b{border:1.5px solid currentColor}.marble-run li[data-lit=true]>b{background:var(--lit);border-color:transparent;color:#17120E;text-shadow:none}`}</style>
      <div data-steps className="marble-run" style={{ position: "absolute", left: "59%", right: "3%", top: 0, bottom: 0, pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", lineHeight: 1.2, color: pale ? "#1C1B19" : "#F6F3EA", textShadow: pale ? "0 0 3px #fff" : "0 0 6px rgb(6 18 22 / .95), 0 0 2px rgb(6 18 22 / .95)", "--lit": p.marble } as CSSProperties}>
        {p.title && <p style={{ margin: 0, paddingTop: "clamp(6px, 5.4cqh, 40px)", fontSize: "clamp(15px, min(3cqw, 6.4cqh), 36px)", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.1 }}>{p.title}</p>}
        <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.75em", paddingTop: "0.8em" }}>
          {steps.map((q, k) => <li key={k} aria-current={p.step === k + 1 ? "step" : undefined} style={{ display: "flex", gap: "0.7em", alignItems: "flex-start", left: 0, right: 0, fontSize: big }}>
            <b aria-hidden style={{ flex: "none", display: "grid", placeItems: "center", width: "1.65em", height: "1.65em", borderRadius: "50%", fontSize: "0.8em", fontWeight: 600, boxSizing: "border-box" }}>{k + 1}</b>
            <span><span style={{ display: "block", fontWeight: 600, letterSpacing: "-0.01em" }}>{q.name}</span>{q.more && <span style={{ display: "block", marginTop: "0.15em", fontSize: "max(10px, 0.66em)" }}>{q.more}</span>}</span>
          </li>)}
        </ol>
      </div>
    </div>
  );
}
