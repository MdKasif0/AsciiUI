"use client";
// AsciiUI · Fluid hero · https://asciiui.site/animations/fluid-hero
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "fluid-hero",
  name: "Fluid hero",
  job: "Hero backgrounds",
  use: "Live ink behind your headline",
  description: "A real fluid simulation drawn in glyphs, behind your headline. The cursor (or a finger) stirs ink through it, a tap makes a burst, and slow currents keep it moving when no one touches it.",
  tags: ["hero", "background", "interactive", "fluid", "physics"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 0,
  layers: ["Ink", "Haze"],
} as const;

export type FluidHeroProps = PieceProps & {
  /** Your headline, buttons and so on, laid over the calm area. Links and buttons stay clickable. */
  children?: ReactNode;
  /** Where your children sit. The smoke thins behind them, wherever they end up at any width; none: no thinning. */
  clearArea?: "left" | "centre" | "none";
  /** The ink's gradient, dark to light. color (your brand colour) builds one for you instead. */
  colors?: readonly string[];
  /** How much ink the cursor pours, 0 to 2. */
  ink?: number;
  /** Curl in the flow, 0 (smooth) to 2 (lots of small eddies). */
  swirl?: number;
  /** Strength of the slow currents that run when no one is stirring, 0 to 2. 0: still until touched. */
  idle?: number;
  /** How fast the ink trail cools, 0 (lingers) to 2 (gone quickly). */
  fade?: number;
  /** How thick the fluid is, 0 (runny, keeps swirling) to 2 (syrupy, settles fast). */
  viscosity?: number;
  /** A pen that draws slow loops through the fluid while no one is touching it. */
  autopilot?: boolean;
  /** A box in % of the stage ({ x, y, w, h }) where ink fades faster, so text over it stays readable. */
  safeArea?: { x: number; y: number; w: number; h: number };
  /** For screen readers: the stage is decorative, your children carry the content. */
  ariaLabel?: string;
};

export const defaults = { clearArea: "left", colors: ["#141A4A", "#4B5BFF", "#B98CFF", "#FFF0FA"], ink: 1, swirl: 1, idle: 1, fade: 1, viscosity: 1, autopilot: true } as const;

type Live = Required<Pick<FluidHeroProps, "clearArea" | "colors" | "ink" | "swirl" | "idle" | "fade" | "viscosity" | "autopilot">> & { color?: string; safeArea?: FluidHeroProps["safeArea"] };
/** The children's box as fractions of the hero: left, top, right, bottom. */
type Box = readonly [number, number, number, number];
type Touch = { x: number; y: number; inside: boolean; down: boolean };

const rgb = (h: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(h)?.[1] ?? "888888"; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const mixHex = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k);

/**
 * Stable fluids (after Jos Stam) on a grid of its own, sized to the stage's shape. The picture is marbled smoke
 * (domain-warped noise) whose coordinates ride on the flow: stir it and the marbling is dragged, folded and curled,
 * then slowly relaxes back. Strokes also leave a hot trail that cools.
 */
