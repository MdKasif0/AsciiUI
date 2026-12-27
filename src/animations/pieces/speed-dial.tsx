"use client";
// AsciiUI · Speed dial · https://asciiui.site/animations/speed-dial
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "speed-dial",
  name: "Speed dial",
  job: "Transitions and loaders",
  use: "A dial that races to your number and shows how it got there",
  description: "A round instrument with a lit scale and a needle with some weight to it. Feed it numbers as they come in and the needle chases them, the road behind picks up speed, and the last few seconds are drawn across its face, so a dip is seen as well as the result. For connection and page speed tests, benchmarks, scores, credit checks, live load, and anything measured against a top.",
  tags: ["speed", "gauge", "speedometer", "speed test", "score", "benchmark", "performance", "meter", "dial", "live"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5.4,
  loopSeconds: null,
  fps: 60,
  layers: ["Dial", "Needle and lights"],
} as const;

export type SpeedDialProps = PieceProps & {
  /** The number now, and the top of the scale. */
  value?: number;
  max?: number;
  unit?: string;
  label?: string;
  /** Still measuring: the needle trembles and the result isn't announced yet. */
  busy?: boolean;
  /** The words under the number once it has settled. */
  verdict?: string;
  /** Where the scale turns to the second colour, 0 to 1. */
  hot?: number;
  low?: string;
  high?: string;
  /** Runs a made-up test to your value, over and over. For a picture, not for a page. */
  demo?: boolean;
};

export const defaults = { value: 482, max: 600, unit: "Mbps", label: "Download", busy: false, verdict: "Quick enough for the whole house", hot: 0.75, low: "#38C6E8", high: "#FF5C6C", demo: false };

type Live = SpeedDialProps & typeof defaults;

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const TAU = Math.PI * 2;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** In stage heights: the middle of the dial and its size; the scale runs 250° from lower left to lower right. */
const CY = 0.525, R = 0.44, FROM = TAU * (0.25 + 55 / 360), SWEEP = TAU * (250 / 360), LOG = 72;
const STEEL = [202, 212, 228];

/** A number as it is shown: one decimal on a short scale. */
const say = (n: number, max: number) => Number(n.toFixed(max < 20 ? 1 : 0)).toLocaleString("en-US");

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

/** A test as it might go: a slow start, a surge, a dip, then steady. */
const testRun = (k: number) => k <= 0 ? 0 : (1 - Math.exp(-k * 1.5)) * (1 - 0.26 * Math.exp(-(((k - 2.1) / 0.32) ** 2)) + 0.045 * Math.sin(k * 9) * Math.exp(-k * 0.35));

