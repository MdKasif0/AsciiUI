"use client";
// AsciiUI · Pendulum clock · https://asciiui.site/animations/pendulum-clock
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "pendulum-clock",
  name: "Pendulum clock",
  job: "Brand and content",
  use: "A wall clock that tells the real time, anywhere",
  description: "A long case wall clock with a brass pendulum, in a slant of window light. It shows the visitor's own time, the time in any time zone you name, or a time you set, and the pendulum swings once a second. For opening hours, contact and booking pages, remote teams and coming soon pages.",
  tags: ["clock", "time", "pendulum", "wall clock", "time zone", "opening hours", "office"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2.12,
  loopSeconds: null,
  fps: 60,
  layers: ["Wall and case", "Dial and pendulum"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type PendulumClockProps = PieceProps & {
  /** "now" for the real time, or a fixed start such as "10:09", which then ticks on. */
  time?: string;
  /** A time zone for "now", such as "Asia/Tokyo". Empty uses the visitor's own. */
  timeZone?: string;
  /** Under the clock, such as a city or "Open until 18:00". */
  label?: string;
  /** Show the second hand. */
  seconds?: boolean;
  /** Where the clock hangs across the stage, 0 (left) to 1 (right). */
  clockX?: number;
  /** The slant of window light on the wall. */
  sunlight?: boolean;
  wood?: string;
  brass?: string;
  /** Where your headline sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { time: "now", timeZone: "", label: "", seconds: true, clockX: 0.5, sunlight: true, wood: "#9A5A34", brass: "#F2C46A" };

type Live = PendulumClockProps & typeof defaults;

/** Under the default look: all in Round dots, the hands and brass on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const TAU = Math.PI * 2, DIAL_Y = 0.27, DIAL = 0.152, PIVOT = 0.4, ROD = 0.37, FACE = [244, 236, 214], INK = [40, 30, 26], WALL = [72, 84, 92], SUN = [236, 186, 120], PANE = [190, 210, 220];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };

/** Seconds since midnight: a set time, or the clock on the wall in a time zone. */
function startOf(time: string, zone: string): number {
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(time.trim());
  if (m) return +m[1] * 3600 + +m[2] * 60 + +(m[3] ?? 0);
  const now = new Date();
  try {
    const part = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZone: zone || undefined }).formatToParts(now).map((q) => [q.type, Number(q.value)]));
    return part.hour * 3600 + part.minute * 60 + part.second + now.getMilliseconds() / 1000;
  } catch { return startOf(time, ""); } // a zone the browser doesn't know: the visitor's own time
}
const spoken = (s: number) => `${Math.floor(s / 3600) % 24}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}`;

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

