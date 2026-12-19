"use client";
// AsciiUI · Orbiting box · https://asciiui.site/components/orbiting-box
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const FPS = 30;
const TAU = 6.283185307179586;
type Cell = [glyph: string, opacity: number];
type V3 = [number, number, number];

const W = 66, H = 30; // drawn at half the font size, so the art takes the room of 33 x 15 characters
const ZOOM = 7.7; // rows per unit, at the middle of the cube
const EYE = 7; // how far away the viewer is: smaller exaggerates the perspective
const ORBIT = 2.15; // the satellite's distance from the middle
const LIGHT: V3 = [-2.6, 3.4, 3.6];
const RAMP = ".:-=+*#%@";
const STEPS = 8; // opacity levels, so layers of text: more is smoother

/** Sine from + - * / only, so the server and every browser draw the same frame. */
function sin(x: number) {
  const a = x - TAU * Math.floor(x / TAU + 0.5);
  const q = a * a;
  return a * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - q / 110)))));
}
const cos = (x: number) => sin(x + TAU / 4);

/**
 * One full-size text layer per opacity level, stacked in a single grid cell.
 * A frame only changes the text inside the layers, so nothing moves: no
 * layout shift, and a handful of DOM nodes instead of a span per run.
 */
function paint(rows: Cell[][]): ReactNode {
  const glyphs = rows.flat().filter(([ch]) => ch !== " ");
  const levels = glyphs.length ? [...new Set(glyphs.map(([, o]) => o))].sort((a, b) => b - a) : [1];
  return (
    <span aria-hidden="true" style={{ display: "grid" }}>
      {levels.map((o) => (
        <span key={o} data-layer="" style={{ gridArea: "1 / 1", opacity: o }}>
          {rows.map((row) => row.map(([ch, op]) => (op === o ? ch : " ".repeat([...ch].length))).join("")).join("\n")}
        </span>
      ))}
    </span>
  );
}

/** Frame counter on rAF at FPS, scaled by speed. Stops off screen and with reduced motion. */
function useTick<T extends HTMLElement>(speed: number, paused: boolean) {
  const ref = useRef<T>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 1000 / FPS) return;
      last = t;
      setTick((n) => n + speed);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(loop);
    });
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [speed, paused]);
  return [ref, tick] as const;
}

