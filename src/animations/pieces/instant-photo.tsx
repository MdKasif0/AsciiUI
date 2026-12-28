"use client";
// AsciiUI · Instant photo · https://asciiui.site/animations/instant-photo
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type DragEvent, type RefObject } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "instant-photo",
  name: "Instant photo",
  job: "Transitions and loaders",
  use: "An upload that develops the visitor's own picture",
  description: "Someone picks a photo, an instant camera flashes, and the print slides out and develops as the upload goes: a murky sheet, then shapes, then colour, then their real photo. The file is read in the browser and handed to you; send it, and pass back how far it has got. For profile pictures, listings, claims and any form with a photo in it.",
  tags: ["upload", "photo", "image", "file", "progress", "drop", "avatar", "camera", "form", "loader"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5.3,
  loopSeconds: null,
  fps: 60,
  layers: ["Camera", "Print"],
} as const;

export type InstantPhotoProps = PieceProps & {
  /** Called with the picture someone picked or dropped. Send it from here. */
  onFile?: (file: File) => void;
  /** How much of it has been sent, 0 to 1. Leave it out and it develops in `duration` seconds. */
  progress?: number;
  duration?: number;
  /** Something went wrong: say it here, and the picture stops and fades. */
  error?: string;
  /** Called once the picture is fully there. */
  onDone?: () => void;
  /** A picture to develop straight away, by address, for when you already have one. */
  src?: string;
  /** The words before, during and after. {file} becomes the file's name. */
  title?: string;
  note?: string;
  developing?: string;
  developingNote?: string;
  done?: string;
  doneNote?: string;
  /** What it says when the file isn't a picture. */
  wrongFile?: string;
  /** The button, before and after a photo is picked. An empty first one leaves the picking to you. */
  choose?: string;
  again?: string;
  /** The kinds of file it takes, as in an input's accept. */
  accept?: string;
  /** Ends on the real photo rather than the dots. */
  reveal?: boolean;
  /** The camera's body, its trim, and the button. */
  body?: string;
  trim?: string;
  accent?: string;
  /** Plays by itself, with a picture of its own. */
  demo?: boolean;
  ariaLabel?: string;
};

export const defaults = { title: "Add your photo", note: "Drop it here, or choose one", developing: "Developing", developingNote: "{file}", done: "There it is", doneNote: "Happy with it?", wrongFile: "That file isn't a picture", choose: "Choose a photo", again: "Use another", accept: "image/*", duration: 5, reveal: true, body: "#F4E6CC", trim: "#5B3527", accent: "#FF7A4D", demo: false };

type Live = InstantPhotoProps & typeof defaults;

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
const TAU = Math.PI * 2;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** As many cells as divide the stage evenly, so the picture reaches both edges at any width: about 5px each, smaller on a phone. */
function useCells(box: RefObject<HTMLElement | null>) {
  const [cols, setCols] = useState(0);
  useEffect(() => {
    const look = new ResizeObserver(() => {
      const css = box.current?.clientWidth ?? 0, w = Math.round(css * Math.min(2, devicePixelRatio || 1)); if (!w) return;
      const small = Math.max(1, Math.floor(w / Math.min(240, Math.max(120, css / 5))));
      setCols(Math.floor(w / (w % small <= w % (small + 1) ? small : small + 1)));
    });
    if (box.current) look.observe(box.current);
    return () => look.disconnect();
  }, [box]);
  return cols || ("auto" as const);
}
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

/* ── The picture ─────────────────────────────────────────────────────────── */

