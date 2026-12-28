"use client";
// AsciiUI · Heartbeat line · https://asciiui.site/animations/heartbeat-line
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "heartbeat-line",
  name: "Heartbeat line",
  job: "Interaction and states",
  use: "A heart and a monitor line that beat at your rate",
  description: "A solid heart beats in time with a monitor line that sweeps across the stage. Give it your own rate (heartbeats, requests, orders a minute) and a state: steady, uneven, or stopped, when the line goes flat and the heart goes grey. For status pages, health and fitness apps and live dashboards.",
  tags: ["heartbeat", "heart", "ecg", "pulse", "status", "uptime", "health", "monitor", "live"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  style: "braille",
  posterT: 3.46,
  loopSeconds: null,
  fps: 60,
  layers: ["Line and grid", "Heart"],
} as const;

export type HeartbeatLineProps = PieceProps & {
  /** Beats a minute, 20 to 220. Change it any time: the line carries on from where it is. */
  rate?: number;
  /** "steady", "uneven" (skipped and early beats) or "stopped" (a flat line). */
  state?: "steady" | "uneven" | "stopped";
  /** Show the rate as a number. */
  showValue?: boolean;
  /** After the number, such as "bpm" or "requests a minute". */
  unit?: string;
  /** A line of text under the number. */
  label?: string;
  /** Draw the heart. Off leaves the line alone, for a slim strip. */
  heart?: boolean;
  /** Seconds the line takes to cross the stage. */
  sweep?: number;
  /** The colour while steady. Uneven turns amber and stopped turns grey by themselves. */
  ink?: string;
  ariaLabel?: string;
};

export const defaults = { rate: 72, state: "steady" as "steady" | "uneven" | "stopped", showValue: true, unit: "bpm", label: "", heart: true, sweep: 4, ink: "#FF5D6C" };

type Live = HeartbeatLineProps & typeof defaults;
/** The rate and state from a moment on: old parts of the line keep the rate they were drawn at. */
type Mark = { t: number; beat: number; rate: number; state: Live["state"] };

const LAYER_STYLES: StyleSpec[] = ["braille", "detailed"], CX = 0.5, CY = 0.47, LINE = 0.5;
/** Cells 6px wide, so whole-pixel braille dots fill the stage edge to edge. */
const CELLS = { fontSize: 10, minCols: 75, maxCols: 200 };
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
const inkOf = (o: Live) => (o.state === "uneven" ? "#FFB547" : o.state === "stopped" ? "#8C8982" : o.ink);
const bump = (x: number, at: number, w: number) => Math.exp(-(((x - at) / w) ** 2));
/** One beat as a monitor draws it: a small rise, the sharp spike, and a slow wave after it. k runs 0 to 1. */
const beatShape = (k: number) => 0.13 * bump(k, 0.16, 0.035) - 0.16 * bump(k, 0.252, 0.014) + bump(k, 0.285, 0.017) - 0.34 * bump(k, 0.322, 0.016) + 0.24 * bump(k, 0.53, 0.062);