function createField() {
  let needle = -1, speed = 0, road = 0, log = new Float32Array(LOG), next = 0, last = -1, was = "", on: boolean | null = null;
  return (c: FieldContext, o: Live, write: (text: string) => void, turn: (busy: boolean) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c, dt = Math.min(0.05, c.dt || 0), wide = aspect * (cols / rows), z = Math.min(1, wide / 0.95), one = 1 / (rows * z), max = o.max || 1;
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    const run = o.demo || (o.paused && o.seek !== undefined), k = t % 9.5, busy = run ? k < 5.2 : o.busy, share = c.clamp((run ? o.value * (k < 8.6 ? testRun(k - 0.3) : testRun(8.3) * (1 - c.clamp((k - 8.6) / 0.7)) ** 2) : o.value) / max);
    if (needle < 0 || !c.dt || run) needle = c.dt && !run ? 0 : share; else { speed += (share - needle) * 60 * dt; speed *= Math.exp(-dt * 9); needle = c.clamp(needle + speed * dt, 0, 1.03); }
    // The last few seconds, for the trace across the face.
    if (run) for (let q = 0; q < LOG; q++) { const at = k - (LOG - 1 - q) * 0.085; log[q] = at < 0 ? 0 : c.clamp((o.value / max) * testRun(Math.min(at, 8.3) - 0.3)); } else if (!c.dt) log = log.fill(share); else { if (last < 0 || t < last) next = t; last = t; if (t >= next) { next = t + 0.085; log.copyWithin(0, 1); log[LOG - 1] = needle; } }
    const shiver = busy ? 0.004 * Math.sin(t * 47) + 0.003 * Math.sin(t * 31) : 0, at = c.clamp(needle + shiver * Math.min(1, needle * 6), 0, 1.02), ang = FROM + at * SWEEP, ca = Math.cos(ang), sa = Math.sin(ang), A = rgb(o.low), B = rgb(o.high); road = run ? t * (0.1 + 0.5 * at) : road + dt * (0.04 + 0.75 * at);
    const text = say(run ? share * max : o.value, max); if (text !== was) { was = text; write(text); } if (busy !== on) { on = busy; turn(busy); } const tint = (q: number) => c.smoothstep(o.hot - 0.12, o.hot + 0.08, q);

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = (((x + 0.5) / cols - 0.5) * wide) / z, v = ((y + 0.5) / rows - 0.5) / z + 0.5 - CY, d = Math.hypot(u, v), a = Math.atan2(v, u), e = ((((a - FROM) % TAU) + TAU) % TAU) / SWEEP, inside = e <= 1.0001;
      if (d > R + 0.045) {
        // The road going by: streaks from behind the dial, longer and brighter the faster it goes.
        const lane = Math.floor(((a + Math.PI) / TAU) * 150), h = c.hash(lane, 1), depthAt = Math.log(d) * 1.5 - road * (0.6 + 0.8 * h) + h * 7, q = ((depthAt % 1) + 1) % 1, len = 0.05 + 0.5 * at, streak = h > 0.55 && q < len ? (1 - q / len) * (0.14 + 0.42 * at) * c.smoothstep(R + 0.05, R + 0.5, d) : 0, rim = Math.exp(-(d - R - 0.045) * 7) * 0.2 * (0.4 + at), m = tint(at) * (h > 0.7 ? 1 : 0.25);
        put(i, 0.03 + rim + streak, [c.mix(A[0], B[0], m), c.mix(A[1], B[1], m), c.mix(A[2], B[2], m)], 1, 1); continue;
      }
      if (d > R + 0.004) { const f = (d - R - 0.004) / 0.041, l = 0.2 + 0.55 * Math.max(0, Math.cos(a + 1.9)) ** 3 * (f < 0.5 ? 1 : 0.6) + 0.25 * Math.max(0, Math.cos(a - 1.2)) ** 6 + (f > 0.86 || f < 0.14 ? 0.18 : 0); put(i, l, STEEL, 0.9, 0.3); continue; }
      const face = 0.055 + 0.06 * Math.exp(-(((d - R * 0.62) / 0.12) ** 2)); put(i, face, [70, 92, 132], 1, 1);
      // The scale: a lit band up to the needle, long ticks every sixth, short ones between.
      const T = tint(e), C = [c.mix(A[0], B[0], T), c.mix(A[1], B[1], T), c.mix(A[2], B[2], T)], on = inside && e <= at;
      if (inside && d > R * 0.905 && d < R * 0.985) { const seg = (e * 42) % 1, gap = seg < 0.22; put(i, gap ? 0.05 : on ? 0.72 + 0.28 * Math.exp(-((at - e) / 0.09)) : 0.17, on ? C : [96, 112, 150], 1, on ? 0.35 : 1, on && !gap ? 1 : 0); }
      else if (inside && d > R * 0.8 && d < R * 0.875) { const n6 = Math.abs(e * 6 - Math.round(e * 6)) * (SWEEP / 6) * d, n30 = Math.abs(e * 30 - Math.round(e * 30)) * (SWEEP / 30) * d; if (n6 < Math.max(0.005, one * 0.6)) put(i, 0.95, STEEL, 1, 0.34); else if (n30 < Math.max(0.0026, one * 0.5) && d > R * 0.84) put(i, 0.5, STEEL, 1, 0.34); }
      if (on && d > R * 0.7 && d < R * 0.905) { const f = 0.2 * c.smoothstep(R * 0.7, R * 0.905, d); if (f > 0.03) { lum[i] = c.clamp(lum[i] + f); r[i] = c.mix(r[i], C[0], 0.6); g[i] = c.mix(g[i], C[1], 0.6); b[i] = c.mix(b[i], C[2], 0.6); } }
      // The trace: the last few seconds, above the hub.
      const tx = (u / 0.185 + 1) / 2, base = -0.075, highT = 0.13; if (tx >= 0 && tx < 1 && v < base && v > base - highT - 0.01) { const q = tx * (LOG - 1), q0 = Math.floor(q), val = c.mix(log[q0], log[Math.min(LOG - 1, q0 + 1)], q - q0), h = (base - v) / highT, m = tint(val); if (h < val) { const crest = val - h < (one * 1.6) / highT, fade = c.smoothstep(0, 0.25, tx); put(i, (crest ? 0.95 : 0.13 + 0.26 * (h / Math.max(0.05, val))) * (0.25 + 0.75 * fade), [c.mix(A[0], B[0], m), c.mix(A[1], B[1], m), c.mix(A[2], B[2], m)], 1, 0.4, crest ? 1 : 0); } else if (h < 1 && Math.floor(tx * 46) % 2 === 0 && Math.abs(h - 0.5) < one * 4) put(i, 0.16, STEEL, 1, 0.5); }
      // The needle: a blade with light trailing off it, over a capped hub.
      const al = u * ca + v * sa, ac = -u * sa + v * ca, w = c.mix(0.0155, 0.0045, c.clamp(al / (R * 0.86))); const behind = ((((ang - a) % TAU) + TAU) % TAU) / SWEEP; if (inside && behind < 0.13 && behind < at && d > 0.12 && d < R * 0.88) { const f = (1 - behind / 0.13) ** 2 * 0.32 * (d / R); lum[i] = c.clamp(lum[i] + f); const m = tint(at); r[i] = c.mix(r[i], c.mix(A[0], B[0], m), f * 1.8); g[i] = c.mix(g[i], c.mix(A[1], B[1], m), f * 1.8); b[i] = c.mix(b[i], c.mix(A[2], B[2], m), f * 1.8); }
      if (al > -0.075 && al < R * 0.86 && Math.abs(ac) < Math.max(w, one * 0.7)) put(i, 1, al < 0 ? STEEL : c.paper ? B : ac < 0 ? [255, 255, 255] : [255, 226, 220], 1, 0.05, 1);
      if (d < 0.044) put(i, d < 0.014 ? 0.9 : 0.3 + 0.45 * Math.max(0, Math.cos(a + 1.9)) + (d > 0.036 ? 0.25 : 0), STEEL, 1, 0.02);
      // A sweep of reflection on the glass.
      const gl = Math.exp(-(((u * 0.8 + v + 0.36) / 0.05) ** 2)) * (d < R * 0.97 ? 0.1 : 0); lum[i] = c.clamp(lum[i] + gl);
    }
    if (c.paper) onPaper(c); else trim(c);
  };
}

