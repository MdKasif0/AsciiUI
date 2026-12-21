"use client";
// AsciiUI · Yarn cat · https://asciiui.site/animations/yarn-cat
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "yarn-cat",
  name: "Yarn cat",
  job: "Interaction and states",
  use: "A cat playing with yarn while your visitor waits",
  description: "A tabby bats a ball of yarn, watches it roll off and waits for it to come back, over your own message and button. Its eyes and head follow the ball, and the ball follows the pointer, so visitors end up playing with it. For a 404, an empty basket, maintenance and back soon pages.",
  tags: ["cat", "yarn", "pet", "playful", "404", "empty state", "maintenance", "wait"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4.55,
  loopSeconds: 24,
  fps: 60,
  layers: ["Cat and floor", "Yarn"],
} as const;

export type YarnCatProps = PieceProps & {
  /** The line under the cat. Real text. */
  title?: string;
  /** A quieter line under it. */
  message?: string;
  /** Your link or button. */
  children?: ReactNode;
  /** The cat's coat. */
  fur?: string;
  /** The ball of yarn. */
  yarn?: string;
  /** The cat's eyes. */
  eyes?: string;
  ariaLabel?: string;
};

export const defaults = { title: "This page wandered off", message: "Let's get you back to something useful.", fur: "#F0913C", yarn: "#5FB7F2", eyes: "#B8E05A" };

type Live = YarnCatProps & typeof defaults;

