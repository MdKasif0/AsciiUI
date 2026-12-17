"use client";
// AsciiUI · Murmuration · https://asciiui.site/animations/murmuration
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "murmuration",
  name: "Murmuration",
  job: "Brand and content",
  use: "A flock of starlings that spells your name",
  description: "A murmuration of starlings at dusk: each bird a small stroke drawn at its heading, folding and pouring as one flock. Every cycle the flock gathers into your word, holds it for a breath, and scatters back into the sky. Your pointer is a hawk: birds near it flee in a ripple. For an about page, a launch or a brand moment.",
  tags: ["birds", "flock", "boids", "wordmark", "brand", "dusk", "nature"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 12.9,
  loopSeconds: 14,
  fps: 60,
  layers: ["Birds", "Sky and haze", "Reeds"],
} as const;

export type MurmurationProps = PieceProps & {
  /** The word the flock forms: your company's name. Short words read best (up to about 10 letters). */
  text?: string;
  /** Seconds from one formation to the next, 8 to 30 (with "auto"). */
  cycleSeconds?: number;
  /** How many birds, 600 to 1,500. */
  count?: number;
  /** When the word forms: on its own every cycle, when the pointer enters, or when the stage scrolls to the middle of the screen. */
  trigger?: "auto" | "hover" | "scroll";
  /** Called each time the word has formed. */
  onFormed?: () => void;
  ariaLabel?: string;
};

export const defaults = { text: "AsciiUI", trigger: "auto" as "auto" | "hover" | "scroll", cycleSeconds: 14, count: 900 };

type Live = MurmurationProps & typeof defaults & { own?: boolean };

/** Birds: a stroke for each heading, wings for a bird hovering in the word, a dot for the far ones. */
const BIRDS = " -/|\\v^.";
/** Under the default look: birds in their own strokes, the sky in Round dots, the reeds in Blocks. */
const LAYER_STYLES: StyleSpec[] = [BIRDS, "dots", "blocks"];
const H = 1 / 30, GATHER = 2.2, HOLD = 2.5, R = 0.05, MAXN = 1500, HORIZON = 0.86;
const NEAR = [232, 229, 222], FAR = [128, 134, 160], SUNSIDE = [246, 196, 160];
const SKY_HI = [6, 8, 20], SKY_LO = [70, 38, 48], GLOW = [214, 112, 70], REED = [24, 18, 22], REED_LIT = [96, 58, 44];