/** The visitor's picture is read at this size, cropped square. */
const SIZE = 96;
type Shot = { url: string; data: Uint8ClampedArray | null };
const blend = (a: readonly number[], b: readonly number[], k: number) => a.map((q, j) => q + (b[j] - q) * Math.min(1, Math.max(0, k)));
/** What it takes a picture of when nobody has given it one: a boat going home under a low sun. x and y run from 0 to 1. */
function boat(x: number, y: number) {
  const sea = 0.6, sun = Math.hypot(x - 0.67, y - 0.4), bx = x - 0.34, by = y - 0.74;
  let C = y < sea ? blend([38, 104, 150], [255, 184, 118], (y / sea) ** 1.4) : blend([244, 150, 98], [18, 66, 108], ((y - sea) / 0.32) ** 0.7);
  if (y < sea) {
    C = sun < 0.125 ? [255, 244, 198] : blend(C, [255, 214, 130], 0.75 * Math.exp(-((sun / 0.21) ** 2)));
    if (y > sea - 0.1 - 0.055 * Math.sin(x * 6.2 + 1.2) - 0.02 * Math.sin(x * 17)) C = [150, 104, 142]; if (y > sea - 0.045 - 0.07 * Math.sin(x * 5 + 3.6)) C = [84, 62, 112];
  } else if (Math.abs(x - 0.67) < 0.05 + (y - sea) * 0.3 && Math.sin(y * 92 + 1.6 * Math.sin(x * 38)) > 0.1) C = blend(C, [255, 236, 176], 0.9);
  if (by > 0.06 && by < 0.2 && Math.abs(bx + 0.02 * Math.sin(y * 80)) < 0.12 - by * 0.3) C = blend(C, [120, 40, 48], 0.6);
  if (by >= 0 && by < 0.062 && Math.abs(bx) < 0.175 - by * 1.1) return by < 0.016 ? [255, 246, 226] : [206, 58, 52];
  if (by > -0.5 && by < 0 && Math.abs(bx) < 0.009) return [92, 62, 52];
  if (by > -0.47 && by < -0.035 && bx > 0 && bx < 0.185 * ((by + 0.47) / 0.435) ** 0.8) return blend([255, 250, 236], [240, 206, 170], bx / 0.15);
  if (by > -0.4 && by < -0.045 && bx < 0 && bx > -0.135 * ((by + 0.4) / 0.355) ** 0.85) return blend([255, 142, 84], [226, 88, 62], -bx / 0.12);
  return C;
}

/* ── The camera and the print ────────────────────────────────────────────── */

type Phase = "idle" | "out" | "done";
/** Left alone (the demo, or a still), it takes a picture, holds it, and starts over: when it presses, how long it develops, when it clears. */
const PRESS = 1.2, TAKES = 4.4, CLEAR = 9.6, LOOP = 12, STRIPES = [[214, 74, 56], [240, 134, 52], [246, 196, 84], [62, 154, 150]], MURK = [96, 106, 92], PAPER = [255, 250, 240];
/** The print is 0.5 × 0.6 stage heights, its picture 0.43 square and a little above the middle. */
const HALF = 0.215, LIFT = 0.05;