function createFluid() {
  let W = 0, H = 0, u = new Float32Array(0), v = u, u0 = u, v0 = u, mx = u, my = u, m0 = u, heat = u, h0 = u, p = u, div = u, curl = u, calm = u, safe = u;
  let N = new Float32Array(0), simT = 0, shape = 0, area = "", safeKey = "", last: Touch | null = null, wasDown = false, away = 0;
  const at = (x: number, y: number) => y * W + x;
  const smooth = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

  /** 1 behind the text (its box, feathered by a few percent of the width), 0 elsewhere. */
  function clearBehind(box: Box | null) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const fx = x / W, fy = y / H;
      if (!box) { calm[at(x, y)] = 0; continue; }
      const dx = Math.max(box[0] - fx, 0, fx - box[2]), dy = (Math.max(box[1] - fy, 0, fy - box[3]) * H) / W;
      calm[at(x, y)] = 1 - smooth(0, 0.12, Math.hypot(dx, dy));
    }
    area = box ? box.join() : "";
  }
  /** 1 inside the safe area (feathered), where ink cools fast; 0 elsewhere. */
  function safeIn(sa: Live["safeArea"]) {
    safeKey = sa ? `${sa.x},${sa.y},${sa.w},${sa.h}` : "";
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!sa) { safe[at(x, y)] = 0; continue; }
      const fx = (x / W) * 100, fy = (y / H) * 100, dx = Math.max(sa.x - fx, 0, fx - sa.x - sa.w), dy = Math.max(sa.y - fy, 0, fy - sa.y - sa.h);
      safe[at(x, y)] = 1 - smooth(0, 6, Math.hypot(dx, dy));
    }
  }
  function init(ratio: number) {
    const scale = Math.sqrt(12000 / ratio);
    W = Math.max(48, Math.round(scale)); H = Math.max(32, Math.round(scale * ratio));
    const n = W * H, f = () => new Float32Array(n);
    u = f(); v = f(); u0 = f(); v0 = f(); mx = f(); my = f(); m0 = f(); heat = f(); h0 = f(); p = f(); div = f(); curl = f(); calm = f(); safe = f();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { mx[at(x, y)] = x; my[at(x, y)] = y; }
    simT = 0; area = "?"; safeKey = "?";
  }
  function splat(cx: number, cy: number, fx: number, fy: number, r: number, hot: number) {
    const r2 = r * r, x0 = Math.max(1, Math.floor(cx - 3 * r)), x1 = Math.min(W - 2, Math.ceil(cx + 3 * r));
    const y0 = Math.max(1, Math.floor(cy - 3 * r)), y1 = Math.min(H - 2, Math.ceil(cy + 3 * r));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const w = Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / r2), i = at(x, y);
      u[i] += fx * w; v[i] += fy * w; heat[i] = Math.min(1.5, heat[i] + hot * w);
    }
  }
  function sample(f: Float32Array, x: number, y: number) {
    x = Math.min(W - 1.001, Math.max(0, x)); y = Math.min(H - 1.001, Math.max(0, y));
    const ix = x | 0, iy = y | 0, fx = x - ix, fy = y - iy, i = iy * W + ix;
    return (f[i] * (1 - fx) + f[i + 1] * fx) * (1 - fy) + (f[i + W] * (1 - fx) + f[i + W + 1] * fx) * fy;
  }
  function advect(out: Float32Array, src: Float32Array, dt: number, keep: number) {
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = at(x, y); out[i] = sample(src, x - dt * u0[i], y - dt * v0[i]) * keep; }
  }

  function step(dt: number, o: Live, touch: Touch, t: number) {
    // Idle: a slow, large-scale current (a drifting stream function), so the marbling keeps turning on its own.
    const tw = 7 * o.idle * dt;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = at(x, y), bx = x * 0.045 - t * 0.05, by = y * 0.06 + t * 0.065;
      u[i] += tw * Math.sin(bx) * Math.cos(by); v[i] -= tw * Math.cos(bx) * Math.sin(by) * 0.75;
    }
    // The pointer pushes the fluid along its path and leaves a hot trail; a press makes a ring-shaped burst.
    if (touch.inside && last?.inside) {
      const x = touch.x * W, y = touch.y * H, dx = (touch.x - last.x) * W, dy = (touch.y - last.y) * H, sp = Math.hypot(dx, dy);
      if (sp > 0.01) splat(x, y, dx * 22 * o.ink, dy * 22 * o.ink, W * 0.022, Math.min(0.9, sp * 0.12) * o.ink);
    }
    if (touch.down && !wasDown && touch.inside) for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      splat(touch.x * W + Math.cos(a) * 3, touch.y * H + Math.sin(a) * 3, Math.cos(a) * 220 * o.ink, Math.sin(a) * 220 * o.ink, W * 0.02, 0.8);
    }
    wasDown = touch.down; last = { ...touch };
    // Autopilot: after a second and a half with no one in, a pen draws a slow figure of eight, away from the text.
    away = touch.inside ? 0 : away + dt;
    if (o.autopilot && away > 1.5) {
      const w = (Math.PI * 2) / 14, cx = o.clearArea === "left" ? 0.7 : 0.5, rx = o.clearArea === "left" ? 0.2 : 0.32;
      const pen = (s: number) => [(cx + rx * Math.sin(w * s)) * W, (0.5 + 0.28 * Math.sin(2 * w * s) * 0.9) * H];
      const [x1, y1] = pen(t), [x0, y0] = pen(t - dt), ramp = Math.min(1, (away - 1.5) / 2);
      splat(x1, y1, (x1 - x0) * 22 * o.ink * ramp, (y1 - y0) * 22 * o.ink * ramp, W * 0.02, 0.11 * o.ink * ramp);
    }

    // Vorticity confinement: keeps the curls that make it read as liquid.
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = at(x, y); curl[i] = (v[i + 1] - v[i - 1] - u[i + W] + u[i - W]) * 0.5; }
    const eps = 26 * o.swirl * dt;
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
      const i = at(x, y), gx = Math.abs(curl[i + 1]) - Math.abs(curl[i - 1]), gy = Math.abs(curl[i + W]) - Math.abs(curl[i - W]), len = Math.hypot(gx, gy) + 1e-5;
      u[i] += (gy / len) * curl[i] * eps; v[i] -= (gx / len) * curl[i] * eps;
    }
    // Advect velocity, then make it divergence free (Jacobi pressure solve).
    u0.set(u); v0.set(v);
    const keep = 1 - 0.005 * Math.max(0, o.viscosity);
    advect(u, u0, dt, keep); advect(v, v0, dt, keep);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = at(x, y); div[i] = -0.5 * (u[i + 1] - u[i - 1] + v[i + W] - v[i - W]); p[i] = 0; }
    for (let it = 0; it < 14; it++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = at(x, y); p[i] = (div[i] + p[i - 1] + p[i + 1] + p[i - W] + p[i + W]) * 0.25; }
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = at(x, y); u[i] -= 0.5 * (p[i + 1] - p[i - 1]); v[i] -= 0.5 * (p[i + W] - p[i - W]); }
    // Carry the smoke's coordinates and the trail on the flow; the coordinates ease home over ten seconds or so.
    u0.set(u); v0.set(v);
    m0.set(mx); advect(mx, m0, dt, 1); m0.set(my); advect(my, m0, dt, 1);
    h0.set(heat); advect(heat, h0, dt, 1 - 0.03 * Math.max(0, o.fade));
    if (safeKey) for (let i = 0; i < heat.length; i++) heat[i] *= 1 - 0.12 * safe[i];
    const home = 1 - Math.exp(-dt / 9);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = at(x, y); mx[i] += (x - mx[i]) * home; my[i] += (y - my[i]) * home; }
  }

  return {
    /** Runs the simulation up to time t (at most two steps a frame) and draws it into the stage's cells. */
    draw(c: FieldContext, o: Live, touch: Touch, stops: number[][], box: Box | null) {
      const { cols, rows, aspect, lum, r, g, b, depth, layer, t, fbm } = c, ratio = rows / aspect / cols;
      if (!W || Math.abs(ratio - shape) / shape > 0.06) { shape = ratio; init(ratio); }
      if (area !== (box ? box.join() : "")) clearBehind(box);
      const sa = o.safeArea;
      if (safeKey !== (sa ? `${sa.x},${sa.y},${sa.w},${sa.h}` : "")) safeIn(sa);
      const target = Math.max(simT, t);
      for (let k = 0; k < 2 && simT + 1 / 60 <= target; k++) { simT += 1 / 60; step(1 / 60, o, touch, simT); }
      if (target - simT > 0.2) simT = target - 0.2; // after a pause, don't try to catch up

      const zoom = 1.25 / W, tt = t * 0.035;
      if (N.length !== cols * rows) N = new Float32Array(cols * rows);
      // Pass 1, marbling: noise warped by noise, read at the coordinates the flow has carried to each cell.
      for (let y = 0, i = 0; y < rows; y++) {
        const sy = ((y + 0.5) / rows) * H;
        for (let x = 0; x < cols; x++, i++) {
          const sx = ((x + 0.5) / cols) * W, px = sample(mx, sx, sy) * zoom, py = sample(my, sx, sy) * zoom * 1.15;
          const wx = fbm(px + tt, py, 1.7, 2), wy = fbm(px, py - tt, 4.1, 2);
          N[i] = fbm(px + 1.8 * wx, py + 1.8 * wy, tt * 0.5, 2); // about -0.6 to 0.6
        }
      }
      // Pass 2: contour lines through it, one cell wide however steep the field (distance = value / slope).
      for (let y = 0, i = 0; y < rows; y++) {
        const sy = ((y + 0.5) / rows) * H;
        for (let x = 0; x < cols; x++, i++) {
          const n = N[i], g = Math.sin(n * 4.6), nb = (dx: number, dy: number) => Math.sin(N[Math.min(rows - 1, Math.max(0, y + dy)) * cols + Math.min(cols - 1, Math.max(0, x + dx))] * 4.6);
          const slope = Math.hypot(nb(1, 0) - nb(-1, 0), (nb(0, 1) - nb(0, -1)) * 1.6) * 0.5, dist = Math.abs(g) / Math.max(slope, 0.02);
          const sx = ((x + 0.5) / cols) * W, q = Math.max(sample(calm, sx, sy), safeKey ? sample(safe, sx, sy) * 0.6 : 0), hot = Math.min(1, sample(heat, sx, sy));
          const vein = (1 - smooth(0.2, 0.85, dist)) * (0.45 + 0.55 * smooth(-0.25, 0.35, n)), body = smooth(0.15, 0.6, n) * 0.13;
          const base = Math.max(vein * 0.92, body) * (1 - 0.82 * q);
          const l = Math.min(1, base + hot * (0.2 + 0.6 * base) * (1 - 0.5 * q));
          lum[i] = l < 0.05 ? 0 : l; depth[i] = 1 - l; layer[i] = l > 0.05 ? 0 : 1;
          const k = Math.min(1, l * 0.9 + hot * 0.45), f = k * (stops.length - 1), s = Math.min(stops.length - 2, f | 0), m = f - s;
          r[i] = stops[s][0] + (stops[s + 1][0] - stops[s][0]) * m; g2(i, s, m);
        }
      }
      function g2(i: number, s: number, m: number) {
        g[i] = stops[s][1] + (stops[s + 1][1] - stops[s][1]) * m; b[i] = stops[s][2] + (stops[s + 1][2] - stops[s][2]) * m;
      }
    },
  };
}

