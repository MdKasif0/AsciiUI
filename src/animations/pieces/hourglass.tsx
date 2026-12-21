"use client";
// AsciiUI · Hourglass · https://asciiui.site/animations/hourglass
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "hourglass",
  name: "Hourglass",
  job: "Transitions and loaders",
  use: "Sand that runs out as your task finishes",
  description: "A brass and glass hourglass whose sand is your real progress: the top drains, a stream falls, and a heap grows below, always with the same amount of sand. Pass progress from 0 to 1, or a duration and let it run and turn over. For uploads, exports, queues, countdowns and \"this may take a minute\".",
  tags: ["loader", "progress", "timer", "countdown", "sand", "wait", "queue"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5.4,
  layers: ["Glass and frame", "Sand"],
} as const;

export type HourglassProps = PieceProps & {
  /** 0 to 1, controlled: your real progress. Leave out to run over duration. */
  progress?: number;
  /** Seconds for the sand to run through. */
  duration?: number;
  /** Turn it over and start again when the sand runs out. */
  loop?: boolean;
  /** Shown under the glass, and read by screen readers. */
  label?: string;
  /** What to show: the percentage done, the time left (from duration), or nothing. */
  value?: "percent" | "time" | "none";
  sand?: string;
  frame?: string;
  /** Called once when the sand runs out. */
  onDone?: () => void;
};

export const defaults = { duration: 12, loop: true, label: "Preparing your export", value: "percent" as "percent" | "time" | "none", sand: "#F2B25C", frame: "#B98A4E" };

type Live = HourglassProps & typeof defaults;

/** Under the default look: the glass and brass in Round dots, the sand in grains. */
const LAYER_STYLES: StyleSpec[] = ["dots", { style: "classic", chars: " .:+*#%@" }];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const HOLD = 0.7, TURN = 1.3, FILL = 0.6, NECK = 0.026, GLASS = [176, 206, 226];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** Half the glass's width, a (0 to 1) from the neck to the end of a bulb. The glass is 2 tall. */
const bulb = (a: number) => {
  const k = Math.min(1, Math.max(0, a / 0.66)), s = k * k * (3 - 2 * k), cap = a > 0.6 ? Math.sqrt(Math.max(0, 1 - ((a - 0.6) / 0.405) ** 2.6)) : 1;
  return NECK + 0.5 * s * (0.45 + 0.55 * cap);
};
/** How much a bulb holds up to a, as a share of the whole, and the way back: what level holds a share. */
const HELD = (() => { const v = new Float32Array(201); for (let q = 1; q < 201; q++) v[q] = v[q - 1] + bulb(q / 200) ** 2; return v.map((x) => x / v[200]); })();
const levelOf = (share: number) => { let q = 0; while (q < 200 && HELD[q] < share) q++; const lo = HELD[Math.max(0, q - 1)], hi = HELD[q]; return q ? (q - 1 + (share - lo) / (hi - lo || 1)) / 200 : 0; };

