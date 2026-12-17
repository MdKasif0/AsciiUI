"use client";
// AsciiUI · Interference lab · https://asciiui.site/animations/ripple-field
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type Callout, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "ripple-field",
  name: "Interference lab",
  job: "Interaction and states",
  use: "Waves you can move, add and remove",
  description: "Two to five point sources send out circular waves, and the frame draws their sum: bright crests, blue troughs and dark lines where they cancel. Drag a source to move it, click empty space to add one, double-click a source to remove it. Labels read the wavelength and the phase difference between the first two sources. For signal, audio, physics and education brands.",
  tags: ["waves", "interference", "physics", "signal", "audio", "education", "interactive", "cursor"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 6,
  loopSeconds: 20,
  fps: 60,
  layers: ["Troughs", "Crests", "Sources"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };
/** A point in % of the stage (0 to 100). */
export type Point = { x: number; y: number };

export type RippleFieldProps = PieceProps & {
  /** Where the sources start, in % of the stage; 1 to 5 of them. */
  sources?: Point[];
  /** Distance from one crest to the next, in % of the stage's height, 3 to 25. */
  wavelength?: number;
  /** How fast waves fade as they spread, 0 (never) to 1 (quickly). */
  damping?: number;
  /** Crest colour, shown by presets that keep the piece's own colours (Signal, True colour). */
  ink?: string;
  /** Labels for the wavelength and the phase difference between the first two sources. */
  callouts?: boolean;
  /** Where your text sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { sources: [{ x: 38, y: 46 }, { x: 62, y: 54 }], wavelength: 9, damping: 0.35, ink: "#E8E5DE", callouts: true };

type Live = RippleFieldProps & typeof defaults;

const TAU = Math.PI * 2, LOOP = 20, CYCLES = 18, MAX = 5, ORBIT = 0.045, GRAB = 0.06;
/** Troughs in Round dots, crests in strokes that thicken with height, sources as rings. */
const CREST = " .-=+*#";
const LAYER_STYLES: StyleSpec[] = ["dots", CREST, " .oO"];
const TROUGH = [76, 120, 196], SOURCE = [255, 210, 122];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };

function veilOf(sa: SafeArea | undefined, cols: number, rows: number, out: Float32Array) {
  out.fill(0);
  if (!sa) return;
  const x0 = sa.x / 100, x1 = (sa.x + sa.w) / 100, y0 = sa.y / 100, y1 = (sa.y + sa.h) / 100, e = 0.06;
  for (let y = 0, i = 0; y < rows; y++) {
    const ny = (y + 0.5) / rows, vy = Math.min(Math.max(0, (ny - y0 + e) / e), Math.max(0, (y1 + e - ny) / e), 1);
    for (let x = 0; x < cols; x++, i++) { const nx = (x + 0.5) / cols; out[i] = vy * Math.min(Math.max(0, (nx - x0 + e) / e), Math.max(0, (x1 + e - nx) / e), 1); }
  }
}

/** What the labels read: the first source, the probe and the numbers, in cells. */
/** Pointer events from the wrapper, three numbers each: type, x and y as fractions of the stage. */
type Input = { q: number[] };
const DOWN = 1, MOVE = 2, UP = 3, DOUBLE = 4;

type Labels = { sx: number; sy: number; px: number; py: number; lambda: number; phase: number; n: number };

function createField(lab: Labels, input: Input) {
  // Sources, in stage units (x 0..W, y 0..1): an anchor, the orbit's strength (0 while held) and phase.
  const ax = new Float32Array(MAX), ay = new Float32Array(MAX), amp = new Float32Array(MAX), ph = new Float32Array(MAX);
  const px = new Float32Array(MAX), py = new Float32Array(MAX);
  let n = 0, startKey = "", veilKey = "", veil = new Float32Array(0);
  let grab = -1, downX = 0, downY = 0, moved = false;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, lum, r, g, b, alpha, layer, depth, pointer } = c;
    const W = (cols * aspect) / rows;
    // Start (or restart when the sources prop changes): anchors from the prop, each orbiting in its own phase.
    const sk = JSON.stringify(o.sources) + W.toFixed(3);
    if (sk !== startKey) {
      startKey = sk; n = 0;
      for (const s of (o.sources ?? []).slice(0, MAX)) { ax[n] = (c.clamp(s.x, 0, 100) / 100) * W; ay[n] = c.clamp(s.y, 0, 100) / 100; amp[n] = 1; ph[n] = n * 2.1; n++; }
      if (n === 0) { ax[0] = W / 2; ay[0] = 0.5; amp[0] = 1; n = 1; }
    }
    const vk = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (vk !== veilKey) { veilKey = vk; veil = new Float32Array(cols * rows); veilOf(o.safeArea, cols, rows, veil); }

    const dt = Math.min(0.1, Math.max(0, c.dt));
    const tt = ((c.t % LOOP) + LOOP) % LOOP, w = (TAU * tt) / LOOP;
    // Positions: anchor plus a slow orbit, one turn a loop; a released source eases back into its orbit.
    for (let k = 0; k < n; k++) {
      if (k !== grab && amp[k] < 1) amp[k] = Math.min(1, amp[k] + dt / 6);
      px[k] = ax[k] + Math.cos(w + ph[k]) * ORBIT * amp[k] * 1.4; py[k] = ay[k] + Math.sin(w * (k % 2 ? -1 : 1) + ph[k]) * ORBIT * amp[k];
    }
    // Presses come from the wrapper as a queue (a quick click can start and end between two frames):
    // press on a source to drag it, double-click it to remove it, click empty space to add one.
    const mx = (pointer.x / cols) * W, my = pointer.y / rows;
    const near = (x: number, y: number) => { let best = GRAB, k = -1; for (let s = 0; s < n; s++) { const d = Math.hypot(px[s] - x, py[s] - y); if (d < best) { best = d; k = s; } } return k; };
    for (let e = 0; e < input.q.length; e += 3) {
      const type = input.q[e], ex = input.q[e + 1] * W, ey = input.q[e + 2];
      if (type === DOWN) { downX = ex; downY = ey; moved = false; grab = near(ex, ey); }
      else if (type === MOVE) {
        if (Math.hypot(ex - downX, ey - downY) > 0.02) moved = true;
        if (grab >= 0) { amp[grab] = 0; ax[grab] = c.clamp(ex, 0, W); ay[grab] = c.clamp(ey, 0, 1); px[grab] = ax[grab]; py[grab] = ay[grab]; }
      } else if (type === UP) {
        if (grab < 0 && !moved && n < MAX) { ax[n] = ex; ay[n] = ey; amp[n] = 0; ph[n] = n * 2.1; px[n] = ex; py[n] = ey; n++; }
        grab = -1;
      } else if (type === DOUBLE) {
        const k = near(ex, ey);
        if (k >= 0 && n > 1) { for (let s = k; s < n - 1; s++) { ax[s] = ax[s + 1]; ay[s] = ay[s + 1]; amp[s] = amp[s + 1]; ph[s] = ph[s + 1]; } n--; grab = -1; }
      }
    }
    input.q.length = 0;

    const lam = c.clamp(o.wavelength, 3, 25) / 100, k = TAU / lam, damp = c.clamp(o.damping, 0, 1) * 3, wt = w * CYCLES;
    const ink = rgb(o.ink), norm = 1 / Math.sqrt(n);
    for (let y = 0, i = 0; y < rows; y++) {
      const fy = (y + 0.5) / rows;
      for (let x = 0; x < cols; x++, i++) {
        const fx = ((x + 0.5) / cols) * W;
        let v = 0, near = 9;
        for (let s = 0; s < n; s++) {
          const d = Math.hypot(fx - px[s], fy - py[s]);
          v += Math.sin(d * k - wt) / (1 + damp * d * 4);
          if (d < near) near = d;
        }
        v *= norm;
        // Crests in the ink, troughs in blue; where the waves cancel, nothing.
        const a = c.clamp(Math.abs(v) * 1.15);
        lum[i] = a * a * (3 - 2 * a);
        if (v >= 0) { r[i] = ink[0]; g[i] = ink[1]; b[i] = ink[2]; layer[i] = 1; depth[i] = 0.3; }
        else { r[i] = TROUGH[0]; g[i] = TROUGH[1]; b[i] = TROUGH[2]; layer[i] = 0; depth[i] = 0.7; }
        // The sources: a small ring around each.
        const rc = near * rows;
        if (rc < 1.25) { lum[i] = rc < 0.6 ? 1 : 0.55; r[i] = SOURCE[0]; g[i] = SOURCE[1]; b[i] = SOURCE[2]; layer[i] = 2; depth[i] = 0.1; }
        const vl = veil[i];
        if (vl) { lum[i] *= 1 - 0.6 * vl; alpha[i] = 1 - 0.72 * vl; }
      }
    }
    // Labels: the wavelength at the first source; the phase difference between sources 1 and 2 at a probe
    // (the pointer, or a point drifting between them).
    const qx = pointer.inside && !pointer.down ? mx : (px[0] + (px[1 % n] ?? px[0])) / 2 + Math.cos(w * 2) * 0.12;
    const qy = pointer.inside && !pointer.down ? my : (py[0] + (py[1 % n] ?? py[0])) / 2 + 0.16 + Math.sin(w * 2) * 0.05;
    lab.n = n; lab.sx = (px[0] / W) * cols; lab.sy = py[0] * rows; lab.px = (qx / W) * cols; lab.py = qy * rows;
    lab.lambda = lam * rows;
    const dphi = n > 1 ? ((((Math.hypot(qx - px[0], qy - py[0]) - Math.hypot(qx - px[1], qy - py[1])) * k) % TAU) + TAU) % TAU : 0;
    lab.phase = Math.round((dphi * 180) / Math.PI) % 360;
  };
}

