"use client";
// AsciiUI · Circuit trace · https://asciiui.site/animations/circuit-trace
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "circuit-trace",
  name: "Circuit trace",
  job: "Hero backgrounds",
  use: "Signals racing along a circuit board from your chip",
  description: "A chip with your name on it sits on a circuit board. Copper traces fan out from every side at 45 degrees, and pulses of light race along them, out and back, lighting each pad as they land. Traces near the pointer carry more traffic. For AI, hardware, infrastructure and developer tools.",
  tags: ["circuit", "chip", "board", "tech", "ai", "signal", "hardware", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  style: "braille",
  posterT: 4.4,
  loopSeconds: null,
  fps: 60,
  layers: ["Board"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type CircuitTraceProps = PieceProps & {
  /** Printed on the chip: 1 to 6 characters read best. */
  label?: string;
  /** How busy the traces are, 0 (idle) to 1. */
  traffic?: number;
  /** Where the chip sits across the stage, 0 (left) to 1 (right). */
  chipX?: number;
  /** Where the chip sits down the stage, 0 (top) to 1 (bottom). */
  chipY?: number;
  /** The copper at rest. */
  copper?: string;
  /** The pulses. */
  pulse?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { label: "AI", traffic: 0.6, chipX: 0.5, chipY: 0.5, copper: "#2E6E5E", pulse: "#8CFFD2" };

type Live = CircuitTraceProps & typeof defaults;
type Trace = { len: number; out: boolean; off: number; speed: number; gap: number; x: number; y: number; via: boolean };

const LAYER_STYLES: StyleSpec[] = ["braille"], CHIP = 0.155, PITCH = 0.031;
/** Cells 6px wide, so whole-pixel braille dots fill the stage edge to edge. */
const CELLS = { fontSize: 10, minCols: 75, maxCols: 200 };
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };

/** 0 to 1: how much of each cell the safe area covers, with soft edges. */
function veilOf(sa: SafeArea | undefined, cols: number, rows: number, out: Float32Array) {
  out.fill(0);
  if (!sa) return;
  const x0 = sa.x / 100, x1 = (sa.x + sa.w) / 100, y0 = sa.y / 100, y1 = (sa.y + sa.h) / 100, e = 0.06;
  for (let y = 0, i = 0; y < rows; y++) {
    const ny = (y + 0.5) / rows, vy = Math.min(Math.max(0, (ny - y0 + e) / e), Math.max(0, (y1 + e - ny) / e), 1);
    for (let x = 0; x < cols; x++, i++) {
      const nx = (x + 0.5) / cols;
      out[i] = vy * Math.min(Math.max(0, (nx - x0 + e) / e), Math.max(0, (x1 + e - nx) / e), 1);
    }
  }
}

/** The label as coverage per cell of a w × h box, in heavy letters. */
function cut(text: string, w: number, h: number, aspect: number) {
  const S = 4, cv = document.createElement("canvas"), W = (cv.width = Math.max(1, w * S)), H = (cv.height = Math.max(1, Math.round((h * S) / aspect)));
  const x = cv.getContext("2d", { willReadFrequently: true })!, face = "700 100px ui-monospace, Menlo, Consolas, monospace";
  x.font = face;
  const m = x.measureText(text || " "), tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 72, size = Math.min((W * 0.84) / Math.max(1, m.width), (H * 0.62) / tall) * 100;
  x.font = face.replace("100px", `${size}px`); x.textAlign = "center"; x.fillStyle = "#fff";
  x.fillText(text, W / 2, H / 2 + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * size) / 200);
  const px = x.getImageData(0, 0, W, H).data, out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) {
    let s = 0;
    for (let j = 0; j < S; j++) for (let k = 0; k < S; k++) s += px[(Math.min(H - 1, Math.floor(((y + (j + 0.5) / S) * H) / h)) * W + q * S + k) * 4 + 3];
    out[y * w + q] = s / (255 * S * S);
  }
  return out;
}

