"use client";
// AsciiUI · Pool race · https://asciiui.site/animations/pool-race
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "pool-race",
  name: "Pool race",
  job: "Brand and content",
  use: "Your benchmark as a swimming race, at its true speed",
  description: "A bar chart says you are three times faster. This lets people feel it. Give it up to six names and their times and each one gets a lane, a swimmer and exactly the speed its number earns: when the first touches the wall, the rest are as far down the pool as they really would be. The times come up as each one finishes, and a table carries the same numbers for screen readers. For benchmarks, plan comparisons, delivery times and before and after.",
  tags: ["benchmark", "comparison", "speed", "performance", "race", "chart", "data", "versus", "swimming", "pool"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4.72,
  loopSeconds: null,
  fps: 60,
  layers: ["Pool", "Swimmers and splash"],
} as const;

export type PoolRaceProps = PieceProps & {
  /** Who races, divided by "|", each a name and then its number: "Yours 1.2 | Tool B 2.1". Two to six. */
  data?: string;
  /** Written after each number: " s", " ms", " days". */
  unit?: string;
  /** What the numbers are: times, where less is faster, or speeds, where more is. */
  kind?: "times" | "speeds";
  title?: string;
  note?: string;
  /** How long the fastest takes to swim it, in seconds. Everyone else keeps true to that. */
  seconds?: number;
  /** Under each slower number, with {n} for how many times as long it took. Empty hides it. */
  behind?: string;
  action?: string;
  /** Start again by itself a few seconds after the last one is in. */
  repeat?: boolean;
  /** Called when the last swimmer is in. */
  onFinish?: () => void;
  water?: string;
  /** The first swimmer's cap and starting block. */
  cap?: string;
};

export const defaults = { data: "Yours 1.2 | Tool B 2.1 | Tool C 2.9 | Tool D 4.4", unit: " s", kind: "times" as "times" | "speeds", title: "Time to first result", note: "Every lane moves at its real speed", seconds: 4, behind: "{n}× as long", action: "Race again", repeat: false, water: "#12B4D0", cap: "#FFD02E" };

type Live = PoolRaceProps & typeof defaults;
/** A lane: its name, its number, and how long it takes to swim beside the fastest (1 is the fastest). */
type Lane = { name: string; value: number; slow: number };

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
/** The start waits this long, a slow race is called after this many times the winner's, and it rests this long before a repeat. */
const READY = 0.7, CALLED = 4.5, REST = 3.5;
const CAPS = ["", "#F5F7FA", "#FF5E57", "#8E7BFF", "#46D07F", "#FF9A3D"], SKIN = [[236, 184, 148], [150, 96, 66], [250, 208, 176], [198, 138, 98], [112, 70, 50], [222, 166, 126]];

const lanesOf = (data: string, kind: string): Lane[] => {
  const list = data.split(/\||\n/).map((s) => /^(.*?)[\s:]+([\d,]*\.?\d+)\s*$/.exec(s.trim())).filter((m): m is RegExpExecArray => !!m).map((m) => ({ name: m[1].trim(), value: Number(m[2].replace(/,/g, "")) })).filter((q) => q.value > 0).slice(0, 6);
  const best = kind === "speeds" ? Math.max(...list.map((q) => q.value)) : Math.min(...list.map((q) => q.value));
  return list.map((q) => ({ ...q, slow: kind === "speeds" ? best / q.value : q.value / best }));
};
/** Where the pool lies on a stage this wide, in stage heights: names on the deck at the left, times at the right. On a tall stage the names go in the lanes. */
function planOf(wide: number, n: number) {
  const tall = wide < 1.25, top = tall ? 0.2 : 0.235, lane = Math.min(tall ? 0.17 : 0.26, (0.955 - top) / Math.max(1, n));
  return { tall, top: top + (0.955 - top - lane * n) * 0.35, lane, left: -wide / 2 + (tall ? 0.035 : Math.min(0.42, wide * 0.18)), right: wide / 2 - (tall ? 0.115 : Math.min(0.3, wide * 0.142)) };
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

/** How far a point is from a line between two others, less the line's thickness there. */
const limb = (x: number, y: number, ax: number, ay: number, bx: number, by: number, ra: number, rb: number) => { const dx = bx - ax, dy = by - ay, k = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - k * dx, y - ay - k * dy) - ra - (rb - ra) * k; };