function createField() {
  let id = "", start = 0, shown = 0, free = 0, told = "";
  return (c: FieldContext, o: Live, shot: { id: string; data: Uint8ClampedArray | null; alone: boolean; over: boolean }, tell: (phase: Phase, pct: number) => void, place: (left: number, top: number, width: number, height: number, turn: number, tall: boolean) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c, dt = Math.min(0.05, c.dt || 0), wide = aspect * (cols / rows), tall = wide < 1.2, z = Math.min(1, wide / (tall ? 0.84 : 1.6)), cx = tall ? 0 : -wide * 0.215, mid = tall ? 0.39 : 0.5;
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    /** Light falling on what is already there: brighter, and tinted by the lamp's colour. */
    const light = (i: number, l: number, C: readonly number[], tint = 0.6) => { if (l <= 0.004) return; const k = Math.min(1, l * tint * 1.6); lum[i] = Math.min(1, lum[i] + l); r[i] += (C[0] - r[i]) * k; g[i] += (C[1] - g[i]) * k; b[i] += (C[2] - b[i]) * k; };
    const each = (u0: number, u1: number, v0: number, v1: number, draw: (i: number, u: number, v: number) => void) => {
      const x0 = Math.max(0, Math.floor((u0 / wide + 0.5) * cols)), x1 = Math.min(cols - 1, Math.ceil((u1 / wide + 0.5) * cols)), y0 = Math.max(0, Math.floor(v0 * rows)), y1 = Math.min(rows - 1, Math.ceil(v1 * rows));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) draw(y * cols + x, ((x + 0.5) / cols - 0.5) * wide, (y + 0.5) / rows);
    };

    // Seconds since the button went down, how far the picture has come up, and how far the print has come loose.
    let s = (t % LOOP) - PRESS, seen = c.clamp((s - 1.4) / TAKES), gone = 0;
    if (shot.alone) { free = c.clamp((s - 1.5 - TAKES) / 0.9); gone = c.smoothstep(CLEAR, CLEAR + 0.8, s); }
    else {
      if (shot.id !== id) { id = shot.id; start = t; shown = free = 0; }
      s = !id ? -1 : c.dt ? t - start : 99;
      const to = o.error ? 0 : s < 1.4 ? 0 : c.clamp(o.progress ?? (c.dt ? (s - 1.4) / Math.max(0.1, o.duration) : 1));
      shown = c.dt ? shown + c.clamp(to - shown, -dt, dt * 1.1) : to; seen = shown; free = seen >= 1 ? (c.dt ? Math.min(1, free + dt / 0.9) : 1) : 0;
    }
    const phase: Phase = s < 0 || gone > 0.5 ? "idle" : free > 0 ? "done" : "out", pct = Math.floor(seen * 100 + 1e-6), key = `${phase}${phase === "out" ? pct : ""}`; if (key !== told) { told = key; tell(phase, pct); }
    const slide = c.smoothstep(0, 1, c.clamp((s - 0.45) / 1.5)), up = c.smoothstep(0.3, 1.5, s) * (1 - gone), loose = 1 - (1 - free) ** 3, whirr = s > 0.4 && slide < 1 && dt ? 0.0016 * Math.sin(t * 90) : 0, kick = s >= 0 ? 0.012 * Math.exp(-s * 9) * Math.sin(s * 45) : 0;
    const cam = mid + (0.006 * Math.sin(t * 1.3) * (1 - up) + kick - up * (0.49 + 0.8 * loose)) * z, slot = cam + 0.292 * z, k = z * (1 + 0.14 * loose), px1 = 1 / (rows * k), turn = -0.075 * loose * (1 + 0.5 * Math.sin(free * 9) * (1 - free));
    const px = cx - gone * wide * 0.9 + whirr, py = c.mix(slot + (slide - 0.5) * 0.6 * z, mid + 0.004 * Math.sin(t * 1.1), loose), cs = Math.cos(turn), sn = Math.sin(turn);
    place((px + sn * LIFT * k) / wide + 0.5, py - cs * LIFT * k, (HALF * 2 * k) / wide, HALF * 2 * k, turn, tall);

    // Behind it, wide sun-faded stripes sweep up from the corner and are gone before the words begin.
    const sx = tall ? -wide * 0.62 : -wide / 2, sy = tall ? 0.82 : 1.04, bands = [...STRIPES].reverse(), size = tall ? 0.72 : 1;
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows, d = (Math.hypot(u - sx, v - sy) / size - 0.42 - 0.012 * Math.sin(t * 0.5)) / 0.135, n = Math.floor(d), fade = c.clamp(1.15 - 1.3 * (tall ? c.smoothstep(0.6, 0.74, v) : c.smoothstep(-0.08, 0.13, u)) - 0.15 * c.hash(x, y, 3));
      put(i, n >= 0 && n < 6 ? (0.27 - 0.05 * (d - n) + 0.03 * (c.hash(x, y) - 0.5)) * fade : 0.03 * fade, bands[(n + 8) % 4] ?? bands[0], 1, 1);
    }

    // The print, only as far as it is out of the slot. Its picture comes up in patches: shapes first, then colour.
    if (slide > 0) each(px - 0.44 * k, px + 0.44 * k, py - 0.44 * k, py + 0.44 * k, (i, u, v) => {
      if (loose < 0.02 && v < slot) return; const dx = (u - px) / k, dy = (v - py) / k, x = dx * cs + dy * sn, y = dy * cs - dx * sn, edge = c.clamp(Math.min(0.25 - Math.abs(x), 0.3 - Math.abs(y)) / px1 + 0.5), inner = c.clamp(Math.min(HALF - Math.abs(x), HALF - Math.abs(y + LIFT)) / px1 + 0.5); if (!edge) return;
      const paper = 0.95 - 0.1 * (x + 0.25) - 0.06 * (y + 0.3); if (!inner) { if (c.paper && edge < 1) put(i, 0.6, [178, 172, 166], 1, 0.3, 1); else put(i, paper * edge, PAPER, 1, 0.3, 1); return; }
      const fx = c.clamp((x + HALF) / (HALF * 2), 0, 0.999), fy = c.clamp((y + LIFT + HALF) / (HALF * 2), 0, 0.999), n = c.clamp(0.5 + 0.75 * c.fbm(fx * 3.1 + 4, fy * 3.1, 1.5, 3)) * 0.6, come = c.smoothstep(n, n + 0.4, seen), at = (Math.floor(fy * SIZE) * SIZE + Math.floor(fx * SIZE)) * 4, D = shot.data, P = D ? [D[at], D[at + 1], D[at + 2]] : shot.alone ? boat(fx, fy) : [150, 150, 146], grey = P[0] * 0.3 + P[1] * 0.59 + P[2] * 0.11;
      const mist = 0.86 + 0.28 * c.fbm(fx * 5, fy * 5 + t * 0.12, t * 0.1, 2), C = blend(blend(MURK, [grey, grey * 0.95, grey * 0.84], c.smoothstep(0, 0.7, come)), P, c.smoothstep(0.35, 1, come)).map((q) => q * c.mix(mist, 1, come)), top = Math.max(24, ...C), sheen = Math.exp(-(((x + y * 0.5 + 0.55 - free * 1.2) / 0.05) ** 2)) * (free < 1 ? 0.5 : 0);
      if (c.paper) put(i, 1, blend(PAPER, C, inner), 1, 0.25, 1); // On a light page the picture prints in its own colours.
      else put(i, c.mix(paper, (top / 255) ** 0.8 * 0.97 + sheen, inner), blend(PAPER, C.map((q) => (q * 255) / top), inner), 1, 0.25, 1);
    });

    // The camera, seen straight on, in its own frame.
    const B = rgb(o.body), T = rgb(o.trim), A = rgb(o.accent), ready = s < 0 || up < 0.1, gx = pointer.inside ? c.clamp((pointer.x / cols - 0.5) * wide - cx, -0.4, 0.4) * 0.06 : 0, gy = pointer.inside ? c.clamp(pointer.y / rows - cam, -0.4, 0.4) * 0.06 : 0, wink = s >= 0 && s < 0.28 ? Math.sin((s / 0.28) * Math.PI) : 0, open = (shot.over ? 0.86 : 0.6) * (1 - 0.95 * wink);
    if (cam > -0.34 * z) each(cx - 0.42 * z, cx + 0.42 * z, cam - 0.28 * z, cam + 0.31 * z, (i, u, v) => {
      const x = (u - cx) / z, y = (v - cam) / z, ax = Math.abs(x), foot = 0.335 + c.smoothstep(0.15, 0.2, y) * 0.035, rim = (hw: number, y0: number, y1: number, q: number, x0 = 0) => Math.hypot(Math.max(0, Math.abs(x - x0) - hw + q), Math.max(0, y0 + q - y, y - y1 + q)) <= q;
      if (y > 0.13 && y < 0.3 && ax < foot && rim(foot, 0.1, 0.3, 0.035)) { // The foot, with the slot the print comes out of.
        const lip = y > 0.262; put(i, y > 0.236 && y < 0.264 && ax < 0.272 ? 0.05 : lip ? 0.62 - 0.2 * x : 0.42 - 0.16 * x + (y < 0.18 ? 0.12 : 0), y > 0.236 && y < 0.264 && ax < 0.272 ? [30, 20, 18] : T, lip ? 1.35 : 1.15, 0.2);
      }
      if (y < 0.17 && rim(0.335, -0.25, 0.17, 0.07)) {
        const stripe = Math.floor((y - 0.004) / 0.0262), edge = y < -0.238 || x < -0.324; put(i, (edge ? 1 : 0.9 - 0.14 * (x + 0.335) - 0.16 * (y + 0.25)) - (x > 0.318 || y > 0.158 ? 0.2 : 0), B, 1, 0.2);
        if (stripe >= 0 && stripe < 4) put(i, 0.92 - 0.2 * (x + 0.335), STRIPES[stripe], 1, 0.2);
        if (rim(0.092, -0.21, -0.108, 0.014, -0.222)) { const inside = rim(0.08, -0.199, -0.119, 0.008, -0.222); put(i, inside ? c.clamp(0.72 + (Math.floor((x + 1) / 0.0158) % 2 ? 0.12 : -0.14) - 0.5 * (y + 0.2) + 2 * wink) : 0.16, inside ? [232, 238, 246] : [60, 48, 46], 1, 0.15); }
        if (rim(0.056, -0.206, -0.122, 0.014, 0.238)) { const inside = rim(0.044, -0.195, -0.133, 0.008, 0.238), glint = Math.abs(x - 0.225 + (y + 0.165) * 0.7 + gx) < 0.009; put(i, inside ? (glint ? 0.85 : 0.3) : 0.16, inside ? [120, 156, 190] : [60, 48, 46], 1, 0.15); }
        const lamp = Math.hypot(x - 0.163, y + 0.187), red = Math.hypot(x - 0.252, y + 0.058); if (lamp < 0.0125) put(i, ready ? 1 : Math.sin(t * 7) > 0 ? 1 : 0.35, ready ? [120, 236, 130] : [255, 176, 60], 1, 0.1, 1);
        if (red < 0.043) put(i, red > 0.034 ? 0.3 : 0.86 - 0.25 * wink + 0.4 * Math.exp(-(((x - 0.241) ** 2 + (y + 0.07) ** 2) / 0.00012)) - 3 * Math.max(0, y + 0.058), red > 0.034 ? [92, 70, 62] : A, 1, 0.12);
      }
      // The lens: a ribbed ring, a pale one, then glass with blades that close as it shoots.
      const lx = x / 0.152, ly = (y - 0.002) / 0.152, d = Math.hypot(lx, ly), a = Math.atan2(ly, lx), lit = -0.6 * lx - 0.8 * ly; if (d > 1) return;
      if (d > 0.88) put(i, 0.2 + 0.24 * c.clamp(lit) + (Math.floor((a / TAU + 1) * 44) % 2 ? 0.12 : 0), [112, 98, 96], 1, 0.12); else if (d > 0.74) put(i, 0.72 + 0.28 * lit, [226, 220, 210], 1, 0.12);
      else if (d > 0.56) put(i, Math.abs(d - 0.65) < 0.035 && Math.abs(Math.sin(a * 9)) < 0.3 ? 0.62 : 0.12, [214, 206, 196], 1, 0.12);
      else {
        const e = d / 0.56, hex = e * Math.cos((((a + e * 0.5) % (TAU / 6)) + TAU / 6) % (TAU / 6) - TAU / 12), hole = hex < open * 0.8, soft = Math.exp(-(((lx + 0.2 - gx * 4) ** 2 + (ly + 0.22 - gy * 4) ** 2) / 0.012)), low = Math.exp(-(((lx - 0.2 - gx * 2) ** 2 + (ly - 0.24 - gy * 2) ** 2) / 0.02));
        const C = hole ? blend([40, 34, 96], [70, 190, 214], c.clamp(0.3 + 0.8 * lit)) : [92, 88, 104]; put(i, (hole ? 0.34 + 0.42 * c.clamp(lit + 0.35) : 0.3 + 0.12 * Math.sin(a * 6 + e * 3)) + soft + 0.45 * low, blend(C, low > soft ? [255, 146, 196] : [255, 255, 255], Math.max(soft, 0.8 * low)), 1, 0.1, 1);
      }
    });

    // A shadow on whatever is behind, then the flash.
    const ox = Math.max(1, Math.round((0.016 * rows) / aspect)), oy = Math.max(1, Math.round(0.026 * rows));
    for (let y = rows - 1; y >= oy; y--) for (let x = cols - 1; x >= ox; x--) { const i = y * cols + x; if (depth[i] === 1 && depth[i - oy * cols - ox] !== 1) { if (c.paper) put(i, 0.3, [150, 146, 150], 1, 1); else lum[i] *= 0.3; } }
    if (s >= 0 && s < 0.8 && !c.paper) { const flash = Math.exp(-s * 6.5), fx = cx - 0.222 * z, fy = cam - 0.16 * z; each(-9, 9, 0, 1, (i, u, v) => { const d = Math.hypot(u - fx, v - fy); light(i, flash * (0.85 * Math.exp(-((d / 0.6) ** 2)) + 0.9 * Math.exp(-((d / 0.13) ** 2))), [255, 250, 238], 0.9); }); }
    if (c.paper) onPaper(c); else trim(c);
  };
}