function createField() {
  let key = "", traces: Trace[] = [], id = new Int16Array(0), at = new Float32Array(0), near = new Float32Array(0), dust = new Float32Array(0), veil = new Float32Array(0);
  let word = new Float32Array(0), box = [0, 0, 0, 0], heat = new Float32Array(0);

  // fine: braille lights whole dots, so a thread is on or off and its colour carries the shade; glyphs carry it in their weight.
  return (c: FieldContext, o: Live, fine: boolean) => {
    const { cols, rows, t, aspect, lum, r, g, b, alpha, depth, pointer } = c;
    const wide = aspect * (cols / rows), one = 1 / rows, cx = c.clamp(o.chipX) * wide, cy = c.clamp(o.chipY);
    const k = `${cols}x${rows}|${c.seed}|${o.label}|${o.chipX}|${o.chipY}|${JSON.stringify(o.safeArea ?? null)}`;
    if (k !== key) {
      key = k; traces = [];
      id = new Int16Array(cols * rows).fill(-1); at = new Float32Array(cols * rows); near = new Float32Array(cols * rows).fill(9); dust = new Float32Array(cols * rows); veil = new Float32Array(cols * rows);
      // Lay a trace: a path of points, stamped cell by cell with its number and how far along it each cell is.
      const lay = (pts: number[][], via: boolean) => {
        const n = traces.length, reach = Math.max(1, Math.round(0.011 * rows));
        let len = 0, lx = 0, ly = 0;
        for (let q = 1; q < pts.length; q++) {
          const [ax, ay] = pts[q - 1], [bx, by] = pts[q], L = Math.hypot(bx - ax, by - ay), steps = Math.ceil((L / one) * 1.5);
          for (let s = 0; s <= steps; s++) {
            const u = ax + ((bx - ax) * s) / steps, v = ay + ((by - ay) * s) / steps, gx = Math.floor((u / wide) * cols), gy = Math.floor(v * rows);
            for (let y = gy - reach; y <= gy + reach; y++) for (let x = gx - reach; x <= gx + reach; x++) {
              if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
              const i = y * cols + x, d = Math.max(Math.abs(x - gx), Math.abs(y - gy));
              if (d < near[i]) { near[i] = d; id[i] = n; at[i] = len + (L * s) / steps; }
            }
            lx = u; ly = v;
          }
          len += L;
        }
        traces.push({ len, out: c.hash(n, 1, c.seed) > 0.35, off: c.hash(n, 2, c.seed) * 9, speed: 0.42 + 0.4 * c.hash(n, 3, c.seed), gap: 1.1 + 1.5 * c.hash(n, 4, c.seed), x: lx, y: ly, via });
      };
      const C = CHIP + 0.022, h = (q: number, s: number) => c.hash(q, s, c.seed + 11);
      for (const sx of [-1, 1]) {
        const edge = sx > 0 ? wide - cx : cx;
        // Left and right pins: straight out, then fan up or down at 45° in step, then on to a pad or off the board.
        for (let q = -4; q <= 4; q++) {
          const y0 = q * PITCH, go = q * PITCH * 0.95, a = C + 0.05, end = h(q + 20, sx + 2) > 0.45 ? edge + 0.1 : Math.max(a + Math.abs(go) + 0.12, edge * (0.45 + 0.5 * h(q + 40, sx + 2)));
          const jog = a + Math.abs(go) + 0.1 + 0.05 * (4 - Math.abs(q)), dy = Math.sign(q) * 0.05 * (end > jog + 0.2 ? 1 : 0);
          const pts = [[C, y0], [a, y0], [a + Math.abs(go), y0 + go], ...(dy ? [[jog, y0 + go], [jog + 0.05, y0 + go + dy]] : []), [Math.max(end, jog + (dy ? 0.08 : 0)), y0 + go + dy]];
          lay(pts.map(([u, v]) => [cx + sx * u, cy + v]), end < edge);
        }
        // Top and bottom pins: up, then nested corners out to the sides, the inner ones turning last.
        for (const sy of [-1, 1]) for (let q = 0; q < 5; q++) {
          const x0 = (q + 0.5) * PITCH, rise = C + 0.035 + (4 - q) * 0.037 + 0.03, end = h(q + 60 + 9 * sy, sx + 2) > 0.4 ? edge + 0.1 : edge * (0.5 + 0.45 * h(q + 80 + 9 * sy, sx + 2));
          if (q === 0 && h(sx + 5, sy + 5) > 0.5) { lay([[cx + sx * x0, cy + sy * C], [cx + sx * x0, cy + sy * 0.6]], false); continue; }
          lay([[x0, C], [x0, rise], [x0 + 0.06, rise + 0.06], [Math.max(end, x0 + 0.2), rise + 0.06]].map(([u, v]) => [cx + sx * u, cy + sy * v]), end < edge);
        }
      }
      heat = new Float32Array(traces.length);
      // The bare board: a faint grid of holes, with a few small parts soldered on.
      const step = Math.max(6, Math.round(0.05 * rows));
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) if (x % step === 0 && y % step === 0 && near[i] > 3) dust[i] = 0.2;
      for (let q = 0; q < 26; q++) {
        const px = Math.floor(h(q, 90) * cols), py = Math.floor(h(q, 91) * rows), w = Math.round((0.014 + 0.014 * h(q, 92)) * rows), tall = Math.round(0.011 * rows);
        let free = true;
        for (let y = py - tall - 2; y <= py + tall + 2 && free; y++) for (let x = px - w - 2; x <= px + w + 2 && free; x++) free = x >= 0 && y >= 0 && x < cols && y < rows && near[y * cols + x] > 1 && dust[y * cols + x] < 0.3 && (Math.abs(((x + 0.5) / cols) * wide - cx) > 0.24 || Math.abs((y + 0.5) / rows - cy) > 0.24);
        if (free) for (let y = py - tall; y <= py + tall; y++) for (let x = px - w; x <= px + w; x++) dust[y * cols + x] = Math.abs(x - px) > w * 0.55 ? 0.62 : 0.3;
      }
      const w = Math.round(((CHIP * 1.36) / wide) * cols), hh = Math.round(CHIP * 1.36 * rows), bx = Math.round((cx / wide) * cols - w / 2), by = Math.round(cy * rows - hh / 2);
      box = [bx, by, w, hh]; word = cut(o.label, w, hh, aspect);
      veilOf(o.safeArea, cols, rows, veil);
    }

    const A = rgb(o.copper), P = rgb(o.pulse), busy = c.clamp(o.traffic);
    const mx = (pointer.x / cols) * wide, my = pointer.y / rows;
    // Pulses: each trace has its own spacing and speed, all from the clock. Pads and the chip flare as one lands.
    let core = 0;
    const gapOf = (T: Trace) => T.gap * (2.1 - 1.5 * busy);
    traces.forEach((T, n) => {
      const G = gapOf(T), head = (((t * T.speed + T.off) % G) + G) % G, end = (((head - T.len) % G) + G) % G;
      heat[n] = busy > 0.01 ? Math.exp(-end * 9) : 0; // since the last pulse reached the far end (or the chip)
      if (!T.out && busy > 0.01) core += 0.16 * Math.exp(-end * 7);
    });
    core = Math.min(1, core);
    const half = CHIP, beat = 0.5 + 0.5 * Math.sin(t * 2.2);
    for (let y = 0, i = 0; y < rows; y++) {
      const v = (y + 0.5) / rows - cy, vv = Math.abs(v);
      for (let x = 0; x < cols; x++, i++) {
        const u = ((x + 0.5) / cols) * wide - cx, uu = Math.abs(u), d = Math.max(uu, vv), corner = uu + vv > half * 1.9;
        let l = dust[i], w = 0, dim = 0.55;
        const n = id[i];
        if (d < half && !corner) {
          // The chip: a dark package with a lit rim, a die that warms as signals arrive, and your label.
          const rim = d > half - one * 2.2 || uu + vv > half * 1.9 - one * 3, die = d < half * 0.74, edge = die && d > half * 0.74 - one * 2;
          const q = x - box[0], j = y - box[1], ink = q >= 0 && j >= 0 && q < box[2] && j < box[3] ? word[j * box[2] + q] : 0, dot = Math.hypot(u + half * 0.86, v + half * 0.86) < 0.009;
          l = rim ? 0.8 : edge ? 0.5 + 0.4 * core : die ? 0.1 + 0.2 * core + 0.04 * beat : dot ? 0.9 : 0.2; w = rim ? 0.35 + 0.4 * core : edge ? 0.6 : dot ? 0.9 : 0.1 + 0.5 * core; dim = 0.9;
          if (ink > 0.25) { l = 0.5 + 0.5 * ink; w = 1; dim = 1; } else if (ink > 0) l = 0;
        } else if (d < half + 0.026 && n >= 0 && near[i] <= Math.max(1, rows * 0.008)) { l = 0.95; w = 0.4 + 0.6 * heat[n]; dim = 0.95; } // pins
        else if (n >= 0) {
          const T = traces[n], G = gapOf(T), s = T.out ? at[i] : T.len - at[i], lag = (((t * T.speed + T.off - s) % G) + G) % G;
          const over = pointer.inside ? Math.exp(-((u + cx - mx) ** 2 + (v + cy - my) ** 2) / 0.02) : 0;
          const comet = busy > 0.01 ? Math.exp(-lag * 9) : 0, extra = over * (0.5 + 0.5 * Math.sin(s * 60 - t * 14)), hot = Math.min(1, comet + extra * 0.8);
          const line = near[i] < 1 ? (fine ? 1 : 0.4) : 0, fat = near[i] <= 1 + hot * 1.6 ? hot : hot * 0.35 * (near[i] < 4 ? 1 : 0);
          l = Math.max(l, line, fat > 0.08 ? Math.min(1, line + fat) : 0); w = c.clamp(hot * 1.5); dim = 0.8;
        }
        lum[i] = l; const k2 = dim + (1 - dim) * w;
        r[i] = c.mix(A[0], P[0], w) * k2; g[i] = c.mix(A[1], P[1], w) * k2; b[i] = c.mix(A[2], P[2], w) * k2; depth[i] = d < half ? 0.1 : c.clamp(0.2 + d * 0.8);
      }
    }
    // Pads at the far ends: a ring with a hole, filled for a moment when a pulse lands.
    traces.forEach((T, n) => {
      if (!T.via) return;
      const R = 0.0145, hot = T.out ? heat[n] : 0.25 * heat[n], x0 = Math.floor(((T.x - 0.03) / wide) * cols), x1 = Math.ceil(((T.x + 0.03) / wide) * cols);
      for (let y = Math.max(0, Math.floor((T.y - 0.03) * rows)); y < Math.min(rows, (T.y + 0.03) * rows); y++) for (let x = Math.max(0, x0); x < Math.min(cols, x1); x++) {
        const d = Math.hypot(((x + 0.5) / cols) * wide - T.x, (y + 0.5) / rows - T.y), i = y * cols + x;
        if (d > R + 0.014 * hot) continue;
        const ring = d > R * 0.5 && d < R; if (!ring && hot < 0.1) { if (d < R) lum[i] = 0; continue; }
        lum[i] = ring ? 1 : hot * 0.9; for (const [ch, q] of [[r, 0], [g, 1], [b, 2]] as const) ch[i] = c.mix(A[q] * 1.15, P[q], Math.max(hot, 0.15));
      }
    });
    if (o.safeArea) for (let i = 0; i < cols * rows; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function CircuitTrace(props: CircuitTraceProps) {
  const p = { ...defaults, ...props } as Live;
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const latest = useRef({ p, fine: true });
  useEffect(() => { latest.current = { p, fine: style === LAYER_STYLES || style === "braille" }; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current.p, latest.current.fine);
  }, []);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? `Pulses of light running along circuit traces to and from a chip marked ${p.label}`} />
    </div>
  );
}