export default function FluidHero(props: FluidHeroProps) {
  const p = { ...defaults, ...props };
  const latest = useRef<Live>(p), touch = useRef<Touch>({ x: 0, y: 0, inside: false, down: false });
  const hero = useRef<HTMLDivElement>(null), content = useRef<HTMLDivElement>(null), box = useRef<Box | null>(null);
  useEffect(() => { latest.current = p; });

  // Your brand colour builds the gradient: a deep shade of it, the colour, a pale tint, near white.
  const stops = useMemo(() => {
    if (!p.color) return p.colors.map(rgb);
    const c = rgb(p.color);
    return [mixHex(c, [0, 0, 0], 0.78), c, mixHex(c, [255, 255, 255], 0.55), [250, 250, 252]];
  }, [p.color, p.colors]);
  const live = useRef(stops);
  useEffect(() => { live.current = stops; }, [stops]);

  const field = useMemo(() => {
    const fluid = createFluid();
    return (c: FieldContext) => fluid.draw(c, latest.current, touch.current, live.current, box.current);
  }, []);

  // Measure where the children are, so the smoke thins behind them at every width.
  const hasContent = !!p.children && p.clearArea !== "none";
  useEffect(() => {
    const h = hero.current, el = content.current;
    if (!h || !el || !hasContent) { box.current = null; return; }
    const measure = () => {
      const a = h.getBoundingClientRect(), b = el.getBoundingClientRect(), f = (v: number, s: number) => Math.round((v / s) * 100) / 100;
      box.current = a.width && a.height ? [f(b.left - a.left, a.width), f(b.top - a.top, a.height), f(b.right - a.left, a.width), f(b.bottom - a.top, a.height)] : null;
    };
    const ro = new ResizeObserver(measure);
    ro.observe(h); ro.observe(el); measure();
    return () => ro.disconnect();
  }, [hasContent]);

  // The pointer is tracked on the whole hero, so stirring works over your text too.
  const move = (e: React.PointerEvent<HTMLDivElement>, down?: boolean) => {
    if (p.interactive === false) return;
    const box = e.currentTarget.getBoundingClientRect();
    touch.current = { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height, inside: true, down: down ?? touch.current.down };
  };
  const stage = pieceStage({ ...p, color: undefined }, meta.defaultPreset); // the colour goes into the gradient instead
  // Its own look unless a preset is chosen: a ramp with no dashes, so thin ink reads as smoke, not rules.
  if (!p.preset) Object.assign(stage, { style: p.asciiStyle ?? { style: "detailed", chars: " .:;+=xX%#@" }, outlines: 0.55, glow: p.glow ?? 0.45 });
  const align = p.clearArea === "centre" ? "center" : "flex-start";
  return (
    <div
      ref={hero}
      className={p.className}
      style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, minHeight: p.className ? undefined : "min(82svh, 560px)", background: stage.background ?? "#000", overflow: "hidden", touchAction: "pan-y" }}
      onPointerMove={(e) => move(e)} onPointerDown={(e) => move(e, true)} onPointerUp={(e) => move(e, false)}
      onPointerLeave={() => { touch.current = { ...touch.current, inside: false, down: false }; }}
    >
      <div style={{ position: "absolute", inset: 0 }}>
        <AsciiStage {...stage} interactive={false} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      </div>
      {p.children && (
        <div style={{ position: "relative", height: "100%", minHeight: "inherit", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: align, textAlign: p.clearArea === "centre" ? "center" : "left", padding: "clamp(24px, 6vw, 96px)", pointerEvents: "none" }}>
          <div ref={content} style={{ pointerEvents: "auto", maxWidth: p.clearArea === "centre" ? "40rem" : "min(36rem, 100%)" }}>{p.children}</div>
        </div>
      )}
    </div>
  );
}
