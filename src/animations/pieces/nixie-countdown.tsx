"use client";
// AsciiUI · Nixie countdown · https://asciiui.site/animations/nixie-countdown
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type RefObject } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "nixie-countdown",
  name: "Nixie countdown",
  job: "Brand and content",
  use: "The time left until your launch, in glowing glass tubes",
  description: "Old numeral tubes on a walnut base, counting down to a real moment: a launch, an event, the end of a sale, or a time that comes round every day, such as the last order for today's post. Each digit is a bent wire glowing in gas, with the dark ones stacked behind it. Give it a plain number instead and the tubes roll to it, for a live total. Days and seconds appear only when they are useful.",
  tags: ["countdown", "timer", "launch", "event", "sale", "coming soon", "deadline", "counter", "number", "nixie", "retro"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4.3,
  loopSeconds: null,
  fps: 60,
  layers: ["Tubes and wood", "Lit wires"],
} as const;

export type NixieCountdownProps = PieceProps & {
  /** The moment it counts to: "2027-03-01T09:00" in the visitor's own time, or with a zone at the end ("+01:00", "Z"). "18:00" is every day at that hour, and "new year" is the next one. */
  to?: string;
  /** A number to show instead of a countdown, as you want it read: "48,210". The tubes roll when it changes. */
  value?: string;
  title?: string;
  /** The title once the moment has come. */
  done?: string;
  /** Under the tubes: days, hours, minutes and seconds, divided by "|". */
  names?: string;
  /** Show the seconds. A narrow stage leaves them out by itself. */
  seconds?: boolean;
  /** Called once when it reaches zero, or straight away if the moment has already passed. */
  onDone?: () => void;
  /** The glow, the glass and the base. */
  gas?: string;
  glass?: string;
  wood?: string;
};

export const defaults = { to: "new year", value: "", title: "Until the new year", done: "Here it is", names: "Days | Hours | Minutes | Seconds", seconds: true, gas: "#FF7A24", glass: "#8DB2EA", wood: "#7A4526" };

type Live = NixieCountdownProps & typeof defaults;

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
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
/** In tube widths: the height of a tube and of its base, a lit digit's half width, and where it starts and ends above the base. */
const TALL = 2.72, BASE = 0.56, HALF = 0.22, TOP = 2.18, FOOT = 0.62, GLASS = 0.42;

/* ── The moment it counts to ─────────────────────────────────────────────── */

/** The next time this moment comes, in milliseconds; NaN if it can't be read. */
function momentOf(to: string, now: number) {
  const w = to.trim(), daily = /^(\d{1,2}):(\d{2})$/.exec(w), d = new Date(now);
  if (/^new year$/i.test(w)) return new Date(d.getFullYear() + 1, 0, 1).getTime();
  if (daily) { d.setHours(+daily[1], +daily[2], 0, 0); if (d.getTime() <= now) d.setDate(d.getDate() + 1); return d.getTime(); }
  return Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(w) ? `${w}T00:00` : w);
}
const two = (n: number) => String(Math.floor(n)).padStart(2, "0");
/** Seconds left as the parts to show: days only if there are any, seconds only if there is room or little else. */
const partsOf = (left: number, days: boolean, seconds: boolean) => [...(days ? [[two(left / 86400), 0] as const] : []), [two((left / 3600) % 24), 1] as const, [two((left / 60) % 60), 2] as const, ...(seconds || !days ? [[two(left % 60), 3] as const] : [])];

/* ── The wires ───────────────────────────────────────────────────────────── */