function createField() {
  let t0 = -1, done = false, shown = "", lean = 0;
  return (c: FieldContext, o: Live, readout: HTMLElement | null, bar: HTMLElement | null) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c;
    if (t0 < 0 || t < t0) { t0 = t; done = false; }
    const D = Math.max(1, o.duration), own = o.progress === undefined, k = own && o.loop ? t % (D + HOLD + TURN) : own ? t - t0 : 0;
    const P = own ? c.clamp(k / D) : c.clamp(o.progress!), turn = own && o.loop && k > D + HOLD ? c.clamp((k - D - HOLD) / TURN) : 0;
    if (P >= 1 && !done) { done = true; o.onDone?.(); }
    if (P < 1) done = false;
    const pct = Math.floor(P * 100 + 1e-6), left = Math.max(0, Math.ceil(D * (1 - P))), text = o.value === "time" ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : `${pct}%`;
    if (text !== shown) { shown = text; if (readout) readout.textContent = text; bar?.setAttribute("aria-valuenow", String(pct)); }

    const wide = aspect * (cols / rows), H = Math.min(0.335, wide * 0.42), cy = o.value === "none" && !o.label ? 0.47 : 0.39, S = rgb(o.sand), F = rgb(o.frame);
    // Turning over: wind up a little, swing through, settle. At rest it leans a touch towards the pointer.
    const e = turn < 0.5 ? 4 * turn ** 3 : 1 - (-2 * turn + 2) ** 3 / 2, want = pointer.inside ? c.clamp((pointer.x / cols - 0.5) * 0.16, -0.07, 0.07) : 0;
    lean += (want - lean) * (1 - Math.exp(-5 * Math.min(0.05, Math.abs(c.dt || 0))));
    const th = Math.PI * e + 0.06 * Math.sin(turn * Math.PI * 3) * (1 - turn) + lean * (1 - Math.sin(Math.PI * turn)), ct = Math.cos(th), st = Math.sin(th), lift = 0.03 * Math.sin(Math.PI * turn);
    const top = levelOf((1 - P) * FILL), low = P > 0.001 ? levelOf(1 - P * FILL) : 1.01, heap = 0.2 * c.smoothstep(0, 0.12, P) * (1 - turn) * (1 - 0.35 * P), dip = 0.22 * c.smoothstep(0, 0.1, P) * c.smoothstep(0, 0.12, 1 - P);
    const running = P < 1 && turn === 0 ? 1 : 0, R0 = 0.5, one = 1 / (rows * H), tick = Math.floor(t * 30);

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const sx = (((x + 0.5) / cols - 0.5) * wide) / H, sy = ((y + 0.5) / rows - cy + lift) / H, u = sx * ct + sy * st, v = -sx * st + sy * ct, U = Math.abs(u), a = Math.abs(v);
      depth[i] = 0.9;
      // Light through the glass: a warm pool on the table, brighter as the sand runs.
      const py = ((y + 0.5) / rows - cy) / H - 1.16;
      if (py > -0.04 && py < 0.2) { const q = Math.hypot(sx / 1.5, (py - 0.06) / 0.12); if (q < 1) { const w = 0.5 + 0.5 * Math.sin(sx * 9 + t * 0.8) * Math.sin(sx * 4.1 - t * 0.5); lum[i] = (1 - q) * (0.2 + 0.16 * w); r[i] = S[0]; g[i] = S[1]; b[i] = S[2]; } }
      if (U > 0.78 || a > 1.16) continue;
      const w = bulb(a);
      // The frame: two turned plates, and a post on each side with a ring at its waist.
      const plate = a > 1.005 && a < 1.12 && U < (a < 1.05 ? 0.6 : 0.68), post = a <= 1.005 && Math.abs(U - 0.6) < Math.max(0.026, one * 0.75) + 0.018 * Math.exp(-((v / 0.07) ** 2)) + 0.014 * Math.exp(-(((a - 0.94) / 0.04) ** 2));
      if (plate || post) {
        const q = plate ? u / 0.68 : (U - 0.6) / 0.04 * Math.sign(u), lit = c.clamp(0.75 - 0.5 * Math.abs(q + 0.35)) + 0.5 * Math.exp(-(((q + 0.4) / 0.13) ** 2)), edge = plate && (a < 1.03 || a > 1.095) ? 0.16 : 0;
        lum[i] = c.clamp(0.2 + 0.6 * lit + edge); const m = c.clamp(lit - 0.6) * 0.9; r[i] = c.mix(F[0], 255, m); g[i] = c.mix(F[1], 244, m); b[i] = c.mix(F[2], 214, m); layer[i] = 0; depth[i] = 0.2; continue;
      }
      if (a > 1.005 || U > w + 0.035) continue;
      // Sand: v runs down. Above the neck it hangs under a dipped surface; below, it heaps under the stream.
      const inner = w - 0.02, rel = U / (inner + 1e-4), up = v < 0 ? a - (top - dip * (0.55 - rel) * Math.min(1, top * 2.4)) : v - (low - heap * (0.62 - U / R0));
      const inSand = U < inner && (v < 0 ? up < 0 : up > 0), fall = running && v > -0.02 && v < low - heap * 0.62 && U < 0.013 + 0.006 * c.hash(y, tick) + one * 0.4;
      if (inSand || fall) {
        const grain = c.hash(x, v < 0 && running ? y + Math.floor(t * 5 * Math.exp(-rel * 2)) * 7 : y, 3), side = c.clamp(0.95 - 0.55 * rel ** 2 - 0.3 * (u / (w + 0.01))), skin = Math.abs(up) < one * 1.6 && !fall ? 0.3 : 0;
        const l = fall ? 0.62 + 0.38 * c.hash(y - Math.floor(t * 70), 2) : 0.34 + 0.4 * side + 0.16 * grain + skin, m = c.clamp((l - 0.72) * 1.6);
        lum[i] = c.clamp(l); r[i] = c.mix(S[0] * (0.5 + 0.5 * l), 255, m); g[i] = c.mix(S[1] * (0.45 + 0.55 * l), 244, m); b[i] = c.mix(S[2] * (0.4 + 0.6 * l), 206, m); layer[i] = 1; depth[i] = 0.4; continue;
      }
      // Grains that bounce off the heap.
      if (running && v > 0 && U < inner && c.hash(x, y, tick >> 1) > 0.965 && Math.abs(v - (low - heap * 0.62)) < 0.07 && U < 0.13) { lum[i] = 0.7; r[i] = S[0]; g[i] = S[1]; b[i] = S[2]; layer[i] = 1; continue; }
      // Glass: bright at the rim, with a long highlight down the left and a short one on the right.
      const rim = c.clamp(1 - Math.abs(U - w) / Math.max(0.026, one * 0.9)), hl = u < 0 ? Math.exp(-(((rel - 0.74) / 0.07) ** 2)) * c.smoothstep(0.16, 0.34, a) * c.smoothstep(0.92, 0.74, a) : 0.5 * Math.exp(-(((rel - 0.82) / 0.05) ** 2)) * c.smoothstep(0.5, 0.6, a) * c.smoothstep(0.86, 0.78, a);
      const l = Math.max(rim * 0.72, hl * 0.95, U < w ? 0.055 + 0.07 * rel ** 4 : 0), m = c.clamp(hl);
      if (l > 0.02) { lum[i] = l; r[i] = c.mix(GLASS[0], 255, m); g[i] = c.mix(GLASS[1], 255, m); b[i] = c.mix(GLASS[2], 255, m); layer[i] = 0; depth[i] = 0.3; }
    }
  };
}