export default function RippleField(props: RippleFieldProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const lab = useMemo<Labels>(() => ({ sx: -1, sy: -1, px: -1, py: -1, lambda: 0, phase: 0, n: 0 }), []);
  const input = useMemo<Input>(() => ({ q: [] }), []);
  const field = useMemo(() => {
    const draw = createField(lab, input);
    return (c: FieldContext) => draw(c, latest.current);
  }, [lab, input]);
  const live = p.interactive !== false && !p.paused;
  const push = (type: number) => (e: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>) => {
    if (!live || (type === MOVE && !(e.buttons & 1)) || (e.target as HTMLElement).closest("button")) return;
    const b = e.currentTarget.getBoundingClientRect();
    if (type === DOWN && "pointerId" in e) try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not an active pointer */ }
    if (input.q.length < 96) input.q.push(type, (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
  };
  const callouts = useMemo<Callout[]>(() => [
    { side: "left", anchor: () => (lab.sx >= 0 ? { x: lab.sx, y: lab.sy } : null), label: () => `λ ${lab.lambda.toFixed(1)} rows\nwavelength` },
    { side: "right", anchor: () => (lab.n > 1 && lab.px >= 0 ? { x: lab.px, y: lab.py } : null), label: () => `Δφ ${lab.phase}°\nphase, sources 1 and 2` },
  ], [lab]);
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", cursor: live ? "crosshair" : undefined }}
      onPointerDown={push(DOWN)} onPointerMove={push(MOVE)} onPointerUp={push(UP)} onDoubleClick={push(DOUBLE)}>
      <AsciiStage {...stage} style={style} field={field} callouts={callouts} annotate={p.callouts} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Circular waves from a few points overlapping into bright and dark bands"} />
    </div>
  );
}