function createField() {
  let marks: Mark[] = [];
  const beatAt = (m: Mark, t: number) => {
    const d = (t - m.t) * (m.rate / 60), s = (m.rate / 60) * 1.35;
    return m.beat + d + (m.state === "uneven" ? 0.2 * (Math.sin(t * s) - Math.sin(m.t * s)) + 0.1 * (Math.sin(t * s * 2.3) - Math.sin(m.t * s * 2.3)) : 0);
  };
  return (c: FieldContext, o: Live, fine: boolean) => {
    const { cols, rows, t, aspect, lum, r, g, b, layer, depth } = c;
    const wide = aspect * (cols / rows), rate = c.clamp(o.rate, 20, 220), last = marks[marks.length - 1];
    const changed = !!last && (last.rate !== rate || last.state !== o.state);
    // A change is drawn from now on, after the beats before it. On a stopped stage there is no "from now on": the whole trace changes.
    if (!last || t < last.t || (changed && c.still)) marks = [{ t: Math.min(t, 0), beat: 0, rate, state: o.state }];
    else if (changed) marks = [...marks.slice(-7), { t, beat: beatAt(last, t), rate, state: o.state }];
    const when = (at: number) => { let q = marks.length - 1; while (q > 0 && marks[q].t > at) q--; return marks[q]; };
    const volts = (at: number) => {
      const m = when(at), B = beatAt(m, at), n = Math.floor(B), noise = 0.012 * c.noise2(at * 9, 4);
      if (m.state === "stopped") return noise * 0.6;
      const size = m.state === "uneven" ? (c.hash(n, 5, c.seed) < 0.24 ? 0.12 : 0.7 + 0.5 * c.hash(n, 6, c.seed)) : 0.96 + 0.08 * c.hash(n, 6, c.seed);
      return beatShape(B - n) * size + noise;
    };
    // The heart squeezes just after the spike: a strong beat, then a softer one.
    const now = when(t), B = beatAt(now, t), k = B - Math.floor(B), alive = now.state !== "stopped";
    const kick = (at: number) => { const d = (k - at + 1) % 1; return d < 0.5 ? Math.exp(-d * 9) * c.smoothstep(0, 0.045, d) : 0; };
    const squeeze = alive ? kick(0.28) + 0.45 * kick(0.46) : 0, size = Math.min(0.245, wide * 0.2) * (1 + 0.2 * squeeze);
    const I = rgb(inkOf(o)), ring = alive ? (k - 0.3 + 1) % 1 : 1, ringR = 0.2 + ring * 0.75;

    const grid = Math.max(4, Math.round(rows / 18));
    for (let y = 0, i = 0; y < rows; y++) {
      const v = (y + 0.5) / rows;
      for (let x = 0; x < cols; x++, i++) {
        const u = ((x + 0.5) / cols) * wide, big = x % (grid * 5) === 0 || y % (grid * 5) === 0;
        // Chart paper, very faint, and a ring that runs out from each beat.
        let l = x % grid === 0 && y % grid === 0 ? 1 : big && (x + y) % 3 === 0 ? 1 : 0, w = big ? 0.22 : 0.15;
        const d = Math.hypot(u - CX * wide, (v - CY) * 1.05), e = Math.abs(d - ringR);
        if (o.heart && e < 0.012 && ring < 0.85 && (x + y * 2) % 3 === 0) { l = 1; w = Math.max(w, 0.75 * (1 - ring / 0.85)); }
        lum[i] = fine ? l : l * w; r[i] = I[0] * w; g[i] = I[1] * w; b[i] = I[2] * w; layer[i] = 0; depth[i] = 0.9;
      }
    }

    // The heart, as a lit solid.
    if (o.heart) {
      const f = (px: number, py: number, z: number) => { const q = px * px + 2.25 * z * z + py * py - 1; return q * q * q - px * px * py * py * py - 0.1125 * z * z * py * py * py; };
      for (let y = Math.max(0, Math.floor((CY - size * 1.5) * rows)); y < Math.min(rows, (CY + size * 1.4) * rows); y++) for (let x = Math.max(0, Math.floor((CX - (size * 1.4) / wide) * cols)); x < Math.min(cols, (CX + (size * 1.4) / wide) * cols); x++) {
        const px = (((x + 0.5) / cols - CX) * wide) / size, py = (CY - (y + 0.5) / rows) / size + 0.1;
        if (f(px, py, 0) >= 0) continue;
        let z = 0, hop = 0.35;
        for (let q = 0; q < 9; q++) { if (f(px, py, z + hop) < 0) z += hop; hop /= 2; } // how far the surface stands out here
        const e = 0.02, at = f(px, py, z), nx = f(px + e, py, z) - at, ny = f(px, py + e, z) - at, nz = f(px, py, z + e) - at, nl = Math.hypot(nx, ny, nz) || 1;
        const lam = c.clamp((-0.5 * nx + 0.55 * ny + 0.67 * nz) / nl), shine = c.clamp((-0.46 * nx + 0.5 * ny + 0.73 * nz) / nl) ** 34, i = y * cols + x;
        lum[i] = c.clamp(0.22 + 0.6 * lam + 0.4 * shine + 0.2 * squeeze); const m = c.clamp(shine * 0.7), s = 0.55 + 0.45 * lam + 0.2 * squeeze;
        r[i] = c.mix(I[0] * s, 255, m); g[i] = c.mix(I[1] * s, 255, m); b[i] = c.mix(I[2] * s, 255, m); layer[i] = 1; depth[i] = 0.2;
      }
    }

    // The line: drawn at a moving head, fading behind it, with a gap just ahead, as on a monitor.
    const S = Math.max(1, o.sweep), head = (t / S) % 1, tall = Math.min(0.36, wide * 0.3), [sx, sy] = fine ? [2, 4] : [1, 1];
    const yOf = (x: number) => { const back = (head - x / cols + 1) % 1; return (LINE - tall * volts(t - back * S)) * rows; };
    const hits: number[] = [], shade = (i: number, f: number) => { const m = 0.35 + 0.6 * f ** 3, s = 0.35 + 0.65 * f; r[i] = c.mix(I[0], 255, m) * s; g[i] = c.mix(I[1], 255, m) * s; b[i] = c.mix(I[2], 255, m) * s; };
    for (let x = 0; x < cols; x++) {
      const back = (head - (x + 0.5) / cols + 1) % 1;
      if (back > 0.965 || t - back * S < -S) continue;
      const a = yOf(x), z = yOf(Math.min(x + 1, cols)), fade = (1 - back) ** 0.9, thick = fine ? 1 : 0;
      const jump = (x + 1) / cols > head && x / cols <= head; // the head: don't join it to the old line
      for (let y = Math.floor(jump ? a : Math.min(a, z)); y <= Math.floor(jump ? a : Math.max(a, z)) + thick; y++) if (y >= 0 && y < rows) hits.push(y * cols + x, fade);
    }
    // Clear a cell's width round the line, so it stays sharp where it crosses the heart.
    for (let q = 0; q < hits.length; q += 2) { const y0 = Math.floor(Math.floor(hits[q] / cols) / sy) * sy, x0 = Math.floor((hits[q] % cols) / sx) * sx; for (let y = y0; y < Math.min(rows, y0 + sy); y++) for (let x = x0; x < Math.min(cols, x0 + sx); x++) { const i = y * cols + x; lum[i] = 0; layer[i] = 0; shade(i, hits[q + 1]); } }
    for (let q = 0; q < hits.length; q += 2) { const i = hits[q], f = hits[q + 1]; lum[i] = fine ? 1 : 0.4 + 0.6 * f; shade(i, f); depth[i] = 0.05; }
    const hx = head * wide, hy = yOf(head * cols) / rows;
    for (let y = Math.max(0, Math.floor((hy - 0.02) * rows)); y < Math.min(rows, (hy + 0.02) * rows); y++) for (let x = Math.max(0, Math.floor(((hx - 0.02) / wide) * cols)); x < Math.min(cols, ((hx + 0.02) / wide) * cols); x++) if (Math.hypot(((x + 0.5) / cols) * wide - hx, (y + 0.5) / rows - hy) < 0.014) { const i = y * cols + x; lum[i] = 1; r[i] = g[i] = b[i] = 255; layer[i] = 0; depth[i] = 0; }
  };
}

