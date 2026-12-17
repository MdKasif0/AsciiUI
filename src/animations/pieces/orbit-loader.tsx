"use client";
// AsciiUI · Orbit loader · https://asciiui.site/animations/orbit-loader
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "orbit-loader",
  name: "Orbit loader",
  job: "Transitions and loaders",
  use: "A loader that shows real progress",
  description: "A tilted ring of glyphs that fills clockwise as your real progress rises, with the number in the middle. Give it progress from 0 to 1, or let it play over a duration. For boot screens, uploads and slow first loads.",
  tags: ["loader", "progress", "3d", "boot"],
  aspect: "16 / 9",
  defaultPreset: "signal",
  posterT: 2.1,
  layers: ["Ring", "Progress head"],
} as const;

export type OrbitLoaderProps = PieceProps & {
  /** 0 to 1, controlled: your real progress. Leave out to play over duration. */
  progress?: number;
  /** Seconds for a played fill. */
  duration?: number;
  /** Fill, hold and start again (for previews). */
  loop?: boolean;
  /** Shown under the number, and read by screen readers. */
  label?: string;
  /** Show the percentage in the middle. */
  showValue?: boolean;
  /** How far the ring leans back, in degrees. */
  tilt?: number;
  ink?: string;
  track?: string;
  /** Called once when progress reaches 1. */
  onDone?: () => void;
};

export const defaults = { duration: 3.2, loop: true, label: "Loading", showValue: true, tilt: 62, ink: "#F2EEE6", track: "#4A4A52" };

type Live = OrbitLoaderProps & typeof defaults;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** A played fill: quick at first, with two short stalls, like real loading. Never goes backwards. */
const played = (k: number) => Math.min(1, Math.max(0, k + 0.035 * Math.sin(k * Math.PI * 6)));

function createField() {
  let t0 = -1, done = false, flash = -1, shown = -1;
  const MAJOR = 1, MINOR = 0.15;
  return (c: FieldContext, o: Live, readout: HTMLElement | null, bar: HTMLElement | null, still: boolean) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c;
    if (t0 < 0 || t < t0) { t0 = t; done = false; flash = -1; }
    let P: number;
    if (o.progress !== undefined) P = c.clamp(o.progress);
    else if (still) P = 0.68;
    // A loop runs on the stage's own clock, so a paused stage sought to a time (the poster) shows that moment.
    else if (o.loop) { const k = t % (o.duration + 1.4); P = k >= o.duration ? 1 : played(k / o.duration); }
    else P = played(c.clamp((t - t0) / o.duration));
    if (P >= 1 && flash < 0) flash = t;
    if (P < 1) flash = -1;
    if (P >= 1 && !done) { done = true; o.onDone?.(); }
    if (P < 1 && o.loop) done = false;
    const pct = Math.floor(P * 100);
    if (pct !== shown) { shown = pct; if (readout) readout.textContent = `${pct}%`; bar?.setAttribute("aria-valuenow", String(pct)); }

    const R = Math.min(rows * 0.36, cols * aspect * 0.3), cx = cols / 2, cy = rows / 2;
    const tl = (o.tilt + 4 * Math.sin(t * 0.7)) * (Math.PI / 180), sw = 0.08 * Math.sin(t * 0.45);
    const ct = Math.cos(tl), st = Math.sin(tl), cz = Math.cos(sw), sz = Math.sin(sw);
    // View point to the ring's own space: undo the sway about z, then the lean about x.
    const local = (x: number, y: number, z: number, out: number[]) => {
      const x1 = x * cz + y * sz, y1 = -x * sz + y * cz;
      out[0] = x1; out[1] = y1 * ct + z * st; out[2] = -y1 * st + z * ct;
    };
    const q = [0, 0, 0], sdf = (x: number, y: number, z: number) => { local(x, y, z, q); return c.sdTorus(q[0], q[1], q[2], MAJOR, MINOR); };
    const ro: [number, number, number] = [0, 0, -3], rd: [number, number, number] = [0, 0, 1], n: [number, number, number] = [0, 0, 0];
    const I = rgb(o.ink), T = rgb(o.track), glowAll = flash >= 0 ? Math.exp(-(t - flash) * 2.5) : 0;
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const vx = ((x + 0.5 - cx) * aspect) / R, vy = (cy - y - 0.5) / R;
      if (vx * vx + vy * vy > 1.4) continue;
      ro[0] = vx; ro[1] = vy;
      const d = c.raymarch(ro, rd, sdf, 6);
      if (d < 0) continue;
      const pz = -3 + d;
      c.normal(sdf, vx, vy, pz, n);
      const lam = Math.max(0, -0.4 * n[0] + 0.6 * n[1] - 0.7 * n[2]);
      local(vx, vy, pz, q);
      const a = ((Math.atan2(q[0], -q[2]) / (2 * Math.PI)) + 1) % 1, gap = P - a;
      if (gap >= 0) {
        const head = gap < 0.035 && P < 1 ? 1 - gap / 0.035 : 0;
        lum[i] = Math.min(1, 0.3 + 0.7 * lam + 0.5 * head + 0.4 * glowAll);
        r[i] = I[0]; g[i] = I[1]; b[i] = I[2]; layer[i] = head > 0.2 ? 1 : 0;
      } else {
        const dash = 0.5 + 0.5 * Math.sin(a * Math.PI * 48 - t * 3);
        lum[i] = (0.08 + 0.16 * lam) * (0.55 + 0.45 * dash);
        r[i] = T[0]; g[i] = T[1]; b[i] = T[2]; layer[i] = 0;
      }
      depth[i] = c.clamp((pz + 1.2) / 2.4);
    }
  };
}

export default function OrbitLoader(props: OrbitLoaderProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const readout = useRef<HTMLSpanElement>(null), bar = useRef<HTMLDivElement>(null), still = useRef(false);
  useEffect(() => { still.current = matchMedia("(prefers-reduced-motion: reduce)").matches; }, []);
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, readout.current, bar.current, still.current);
  }, []);

  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div ref={bar} role="progressbar" aria-label={p.label} aria-valuemin={0} aria-valuemax={100} className={p.className}
      style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      {/* A loader ends by itself, so it needs no pause button unless it loops for a preview. */}
      <AsciiStage {...stage} field={field} posterT={meta.posterT} controls={p.loop && p.progress === undefined} />
      {/* Drawn without a background, the readout takes the page's text colour unless ink is changed. */}
      <div aria-hidden style={{ position: "absolute", inset: 0, display: "grid", placeContent: "center", textAlign: "center", pointerEvents: "none", color: p.transparent && p.ink === defaults.ink ? "currentColor" : p.ink }}>
        <span ref={readout} style={{ display: p.showValue ? "block" : "none", fontFamily: "ui-monospace, Menlo, monospace", fontSize: "clamp(18px, 3.2vw, 34px)", fontVariantNumeric: "tabular-nums", letterSpacing: "-0.02em" }}>0%</span>
        {p.label && <span style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif", fontSize: "clamp(11px, 1.1vw, 13px)", opacity: 0.6, marginTop: 4 }}>{p.label}</span>}
      </div>
    </div>
  );
}