const W = 48, H = 128;
const arc = (x: number, y: number, rx: number, ry: number, from: number, to: number) => Array.from({ length: 25 }, (_, k) => { const a = ((from + ((to - from) * k) / 24) * Math.PI) / 180; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
const curve = (p: number[][]) => Array.from({ length: 17 }, (_, k) => { const q = k / 16, m = 1 - q; return [0, 1].map((j) => m ** 3 * p[0][j] + 3 * m * m * q * p[1][j] + 3 * m * q * q * p[2][j] + q ** 3 * p[3][j]); });
/** Ten numerals as bent wire. Across: -1 to 1. Down: 0 to 1. */
const WIRES: number[][][][] = [
  [arc(0, 0.5, 1, 0.5, 0, 360)],
  [[[-0.5, 0.17], [0.08, 0], [0.08, 1]]],
  [[...arc(0, 0.28, 0.98, 0.28, 188, 372), ...curve([[0.96, 0.34], [0.8, 0.6], [-0.75, 0.74], [-1, 1]]), [1, 1]]],
  [[[-0.9, 0], [0.9, 0], [-0.12, 0.39], ...arc(0, 0.69, 1, 0.31, -88, 158)]],
  [[[0.42, 1], [0.42, 0], [-1, 0.69], [1, 0.69]]],
  [[[0.84, 0], [-0.72, 0], [-0.86, 0.45], ...arc(0, 0.68, 1, 0.32, -142, 152)]],
  [arc(0, 0.69, 1, 0.31, 0, 360), curve([[-1, 0.7], [-1.02, 0.36], [-0.28, 0.1], [0.62, 0]])],
  [[[-1, 0], [1, 0], ...curve([[1, 0], [0.4, 0.3], [-0.28, 0.6], [-0.36, 1]])]],
  [arc(0, 0.245, 0.82, 0.245, 0, 360), arc(0, 0.745, 1, 0.255, 0, 360)],
  [arc(0, 0.31, 1, 0.31, 0, 360), curve([[1, 0.3], [1.02, 0.64], [0.28, 0.9], [-0.62, 1]])],
];
/** How far every point of a tube is from each numeral's wire, in tube widths. Worked out once. */
function distances() {
  return WIRES.map((strokes) => {
    const out = new Float32Array(W * H).fill(9), high = TOP - FOOT;
    const at = strokes.map((s) => s.map(([x, y]) => [x * HALF, -TOP + y * high]));
    for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i++) {
      const x = (k + 0.5) / W - 0.5, y = -TALL + ((j + 0.5) / H) * TALL;
      for (const s of at) for (let q = 1; q < s.length; q++) {
        const [ax, ay] = s[q - 1], dx = s[q][0] - ax, dy = s[q][1] - ay, m = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
        out[i] = Math.min(out[i], Math.hypot(x - ax - m * dx, y - ay - m * dy));
      }
    }
    return out;
  });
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

type Tube = { u: number; base: number; char: string };

function createField() {
  const was: string[] = [], since: number[] = [];
  let wires: Float32Array[] | null = null, drawn = "";
  return (c: FieldContext, o: Live, text: string, still: boolean, place: (tubes: Tube[], pitch: number) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c, wide = aspect * (cols / rows);
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    /** Light falling on what is already there: brighter, and tinted by the lamp's colour. */
    const light = (i: number, l: number, C: readonly number[], tint = 0.6) => { if (l <= 0.004) return; const k = Math.min(1, l * tint * 1.6); lum[i] = Math.min(1, lum[i] + l); r[i] += (C[0] - r[i]) * k; g[i] += (C[1] - g[i]) * k; b[i] += (C[2] - b[i]) * k; };
    wires ??= distances();
    // As many rows of tubes as let them be largest; a break may only come between two groups.
    const groups = text.split(" "), size = (s: string) => [...s].reduce((n, q) => n + (/\d/.test(q) ? 1 : 0.34), 0), title = 0.13;
    let pitch = 0, lines: string[][] = [];
    for (let n = 1; n <= groups.length; n++) {
      const per = Math.ceil(groups.length / n), set = Array.from({ length: Math.ceil(groups.length / per) }, (_, q) => groups.slice(q * per, (q + 1) * per));
      const across = Math.max(...set.map((l) => l.reduce((s, q) => s + size(q), 0) + (l.length - 1) * 0.42)), fit = Math.min((wide * 0.93) / (across + 0.5), (0.98 - title) / (set.length * (TALL + BASE + 0.35)));
      if (fit > pitch) { pitch = fit; lines = set; }
    }
    const P = Math.min(0.19, pitch), tubes: Tube[] = [], rowsHigh = lines.length * (TALL + BASE + 0.3) * P, bases: { u: number; half: number; v: number }[] = [];
    lines.forEach((line, q) => {
      const across = line.reduce((s, w) => s + size(w), 0) + (line.length - 1) * 0.42, v = title + (1 - title - rowsHigh) * 0.42 + (q + 1) * (TALL + BASE + 0.3) * P - (BASE + 0.3) * P; let u = (-across * P) / 2;
      bases.push({ u: 0, half: (across / 2 + 0.2) * P, v });
      for (const w of line) { for (const char of w) { const w1 = /\d/.test(char) ? 1 : 0.34; tubes.push({ u: u + (w1 * P) / 2, base: v, char }); u += w1 * P; } u += 0.42 * P; }
    });
    const key = `${lines.map((l) => l.map((w) => w.length).join()).join("/")}|${P.toFixed(4)}`; if (key !== drawn) { drawn = key; place(tubes, P); }

    const G = rgb(o.gas), S = rgb(o.glass), N = rgb(o.wood), HOT = [255, 232, 190], one = 1 / (rows * P), dim = c.paper ? 0.55 : 1, tilt = pointer.inside ? (pointer.x / cols - 0.5) * 0.05 : 0.012 * Math.sin(t * 0.4);
    // The wall: only the tubes' own light on it.
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows; let warm = 0;
      for (const q of bases) { const dx = Math.max(0, Math.abs(u) - q.half * 0.8) / (P * 1.5), dy = (v - q.v + P * 1.4) / (P * 1.9); warm += Math.exp(-dx * dx - dy * dy); }
      warm *= c.smoothstep(0.1, 0.27, v); put(i, 0.26 * warm + (warm > 0.12 ? 0.06 * (c.hash(x, y) - 0.5) : 0), G, 0.8, 1);
    }
    /** Runs over the cells of a box, giving each its place in the stage. */
    const each = (u0: number, u1: number, v0: number, v1: number, draw: (i: number, u: number, v: number) => void) => {
      const x0 = Math.max(0, Math.floor((u0 / wide + 0.5) * cols)), x1 = Math.min(cols - 1, Math.ceil((u1 / wide + 0.5) * cols)), y0 = Math.max(0, Math.floor(v0 * rows)), y1 = Math.min(rows - 1, Math.ceil(v1 * rows));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) draw(y * cols + x, ((x + 0.5) / cols - 0.5) * wide, (y + 0.5) / rows);
    };

    // The base: walnut, a rounded front with a brass line, lit from above by the tubes standing on it.
    for (const q of bases) each(-q.half - P * 0.2, q.half + P * 0.2, q.v - P * 0.1, q.v + BASE * P, (i, u, v) => {
      const y = (v - q.v) / P, e = (q.half - Math.abs(u)) / P, corner = Math.hypot(Math.max(0, 0.16 - e), Math.max(0, y - BASE + 0.16)); if (e < 0 || y < 0 || corner > 0.16) return;
      const ring = c.noise2(u * 1.7, y * 1.1 + 4) * 3 + y * 5 + 0.5 * c.noise2(u * 9, y * 16), grain = Math.abs(((ring % 1) + 1) % 1 - 0.5) * 2, lip = y < 0.09, lit = Math.exp(-y * 2.6), brass = Math.abs(y - 0.15) < Math.max(0.016, one * 0.5) && e > 0.1;
      if (brass) put(i, 0.6, [232, 186, 104], 1, 0.4); else put(i, lip ? 0.74 : (0.16 + 0.3 * grain ** 1.5 + 0.3 * lit) * dim, lip ? [c.mix(N[0], G[0], 0.4), c.mix(N[1], G[1], 0.35), N[2]] : N, lip ? 1.15 : 0.95 + 0.35 * grain, 0.45);
    });

    tubes.forEach((tube, k) => {
      const digit = "0123456789".indexOf(tube.char); if (was[k] !== tube.char) { since[k] = was[k] === undefined ? -9 : t; }
      if (digit < 0) { // A comma or a point: one small lamp.
        each(tube.u - P * 0.3, tube.u + P * 0.3, tube.base - P * 1.35, tube.base, (i, u, v) => {
          const x = (u - tube.u) / P, y = (v - tube.base) / P + FOOT, tail = tube.char === "," && y > 0 && y < 0.24 ? Math.abs(x + y * 0.45 - 0.02) + 0.03 : 9, d = Math.min(Math.hypot(x, y), tail, tube.char === ":" ? Math.hypot(x, y + 0.6) : 9);
          if (d < 0.075) put(i, 1, HOT, 1, 0.05, 1); else light(i, Math.exp(-((d / 0.13) ** 2)) * 0.6, G);
        });
        was[k] = tube.char; return;
      }
      // Switched on, the tubes run through every numeral, as real ones do to keep the wires clean; then each settles on its own.
      const spin = !still && c.dt > 0 && t < 0.55 + k * 0.1, show = spin ? Math.floor(c.hash(k, Math.floor(t * 18)) * 10) : digit, age = spin ? 1 : t - since[k], fade = c.dt > 0 && age < 0.22 && age >= 0 ? age / 0.22 : 1;
      const old = fade < 1 ? "0123456789".indexOf(was[k + 100] ?? "") : -1, flick = 0.94 + 0.06 * Math.sin(t * 31 + k * 9) * Math.sin(t * 7.3 + k * 5), lit = wires![show], left = old >= 0 ? wires![old] : null;
      if (was[k] !== tube.char) { was[k + 100] = was[k] ?? ""; was[k] = tube.char; }
      each(tube.u - P * 0.5, tube.u + P * 0.5, tube.base - TALL * P - P * 0.12, tube.base, (i, u, v) => {
        const x = (u - tube.u) / P, y = (v - tube.base) / P, up = -y, dome = up > 2.2 ? Math.sqrt(Math.max(0, 1 - ((up - 2.2) / 0.42) ** 2)) : 1, half = GLASS * dome ** 0.8, ax = Math.abs(x);
        const tip = up > 2.56 && up < TALL && ax < Math.max(one * 0.55, 0.07 * (1 - (up - 2.56) / 0.2));
        if (tip) { put(i, 0.5, [c.mix(S[0], G[0], 0.45), c.mix(S[1], G[1], 0.45), S[2]], 1, 0.35); return; }
        if (ax > half || up > 2.62) return;
        // The collar and the brass ring the glass stands in.
        if (up < 0.3) { const ring = up > 0.22; put(i, (ring ? 0.7 : 0.2) * (1 - 0.6 * (ax / GLASS) ** 2) + (ring ? 0.1 : 0), ring ? [226, 176, 96] : [120, 104, 110], 1, 0.35); return; }
        const e = ax / Math.max(0.01, half), at = (px: number) => { const tx = Math.floor((px + 0.5) * W), ty = Math.floor(((y + TALL) / TALL) * H); return tx < 0 || tx >= W || ty < 0 || ty >= H ? -1 : ty * W + tx; };
        // The dark numerals behind and in front of the lit one, each on its own plane, so they part as you move.
        let wire = 0; for (const [q, z] of [[8, -1.6], [4, 1.3], [2, 0.6]] as const) { const j = at(x + tilt * z); if (j >= 0 && q !== show) wire = Math.max(wire, 1 - c.smoothstep(0.012, 0.012 + one, wires![q][j])); }
        const j = at(x), d = j < 0 ? 9 : lit[j], d0 = left && j >= 0 ? left[j] : 9, core = (1 - c.smoothstep(0.022, 0.022 + one * 1.15, d)) * fade + (1 - c.smoothstep(0.022, 0.022 + one * 1.15, d0)) * (1 - fade), halo = (Math.exp(-d / 0.085) * fade + Math.exp(-d0 / 0.085) * (1 - fade)) * flick, haze = Math.exp(-d / 0.3) * 0.34 * flick;
        const mesh = (Math.floor(u * rows) + Math.floor(v * rows)) % 2 ? 0.045 : 0, silver = up > 2.3 ? (up - 2.3) * 1.5 * (0.5 + 0.5 * Math.cos(x * 9 + 1)) : 0, rim = e ** 7 * 0.5, shine = (at0: number, w: number) => 1 - c.smoothstep(w, w + one, Math.abs(x - at0)), glint = shine(-GLASS * 0.8, 0.004) * c.smoothstep(0.4, 0.8, up) * (1 - c.smoothstep(1.9, 2.35, up)) * 0.55 + shine(GLASS * 0.8, 0) * c.smoothstep(1, 1.35, up) * (1 - c.smoothstep(1.7, 2.1, up)) * 0.24;
        const l = (0.05 + mesh + wire * 0.2 + haze + halo * 0.5) * dim + silver + rim + glint, cool = (rim * 0.7 + silver * 1.4 + glint * 1.7 + wire * 0.1) / Math.max(0.05, l);
        put(i, l, [c.mix(G[0], S[0] * 1.25, c.clamp(cool)), c.mix(G[1], S[1] * 1.25, c.clamp(cool)), c.mix(G[2], S[2] * 1.25, c.clamp(cool))], 1, 0.3);
        if (core > 0.04) { lum[i] = c.clamp(lum[i] + core); r[i] = c.mix(r[i], HOT[0], core); g[i] = c.mix(g[i], c.mix(G[1], HOT[1], 0.72), core); b[i] = c.mix(b[i], c.mix(G[2], HOT[2], 0.66), core); depth[i] = 0.05; layer[i] = core > 0.5 ? 1 : 0; }
      });
    });

    // The table: black and polished, so it holds the last row upside down. On a light page there is only a shadow.
    const edge = Math.min(rows - 1, Math.round((bases[bases.length - 1].v + BASE * P) * rows));
    for (let y = edge; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x, far = (y - edge) / rows, off = Math.max(0, Math.abs((x + 0.5) / cols - 0.5) * wide - bases[bases.length - 1].half);
      if (c.paper) { put(i, off > 0 ? 0 : 0.34 * Math.exp(-far * 45), [150, 146, 150], 1, 1); continue; }
      if (far > BASE * P * 0.9) { lum[i] *= 0.3; continue; }
      const j = Math.max(0, 2 * edge - 1 - y - Math.round(far * 5 * Math.sin(y * 1.7))) * cols + x, m = 0.5 * Math.exp(-far * 13);
      lum[i] = lum[j] * m + 0.05 * Math.exp(-far * 9 - off * 5); r[i] = r[j]; g[i] = g[j]; b[i] = b[j]; depth[i] = 1;
    }
    if (c.paper) onPaper(c); else trim(c);
  };
}