export default function Hourglass(props: HourglassProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const readout = useRef<HTMLSpanElement>(null), bar = useRef<HTMLDivElement>(null);
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, readout.current, bar.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div ref={bar} role="progressbar" aria-label={p.label || "Progress"} aria-valuemin={0} aria-valuemax={100} className={p.className}
      style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size" }}>
      {/* A loader ends by itself, so it needs no pause button unless it loops. */}
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} controls={p.loop && p.progress === undefined} />
      {/* Drawn without a background, the text takes the page's colour. */}
      <div aria-hidden style={{ position: "absolute", left: 0, right: 0, bottom: "4.5%", textAlign: "center", pointerEvents: "none", lineHeight: 1.15, color: p.transparent ? "currentColor" : "#F4F1EA", textShadow: p.transparent ? undefined : "0 0 6px #000, 0 0 2px #000" }}>
        <span ref={readout} style={{ display: p.value === "none" ? "none" : "block", fontFamily: "ui-monospace, Menlo, monospace", fontSize: "clamp(13px, 2.6cqw, 28px)", fontVariantNumeric: "tabular-nums", letterSpacing: "-0.02em" }}>0%</span>
        {p.label && <span style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif", fontSize: "clamp(10px, 1.4cqw, 14px)", opacity: 0.65 }}>{p.label}</span>}
      </div>
    </div>
  );
}