export default function HeartbeatLine(props: HeartbeatLineProps) {
  const p = { ...defaults, ...props } as Live;
  const stage = pieceStage(p, meta.defaultPreset), own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, fine: own });
  useEffect(() => { latest.current = { p, fine: own || stage.style === "braille" }; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current.p, latest.current.fine);
  }, []);
  const said = p.state === "stopped" ? "Stopped" : `${Math.round(p.rate)} ${p.unit}${p.state === "uneven" ? ", uneven" : ""}`;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size" }}>
      <AsciiStage {...stage} {...CELLS} style={own ? LAYER_STYLES : stage.style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? `A heartbeat on a monitor. ${p.label ? `${p.label}. ` : ""}${said}`} />
      {/* The rate is real text, sharp at any size. The stage's label already says it, so it is hidden from screen readers. */}
      {(p.showValue || p.label) && (
        <div aria-hidden style={{ position: "absolute", left: "clamp(12px, 3cqw, 32px)", top: "clamp(10px, 2.6cqw, 28px)", pointerEvents: "none", color: p.transparent ? "currentColor" : "#F4F1EA", fontFamily: "ui-sans-serif, system-ui, sans-serif", lineHeight: 1.1 }}>
          {p.showValue && <div style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: "clamp(20px, 5cqw, 56px)", fontVariantNumeric: "tabular-nums", letterSpacing: "-0.03em" }}>{p.state === "stopped" ? "--" : Math.round(p.rate)}<span style={{ fontSize: "0.34em", letterSpacing: 0, opacity: 0.65, marginLeft: "0.5em" }}>{p.unit}</span></div>}
          {p.label && <div style={{ fontSize: "clamp(11px, 1.5cqw, 15px)", opacity: 0.7, marginTop: 6 }}>{p.label}</div>}
        </div>
      )}
    </div>
  );
}