/** Seconds left until that moment. A still picture counts from a fixed one, so it always looks the same. */
function secondsTo(to: string, still: boolean, t: number) { const now = Date.now(); return Math.max(0, still ? 1064736 - t : (momentOf(to, now) - now) / 1000); }

export default function NixieCountdown(props: NixieCountdownProps) {
  const p = { ...defaults, ...props } as Live;
  const root = useRef<HTMLDivElement>(null), said = useRef<HTMLDivElement>(null), told = useRef(false), [draw] = useState(createField), [over, setOver] = useState(false), [, look] = useState(0), counts = p.seek === undefined && !p.value;
  // A stopped stage (reduced motion, or paused) is drawn again every second, so it never shows an old time.
  useEffect(() => { if (!counts) return; const every = setInterval(() => look((n) => n + 1), 1000); return () => clearInterval(every); }, [counts]);
  const names = p.names.split("|").map((w) => w.trim());
  const field = (c: FieldContext) => {
    const still = !!p.paused && p.seek !== undefined, left = secondsTo(p.to, still, c.t), room = c.cols * c.aspect > 118;
    const parts = partsOf(Number.isFinite(left) ? left : 0, left >= 86400, p.seconds && room), text = p.value.trim() ? p.value.trim().replace(/[^\d.,:]/g, "") || "0" : parts.map(([w]) => w).join(" ");
    const ended = !p.value && !still && !(left > 0); if (ended !== told.current) { told.current = ended; setOver(ended); if (ended) p.onDone?.(); }
    const say = p.value ? p.value : parts.filter(([, k]) => k < 3).map(([w, k]) => `${Number(w)} ${(p.names.split("|")[k] ?? "").trim().toLowerCase()}`).join(", "); if (said.current && said.current.textContent !== say) said.current.textContent = say;
    draw(c, p, text, still, (tubes, pitch) => {
      const wide = c.aspect * (c.cols / c.rows);
      root.current?.querySelectorAll<HTMLElement>("[data-name]").forEach((el, k) => {
        const q = parts.findIndex(([, n]) => n === k); el.style.display = q < 0 || p.value ? "none" : ""; if (q < 0 || p.value) return;
        let first = 0; for (let n = 0; n < q; n++) first += parts[n][0].length; const a = tubes[first], z = tubes[first + parts[q][0].length - 1]; if (!a || !z) return;
        el.style.visibility = "visible"; el.style.left = `${((a.u + z.u) / 2 / wide + 0.5) * 100}%`; el.style.top = `${(a.base + pitch * 0.37) * 100}%`; el.style.fontSize = `clamp(8.5px, ${(pitch * 25).toFixed(2)}cqh, 22px)`;
      });
    });
  };
  const stage = pieceStage(p, meta.defaultPreset), cells = useCells(root);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const title = over && !p.value ? p.done : p.title;
  return (
    <div ref={root} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} cols={p.cols === undefined || p.cols === "auto" ? cells : p.cols} style={style} field={field} posterT={meta.posterT} />
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", lineHeight: 1.1, color: p.transparent ? "#1C1B19" : "#FBE9D6" }}>
        {title && <p style={{ position: "absolute", left: "5%", right: "5%", top: "6%", margin: 0, textAlign: "center", fontSize: "clamp(14px, min(3.1cqw, 7.5cqh), 36px)", fontWeight: 600, letterSpacing: "-0.02em", textWrap: "balance" }}>{title}</p>}
        <div aria-hidden>{names.slice(0, 4).map((w, k) => <span key={k} data-name style={{ visibility: "hidden", position: "absolute", translate: "-50% -50%", color: "#FFE3BE", textShadow: "0 0 3px rgb(30 12 4 / .9)", fontWeight: 600, whiteSpace: "nowrap" }}>{w}</span>)}</div>
        <div ref={said} role="timer" aria-label={title || undefined} style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }} />
      </div>
    </div>
  );
}