function createField() {
  let clock = 0, run = -1, was = "", ended = false, rest = false;
  return (c: FieldContext, o: Live, lanes: Lane[], turn: number, still: boolean, tell: (arrived: number, over: boolean, clock: number, plan: ReturnType<typeof planOf>, wide: number) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c, wide = aspect * (cols / rows), n = lanes.length, plan = planOf(wide, n), { top, lane, left, right } = plan, floor = top + lane * n, one = 1 / rows;
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    /** Light falling on what is already there: brighter, and tinted by the lamp's colour. */
    const light = (i: number, l: number, C: readonly number[], tint = 0.6) => { if (l <= 0.004) return; const k = Math.min(1, l * tint * 1.6); lum[i] = Math.min(1, lum[i] + l); r[i] += (C[0] - r[i]) * k; g[i] += (C[1] - g[i]) * k; b[i] += (C[2] - b[i]) * k; };
    // The race's own clock, in seconds since the start. The last one in ends it, or the call if it is far behind.
    const last = Math.min(CALLED, Math.max(1, ...lanes.map((q) => q.slow))) * o.seconds, whole = READY + last + REST;
    if (turn !== run) { run = turn; clock = 0; ended = false; }
    // For somebody who asked for less motion: the moment the first one touches, with everybody's time already up.
    if (still) clock = o.repeat ? t % whole : t; else if (c.still) { if (!clock || rest) { clock = READY + o.seconds; rest = true; } } else { if (rest) clock = 0; rest = false; clock += c.dt; if (o.repeat && clock > whole) { clock = 0; ended = false; } }
    const race = Math.max(0, clock - READY), gone = lanes.map((q) => Math.min(1, race / (o.seconds * q.slow))), over = race >= last; let arrived = 0; gone.forEach((k, q) => { if (k >= 1) arrived |= 1 << q; });
    const key = `${rest || arrived}|${over}|${Math.floor(clock * 20)}|${wide.toFixed(3)}|${n}`; if (key !== was) { was = key; tell(rest ? -1 : arrived, over, Math.min(race, last), plan, wide); } if ((over || rest) && !ended) { ended = true; if (!still) o.onFinish?.(); }

    const S = rgb(o.water), DEEP = [S[0] * 0.5, S[1] * 0.72, S[2] * 0.86], FOAM = [240, 252, 255], colour = lanes.map((_, q) => rgb(q ? CAPS[q] : o.cap)), body = Math.min(1.7, lane / 0.118, (right - left) / 0.52), LONG = 0.105 * body, from = left + LONG, to = right - LONG * 1.02;
    for (let y = 0, i = 0; y < rows; y++) {
      const v = (y + 0.5) / rows, q = Math.floor((v - top) / lane), dv = v - top - (q + 0.5) * lane;
      for (let x = 0; x < cols; x++, i++) {
        const u = ((x + 0.5) / cols - 0.5) * wide;
        if (v < top || v >= floor || u < left || u >= right) {
          // The deck: stone tiles, wet and lit by the pool beside them.
          const out = Math.max(0, top - v, v - floor, left - u, u - right), joint = ((u + 9) % 0.074) < one || ((v + 9 - top) % 0.074) < one, wet = Math.exp(-out / 0.05), near = c.clamp(1.2 - out / (u > right ? 0.022 : v < top ? 0.055 : 0.08) - 0.2 * c.hash(x, y)), shine = 0.13 + 0.05 * c.hash(Math.floor((u + 9) / 0.074), Math.floor((v + 9 - top) / 0.074)) + 0.2 * wet;
          if (out < 0.0165) put(i, 0.5 + 0.22 * (v < top ? 1 : 0.4) - (joint ? 0.12 : 0), [196, 222, 230], 1, 0.6); else put(i, near * (joint ? shine * 0.45 : shine), [c.mix(92, S[0], wet * 0.7), c.mix(108, S[1], wet * 0.7), c.mix(130, S[2], wet * 0.7)], 1, 1);
          continue;
        }
        // Water: light gathered into a moving net, over tiles and a dark line that bend beneath it.
        const wx = 0.0055 * Math.sin(v * 31 + t * 1.5) + 0.004 * Math.sin(u * 19 - t * 1.1), wy = 0.0055 * Math.sin(u * 27 - t * 1.3), a = Math.sin(u * 21 + 1.8 * Math.sin(v * 16 + t * 0.9) + t * 0.6), e = Math.sin(v * 25 + 1.9 * Math.sin(u * 14 - t * 0.7) - t * 0.5), net = (1 - Math.abs(a + e) / 2) ** 5;
        const tile = ((u + wx + 9) % 0.05) < one * 1.1 || ((v + wy + 9) % 0.05) < one * 1.1, line = Math.abs(dv + wy) < 0.0085 && u > left + 0.075 && u < right - 0.075 || Math.abs(dv + wy) < 0.034 && (Math.abs(u + wx - left - 0.075) < 0.0085 || Math.abs(u + wx - right + 0.075) < 0.0085);
        put(i, 0.5 + 0.44 * net - (tile ? 0.09 : 0) + 0.03 * Math.sin(u * 5 + v * 3 + t * 0.5), line ? DEEP : [c.mix(S[0], 215, net * 0.72), c.mix(S[1], 255, net * 0.72), c.mix(S[2], 255, net * 0.72)], (line ? 0.8 : 1) * (c.paper ? 0.9 : 1), 0.8);
        if (line) lum[i] = 0.42 + 0.25 * net;
      }
    }
    const each = (u0: number, u1: number, v0: number, v1: number, draw: (i: number, u: number, v: number) => void) => {
      const x0 = Math.max(0, Math.floor((u0 / wide + 0.5) * cols)), x1 = Math.min(cols - 1, Math.ceil((u1 / wide + 0.5) * cols)), y0 = Math.max(0, Math.floor(v0 * rows)), y1 = Math.min(rows - 1, Math.ceil(v1 * rows));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) draw(y * cols + x, ((x + 0.5) / cols - 0.5) * wide, (y + 0.5) / rows);
    };

    lanes.forEach((_, q) => {
      const mid = top + (q + 0.5) * lane, C = colour[q], K = SKIN[q], in1 = gone[q] >= 1, since = race - o.seconds * lanes[q].slow, dive = c.smoothstep(0.02, 0.09, gone[q]), swim = !in1 && race > 0;
      const us = c.mix(from, to, gone[q]), bob = 0.0018 * Math.sin(t * 3 + q * 2), vs = mid + bob, beat = race * (5.4 + 1.1 * c.hash(q, 3)) + q * 1.3;
      // The starting block, and the touch pad that lights when the swimmer gets there.
      const bh = Math.min(0.036, lane * 0.3), block = c.paper && Math.min(...C) > 200 ? [150, 166, 184] : C; each(left - 0.062, left - 0.016, mid - bh, mid + bh, (i, u, v) => { if (u > left - 0.062 && u < left - 0.018 && Math.abs(v - mid) < bh) put(i, u < left - 0.056 ? 0.95 : 0.76 - 0.1 * Math.abs(v - mid) / bh, block, 1, 0.3); });
      if (in1) each(right - 0.002, right + 0.0165, mid - lane * 0.4, mid + lane * 0.4, (i, u, v) => { if (u >= right && u < right + 0.0165 && Math.abs(v - mid) < lane * 0.4) put(i, 0.7 + 0.3 * Math.exp(-since * 1.6), C, 1, 0.2, 1); });

      // Foam behind, a wake spreading from the shoulders, rings from the wall once they have touched it.
      const wake = swim ? 1 : in1 ? Math.exp(-since * 1.1) : 0, seen = 0.42 * Math.min(1, gone[q] * 5);
      each(us - 0.45, us + LONG * 1.4, mid - lane * 0.46, mid + lane * 0.46, (i, u, v) => {
        const back = (us - u) / body, side = Math.abs(v - vs) / body; if (Math.abs(v - mid) > lane * 0.46 || u < left || u >= right) return;
        if (wake > 0.03 && back > 0.02 && back < seen) {
          const arm = Math.exp(-(((side - 0.02 - back * 0.115) / (0.0045 + back * 0.012)) ** 2)) * (1 - back / 0.44) * 0.7, far = back - 0.09, churn = far > 0 ? c.clamp(1.15 * Math.exp(-far * 6.5) * (1 - side / (0.013 + far * 0.1)) + 0.75 * c.noise2(u * 38, v * 46 + t * 1.6) * Math.exp(-far * 5) * Math.exp(-((side / (0.016 + far * 0.12)) ** 2))) : 0, f = c.clamp(arm + churn) * wake * dive;
          if (f > 0.04) { lum[i] = c.mix(lum[i], 1, f); r[i] = c.mix(r[i], FOAM[0], f); g[i] = c.mix(g[i], FOAM[1], f); b[i] = c.mix(b[i], FOAM[2], f); }
        }
        if (in1 && since < 2.6) { const d = Math.hypot(right - u, v - mid), ring = Math.exp(-(((d - since * 0.19) / 0.011) ** 2)) + 0.6 * Math.exp(-(((d - since * 0.19 + 0.045) / 0.01) ** 2)); light(i, ring * 0.4 * (1 - since / 2.6), FOAM, 0.9); }
      });

      // The swimmer, from above: front crawl, one arm over the water while the other pulls beneath it.
      const glide = swim ? 1 - dive : 0, under = 1 - 0.42 * glide, roll = swim ? Math.sin(beat) : 0, arms = [1, -1].map((side) => {
        const k = beat + (side > 0 ? 0 : Math.PI), over = Math.sin(k), reach = Math.cos(k);
        if (!swim) return in1 ? { side, x: 0.098, y: 0.013, over: 1 } : { side, x: 0.06, y: 0.03, over: 1 };
        return { side, x: c.mix(0.03 - 0.068 * reach * (over > 0 ? 1 : -1) * (over > 0 ? 1 : -1), 0.098, glide), y: c.mix(0.02 + (over > 0 ? 0.026 * over : -0.004 * over), 0.006, glide), over: glide > 0.5 ? 0.5 : over };
      });
      each(us - 0.115 * body, us + 0.12 * body, mid - lane * 0.48, mid + lane * 0.48, (i, u, v) => {
        const x = (u - us) / body, y = (v - vs) / body, sh = Math.min(1, 1 / (body * rows * 0.006)); if (Math.abs(v - mid) > lane * 0.48 || u < left || u >= right) return;
        // Its shadow on the floor, a little below and behind.
        if (limb(x + 0.012, y - 0.026, -0.05, 0, 0.03, 0, 0.009, 0.015) < 0) { lum[i] *= 0.72; r[i] *= 0.75; g[i] *= 0.8; b[i] *= 0.85; }
        let near = 1e9, C1: readonly number[] = K, shade = 1; const add = (d: number, col: readonly number[], m: number) => { if (d < 0 && d < near) { near = d; C1 = col; shade = m; } };
        for (const a of arms) if (a.over <= 0) add(limb(x, y, 0.026, a.side * 0.015, a.x, a.side * a.y, 0.0065, 0.0052), [c.mix(K[0], S[0], 0.55), c.mix(K[1], S[1], 0.55), c.mix(K[2], S[2], 0.55)], 0.8);
        const kick = swim ? 0.006 * Math.sin(beat * 3) : 0; add(limb(x, y, -0.045, 0.0072, -0.1, 0.0072 + kick, 0.0068, 0.0038), K, 0.9); add(limb(x, y, -0.045, -0.0072, -0.1, -0.0072 - kick, 0.0068, 0.0038), K, 0.82);
        const trunk = limb(x, y, -0.046, 0, 0.02, roll * 0.002, 0.0108, 0.0186); if (trunk < 0) { near = -1; C1 = x < 0.006 ? C : K; shade = (x < 0.006 ? 0.62 : 0.92) + 0.3 * c.clamp(-trunk / 0.014) - (y > 0 ? 0.12 : 0); }
        const head = Math.hypot(x - 0.045, y - roll * 0.0035) - 0.0138; if (head < 0) { near = -2; C1 = C; shade = 0.8 + 0.35 * c.clamp(1 - Math.hypot(x - 0.049, y - roll * 0.0035 + 0.005) / 0.012); }
        for (const a of arms) if (a.over > 0) { const d = limb(x, y, 0.026, a.side * 0.0155, a.x, a.side * a.y, 0.0068, 0.0055); if (d < 0) { near = -3; C1 = K; shade = 1.06; } }
        if (near < 0) put(i, c.clamp(0.92 * shade * under * sh + (1 - sh) * 0.9), [c.mix(S[0], C1[0], under), c.mix(S[1], C1[1], under), c.mix(S[2], C1[2], under)], c.clamp(shade * under, 0, 1), 0.1, 1);
        // Splash: where a hand goes in, and at the feet.
        if (swim && glide < 0.4) for (const a of arms) { const hit = ((((beat + (a.side > 0 ? 0 : Math.PI)) - Math.PI) % TAU) + TAU) % TAU; if (hit < 1.5) { const d = Math.hypot(x - 0.1 + hit * 0.05, y - a.side * 0.02), f = Math.exp(-(((d - hit * 0.014) / 0.012) ** 2)) * (1 - hit / 1.5); if (f > 0.3 + 0.5 * c.hash(i, Math.floor(t * 20))) put(i, 1, FOAM, 1, 0.05, 1); } }
        if (swim) { const d = Math.hypot((x + 0.104) / 1.5, y), f = Math.exp(-((d / 0.017) ** 2)) * dive; if (f > 0.25 + 0.6 * c.hash(i, Math.floor(t * 24))) put(i, 1, FOAM, 1, 0.05, 1); }
      });
    });

    // The ropes between the lanes: floats on a cable, riding the waves.
    for (let q = 1; q < n; q++) { const mid = top + q * lane; each(left, right, mid - 0.03, mid + 0.03, (i, u, v) => {
      const k = (u - left) / 0.034, bead = k % 1, at = v - mid - 0.0022 * Math.sin(Math.floor(k) * 0.37 - t * 2.2 + q * 2), end = Math.min(u - left, right - u) < 0.2, thick = Math.max(0.0092, one * 1.25); if (u < left || u >= right) return;
      if (Math.abs(at) < (bead < 0.2 ? one * 0.6 : thick)) put(i, bead < 0.2 ? 0.55 : 1 - 0.5 * c.clamp((at + thick) / (thick * 2)), end ? [255, 88, 80] : Math.floor(k) % 6 < 3 ? [250, 252, 255] : [72, 122, 240], 1, 0.3); else if (at > 0 && at < thick * 2.4) lum[i] *= 0.7;
    }); }
    if (c.paper) onPaper(c); else trim(c);
  };
}

