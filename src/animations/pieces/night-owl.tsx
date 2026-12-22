"use client";
// AsciiUI · Night owl · https://asciiui.site/animations/night-owl
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "night-owl",
  name: "Night owl",
  job: "Interaction and states",
  use: "An owl that watches your form and looks away from the password",
  description: "An owl on a branch keeps your visitor company through a form. Its eyes follow the caret as they type, its wings go up over them at the password field, one lifts to peek when the password is shown, and it beams or droops at the result. Two props drive it, state and look; without a state it plays them all. For sign-in, sign-up, checkout and contact forms.",
  tags: ["login", "sign in", "form", "password", "mascot", "owl", "character", "focus", "validation"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2.2,
  loopSeconds: 18,
  fps: 60,
  layers: ["Owl", "Sky"],
} as const;

type Mood = "idle" | "watch" | "hide" | "peek" | "happy" | "sad";

export type NightOwlProps = PieceProps & {
  /** What the owl does: "watch" while someone types, "hide" at a password, "peek" when it is shown, then "happy" or "sad". "demo" plays them in turn. */
  state?: "demo" | Mood;
  /** Where it looks while watching: 0 is the start of your field, 1 the end. Pass the caret's place. */
  look?: number;
  feathers?: string;
  eyes?: string;
  moon?: string;
  ariaLabel?: string;
};

export const defaults = { state: "demo" as "demo" | "idle" | "watch" | "hide" | "peek" | "happy" | "sad", look: 0.5, feathers: "#A9714B", eyes: "#FFB52E", moon: "#F3E3B8" };

type Live = NightOwlProps & typeof defaults;

/** Under the default look: everything in Round dots, the accents on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
/** The demo: when each mood starts, over 18 seconds. */
const DEMO: [number, Mood][] = [[0, "idle"], [1.2, "watch"], [6, "hide"], [9, "peek"], [11.2, "watch"], [12.6, "happy"], [15.4, "sad"], [18, "idle"]];
const NIGHT = [92, 112, 178], BARK = [124, 92, 74], CREAM = [246, 226, 190], BEAK = [255, 196, 92];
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

