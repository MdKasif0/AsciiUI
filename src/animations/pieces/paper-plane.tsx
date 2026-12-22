"use client";
// AsciiUI · Paper plane · https://asciiui.site/animations/paper-plane
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AsciiStage, ease, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "paper-plane",
  name: "Paper plane",
  job: "Interaction and states",
  use: "Your visitor's message, folded into a plane and flown away",
  description: "A written sheet hangs in the morning sky. When the message is sending it folds itself, corner by corner, into a paper plane and circles while it waits; once sent it banks and flies off into the clouds, leaving its trail. If something goes wrong it comes back and unfolds, so nothing they wrote feels lost. One prop, state, runs it, and the words change with it. For contact forms, newsletters, invites and feedback.",
  tags: ["contact form", "newsletter", "send", "sent", "message", "email", "invite", "paper plane", "origami", "success"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 6.2,
  loopSeconds: 14,
  fps: 60,
  layers: ["Paper", "Sky"],
} as const;

type Step = "idle" | "sending" | "sent" | "error";

export type PaperPlaneProps = PieceProps & {
  /** Your form's state. "demo" plays all of them but the error. */
  state?: "demo" | Step;
  /** The words for each state. Real text, announced as it changes. */
  idle?: string;
  sending?: string;
  sent?: string;
  error?: string;
  /** Shown once it is sent or has failed: a link onwards, or a "Try again" button. */
  children?: ReactNode;
  paper?: string;
  ink?: string;
  sky?: string;
};

export const defaults = { state: "demo" as "demo" | "idle" | "sending" | "sent" | "error", idle: "Write to us", sending: "Sending your message", sent: "It's on its way", error: "That didn't send. Your message is still here.", paper: "#FFF6E4", ink: "#4A5AA8", sky: "#6FA8E8" };

type Live = PaperPlaneProps & typeof defaults;
type P3 = [number, number, number];

/** Under the default look: everything in Round dots, the accents on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
/** The demo: when each state starts, over 14 seconds. */
const DEMO: [number, Step][] = [[0, "idle"], [2.2, "sending"], [8.2, "sent"], [14, "idle"]];
/** The sheet's half size, how much of each half becomes the plane's body, and the time to fold. */
const A = 0.2, B = 0.27, BODY = 0.062, FOLD = 2;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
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

/** The sheet's outline once its corners are in, one half (side 1 or -1), split at the body: flat points, nose at the top. A second crease sweeps the wings back. */
const half = (sweep: number): [number, number][][] => { const w = -B + BODY * (1 + 1.9 * sweep), tip = -B + A + (2 * B - A) * 0.72 * sweep; return [[[0, -B], [BODY, w], [BODY, B], [0, B]], [[BODY, w], [A, tip], [A, B], [BODY, B]]]; };