export default function PoolRace(props: PoolRaceProps) {
  const p = { ...defaults, ...props } as Live, lanes = useMemo(() => lanesOf(p.data, p.kind), [p.data, p.kind]), n = lanes.length;
  const root = useRef<HTMLDivElement>(null), [draw] = useState(createField), [turn, setTurn] = useState(0), [over, setOver] = useState(false);
  const say = (v: number) => `${v.toLocaleString("en-US")}${p.unit}`, best = n ? Math.min(...lanes.map((q) => q.value)) : 0, places = (String(best).split(".")[1] ?? "").length;
  const field = (c: FieldContext) => draw(c, p, lanes, turn, !!p.paused && p.seek !== undefined, (arrived, ended, race, plan, wide) => {
    const at = (u: number) => `${(u / wide + 0.5) * 100}%`; setOver(ended);
    root.current?.querySelectorAll<HTMLElement>("[data-lane]").forEach((el, q) => {
      el.style.visibility = "visible";
      const [name, time] = el.children as unknown as HTMLElement[], mid = plan.top + (q + 0.5) * plan.lane;
      Object.assign(name.style, plan.tall ? { left: at(plan.left + 0.012), right: "auto", top: `${(mid - plan.lane * 0.36) * 100}%`, maxWidth: "60%" } : { left: "auto", right: `${(0.5 - (plan.left - 0.076) / wide) * 100}%`, top: `${mid * 100}%`, maxWidth: `${((plan.left + wide / 2 - 0.1) / wide) * 100}%` });
      Object.assign(time.style, { left: at(plan.right + 0.026), top: `${mid * 100}%`, opacity: (arrived >> q) & 1 || ended ? "1" : "0" });
    });
    const clock = root.current?.querySelector<HTMLElement>("[data-race]"); if (clock) clock.textContent = p.kind === "times" ? `${((race / p.seconds) * best).toFixed(places)}${p.unit}` : "";
  });
  const stage = pieceStage(p, meta.defaultPreset), cells = useCells(root);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const white = p.transparent ? "#1C1B19" : "#F4F8FA", small = "clamp(9.5px, 1.55cqw, 18px)";
  return (
    <div ref={root} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} cols={p.cols === undefined || p.cols === "auto" ? cells : p.cols} style={style} field={field} posterT={meta.posterT} />
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", lineHeight: 1.15, color: white, textShadow: p.transparent ? "0 0 3px #fff, 0 0 2px #fff" : "0 0 5px #000, 0 0 2px #000" }}>
        <div style={{ position: "absolute", left: "4%", right: "4%", top: "5%", display: "flex", justifyContent: "space-between", gap: "1em" }}>
          <div>
            <p style={{ margin: 0, fontSize: "clamp(14px, min(2.9cqw, 6.2cqh), 34px)", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.08, textWrap: "balance" }}>{p.title}</p>
            {p.note && <p style={{ margin: "0.35em 0 0", fontSize: "clamp(10px, min(1.45cqw, 3.4cqh), 16px)", opacity: 0.86 }}>{p.note}</p>}
          </div>
          {over && p.action && !p.repeat ? <button type="button" onClick={() => { setTurn(turn + 1); setOver(false); }} style={{ pointerEvents: "auto", flex: "none", alignSelf: "flex-start", padding: "0.45em 1em", minHeight: 28, border: 0, borderRadius: 8, background: p.cap, color: "#17120E", font: "inherit", fontSize: "clamp(11px, 1.45cqw, 16px)", fontWeight: 600, textShadow: "none", cursor: "pointer" }}>{p.action}</button>
            : <span data-race aria-hidden style={{ flex: "none", fontSize: "clamp(14px, min(2.9cqw, 6.2cqh), 34px)", fontWeight: 600, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }} />}
        </div>
        <div aria-hidden style={{ fontSize: small, fontVariantNumeric: "tabular-nums" }}>
          {lanes.map((q, k) => <div key={k} data-lane style={{ visibility: "hidden" }}>
            <span style={{ position: "absolute", translate: "0 -50%", fontWeight: 600, textAlign: "right", overflowWrap: "anywhere" }}>{q.name}</span>
            <span style={{ position: "absolute", translate: "0 -50%", opacity: 0, transition: "opacity .25s", whiteSpace: "nowrap" }}><b style={{ fontSize: "1.18em", fontWeight: 600 }}>{say(q.value)}</b>{p.behind && q.slow > 1.049 && <span style={{ display: "block", fontSize: "0.82em", opacity: 0.88 }}>{p.behind.replace("{n}", q.slow.toFixed(1).replace(/\.0$/, ""))}</span>}</span>
          </div>)}
        </div>
        {n > 0 && <div style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}><table><caption>{p.title}</caption><tbody>{lanes.map((q, k) => <tr key={k}><th scope="row">{q.name}</th><td>{say(q.value)}</td></tr>)}</tbody></table></div>}
      </div>
    </div>
  );
}