/** Under the default look: everything in Round dots, the yarn on its own layer so a style list can set it apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const BEAT = 4, BALL = 0.078, CREAM = [255, 240, 218], NOSE = [244, 132, 132];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
const oval = (x: number, y: number, a: number, b: number) => (Math.hypot(x / a, y / b) - 1) * Math.min(a, b);
const limb = (x: number, y: number, ax: number, ay: number, bx: number, by: number, r0: number, r1: number) => { const dx = bx - ax, dy = by - ay, k = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 1e-9))); return Math.hypot(x - ax - dx * k, y - ay - dy * k) - (r0 + (r1 - r0) * k); };
const melt = (a: number, b: number, k: number) => { const h = Math.min(1, Math.max(0, 0.5 + (0.5 * (b - a)) / k)); return b + (a - b) * h - k * h * (1 - h); };

function createField() {
  let bx = 0, hold = 0, spin = 0, lastT = -1, hit = -9, vx = 0;
  return (c: FieldContext, o: Live) => {
    const { cols, rows, t, aspect, lum, r, g, b, layer, depth, pointer } = c;
    const wide = aspect * (cols / rows), words = !!(o.title || o.message || o.children), z = Math.min(1.22, wide / 1.36) * (words ? 1 : 1.1), floor = words ? 0.7 : 0.82, cx = wide / 2 + 0.07 * z;
    const F = rgb(o.fur), Y = rgb(o.yarn), E = rgb(o.eyes);

    // The game, 4 s a round: wiggle, swat, the ball rolls off, slows, and the thread brings it back to the paw.
    const q = (t / BEAT) % 1, round = Math.floor(t / BEAT) % 6, far = 0.3 + 0.14 * c.hash(round, 3, c.seed), HOME = -0.215;
    const away = q < 0.2 ? 0 : q < 0.55 ? 1 - (1 - (q - 0.2) / 0.35) ** 3 : 1 - c.smoothstep(0.58, 0.98, q), own = HOME - far * away;
    const dt = lastT < 0 || t < lastT ? 0 : Math.min(0.05, t - lastT); lastT = t;
    // The pointer takes the ball: it rolls after you, and the cat swats whenever it comes in reach.
    hold = dt ? c.clamp(hold + (pointer.inside ? 3 : -1.5) * dt) : 0;
    if (!hold) { vx = 0; bx = own; spin = (own - HOME) / BALL; }
    else { const to = pointer.inside ? c.clamp(((pointer.x / cols) * wide - cx) / z, -0.5 * wide / z, HOME + 0.02) : own, was = bx; vx += ((to - bx) * 60 - vx * 11) * dt; bx += vx * dt; if (bx > HOME + 0.02) { bx = HOME + 0.02; vx = Math.min(0, -vx * 0.4); if (t - hit > 0.7) { hit = t; vx = -2.2; } } spin += (bx - was) / BALL; }
    const swat = hold ? Math.exp(-(((t - hit - 0.06) / 0.09) ** 2)) : Math.exp(-(((q - 0.2) / 0.028) ** 2)), ready = hold ? c.smoothstep(-0.42, -0.24, bx) : c.smoothstep(0.02, 0.13, q) * (1 - c.smoothstep(0.24, 0.34, q)) + c.smoothstep(0.86, 1, q);
    const wiggle = ready * 0.008 * Math.sin(t * 17), breathe = 0.004 * Math.sin(t * 2.1), by = -BALL;

    // Where things are, in stage heights from the floor under the cat's chest. Up is negative.
    const look = c.clamp((bx - HOME) / -0.45), hx = -0.06 - 0.018 * look - 0.012 * swat + wiggle * 0.4, hy = -0.315 + 0.028 * look + 0.012 * ready + breathe, tilt = -0.1 + 0.16 * look + 0.05 * Math.sin(t * 0.9), ht = Math.cos(tilt), hs = Math.sin(tilt);
    const px = c.mix(-0.085, c.mix(-0.15, -0.225, swat), ready), py = c.mix(-0.018, c.mix(-0.2, -0.1, swat), ready), gx = c.clamp((bx - hx) * 0.055, -0.016, 0.016), gy = c.clamp((by - hy) * 0.04, 0.002, 0.01);
    const shut = Math.max(0, 1 - Math.abs(((t + 0.9) % 3.7) - 0.09) / 0.09), twitch = 0.16 * Math.max(0, Math.sin(t * 2.3)) ** 24, w1 = Math.sin(t * 2.6), w2 = Math.sin(t * 2.6 - 1.1), w3 = Math.sin(t * 2.6 - 2.2);
    const tail = [[0.33, -0.07], [0.445 + 0.01 * w1, -0.1 + 0.005 * w1], [0.485 + 0.02 * w1, -0.2], [0.455 + 0.035 * w2, -0.3], [0.485 + 0.06 * w3, -0.385 + 0.015 * w3]];
    const at = (i: number, l: number, C: readonly number[], k = 1, ly = 0) => {
      // On a light page the shading turns round: lit fur is bare paper, pupils and edges are ink.
      const dark = c.paper && depth[i] < 0.8 ? 1 - c.clamp(l) : -1;
      lum[i] = dark < 0 ? c.clamp(l) : 0.26 + 0.8 * dark; layer[i] = ly;
      r[i] = dark < 0 ? C[0] * k : c.mix(C[0], 255, dark ** 4); g[i] = dark < 0 ? C[1] * k : c.mix(C[1], 255, dark ** 4); b[i] = dark < 0 ? C[2] * k : c.mix(C[2], 255, dark ** 4);
    };

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = (((x + 0.5) / cols) * wide - cx) / z, v = ((y + 0.5) / rows - floor) / z;
      depth[i] = 0.9;
      // The ball, wound in three directions, with light from the upper left.
      const ux = (u - bx) / BALL, uy = (v - by) / BALL, d2 = ux * ux + uy * uy;
      if (d2 < 1) {
        const nz = Math.sqrt(1 - d2), cs = Math.cos(spin), sn = Math.sin(spin), a = ux * cs + uy * sn, e = -ux * sn + uy * cs, part = a + 0.35 * nz > 0.28 ? 0 : e > 0.05 ? 1 : 2;
        const wind = Math.sin((part === 0 ? e * 1.1 + a * 0.5 * nz : part === 1 ? a + e * 0.7 * nz : a * 0.7 - e + 0.4 * nz) * 12), lit = c.clamp(0.25 + 0.75 * (-0.45 * ux - 0.55 * uy + 0.7 * nz));
        depth[i] = 0.1; at(i, 0.16 + 0.84 * lit * (0.55 + 0.45 * wind), Y, (0.45 + 0.55 * lit) * (0.8 + 0.2 * wind), 1); continue;
      }
      // The cat, nearest part first: paw, head, then body, legs and tail.
      const sx2 = (u - hx) * ht + (v - hy) * hs, sy2 = -(u - hx) * hs + (v - hy) * ht, ax = Math.abs(sx2);
      const paw = melt(limb(u, v, 0.0, -0.17, c.mix(-0.055, -0.1, ready), c.mix(-0.09, -0.17, ready), 0.042, 0.032), limb(u, v, c.mix(-0.055, -0.1, ready), c.mix(-0.09, -0.17, ready), px, py, 0.032, 0.034), 0.02);
      const face = melt(oval(sx2, sy2, 0.122, 0.1), oval(sx2, sy2 - 0.042, 0.08, 0.055), 0.03);
      const lean = ax - 0.074 - (sy2 + 0.09) * -0.22 + (sx2 > 0 ? twitch * 0.12 : 0), ear = Math.max(Math.abs(lean) * 0.9 - (sy2 + 0.17) * 0.42, sy2 + 0.05), inner = Math.max(Math.abs(lean) * 0.9 - (sy2 + 0.148) * 0.36, sy2 + 0.078);
      const head = Math.min(face, ear), back = oval(u - 0.15 - wiggle, v + 0.15 + breathe, 0.2, 0.125 + breathe), rump = oval(u - 0.265 - wiggle, v + 0.125, 0.115, 0.125), chest = oval(u - 0.005, v + 0.16, 0.085, 0.115);
      const legs = Math.min(limb(u, v, 0.035, -0.12, 0.03, -0.022, 0.042, 0.03), limb(u, v, 0.03, -0.018, -0.01, -0.016, 0.026, 0.022), limb(u, v, 0.27, -0.03, 0.16, -0.022, 0.034, 0.026));
      let tl = 9; for (let k = 1; k < tail.length; k++) tl = Math.min(tl, limb(u, v, tail[k - 1][0], tail[k - 1][1], tail[k][0], tail[k][1], 0.03 - 0.003 * k, 0.027 - 0.003 * k));
      const body = melt(melt(melt(back, rump, 0.05), chest, 0.06), legs, 0.02);
      const kind = paw < 0 && (ready > 0.02 || paw < head) ? 3 : head < 0 ? 2 : body < 0 ? 1 : tl < 0 ? 4 : 0;
      if (kind) {
        const d = kind === 3 ? paw : kind === 2 ? head : kind === 1 ? body : tl, round2 = c.clamp(-d / (kind === 1 ? 0.07 : 0.035)), from = kind === 2 ? c.clamp(0.62 - sy2 * 3.2 - sx2 * 1.8) : kind === 1 ? c.clamp(0.6 - (v + 0.15) * 3.4 - (u - 0.15) * 0.7) : c.clamp(0.62 - (kind === 4 ? (u - 0.46) * 5 : 0));
        let l = 0.2 + 0.34 * round2 ** 0.6 + 0.34 * from, C: readonly number[] = F, k = 0.6 + 0.4 * from;
        // Coat: dark tabby bars that follow the body, cream on the bib, muzzle, belly, toes and tail tip.
        const bars = kind === 1 ? Math.sin((u - 0.6 * (v + 0.15) ** 2 * 9) * 62) > 0.52 && v < -0.1 && u > 0.03 : kind === 4 ? Math.sin(v * 70 + u * 12) > 0.45 && v > -0.34 : kind === 3 ? Math.sin(v * 80 + u * 30) > 0.6 && Math.hypot(u - px, v - py) > 0.05 : (sy2 < -0.045 && ax < 0.045 && Math.abs(Math.sin(ax * 105)) > 0.82 && face < 0) || (ax > 0.085 && face < 0 && Math.sin(sy2 * 110) > 0.4);
        const pale = kind === 1 ? (u < 0.0 && v > -0.23) || (v > -0.04 && u < 0.06) || (v > -0.028 && u > 0.12 && u < 0.2) : kind === 3 ? Math.hypot(u - px, v - py) < 0.036 : kind === 4 ? v < -0.35 : oval(sx2, sy2 - 0.045, 0.062, 0.042) < 0;
        if (pale) { C = CREAM; l += 0.14; } else if (bars) { l *= 0.62; k *= 0.62; }
        if (kind === 2) {
          const ex = ax - 0.047, eye = oval(ex, sy2 + 0.006, 0.031, 0.029 * (1 - 0.92 * shut));
          if (inner < 0 && face > -0.012) { C = NOSE; l = 0.5; k = 0.8; }
          if (eye < 0.007 && eye >= 0) { l = 0.08; k = 0.3; }
          if (eye < 0) { const side = sx2 < 0 ? -1 : 1, qx = sx2 - side * 0.047 - gx, qy = sy2 + 0.006 - gy; C = E; l = 0.92; k = 1; if (oval(qx, qy, 0.0135 + 0.005 * ready, 0.021) < 0) { l = 0.05; k = 0.2; } if (Math.hypot(qx + 0.007, qy + 0.009) < 0.0062) { l = 1; C = [255, 255, 255]; } }
          if (ax < 0.013 - (sy2 - 0.032) * 0.8 && sy2 > 0.03 && sy2 < 0.046) { C = NOSE; l = 0.9; k = 1; }
          if (Math.abs(Math.hypot(ax - 0.014, sy2 - 0.052) - 0.014) < 0.0035 && sy2 > 0.054) { l = 0.14; k = 0.35; }
        }
        // A dark edge where one part crosses another, so the head and paw stand clear of the body.
        if (kind === 1 && (head < 0.012 || paw < 0.009)) { l *= 0.3; k *= 0.5; }
        if (kind === 2 && paw < 0.008 && ready > 0.02) { l *= 0.35; k *= 0.5; }
        depth[i] = kind === 3 ? 0.15 : kind === 2 ? 0.25 : 0.45; at(i, l, C, k); continue;
      }
      // Whiskers, the loose thread, then the floor with soft shadows.
      const wh = ax > 0.07 && ax < 0.165 && Math.min(...[-0.1, 0.06, 0.22].map((s, n) => Math.abs(sy2 - 0.04 - (n - 1) * 0.012 - (ax - 0.07) * s))) < 0.0032;
      if (wh) { at(i, 0.5, CREAM, 0.8); depth[i] = 0.2; continue; }
      const thread = u > bx && u < 0.62 ? 0.012 + 0.012 * Math.sin(u * 21 + 0.5) * c.smoothstep(0, 0.12, u - bx) + 0.018 * c.smoothstep(0.3, 0.6, u) : 9;
      if (Math.abs(v - thread) < Math.max(0.0042, 0.55 / (rows * z))) { at(i, 0.75, Y, 0.85, 1); continue; }
      if (v > -0.004) {
        const sh = Math.max(Math.exp(-(((u - 0.15) / 0.24) ** 2) - ((v - 0.012) / 0.022) ** 2), Math.exp(-(((u - bx) / 0.075) ** 2) - ((v - 0.008) / 0.014) ** 2)), pool = Math.exp(-(((u + 0.02) / 0.62) ** 2) - (v / 0.085) ** 2);
        at(i, (0.04 + 0.26 * pool) * (1 - 0.9 * sh), [206, 178, 150], 0.75);
      }
    }
  };
}

export default function YarnCat(props: YarnCatProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A tabby cat batting a ball of yarn"} />
      {/* The message and your button are real text, sharp at any size. Without a background they take the page's colour. */}
      <div style={{ position: "absolute", left: 0, right: 0, top: "77%", display: "flex", flexDirection: "column", alignItems: "center", gap: "clamp(1px, 0.6cqw, 6px)", padding: "0 16px", textAlign: "center", fontFamily: "ui-sans-serif, system-ui, sans-serif", color: p.transparent ? "currentColor" : "#F4F1EA" }}>
        {p.title && <p style={{ margin: 0, fontSize: "clamp(14px, 2.9cqw, 30px)", fontWeight: 600, lineHeight: 1.15, letterSpacing: "-0.01em" }}>{p.title}</p>}
        {p.message && <p style={{ margin: 0, fontSize: "clamp(11px, 1.7cqw, 16px)", lineHeight: 1.35, opacity: 0.7 }}>{p.message}</p>}
        {p.children && <div style={{ marginTop: "clamp(2px, 0.8cqw, 8px)" }}>{p.children}</div>}
      </div>
    </div>
  );
}