function createField() {
  // Every part of the pose eases to where the mood wants it: gaze, both wings, the smile, the droop.
  const pose = { gx: 0, gy: 0, left: 0, right: 0, joy: 0, low: 0 };
  let stars = new Float32Array(0), sized = 0;
  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c, wide = aspect * (cols / rows), z = Math.min(1, wide / 1.02), one = 1 / (rows * z);
    const k0 = t % 18; let q = 0; while (q < DEMO.length - 2 && k0 >= DEMO[q + 1][0]) q++;
    const mood = o.state === "demo" ? DEMO[q][1] : o.state, typed = o.state === "demo" ? c.clamp((k0 - 1.4) / 4) : c.clamp(o.look);
    const near = pointer.inside && mood === "idle", glance = Math.sin(t * 0.7) > 0.55 ? 0.7 : Math.sin(t * 0.7) < -0.7 ? -0.7 : 0;
    const want = { gx: mood === "watch" ? typed * 1.7 - 0.85 : near ? c.clamp((pointer.x / cols - 0.5) * 3, -1, 1) : mood === "idle" ? glance : mood === "peek" ? 0.2 : 0, gy: mood === "watch" ? 0.8 : near ? c.clamp((pointer.y / rows - 0.4) * 3, -1, 1) : mood === "sad" ? 0.7 : mood === "peek" ? 0.6 : 0, left: mood === "hide" || mood === "peek" ? 1 : 0, right: mood === "hide" ? 1 : mood === "peek" ? 0.52 : 0, joy: mood === "happy" ? 1 : 0, low: mood === "sad" ? 1 : 0 };
    const follow = (dt: number) => { const f = dt ? 1 - Math.exp(-dt * 9) : 1; for (const k of Object.keys(pose) as (keyof typeof pose)[]) pose[k] += (want[k] - pose[k]) * f; };
    follow(c.dt);
    const { gx, gy, left, right, joy, low } = pose;
    const hop = joy * Math.abs(Math.sin(t * 7)) * 0.022, breath = Math.sin(t * 1.9) * 0.004, tilt = gx * 0.09 + joy * 0.07 * Math.sin(t * 3.5) - low * 0.1, ct = Math.cos(tilt), st = Math.sin(tilt);
    const blinkAt = (t + 1.3) % 4.1, blink = joy > 0.4 || mood === "hide" ? 0 : Math.max(0, 1 - Math.abs(blinkAt - 0.12) / 0.1), lid = Math.max(blink, low * 0.42);
    const F = rgb(o.feathers), E = rgb(o.eyes), M = rgb(o.moon), DARK = F.map((v) => v * 0.52), HY = 0.375 - hop + low * 0.022;
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    if (sized !== cols * rows) { sized = cols * rows; stars = new Float32Array(sized); for (let i = 0; i < sized; i++) stars[i] = c.hash(i, 7) > 0.994 ? 0.3 + 0.7 * c.hash(i, 8) : 0; }
    // One wing: folded at its side it is a long oval; raised it swings in over the eye, feathers fanned.
    const wing = (u: number, v: number, side: number, up: number) => {
      const X = u * side, cx = c.mix(0.245, 0.112, up), cy = c.mix(0.66, 0.41, up) - hop, a = c.mix(0.13, -0.42, up), dx = X - cx, dy = v - cy, x = dx * Math.cos(a) + dy * Math.sin(a), y = -dx * Math.sin(a) + dy * Math.cos(a), rx = c.mix(0.078, 0.104, up), ry = c.mix(0.205, 0.15, up);
      const d = Math.hypot(x / rx, y / ry), tips = 1 + 0.07 * Math.sin(Math.atan2(y, x) * 11) * (y < 0 ? up : 1 - up); if (d > tips) return -1;
      const row = y / 0.044 + 0.35 * Math.cos((x / rx) * 7), quill = (Math.atan2(x, y + ry * 1.5) * 13 + 20) % 1, edge = up > 0.5 ? quill < 0.2 && y < ry * 0.75 : Math.abs(row - Math.round(row)) < 0.16;
      return (edge ? 0.26 : 0.5 + 0.22 * (1 - d) + (up > 0.5 ? 0.16 * (0.5 - y / ry) : 0)) * (d > tips - 0.13 ? (up > 0.5 ? 0.3 : 0.7) : 1) - 0.08 * (x / rx);
    };

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = (((x + 0.5) / cols - 0.5) * wide) / z, v = ((y + 0.5) / rows - 0.5) / z + 0.5;
      // Night: a big low moon behind the owl, its halo, stars, and a hill of trees.
      const md = Math.hypot(u + 0.2, v - 0.36), sea = 0.5 + 0.5 * c.noise2(u * 5 + 9, v * 5), glow = 0.5 * Math.exp(-Math.max(0, md - 0.42) * 6);
      if (md < 0.42) put(i, 0.66 + 0.16 * (1 - md) - (sea > 0.62 ? 0.12 : 0) - 0.1 * c.smoothstep(0.36, 0.42, md), M, 1, 0.9, 1);
      else { const s = stars[i] * (0.65 + 0.35 * Math.sin(t * 2 + i)); put(i, Math.max(0.1 + 0.1 * v, glow, s), s > glow ? [226, 232, 255] : [c.mix(NIGHT[0], M[0], glow * 1.4), c.mix(NIGHT[1], M[1], glow * 1.4), c.mix(NIGHT[2], M[2], glow * 1.4)], 1, 1, 1); }
      const wood = 0.86 - 0.05 * Math.sin(u * 2.1 + 1) - 0.035 * Math.abs(Math.sin(u * 17)) - 0.02 * Math.abs(Math.sin(u * 41 + 2)); if (v > wood) put(i, 0.16 - 0.08 * (v - wood) / 0.1, [70, 92, 128], 1, 0.8, 1);

      // The branch, knotted and lit from above, with a few leaves.
      const by = 0.845 + 0.022 * Math.sin(u * 3.2 + 0.6) + 0.006 * Math.sin(u * 19), bw = 0.034 - 0.011 * u, bd = (v - by) / bw;
      if (Math.abs(bd) < 1) put(i, 0.34 - 0.26 * bd + 0.1 * Math.sin(u * 60 + 8 * c.noise2(u * 6, bd * 2)), BARK, 1, 0.5);
      for (let n = 0; n < 7; n++) { const lx = -0.82 + n * 0.27 + 0.05 * c.hash(n, 1), side = n % 2 ? 1 : -1; if (Math.abs(lx) < 0.3) continue; const s = 0.05 * Math.sin(t * 1.3 + n), dx = u - lx, dy = v - (0.845 + side * 0.05), a = side * 0.9 + s, X = dx * Math.cos(a) + dy * Math.sin(a), Y = -dx * Math.sin(a) + dy * Math.cos(a), e = Math.hypot(X / 0.044, Y / 0.018); if (e < 1) put(i, Math.abs(Y) < one * 0.6 ? 0.3 : 0.62 - 0.2 * e, [122, 168, 104], 1, 0.45); }

      if (Math.abs(u) > 0.42) continue;
      // Body: an egg of overlapping feathers, a pale chest with rows of chevrons.
      const V = v + hop, bx = u, w = 0.262 * Math.sqrt(Math.max(0, 1 - ((V - 0.6) / 0.27) ** 2)) * (1 + breath * 3);
      if (V > 0.835 && V < 0.872 && [-0.11, 0.11].some((f) => Math.abs(u - f) < 0.048 && Math.abs(((u - f + 0.048) / 0.032) % 1 - 0.5) < 0.37)) put(i, 0.86 - (V - 0.835) * 9, BEAK, 1, 0.2);
      else if (Math.abs(bx) < w && V < 0.86) {
        const e = Math.abs(bx) / (w + 1e-3), chest = Math.hypot(bx / 0.185, (V - 0.64) / 0.23) < 1, line = (V / 0.052 - 0.32 * Math.cos((bx / 0.058) * Math.PI)) % 1, bar = line < 0.3;
        const l = 0.62 - 0.32 * e * e - 0.12 * (V - 0.5); if (chest) put(i, bar ? l * 0.62 : l + 0.2, bar ? F : CREAM, 1, 0.3); else put(i, bar ? l * 0.6 : l, F, 1, 0.3);
      }
      const lw = wing(u, v, -1, left), rw = wing(u, v, 1, right);
      if (left <= 0.12 && lw > 0) put(i, lw * 0.9, DARK.map((d) => d * 1.35), 1, 0.25); if (right <= 0.12 && rw > 0) put(i, rw * 0.9, DARK.map((d) => d * 1.35), 1, 0.25);

      // Head: turned a little towards what it is looking at, and tilted.
      const hx = u - gx * 0.018, hy = v - HY, X = hx * ct + hy * st, Y = -hx * st + hy * ct, H = Math.hypot(X / 0.268, Y / 0.215), tuft = Math.abs(Math.abs(X) - 0.19 - (Y + 0.2) * -0.32) < 0.048 * c.clamp((Y + 0.3 - low * 0.05) / 0.16) && Y < -0.06 && Y > -0.3 + low * 0.05;
      if (H < 1 || tuft) {
        const fx = Math.abs(X - gx * 0.014) - 0.116, fy = Y - 0.012 - gy * 0.008, disc = Math.hypot(fx, fy), scal = (Y / 0.04 - 0.3 * Math.cos((X / 0.05) * Math.PI) + 20) % 1 < 0.26;
        let l = 0.66 - 0.3 * H * H + 0.1 * -(Y * 2), C: readonly number[] = F; if (scal || (tuft && H > 1)) l *= 0.68;
        if (disc < 0.134) { const ray = 0.5 + 0.5 * Math.cos(Math.atan2(fy, fx) * 26); l = 0.86 - 0.14 * ray * (disc / 0.134) - (disc > 0.12 ? 0.42 : 0); C = disc > 0.12 ? DARK : CREAM; }
        put(i, l, C, 1, 0.15);
        // Eyes: a dark ring, a lit iris, a pupil that travels, two catchlights. Smiling, they close to arcs.
        const side = X > 0 ? 1 : -1, ex = X - gx * 0.014 - side * 0.116, ey = fy, ed = Math.hypot(ex, ey), px = ex - gx * 0.027, py = ey - gy * 0.022, pd = Math.hypot(px, py), top = -0.086 + lid * 0.172 + low * 0.03 * side * (ex / 0.08);
        if (joy > 0.5) { if (Math.abs(Math.hypot(ex, ey - 0.03) - 0.062) < Math.max(0.0125, one * 0.8) && ey < 0.012) put(i, 0.1, [60, 40, 34], 1, 0.1); }
        else if (ed < 0.086) {
          if (ey < top) put(i, ey > top - 0.014 ? 0.24 : 0.6, F, 1, 0.1);
          else if (ed > 0.077) put(i, 0.1, [60, 40, 34], 1, 0.1);
          else if (Math.hypot(px + 0.016, py + 0.018) < 0.0145 || Math.hypot(px - 0.014, py - 0.017) < 0.007) put(i, 1, [255, 255, 255], 1, 0.05);
          else if (pd < 0.041) put(i, 0.05, [40, 32, 40], 1, 0.05);
          else put(i, 0.72 + 0.28 * c.clamp((ey + 0.05) / 0.1) - 0.1 * (0.5 + 0.5 * Math.cos(Math.atan2(py, px) * 18)), E, 1, 0.1);
        }
        const kx = Math.abs(X - gx * 0.024), ky = Y - 0.052 - gy * 0.01; if (ky > -0.03 && ky < 0.062 && kx < 0.027 * (1 - Math.abs(ky - 0.004) / 0.06)) put(i, 0.95 - kx * 13 - (ky > 0.02 ? 0.16 : 0), BEAK, 1, 0.05);
      }
      if (left > 0.12 && lw > 0) put(i, lw * 1.12, F.map((f) => f * 1.18 + 14), 1, 0.02); if (right > 0.12 && rw > 0) put(i, rw * 1.12, F.map((f) => f * 1.18 + 14), 1, 0.02);
    }
    if (c.paper) onPaper(c);
  };
}

export default function NightOwl(props: NightOwlProps) {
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
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
    </div>
  );
}