function createField() {
  let near = new Float32Array(0), step: Step | "" = "", since = 0, folded = 0, gone = 0, told: Step | "" = "";
  return (c: FieldContext, o: Live, tell: (s: Step) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c, wide = aspect * (cols / rows), z = Math.min(1, wide / 0.95);
    let now: Step, k: number, away: number;
    if (o.state === "demo") { const at = t % 14; let q = 0; while (q < DEMO.length - 2 && at >= DEMO[q + 1][0]) q++; now = DEMO[q][1]; since = at - DEMO[q][0]; k = now === "idle" ? 0 : now === "sending" ? c.clamp(since / FOLD) : 1; away = now === "sent" ? since : 0; }
    else {
      if (step !== o.state) { const first = !step || !c.dt; step = o.state; since = first && step !== "sending" ? 9 : 0; if (first) { folded = step === "sent" ? 1 : 0; gone = step === "sent" ? 9 : 0; } } else since += c.dt;
      now = step; const open = now === "idle" || now === "error"; if (gone && open) { gone = 0; } folded = c.clamp(folded + (open ? -1 : 1) * (c.dt / FOLD) * (open ? 1.3 : 1)); if (now === "sent" && folded >= 1) gone += c.dt; k = folded; away = gone;
    }
    if (told !== now) { told = now; tell(now); }

    // The fold, in three moves: corners to the middle, the body down, the wings level. Then it turns to fly.
    const corner = ease(c.clamp(k / 0.36)) * Math.PI, body = ease(c.clamp((k - 0.34) / 0.3)) * 1.36, wing = body - ease(c.clamp((k - 0.46) / 0.24)) * 1.26, fly = ease(c.clamp((k - 0.7) / 0.3)), sweep = ease(c.clamp((k - 0.4) / 0.3)), T = t * 1.05, shake = now === "error" && since < 0.7 ? 0.02 * Math.sin(since * 40) * (1 - since / 0.7) : 0;
    /** Where the plane is: round a slow loop in front of us while it waits, then up and away. */
    const path = (w: number, off: number): P3 => { const e = Math.max(0, off), m = c.smoothstep(0, 1.3, e); return [c.mix(0.36 * Math.sin(w), -0.1 + e * 0.2 + e * e * 0.05, m), c.mix(0.36 + 0.09 * Math.sin(w * 2 + 0.5), 0.42 - e * 0.02 - e * e * 0.03, m), c.mix(0.28 - 0.28 * Math.cos(w), 0.1 + e * 0.75, m)]; };
    const here = path(T, away || -1), next = path(T + 0.05, away ? away + 0.05 : -1), head = c.clamp((next[0] - here[0]) / 0.017, -1, 1), climb = c.clamp((next[1] - here[1]) * 22, -0.5, 0.5);
    // Axes for the sheet (across, along to the tail, up from the page): facing us, then in flight, seen from above and to one side so both wings show.
    const yaw = Math.PI / 2 - head * (Math.PI / 2 - 0.42), roll = 0.3 * head - 0.25 * Math.sin(T) * (away ? 0 : 1), pitch = 0.62, cy = Math.cos(yaw), sy = Math.sin(yaw);
    const turn = ([X, Y, Z]: P3): P3 => { const y1 = Y * Math.cos(pitch) - Z * Math.sin(pitch), z1 = Y * Math.sin(pitch) + Z * Math.cos(pitch), q = climb * head; return [X * Math.cos(q) - y1 * Math.sin(q), X * Math.sin(q) + y1 * Math.cos(q), z1]; };
    const sway = 0.12 * Math.sin(t * 1.1), flat: P3[] = [[Math.cos(sway), 0, Math.sin(sway)], [0.05, 0.985, 0.17], [-Math.sin(sway), -0.17, 0.98]], cr = Math.cos(roll), sr = Math.sin(roll);
    const across: P3 = [-sy, 0, cy], air: P3[] = [turn([across[0] * cr, -sr, across[2] * cr]), turn([-cy, 0, -sy]), turn([-across[0] * sr, -cr, -across[2] * sr])];
    const ax = flat.map((q, n) => q.map((s, m) => c.mix(s, air[n][m], fly)) as P3), pos: P3 = [c.mix(0, here[0], fly) + shake, c.mix(0.4 + 0.01 * Math.sin(t * 1.4), here[1], fly), c.mix(0, here[2], fly)], size = 1.05 + 0.15 * fly;
    const PA = rgb(o.paper), IN = rgb(o.ink), SK = rgb(o.sky);
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };

    // The sky: morning haze low down, two decks of cloud drifting at their own speeds.
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows, sun = Math.exp(-(((u + 0.5) / 0.5) ** 2) - ((v - 0.86) / 0.36) ** 2);
      let l = 0.42 + 0.14 * v + 0.26 * sun, w = 0.1 + 0.2 * v + 0.5 * sun;
      for (let d = 0; d < 2; d++) { const s = 1.5 + d * 0.8, base = 0.86 - d * 0.16, X = u * s + t * (0.05 - d * 0.02) + d * 9, n = 0.6 * c.noise2(X, v * s * 2.1 + d * 4) + 0.3 * c.noise2(X * 2.4, v * s * 4.6 + 3), a = c.smoothstep(0.02, 0.3, n + (v - base) * 2.4 - Math.max(0, v - base - 0.1) * 1.1); if (a > 0) { const lit = c.clamp(0.92 + 0.24 * c.noise2(X * 2 - 0.25, v * s * 4 - 0.3) + 0.12 * sun); l = c.mix(l, lit * (d ? 0.82 : 1.02), a * 0.9); w = c.mix(w, 0.92, a); } }
      put(i, l, [c.mix(SK[0], 255, w), c.mix(SK[1], 244, w), c.mix(SK[2], 236, w)], 1, 0.9, 1);
    }
    if (near.length !== lum.length) near = new Float32Array(lum.length); near.fill(9);
    // The trail: dashes left behind, thinner with age.
    const age0 = now === "sending" || (o.state === "demo" && now === "sent") || away ? c.clamp((k - 0.9) * 10) : 0;
    if (age0) for (let n = 9; n < 90; n++) { const back = n * 0.024, off = away - back, q = path(T - (away ? Math.max(0, back - away) : back) * 1.05, off > 0 ? off : -1), wt = T - (away ? Math.max(0, back - away) : back) * 1.05, h = off > 0 ? q : path(wt, -1), e = 1.5 / (1.5 + h[2]); if (Math.floor((t - back) * 7) % 2 || (away && h[0] > here[0] - 0.12 * fly) || (o.state === "demo" ? (t % 14) - back < 3.9 : since + 9 - back < 0)) continue; const x = Math.floor(((h[0] * e * z) / wide + 0.5) * cols), y = Math.floor((0.4 + (h[1] - 0.4) * e * z + 0.01) * rows); for (const w of [0, cols, 1, cols + 1]) if (x >= 0 && y >= 0 && x < cols - 1 && y < rows - 1) { const i = y * cols + x + w, a = (1 - n / 90) * age0; lum[i] = c.mix(lum[i], 1, a); r[i] = c.mix(r[i], 255, a); g[i] = c.mix(g[i], 255, a); b[i] = c.mix(b[i], 255, a); } }

    /** One flat piece of paper: its corners on the sheet, and where they are in space. Lit by its slope, with the writing on it. */
    const face = (flatPts: [number, number][], at: (x: number, y: number) => P3, writing: boolean, tone: number) => {
      const W = flatPts.map(([x, y]) => { const [lx, ly, lz] = at(x, y), q: P3 = [0, 1, 2].map((m) => pos[m] + size * (lx * ax[0][m] + ly * ax[1][m] + lz * ax[2][m])) as P3, e = 1.5 / (1.5 + q[2]); return [((q[0] * e * z) / wide + 0.5) * cols, (0.4 + (q[1] - 0.4) * e * z) * rows, q[2], x, y, ...q]; });
      const e1 = [5, 6, 7].map((m) => W[1][m] - W[0][m]), e2 = [5, 6, 7].map((m) => W[2][m] - W[0][m]), N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], nl = Math.hypot(...N) || 1, light = Math.abs(N[0] * -0.35 + N[1] * -0.75 + N[2] * -0.55) / nl, shade = (0.6 + 0.4 * light) * tone;
      for (let q = 1; q < W.length - 1; q++) {
        const [p, s, e] = [W[0], W[q], W[q + 1]], det = (s[0] - p[0]) * (e[1] - p[1]) - (e[0] - p[0]) * (s[1] - p[1]); if (Math.abs(det) < 1e-6) continue;
        for (let y = Math.max(0, Math.floor(Math.min(p[1], s[1], e[1]))); y <= Math.min(rows - 1, Math.max(p[1], s[1], e[1])); y++) for (let x = Math.max(0, Math.floor(Math.min(p[0], s[0], e[0]))); x <= Math.min(cols - 1, Math.max(p[0], s[0], e[0])); x++) {
          const X = x + 0.5 - p[0], Y = y + 0.5 - p[1], j = (X * (e[1] - p[1]) - (e[0] - p[0]) * Y) / det, m = ((s[0] - p[0]) * Y - X * (s[1] - p[1])) / det; if (j < -0.01 || m < -0.01 || j + m > 1.01) continue;
          const i = y * cols + x, dz = p[2] + j * (s[2] - p[2]) + m * (e[2] - p[2]); if (dz > near[i] + 1e-4) continue; near[i] = dz;
          const fx = p[3] + j * (s[3] - p[3]) + m * (e[3] - p[3]), fy = p[4] + j * (s[4] - p[4]) + m * (e[4] - p[4]), row = (fy + 0.15) / 0.042, line = Math.round(row), end = line === 0 ? 0 : line > 7 ? -0.05 : 0.14 - 0.09 * c.hash(line, 3);
          const drawn = !writing || line < 0 || line > 8 || line === 7 ? 0 : Math.abs(row - line) < 0.17 && fx > -0.15 && fx < end && c.noise2(fx * 90, line * 7) > -0.45 && (now !== "idle" || line * 0.16 + (fx + 0.15) * 0.5 < since) ? 1 : 0, edge = Math.abs(fx) > A - 0.007 || Math.abs(fy) > B - 0.007;
          if (drawn) put(i, 0.6, IN, 1, 0.1); else put(i, shade - (edge ? 0.1 : 0), PA, 0.9 + 0.1 * light, 0.1);
        }
      }
    };
    /** From the flat sheet to its place once the body and wings are folded. */
    const bend = (s: number) => (x: number, y: number): P3 => { const w = Math.abs(x), q = Math.min(w, BODY), e = Math.max(0, w - BODY); return [s * (q * Math.cos(body) + e * Math.cos(wing)), y + 0.02, (q * Math.sin(body) + e * Math.sin(wing))]; };
    if (away < 6) for (const s of [1, -1]) {
      half(sweep).forEach((h, n) => face(h.map(([x, y]) => [x * s, y]), bend(s), fly < 0.3, (n ? 1 : 1 - 0.29 * body) * (s === (head >= 0 ? 1 : -1) ? 1 : 1 - 0.24 * fly)));
      // The corner: a triangle that turns over the slanted fold and lies down on the sheet.
      const cc = Math.cos(corner), sc = Math.sin(corner), D = Math.SQRT1_2;
      const over = (x: number, y: number): P3 => { const px = Math.abs(x), py = y + B, out = (px - py) * D, along = (px + py) * D, q = out * cc, up = out * sc; return corner > 3.1 ? (() => { const f = bend(s)((along - out) * D, (along + out) * D - B); return [f[0], f[1], f[2] + 0.002] as P3; })() : [s * (along + q) * D, (along - q) * D - B + 0.02, up + 0.001]; };
      if (sweep < 0.05) face([[0, -B], [A * s, -B], [A * s, -B + A]], over, corner < 1.57, corner > 1.57 ? 0.9 : 1);
    }
    // Deeper on a light page, so it holds up against white.
    if (c.paper) { for (let i = 0; i < lum.length; i++) lum[i] *= 0.68; onPaper(c); }
  };
}

export default function PaperPlane(props: PaperPlaneProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), [step, setStep] = useState<Step>(p.state === "demo" ? "idle" : p.state);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, setStep);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), now = p.state === "demo" ? step : p.state;
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: "clamp(10px, 4cqw, 44px)", display: "flex", flexDirection: "column", alignItems: "center", gap: "clamp(4px, 1cqw, 10px)", padding: "0 16px", textAlign: "center", pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>
        <p role={p.state === "demo" ? undefined : "status"} style={{ margin: 0, padding: "0.25em 0.8em", borderRadius: 8, fontSize: "clamp(13px, 2.4cqw, 25px)", fontWeight: 600, lineHeight: 1.25, letterSpacing: "-0.01em", background: p.transparent ? "rgb(255 255 255 / .88)" : "rgb(0 0 0 / .66)", color: p.transparent ? "#1C1B19" : "#FFF8EA" }}>{p[now]}</p>
        {p.children && (now === "sent" || now === "error") && <div style={{ pointerEvents: "auto" }}>{p.children}</div>}
      </div>
    </div>
  );
}