function createField() {
  let key = "", veil = new Float32Array(0), paper = new Float32Array(0), said = "";
  return (c: FieldContext, o: Live, host: HTMLElement | null) => {
    const { cols, rows, t, aspect, lum, r, g, b, alpha, layer, depth } = c;
    const wide = aspect * (cols / rows), one = 1 / rows, k = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (k !== key) {
      key = k; veil = new Float32Array(cols * rows); paper = new Float32Array(cols * rows);
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) paper[i] = 0.5 + 0.5 * c.fbm(((x + 0.5) / cols) * wide * 5, ((y + 0.5) / rows) * 5, 1, 3);
      veilOf(o.safeArea, cols, rows, veil);
    }
    // Paused by a play bar or a poster, the time counts from 10:09:36, so a still is the same every time.
    const real = !o.time.trim() || o.time.trim() === "now", still = o.paused && o.seek !== undefined, now = !real ? startOf(o.time, "") + t : still ? 36576 + t : startOf("now", o.timeZone);
    const words = spoken(now);
    if (words !== said) { said = words; host?.querySelector("canvas")?.setAttribute("aria-label", o.ariaLabel ?? `A pendulum wall clock showing ${words}${o.label ? `. ${o.label}` : ""}`); }
    // The second hand ticks: it jumps, overshoots a hair and settles (and is left out where nothing moves, under reduced motion). The pendulum swings over one way each second.
    const frac = now % 1, tick = Math.floor(now) + 1 - Math.exp(-frac * 26) * Math.cos(frac * 60), swing = 0.2 * Math.cos(Math.PI * now);
    const hands = [[(now / 43200) * TAU, 0.52, 0.0115], [(now / 3600) * TAU, 0.8, 0.008], ...(o.seconds && (c.dt || !real || still) ? [[(tick / 60) * TAU, 0.84, 0.0028]] : [])];
    const W = rgb(o.wood), B = rgb(o.brass), cx = c.mix(0.2, wide - 0.2, c.clamp(o.clockX)), bx = Math.sin(swing) * ROD, by = PIVOT + Math.cos(swing) * ROD;
    const put = (i: number, l: number, C: readonly number[], white = 0, ly = 0) => { lum[i] = c.clamp(l); r[i] = c.mix(C[0], 255, white); g[i] = c.mix(C[1], 255, white); b[i] = c.mix(C[2], 255, white); layer[i] = ly; };
    const inCase = (u: number, v: number) => Math.abs(u) < 0.135 && v > 0.34 && v < 0.86;
    const outline = (u: number, v: number) => Math.hypot(u, v - DIAL_Y) < DIAL + 0.033 || inCase(u, v) || (v >= 0.86 && v < 0.94 && Math.abs(u) < 0.135 - (v - 0.86) * 1.25) || (v > 0.045 && v < 0.2 && Math.abs(u) < 0.03 + Math.max(0, v - 0.06) * 0.7);

    for (let y = 0, i = 0; y < rows; y++) {
      const v = (y + 0.5) / rows;
      for (let x = 0; x < cols; x++, i++) {
        const U = ((x + 0.5) / cols) * wide, u = U - cx, d = Math.hypot(u, v - DIAL_Y);
        depth[i] = 0.9;
        if (outline(u, v)) {
          depth[i] = 0.3;
          if (d < DIAL) {
            // The dial: cream, hour marks, a fine minute ring, three hands and their cap.
            const a = Math.atan2(u, DIAL_Y - v), q = d / DIAL, hour = Math.abs(((a / TAU) * 12 + 12.5) % 1 - 0.5) * (TAU / 12) * d, quarter = Math.abs(((a / TAU) * 4 + 4.5) % 1 - 0.5) * (TAU / 4) * d;
            let ink = 0;
            if (q > 0.74 && q < 0.92 && hour < Math.max(0.0042, one * 0.5)) ink = 0.85;
            if (q > 0.68 && q < 0.92 && quarter < Math.max(0.009, one * 0.75)) ink = 1;
            for (const [th, len, w] of hands) {
              const s = Math.sin(th), k2 = Math.cos(th), along = (u * s + (DIAL_Y - v) * k2) / DIAL, off = Math.abs(u * k2 - (DIAL_Y - v) * s), taper = Math.max(w * (1 - 0.45 * c.clamp(along / len)), one * (w < 0.004 ? 0.42 : 0.62));
              if (along > (w < 0.004 ? -0.2 : -0.1) && along < len && off < taper) ink = w < 0.004 ? 2 : 1;
            }
            if (d < 0.013) { put(i, 0.95, B, 0.2, 1); continue; }
            if (ink === 2) put(i, 0.8, [214, 62, 44], 0, 1);
            else if (c.paper) put(i, ink ? 1 : 0.1 + 0.16 * q ** 3, FACE); // on a light page the face is the paper and the hands are ink
            else if (ink) put(i, 0.16 * (1.2 - ink), INK);
            else put(i, 0.94 - 0.28 * q ** 3 - 0.12 * c.clamp((u + v - DIAL_Y) / DIAL), FACE);
            continue;
          }
          if (d < DIAL + 0.014) { const s = c.clamp(0.55 - (u + (v - DIAL_Y) * 1.3) / DIAL * 0.5); put(i, 0.42 + 0.58 * s, B, s * 0.4, 1); continue; }
          // The glass door: dark inside, the rod and bob swinging in front, a slant of reflection across it.
          if (Math.abs(u) < 0.105 && v > 0.46 && v < 0.825) {
            const rx = Math.sin(swing), ry = Math.cos(swing), off = Math.abs(u * ry - (v - PIVOT) * rx), along = u * rx + (v - PIVOT) * ry, bob = Math.hypot(u - bx, v - by) / 0.046;
            if (bob < 1) { const nz = Math.sqrt(1 - bob * bob), s = c.clamp(0.75 * nz - (u - bx) * 7 - (v - by) * 9), ring = bob > 0.7 && bob < 0.8 ? -0.22 : 0; put(i, 0.36 + 0.64 * s + ring, B, c.clamp(s - 0.62) * 1.6, 1); depth[i] = 0.1; continue; }
            if (along > 0 && along < ROD && off < Math.max(0.0035, one * 0.6)) { put(i, 0.82, B, 0.15, 1); continue; }
            const sh = Math.hypot(u - bx * 0.86 - 0.016, v - by - 0.012) < 0.05 ? 0 : 1, gl = Math.abs(u * 0.8 + v - 0.6) < 0.028 || Math.abs(u * 0.8 + v - 0.672) < 0.009 ? 0.13 : 0;
            put(i, 0.07 * sh + gl, gl ? PANE : W); continue;
          }
          // Wood: grain along its length, lit from the upper left, with a bevel round the door and a turned finial.
          const grain = 0.5 + 0.5 * Math.sin(u * 150 + 5 * Math.sin(v * 7) + paper[i] * 5), door = Math.abs(u) < 0.113 && v > 0.45 && v < 0.835, rimL = !outline(u - 0.009, v - 0.009), rimR = !outline(u + 0.009, v + 0.009);
          const l = 0.34 + 0.13 * grain + (rimL ? 0.34 : 0) - (rimR ? 0.2 : 0) + (door ? (u < 0 ? -0.12 : 0.16) : 0) - 0.5 * Math.max(0, u);
          put(i, l, W, rimL ? 0.25 : 0); continue;
        }
        // The wall: plaster, a clock shadow to the lower right, and window light in four slanted panes.
        const sx = U * 0.92 + v * 0.55, pane = o.sunlight ? c.smoothstep(0, 0.02, sx - cx + 0.5) * c.smoothstep(0, 0.02, cx + 0.72 - sx) * c.smoothstep(0, 0.02, Math.abs(sx - cx - 0.11) - 0.014) * c.smoothstep(0, 0.02, v + U * 0.12 - 0.12 - 0.1 * wide / 1.78) * c.smoothstep(0, 0.02, 0.98 - v) * c.smoothstep(0, 0.02, Math.abs(v + U * 0.12 - 0.68) - 0.012) : 0;
        const leaf = pane > 0 ? c.smoothstep(-0.6, 0.8, c.noise2(sx * 4 + 0.3 * Math.sin(t * 0.9), v * 4.4 + 0.16 * Math.sin(t * 1.3 + sx * 3))) : 0;
        const shade = outline(u - 0.05, v - 0.035) ? 0.2 : 1, l = (0.085 + 0.07 * paper[i] + 0.22 * pane * (1 - 0.3 * leaf)) * shade, m = c.clamp(pane * (1 - 0.3 * leaf)) * shade;
        lum[i] = l; r[i] = c.mix(WALL[0], SUN[0], m); g[i] = c.mix(WALL[1], SUN[1], m); b[i] = c.mix(WALL[2], SUN[2], m); layer[i] = 0;
      }
    }
    if (o.safeArea) for (let i = 0; i < cols * rows; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function PendulumClock(props: PendulumClockProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), host = useRef<HTMLDivElement>(null), [, look] = useState(0);
  useEffect(() => { latest.current = p; });
  // A stopped stage (reduced motion, or paused) draws again now and then, so the clock is never left telling the wrong time.
  useEffect(() => { const id = setInterval(() => look((n) => n + 1), 5000); return () => clearInterval(id); }, []);
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, host.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div ref={host} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A pendulum wall clock"} />
      {p.label && <div aria-hidden style={{ position: "absolute", left: "clamp(12px, 3cqw, 32px)", bottom: "clamp(10px, 2.6cqw, 28px)", pointerEvents: "none", color: p.transparent ? "currentColor" : "#F4F1EA", fontFamily: "ui-sans-serif, system-ui, sans-serif", fontSize: "clamp(12px, 2cqw, 20px)" }}>{p.label}</div>}
    </div>
  );
}