export type OrbitingBoxProps = {
  label?: string;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** How bright a point with this normal is: the light, which falls off, and a faint fill from the right. 0.1 to 1. */
function lit(p: V3, n: V3) {
  const l: V3 = [LIGHT[0] - p[0], LIGHT[1] - p[1], LIGHT[2] - p[2]], d = Math.sqrt(dot(l, l));
  const facing = Math.max(0, dot(l, n)) / d;
  return clamp(0.1 + 0.14 * Math.max(0, n[0]) + facing * (23 / (d * d)));
}

const step = (v: number) => Math.round(clamp(v) * STEPS) / STEPS;

/** A tone as a glyph and an opacity: denser and brighter together. */
const tone = (v: number, floor = 0.25): Cell => [RAMP[Math.min(RAMP.length - 1, Math.floor(v * RAMP.length))], step(floor + (1 - floor) * v)];

/** One frame: each cell looks into the scene and takes the nearest thing it sees. y is up, z is towards the viewer. */
function draw(t: number): Cell[][] {
  const ay = t * 0.03, ax = 0.5 + 0.1 * sin(t * 0.017);
  const turn = ([x, y, z]: V3): V3 => {
    const z1 = -x * sin(ay) + z * cos(ay);
    return [x * cos(ay) + z * sin(ay), y * cos(ax) - z1 * sin(ax), y * sin(ax) + z1 * cos(ax)];
  };
  const axes: V3[] = [turn([1, 0, 0]), turn([0, 1, 0]), turn([0, 0, 1])];
  const grid: Cell[][] = Array.from({ length: H }, () => Array.from({ length: W }, (): Cell => [" ", 1]));
  const depth: number[][] = Array.from({ length: H }, () => Array<number>(W).fill(-99));

  // The satellite, on an orbit tilted a little against the cube's own turn.
  const at = (a: number): V3 => {
    const x = ORBIT * cos(a), z = ORBIT * sin(a), y = 0.34 * x;
    return [x * 0.96, y - z * 0.42, z * 0.9];
  };
  const here = t * 0.055, ball = at(here), R = 0.3;

  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      // The ray through this cell. A character is 0.6 as wide as it is tall.
      const ray: V3 = [(i - (W - 1) / 2) * (0.6 / ZOOM), ((H - 1) / 2 - j) * (1 / ZOOM), -EYE];
      const o: V3 = [EYE * axes[0][2], EYE * axes[1][2], EYE * axes[2][2]]; // the eye and the ray, seen from the cube
      const d: V3 = [dot(ray, axes[0]), dot(ray, axes[1]), dot(ray, axes[2])];
      let near = -99, far = 99, face = 0;
      for (let k = 0; k < 3; k++) {
        const inv = 1 / (d[k] || 1e-9), m = (-o[k] - (inv > 0 ? 1 : -1)) * inv, n = (-o[k] + (inv > 0 ? 1 : -1)) * inv;
        if (m > near) { near = m; face = k; }
        if (n < far) far = n;
      }
      if (near < far) {
        const side = o[face] + d[face] * near > 0 ? 1 : -1;
        const p: V3 = [ray[0] * near, ray[1] * near, EYE + ray[2] * near];
        depth[j][i] = p[2];
        grid[j][i] = tone(0.86 * lit(p, [axes[face][0] * side, axes[face][1] * side, axes[face][2] * side]));
      }
    }

  // The edges you can see, as strokes over the faces. A flat stroke is "-" or "_", so a gentle slope climbs in
  // half rows; a steep one leans.
  const cell = (p: V3) => {
    const f = (EYE / (EYE - p[2])) * ZOOM;
    return [(W - 1) / 2 + (p[0] * f) / 0.6, (H - 1) / 2 - p[1] * f];
  };
  const seen = (k: number, side: number) => side * EYE * axes[k][2] > 1; // the eye is in front of this face
  for (let k = 0; k < 3; k++)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const u = (k + 1) % 3, v = (k + 2) % 3, front = Number(seen(u, a)) + Number(seen(v, b));
        if (!front) continue;
        const end = (e: number): V3 => [0, 1, 2].map((i) => a * axes[u][i] + b * axes[v][i] + e * axes[k][i]) as V3;
        const p = end(-1), q = end(1), [x0, y0] = cell(p), [x1, y1] = cell(q), dx = x1 - x0, dy = y1 - y0;
        const flat = Math.abs(dx) > Math.abs(dy) * 1.15, n = Math.max(1, Math.round(Math.abs(flat ? dx : dy)));
        for (let s = 0; s <= n; s++) {
          const m = s / n, x = Math.round(x0 + dx * m), y = y0 + dy * m, z = p[2] + (q[2] - p[2]) * m;
          const half = Math.round(y * 2) / 2, j = flat ? Math.floor(half) : Math.round(y);
          if (j < 0 || j >= H || x < 0 || x >= W) continue;
          const glyph = flat ? (half > j ? "_" : "-") : Math.abs(dx) < Math.abs(dy) * 0.4 ? "|" : dx * dy > 0 ? "\\" : "/";
          grid[j][x] = [glyph, step((front === 2 ? 0.92 : 0.6) + 0.07 * z)];
          depth[j][x] = Math.max(depth[j][x], z);
        }
      }

  // The satellite: a small lit ball.
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const f = (EYE - ball[2]) / EYE, n: V3 = [(((i - (W - 1) / 2) * 0.6) / ZOOM * f - ball[0]) / R, ((((H - 1) / 2 - j) / ZOOM) * f - ball[1]) / R, 0];
      const r2 = dot(n, n);
      if (r2 >= 1) continue;
      n[2] = Math.sqrt(1 - r2);
      if (ball[2] + n[2] * R < depth[j][i]) continue;
      depth[j][i] = ball[2] + n[2] * R;
      grid[j][i] = tone(0.2 + 0.8 * lit(ball, n), 0.4);
    }

  // The orbit: a bright trail behind the satellite that fades into a thin dotted line, kept off the cube's faces.
  for (let k = 120; k > 0; k--) {
    const p = at(here - (k / 120) * TAU), [x, y] = cell(p), i = Math.round(x), j = Math.round(y), trail = clamp(1 - k / 44);
    if (j < 0 || j >= H || i < 0 || i >= W || p[2] < depth[j][i] || (!trail && k % 2) || (trail < 0.45 && depth[j][i] > -99)) continue;
    const low = y - j;
    grid[j][i] = [trail > 0.7 ? "\u2022" : low < -0.2 ? "'" : low > 0.2 ? "." : "\u00b7", step(p[2] > 0 ? 0.4 + 0.6 * trail : 0.25 + 0.5 * trail)];
  }
  return grid;
}

/** A solid cube turning in 3D under one light, with a small moon that trails round it and slips behind. */
export default function OrbitingBox({ label = "Loading", color = "currentColor", className, speed = 1, paused = false }: OrbitingBoxProps) {
  const [ref, tick] = useTick<HTMLPreElement>(speed, paused);
  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre ref={ref} className={className} style={style} role="status" aria-label={label}>
      <span aria-hidden="true" style={{ display: "block", fontSize: "0.5em" }}>{paint(draw(tick + 24))}</span>
    </pre>
  );
}