export default function SpeedDial(props: SpeedDialProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), number = useRef<HTMLSpanElement>(null), [busy, setBusy] = useState(p.demo || p.busy);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, (s) => { if (number.current) number.current.textContent = s; }, setBusy);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const z = "min(100cqh, 105.3cqw)", marks = Array.from({ length: 7 }, (_, q) => (p.max / 6) * q);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} />
      <div role="meter" aria-label={p.label} aria-valuemin={0} aria-valuemax={p.max} aria-valuenow={Math.min(p.max, p.value)} aria-valuetext={`${say(p.value, p.max)} ${p.unit}${!busy && p.verdict ? `. ${p.verdict}` : ""}`} aria-busy={busy || undefined} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />
      <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", fontVariantNumeric: "tabular-nums", color: p.transparent ? "#1C1B19" : "#F1F4FA", lineHeight: 1 }}>
        {marks.map((m, q) => { const a = FROM + (q / 6) * SWEEP; return <span key={q} style={{ position: "absolute", left: `calc(50% + ${(Math.cos(a) * R * 0.685).toFixed(4)} * ${z})`, top: `calc(50% + ${(CY - 0.5 + Math.sin(a) * R * 0.685).toFixed(4)} * ${z})`, translate: "-50% -50%", fontSize: `max(9px, calc(0.031 * ${z}))`, opacity: 0.85 }}>{say(m, p.max)}</span>; })}
        <div style={{ position: "absolute", left: "50%", top: `calc(50% + ${CY - 0.5 + 0.19} * ${z})`, translate: "-50% -50%", textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ fontSize: `calc(0.115 * ${z})`, fontWeight: 600, letterSpacing: "-0.035em" }}><span ref={number}>{say(p.value, p.max)}</span></div>
          <div style={{ marginTop: "0.35em", fontSize: `max(9.5px, calc(0.031 * ${z}))`, opacity: 0.8 }}>{p.unit}{p.label && ` · ${p.label}`}</div>
        </div>
        {p.verdict && <div style={{ position: "absolute", left: "50%", bottom: "2.6%", translate: "-50% 0", padding: "0.35em 0.8em", borderRadius: 8, background: p.transparent ? "rgb(255 255 255 / .9)" : "rgb(8 12 22 / .86)", fontSize: "clamp(10.5px, 1.6cqw, 17px)", fontWeight: 600, lineHeight: 1.2, whiteSpace: "nowrap", opacity: busy ? 0 : 1, transition: "opacity .3s" }}>{p.verdict}</div>}
      </div>
    </div>
  );
}