function createField() {
  const px = new Float32Array(MAXN), py = new Float32Array(MAXN), vx = new Float32Array(MAXN), vy = new Float32Array(MAXN);
  const tg = new Int32Array(MAXN), order = new Int32Array(MAXN), next = new Int32Array(MAXN);
  let key = "", wordKey = "", W = 1, gx = 1, gy = 1, head = new Int32Array(1), tx = new Float32Array(0), ty = new Float32Array(0), T = 0;
  let sky = new Float32Array(0), reedTop = new Float32Array(0), acc = new Float32Array(0), hx = new Float32Array(0), hy = new Float32Array(0), zz = new Float32Array(0);
  let n = 0, simU = -1, phase = 0, fT = 0, lastT = -1, wasIn = false, lastScroll = -1, released = false;
  const col = [0, 0, 0];

  /** The word, rasterised onto the cell grid: one target per filled cell, as few as fit the flock. */
  function word(text: string, cols: number, rows: number, aspect: number) {
    if (typeof document === "undefined") return;
    const S = 4, cv = document.createElement("canvas"), x = cv.getContext("2d", { willReadFrequently: true });
    if (!x) return;
    cv.width = cols * S; cv.height = rows * S; let cap = 0.3;
    for (let tries = 0; tries < 8; tries++, cap *= 0.88) {
      const F = (cap * rows * S) / 0.72;
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
      x.font = `700 ${F}px ui-sans-serif, system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif`;
      if (x.measureText(text).width / (rows * S) > W * 0.82) continue; // too wide for the sky: shrink and try again
      x.scale(1 / aspect, 1); x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = "#fff";
      x.fillText(text, (cv.width / 2) * aspect, rows * S * 0.42 + (cap * rows * S) / 2);
      const d = x.getImageData(0, 0, cv.width, cv.height).data, xs: number[] = [], ys: number[] = [];
      for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
        let on = 0; for (let j = 0; j < S; j++) for (let k = 0; k < S; k++) on += d[((cy * S + j) * cv.width + cx * S + k) * 4 + 3];
        if (on / (S * S * 255) > 0.42) { xs.push(((cx + 0.5) / cols) * W); ys.push((cy + 0.5) / rows); }
      }
      if (xs.length <= n * 0.9 || tries === 7) {
        // Sorted left to right, so the flock sweeps into the word rather than crossing over itself.
        const idx = xs.map((_, i) => i).sort((a, b) => xs[a] - xs[b] || ys[a] - ys[b]);
        T = idx.length; tx = new Float32Array(idx.map((i) => xs[i])); ty = new Float32Array(idx.map((i) => ys[i]));
        return;
      }
    }
  }

  /** The flock leaves the word: every bird on its letter, bursting outward and up. */
  function release(c: FieldContext) {
    let cx = 0, cy = 0;
    for (let i = 0; i < T; i++) { cx += tx[i] / T; cy += ty[i] / T; }
    for (let i = 0; i < n; i++) {
      const j = T ? Math.floor((i * T) / n) : 0, x0 = T ? tx[j] : W / 2, y0 = T ? ty[j] : 0.4;
      const dx = x0 - cx, dy = y0 - cy - 0.05, d = Math.hypot(dx, dy) || 1, a = c.hash(i, 3, c.seed) * Math.PI * 2;
      px[i] = x0; py[i] = y0; vx[i] = (dx / d) * 0.28 + Math.cos(a) * 0.08; vy[i] = (dy / d) * 0.2 + Math.sin(a) * 0.08 - 0.06;
    }
    phase = 0; released = true;
  }

  /** Where the flock is drawn to: a slow figure of eight across the sky, a whole number of turns a cycle. */
  const roost = (u: number, C: number, out: number[]) => {
    const w = (Math.PI * 2 * u) / C;
    out[0] = W * (0.5 + 0.22 * Math.sin(w) + 0.06 * Math.sin(3 * w + 1)); out[1] = 0.4 + 0.1 * Math.sin(2 * w + 0.5);
  };
  const A = [0, 0];

  /** One fixed step of the flock. g: 0 flocking, 1 gathering into the word, 2 holding it. s: progress through it. */
  function step(c: FieldContext, u: number, C: number, g: number, s: number, hawkX: number, hawkY: number, hawk: number) {
    head.fill(-1);
    for (let i = 0; i < n; i++) {
      const bx = Math.min(gx - 1, Math.max(0, (px[i] / R) | 0)), by = Math.min(gy - 1, Math.max(0, (py[i] / R) | 0)), b = by * gx + bx;
      next[i] = head[b]; head[b] = i;
    }
    roost(u, C, A);
    const flock = g === 0 ? 1 : g === 1 ? Math.max(0, 1 - s * 1.6) : 0;
    for (let i = 0; i < n; i++) {
      const x = px[i], y = py[i];
      let ax = 0, ay = 0;
      if (g === 2) {
        // Holding the word: each bird settles onto its letter.
        const j = tg[i], k = 1 - Math.exp(-H * 6);
        px[i] = x + (tx[j] - x) * k; py[i] = y + (ty[j] - y) * k; vx[i] *= 0.6; vy[i] *= 0.6;
        continue;
      }
      if (flock > 0) {
        // Seven nearest-ish neighbours, as starlings do: steer apart, line up, close in.
        let cnt = 0, sx = 0, sy = 0, mx = 0, my = 0, ux = 0, uy = 0;
        const bx = (x / R) | 0, by = (y / R) | 0;
        for (let oy = -1; oy <= 1 && cnt < 9; oy++) for (let ox = -1; ox <= 1 && cnt < 9; ox++) {
          const qx = bx + ox, qy = by + oy;
          if (qx < 0 || qy < 0 || qx >= gx || qy >= gy) continue;
          for (let q = head[qy * gx + qx]; q >= 0 && cnt < 9; q = next[q]) {
            if (q === i) continue;
            const dx = x - px[q], dy = y - py[q], d2 = dx * dx + dy * dy;
            if (d2 > R * R) continue;
            cnt++; mx += vx[q]; my += vy[q]; ux += px[q]; uy += py[q];
            if (d2 < 0.0004) { const d = Math.sqrt(d2) + 1e-4; sx += (dx / d) * (1 - d / 0.02); sy += (dy / d) * (1 - d / 0.02); }
          }
        }
        if (cnt) { ax += 2.6 * sx + 2.2 * (mx / cnt - vx[i]) + 6 * (ux / cnt - x); ay += 2.6 * sy + 2.2 * (my / cnt - vy[i]) + 6 * (uy / cnt - y); }
        // The roost pulls the whole flock along its path; each bird wanders a little on its own.
        const ph = c.hash(i, 1, c.seed) * 6.283;
        ax += 1.4 * (A[0] - x) + 0.25 * Math.sin(u * 1.3 + ph); ay += 1.4 * (A[1] - y) + 0.25 * Math.cos(u * 1.1 + ph);
        // Stay in the sky.
        if (x < 0.06) ax += (0.06 - x) * 30; if (x > W - 0.06) ax -= (x - W + 0.06) * 30;
        if (y < 0.1) ay += (0.1 - y) * 30; if (y > HORIZON - 0.12) ay -= (y - HORIZON + 0.12) * 30;
        // The hawk: birds close to it flee, hardest at its centre.
        if (hawk > 0) {
          const dx = x - hawkX, dy = y - hawkY, d = Math.hypot(dx, dy) + 1e-3;
          if (d < 0.16) { const f = hawk * 9 * (1 - d / 0.16) ** 2; ax += (dx / d) * f; ay += (dy / d) * f; }
        }
        ax *= flock; ay *= flock;
      }
      if (g === 1) {
        // Gathering: steer towards its letter, harder as the word nears.
        const j = tg[i], want = 2.5 / (1.08 - s), dvx = Math.max(-1, Math.min(1, (tx[j] - x) * want)), dvy = Math.max(-1, Math.min(1, (ty[j] - y) * want));
        ax += (dvx - vx[i]) * 5 * (1 - flock * 0.5); ay += (dvy - vy[i]) * 5 * (1 - flock * 0.5);
      }
      let nvx = vx[i] + ax * H, nvy = vy[i] + ay * H;
      const sp = Math.hypot(nvx, nvy), lo = g === 1 ? 0 : 0.16, hi = g === 1 ? 1 : 0.34;
      if (sp > hi) { nvx *= hi / sp; nvy *= hi / sp; } else if (sp < lo && sp > 0) { nvx *= lo / sp; nvy *= lo / sp; }
      vx[i] = nvx; vy[i] = nvy;
    }
    if (g !== 2) for (let i = 0; i < n; i++) { px[i] += vx[i] * H; py[i] += vy[i] * H; }
  }

  /** Each bird to a letter cell: birds sorted left to right, so the flock pours in across the word. */
  function assign() {
    for (let i = 0; i < n; i++) order[i] = i;
    order.subarray(0, n).sort((a, b) => px[a] - px[b]);
    for (let k = 0; k < n; k++) tg[order[k]] = T ? Math.floor((k * T) / n) : 0;
  }

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, lum, r, g, b, layer, depth, pointer } = c;
    const C = Math.max(8, Math.min(30, o.cycleSeconds)), free = C - GATHER - HOLD;
    const count = Math.round(Math.max(600, Math.min(MAXN, o.count)));
    const k = `${cols}x${rows}|${c.seed}`;
    if (k !== key) {
      key = k; W = (cols * aspect) / rows; wordKey = "";
      gx = Math.ceil(W / R) + 1; gy = Math.ceil(1 / R) + 1; head = new Int32Array(gx * gy);
      sky = new Float32Array(cols * rows); reedTop = new Float32Array(cols); acc = new Float32Array(cols * rows); hx = new Float32Array(cols * rows); hy = new Float32Array(cols * rows); zz = new Float32Array(cols * rows);
      // Static: the sky's grain, and how tall the reed is at each column.
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) sky[i] = c.hash(x, y, c.seed + 11);
      for (let x = 0; x < cols; x++) reedTop[x] = c.hash(x, 5, c.seed) < 0.38 ? HORIZON - 0.02 - 0.09 * c.hash(x, 6, c.seed) ** 3 - 0.04 * c.fbm(x * 0.08, 2.5, 0, 2) : 1;
    }
    const wk = `${o.text}|${count}|${key}`;
    if (wk !== wordKey) { wordKey = wk; n = count; word((o.text || " ").slice(0, 16), cols, rows, aspect); simU = -1; }

    // Hawk: your pointer, or with no pointer one seeded pass through the flock each cycle.
    let hawkX = 0, hawkY = 0, hawk = 0;
    const t = c.t;
    if (o.trigger === "auto") {
      const u = ((t % C) + C) % C;
      if (simU < 0 || u < simU - 1e-6) { release(c); simU = 0; }
      const live = u - simU < H * 3;
      while (simU + H <= u) {
        const s0 = simU + H, g0 = s0 < free ? 0 : s0 < free + GATHER ? 1 : 2;
        if (g0 === 1 && phase === 0) assign();
        if (g0 === 2 && phase !== 2 && live && o.onFormed) o.onFormed();
        phase = g0;
        if (pointer.inside && live && g0 === 0) { hawkX = (pointer.x / cols) * W; hawkY = pointer.y / rows; hawk = 1; }
        else { const hs = (s0 - free * 0.3) / 3; hawk = hs > 0 && hs < 1 ? Math.sin(hs * Math.PI) : 0; roost(s0, C, A); hawkX = A[0] + (hs - 0.5) * W * 0.6; hawkY = A[1] - 0.15 + hs * 0.3; }
        step(c, s0, C, g0, g0 === 1 ? (s0 - free) / GATHER : (s0 - free - GATHER) / HOLD, hawkX, hawkY, hawk);
        simU = s0;
      }
    } else {
      // Hover or scroll: the flock lives on its own clock and forms the word when asked.
      const dt = lastT < 0 ? 0 : Math.max(0, Math.min(0.1, t - lastT));
      lastT = t;
      if (!released) { release(c); for (let q = 0; q < 150; q++) step(c, q * H, C, 0, 0, 0, 0, 0); simU = 0; }
      const enter = o.trigger === "hover" ? pointer.inside && !wasIn : lastScroll >= 0 && (lastScroll - 0.5) * (c.scrollProgress - 0.5) <= 0 && lastScroll !== c.scrollProgress;
      wasIn = pointer.inside; lastScroll = c.scrollProgress;
      if (enter && phase === 0) { phase = 1; fT = 0; assign(); }
      for (let acc0 = simU + dt; simU + H <= acc0; simU += H) {
        if (phase) fT += H;
        if (phase === 1 && fT >= GATHER) { phase = 2; o.onFormed?.(); }
        if (phase === 2 && fT >= GATHER + HOLD) { phase = 0; release(c); for (let i = 0; i < n; i++) { px[i] = tx[tg[i]]; py[i] = ty[tg[i]]; } }
        hawk = pointer.inside && phase === 0 && o.trigger === "scroll" ? 1 : 0; hawkX = (pointer.x / cols) * W; hawkY = pointer.y / rows;
        step(c, simU, C, phase, phase === 1 ? fT / GATHER : (fT - GATHER) / HOLD, hawkX, hawkY, hawk);
      }
    }

    // Sky: dusk, warm low on the left where the sun has just gone, dark above.
    const u = o.trigger === "auto" ? ((t % C) + C) % C : simU, w = (Math.PI * 2 * u) / C, gusts = Math.round(C / 3);
    for (let y = 0, i = 0; y < rows; y++) {
      const ny = (y + 0.5) / rows, low = c.smoothstep(0.25, HORIZON, ny);
      for (let x = 0; x < cols; x++, i++) {
        const nx = (x + 0.5) / cols, sun = Math.exp(-Math.hypot((nx - 0.18) * 1.6, (ny - HORIZON) * 3.2) / 0.35);
        const l = 0.02 + 0.13 * low * low + 0.3 * sun * low, band = ny > HORIZON ? 0 : 1;
        let cr = SKY_HI[0] + (SKY_LO[0] - SKY_HI[0]) * low, cg = SKY_HI[1] + (SKY_LO[1] - SKY_HI[1]) * low, cb = SKY_HI[2] + (SKY_LO[2] - SKY_HI[2]) * low;
        cr += (GLOW[0] - cr) * sun; cg += (GLOW[1] - cg) * sun; cb += (GLOW[2] - cb) * sun;
        lum[i] = band * c.clamp(l); r[i] = cr; g[i] = cg; b[i] = cb; layer[i] = 1; depth[i] = 0.95; acc[i] = 0; hx[i] = 0; hy[i] = 0; zz[i] = 0;
      }
    }
    // Reeds: in front, swaying in gusts (a whole number a cycle), rimmed on the sun's side.
    for (let y = Math.floor(rows * (HORIZON - 0.22)); y < rows; y++) {
      const ny = (y + 0.5) / rows;
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        if (ny >= HORIZON + 0.02) { lum[i] = 0.07 + 0.05 * sky[i] * (1 - ny); r[i] = REED[0]; g[i] = REED[1]; b[i] = REED[2]; layer[i] = 2; depth[i] = 0.05; continue; }
        const lift = Math.max(0, HORIZON - ny) / 0.2, sway = lift * lift * 2.2 * (Math.sin(w * gusts + x * 0.05) + 0.4 * Math.sin(w * gusts * 2 + x * 0.13)) * (cols / 160);
        const xs = Math.round(x - sway);
        if (xs < 0 || xs >= cols || ny < reedTop[xs]) continue;
        const rim = xs > 0 && reedTop[xs - 1] > ny ? 1 : 0;
        lum[i] = 0.07 + 0.12 * rim; r[i] = rim ? REED_LIT[0] : REED[0]; g[i] = rim ? REED_LIT[1] : REED[1]; b[i] = rim ? REED_LIT[2] : REED[2]; layer[i] = 2; depth[i] = 0.1;
      }
    }

    // Birds: each lands in its cell, moved on by its speed since the last step; cells add up their birds.
    const ahead = Math.max(0, Math.min(H, (o.trigger === "auto" ? u : simU) - simU));
    for (let i = 0; i < n; i++) {
      const x = ((px[i] + vx[i] * ahead) / W) * cols, y = (py[i] + vy[i] * ahead) * rows;
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      const j = (y | 0) * cols + (x | 0), z = c.hash(i, 9, c.seed);
      if (layer[j] === 2) continue;
      acc[j] += 0.35 + 0.65 * z; hx[j] += vx[i]; hy[j] += vy[i]; zz[j] = Math.max(zz[j], z);
    }
    const wings = phase === 2 || (phase === 1 && (o.trigger === "auto" ? u - free : fT) > GATHER * 0.75);
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      if (!acc[i]) continue;
      const z = zz[i], a = Math.min(1, acc[i]), nx = (x + 0.5) / cols, sun = Math.max(0, 1 - nx * 1.6) * 0.5;
      // Near birds pale and bright, far ones bluer and dimmer through the haze; the sun's side warms them.
      for (let q = 0; q < 3; q++) col[q] = FAR[q] + (NEAR[q] - FAR[q]) * z + (SUNSIDE[q] - NEAR[q]) * sun * z;
      let glyph: number;
      if (wings) glyph = c.hash(x, y, Math.floor(u * 6)) < 0.5 ? 5 : 6;
      else if (z < 0.22 && acc[i] < 0.6) glyph = 7;
      else {
        let ang = Math.atan2(-hy[i], hx[i]);
        if (ang < 0) ang += Math.PI;
        glyph = ang < Math.PI / 8 || ang >= (Math.PI * 7) / 8 ? 1 : ang < (Math.PI * 3) / 8 ? 2 : ang < (Math.PI * 5) / 8 ? 3 : 4;
      }
      const bright = wings ? 1 : 0.55 + 0.45 * a;
      lum[i] = o.own ? glyph / 7 : c.clamp(0.35 + 0.65 * a);
      r[i] = col[0] * bright; g[i] = col[1] * bright; b[i] = col[2] * bright; layer[i] = 0; depth[i] = 0.6 - 0.5 * z;
    }
  };
}

export default function Murmuration(props: MurmurationProps) {
  const p = { ...defaults, ...props } as Live;
  const own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ ...p, own });
  useEffect(() => { latest.current = { ...p, own }; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} style={own ? LAYER_STYLES : stage.style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? `A flock of starlings at dusk that gathers into the word ${p.text}`} />
    </div>
  );
}