const WIDE = { left: "56%", right: "4%", top: "50%", bottom: "auto", translate: "0 -50%", textAlign: "left", alignItems: "flex-start" }, TALL = { left: "6%", right: "6%", top: "auto", bottom: "4.5%", translate: "none", textAlign: "center", alignItems: "center" };

export default function InstantPhoto(props: InstantPhotoProps) {
  const p = { ...defaults, ...props } as Live, root = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), [draw] = useState(createField), side = useRef<boolean | null>(null);
  const [file, setFile] = useState<{ url: string; name: string } | null>(null), [shot, setShot] = useState<Shot | null>(null), [view, setView] = useState<{ phase: Phase; pct: number }>({ phase: "idle", pct: 0 }), [wrong, setWrong] = useState(false), [over, setOver] = useState(false);
  const url = file?.url ?? p.src ?? "", alone = !url && (!!p.demo || (!!p.paused && p.seek !== undefined));
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  // Read the picture into a small square of colours. If the browser may not (another site's file, a format it can't open), the print stays misty until the end.
  useEffect(() => {
    if (!url) return; let live = true; const img = new Image(), give = (data: Uint8ClampedArray | null) => { if (live) setShot({ url, data }); };
    if (!/^(blob|data):/.test(url)) img.crossOrigin = "anonymous";
    img.onload = () => {
      const k = document.createElement("canvas"), x = k.getContext("2d"), q = Math.min(img.naturalWidth, img.naturalHeight); k.width = k.height = SIZE;
      try { x!.drawImage(img, (img.naturalWidth - q) / 2, (img.naturalHeight - q) / 2, q, q, 0, 0, SIZE, SIZE); give(x!.getImageData(0, 0, SIZE, SIZE).data); } catch { give(null); }
    };
    img.onerror = () => give(null); img.src = url; return () => { live = false; };
  }, [url]);
  const take = (f?: File | null) => { if (!f) return; if (!f.type.startsWith("image/")) return setWrong(true); setWrong(false); setFile({ url: URL.createObjectURL(f), name: f.name }); p.onFile?.(f); };
  const field = (c: FieldContext) => draw(c, p, { id: url, data: shot?.url === url ? shot.data : null, alone, over }, (phase, pct) => { setView({ phase, pct }); if (phase === "done" && !alone) p.onDone?.(); }, (left, top, width, height, turn, tall) => {
    const photo = root.current?.querySelector<HTMLElement>("[data-photo]"), words = root.current?.querySelector<HTMLElement>("[data-words]"), pc = (q: number) => `${q * 100}%`;
    if (photo) Object.assign(photo.style, { left: pc(left), top: pc(top), width: pc(width), height: pc(height), rotate: `${turn}rad` });
    if (words && side.current !== tall) { side.current = tall; Object.assign(words.style, tall ? TALL : WIDE); }
  });
  const stage = pieceStage(p, meta.defaultPreset), cells = useCells(root);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const { phase, pct } = view, busy = phase === "out" && !p.error, idle = phase === "idle", picks = !!p.choose, name = (w: string) => w.replace("{file}", file?.name ?? ""), title = wrong ? p.wrongFile : !idle && p.error ? p.error : idle ? p.title : busy ? p.developing : p.done, note = wrong ? p.note : !idle && p.error ? "" : name(idle ? p.note : busy ? p.developingNote : p.doneNote), main = idle || !!p.error;
  const drag = picks ? { onDragOver: (e: DragEvent) => { e.preventDefault(); setOver(true); }, onDragLeave: () => setOver(false), onDrop: (e: DragEvent) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); } } : {};
  return (
    <div ref={root} {...drag} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} cols={p.cols === undefined || p.cols === "auto" ? cells : p.cols} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url && p.reveal && <img data-photo src={url} alt="" style={{ position: "absolute", translate: "-50% -50%", objectFit: "cover", pointerEvents: "none", opacity: phase === "done" ? 1 : 0, transition: phase === "done" ? "opacity 1.1s .5s" : "none" }} />}
      <div data-words style={{ position: "absolute", display: "flex", flexDirection: "column", gap: "clamp(4px, 1cqw, 12px)", pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", lineHeight: 1.2, color: p.transparent ? "#1C1B19" : "#FBF5EA", textShadow: p.transparent ? "0 0 4px #fff" : "0 0 8px #000, 0 0 3px #000", ...WIDE } as CSSProperties}>
        {busy && <p role="progressbar" aria-label={p.developing} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} style={{ margin: 0, fontSize: "clamp(30px, max(8cqw, 7cqh), 92px)", fontWeight: 600, letterSpacing: "-0.04em", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{pct}%</p>}
        <div role="status" style={{ display: "grid", gap: "clamp(2px, 0.6cqw, 7px)", maxWidth: "100%" }}>
          <p style={{ margin: 0, fontSize: busy ? "clamp(13px, max(2cqw, 2.3cqh), 23px)" : "clamp(17px, max(3.6cqw, 3.6cqh), 42px)", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.12, textWrap: "balance" }}>{title}</p>
          {note && <p style={{ margin: 0, fontSize: "clamp(11px, max(1.6cqw, 2cqh), 17px)", opacity: 0.86, overflow: "hidden", textOverflow: "ellipsis" }}>{note}</p>}
        </div>
        {picks && <button type="button" onClick={() => input.current?.click()} style={{ pointerEvents: "auto", marginTop: "clamp(2px, 0.6cqw, 8px)", padding: "0.45em 1.1em", minHeight: 28, border: "1.5px solid", borderColor: main ? "transparent" : "currentColor", borderRadius: 8, background: main ? p.accent : p.transparent ? "transparent" : "rgb(0 0 0 / .5)", color: main ? "#1B100A" : "inherit", font: "inherit", fontSize: "clamp(11px, max(1.5cqw, 1.9cqh), 16px)", fontWeight: 600, textShadow: "none", cursor: "pointer" }}>{idle ? p.choose : p.again}</button>}
        {picks && <input ref={input} type="file" accept={p.accept} hidden onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} />}
      </div>
    </div>
  );
}
