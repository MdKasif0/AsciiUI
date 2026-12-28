"use client";
// AsciiUI · Slide projector · https://asciiui.site/animations/slide-projector
// MIT licence. Free for personal and commercial use. No credit needed.

import { useMemo, useRef, useState, useEffect, type KeyboardEvent, type RefObject } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "slide-projector",
  name: "Slide projector",
  job: "Brand and content",
  use: "Kind words, or your work, one slide at a time",
  description: "A carousel worth sitting down for. The lights are off, dust drifts through the beam, and each change goes dark, clunks round a notch and swims into focus. A slide is a quote with a name under it, or the address of a picture. It waits while somebody reads, moves by button or arrow key, and never starts by itself for people who asked for less motion. For testimonials, portfolios, case studies and before-and-afters.",
  tags: ["testimonials", "carousel", "slideshow", "quotes", "reviews", "gallery", "portfolio", "projector", "retro", "slides"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3.2,
  loopSeconds: null,
  fps: 60,
  layers: ["Room", "Slide"],
} as const;

export type SlideProjectorProps = PieceProps & {
  /** The slides, divided by "|". A quote: "The words — Name, what they do". A picture: its address, then what it shows: "/work/kite.jpg The kite, in linen". */
  slides?: string;
  /** Seconds a slide stays up. 0 changes only by hand. It always waits while the pointer or the keyboard is on it. */
  interval?: number;
  /** Called with the slide showing, from 1. */
  onSlide?: (n: number) => void;
  /** What the carousel is, for screen readers, and the names of its two buttons. */
  title?: string;
  previous?: string;
  next?: string;
  /** The lamp's light, the wall, the projector, and the words on a slide. */
  lamp?: string;
  wall?: string;
  body?: string;
  ink?: string;
  ariaLabel?: string;
};

export const defaults = {
  slides: "Put the kindest thing a customer has said about you up here. — Their name, what they do | Short ones work best. Leave them the way they were said. — Another name, another job | A slide can be a picture too: give its address in place of the words. — You, later today",
  interval: 7, title: "What people say", previous: "Previous slide", next: "Next slide", lamp: "#FFE7BF", wall: "#5C4468", body: "#8FA3B0", ink: "#2B1C14",
};

type Live = SlideProjectorProps & typeof defaults;

/** Under the default look the room is Round dots, and the lit slide is solid cells, so words on it read as they would on paper. */
const LAYER_STYLES: StyleSpec[] = ["dots", { style: "dither", shape: "block" }];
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

type Slide = { src?: string; text: string; name: string; more: string };
const slidesOf = (s: string): Slide[] => s.split("|").map((q) => q.trim()).filter(Boolean).map((q) => {
  const [first, ...rest] = q.split(/\s+/); if (/\.(png|jpe?g|webp|avif|gif|svg)(\?\S*)?$/i.test(first)) return { src: first, text: rest.join(" "), name: "", more: "" };
  const at = q.lastIndexOf("—"), who = at < 0 ? "" : q.slice(at + 1).trim(), comma = who.indexOf(","); return { text: (at < 0 ? q : q.slice(0, at)).trim(), name: comma < 0 ? who : who.slice(0, comma), more: comma < 0 ? "" : who.slice(comma + 1).trim() };
});

/** A change: dark for this long, then this long to find its focus. */
const DARK = 0.24, FOCUS = 0.7;
const RED = [226, 84, 70], NIGHT = [30, 22, 36];
/** An ordered-dither pattern, 4 by 4, for the edge of a slide that isn't in focus yet. */
const GRAIN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function createField() {
  let was = -1, at = -99, turned = 0, key = "", told = -1, dark = false, up = 0;
  return (c: FieldContext, o: Live, show: { n: number; index: number; wait: boolean; alone: boolean; pictures: boolean[] }, tell: (k: number) => void, place: (box: number[], tall: boolean) => void, dim: (dark: boolean) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, alpha, layer, depth, pointer } = c, wide = aspect * (cols / rows), tall = wide < 1.2, one = 1 / rows, half = tall ? wide * 0.455 : Math.min(0.66, wide / 2 - 0.23), top = tall ? 0.07 : 0.065, foot = tall ? 0.46 : 0.6, table = tall ? 0.8 : 0.925, z = tall ? 0.8 : 1;
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    /** Light falling on what is already there: brighter, and tinted by the lamp's colour. */
    const light = (i: number, l: number, C: readonly number[], tint = 0.6) => { if (l <= 0.004) return; const k = Math.min(1, l * tint * 1.6); lum[i] = Math.min(1, lum[i] + l); r[i] += (C[0] - r[i]) * k; g[i] += (C[1] - g[i]) * k; b[i] += (C[2] - b[i]) * k; };
    const each = (u0: number, u1: number, v0: number, v1: number, draw: (i: number, u: number, v: number) => void) => {
      const x0 = Math.max(0, Math.floor((u0 / wide + 0.5) * cols)), x1 = Math.min(cols - 1, Math.ceil((u1 / wide + 0.5) * cols)), y0 = Math.max(0, Math.floor(v0 * rows)), y1 = Math.min(rows - 1, Math.ceil(v1 * rows));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) draw(y * cols + x, ((x + 0.5) / cols - 0.5) * wide, (y + 0.5) / rows);
    };
    const now = wide.toFixed(3); if (now !== key) { key = now; place([0.5 - half / wide, top, (half * 2) / wide, foot - top], tall); }

    // Which slide, and how long ago it changed. The clock is the stage's own, so it stops when that does.
    const each1 = o.interval > 0 ? o.interval : 6; let index = show.index, age: number;
    if (show.alone) { index = Math.floor(t / each1) % show.n; age = t < each1 ? 9 : t % each1; turned = Math.floor(t / each1) + (t < each1 ? 0 : c.smoothstep(0.05, DARK, age) - 1); if (index !== told) { told = index; tell(index); } }
    else {
      if (index !== was) { const step = was < 0 ? 0 : index === (was + 1) % show.n ? 1 : -1; if (was >= 0) turned = Math.round(turned) + step; was = index; up = 0; at = step && c.dt ? t : -99; if (at < 0) at = t - 9; }
      age = t - at; up = show.wait ? Math.min(up, o.interval - 1.5) : up + c.dt; if (c.dt && o.interval > 0 && show.n > 1 && up > o.interval) { up = 0; tell((index + 1) % show.n); }
    }
    const lit = age < DARK ? 0 : c.clamp((age - DARK) / 0.09) * (1 - 0.35 * (age < DARK + 0.16 && age > DARK + 0.1 ? 1 : 0)), soft = 1 - c.smoothstep(DARK, DARK + FOCUS, age), clunk = age < 0.3 ? Math.exp(-age * 16) : 0, hum = 0.96 + 0.04 * c.noise2(t * 5, 3), L = rgb(o.lamp), W = rgb(o.wall), B = rgb(o.body), notch = turned * (TAU / 18);
    const jolt = clunk > 0.3 ? one : 0, lensY = table - 0.176 * z, power = lit * hum; if (dark !== lit < 0.02) { dark = lit < 0.02; dim(dark); }

    // The wall: striped paper, a rail, and what light the slide throws back on it.
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows, dx = Math.max(0, Math.abs(u) - half), dy = Math.max(0, top - v, v - foot), d = Math.hypot(dx, dy), spill = (0.6 * Math.exp(-d / 0.11) + 0.2 * Math.exp(-d / 0.4)) * power, strip = Math.floor(u / 0.052 + 100) % 2;
      if (c.paper) put(i, strip ? 0.13 : 0.07, W, 1.4, 1); else put(i, (0.13 + spill) * (strip ? 1 : 0.76) + 0.015 * (c.hash(x, y) - 0.5), [c.mix(W[0], L[0], spill * 0.55), c.mix(W[1], L[1], spill * 0.55), c.mix(W[2], L[2], spill * 0.55)], 1, 1);
    }
    // The beam, from the lens to the foot of the slide, with dust in it.
    const reach = (v: number) => (v < foot || v > lensY ? -1 : c.mix(0.035 * z, half, (lensY - v) / (lensY - foot)));
    if (power > 0.01) {
      each(-half, half, foot, lensY, (i, u, v) => { const w = reach(v), e = Math.abs(u) / w; if (w > 0 && e < 1 && c.paper) put(i, 1, L, 1, 0.75); else if (w > 0 && e < 1) light(i, power * (0.2 + 0.42 * ((v - foot) / (lensY - foot)) ** 1.5 + 0.12 * c.smoothstep(0.93, 1, e) + 0.05 * c.noise2(u * 7 + t * 0.2, v * 7 - t * 0.12)), L, 0.8); });
      for (let k = 0; k < 64; k++) { const h = (j: number) => c.hash(k, j), v = foot + (lensY - foot) * (((h(1) - t * (0.012 + 0.02 * h(2))) % 1) + 1) % 1 * 1, u = (h(3) - 0.5) * 2 * half + 0.05 * Math.sin(t * 0.3 + k), on = foot + (v - foot) * 0.98; if (Math.abs(u) < reach(on) * 0.96) { const i = Math.floor(on * rows) * cols + Math.floor((u / wide + 0.5) * cols); light(i, power * (0.35 + 0.5 * Math.sin(t * (0.6 + h(4)) + k) ** 2), [255, 250, 236], 0.9); } }
    }
    // The slide itself: brightest in the middle, soft at the edge until it finds its focus.
    const slide = () => { if (power < 0.02) return; each(-half - 0.03, half + 0.03, top - 0.03, foot + 0.03, (i, u, v) => {
      const edge = Math.min(half - Math.abs(u), v - top, foot - v), corner = Math.hypot(Math.max(0, Math.abs(u) - half + 0.02), Math.max(0, top + 0.02 - v, v - foot + 0.02)) - 0.02, w = 0.0002 + 0.045 * soft; if (0.5 + Math.min(edge, -corner) / w < (GRAIN[(Math.floor(i / cols) & 3) * 4 + ((i % cols) & 3)] + 0.5) / 16) return;
      const q = (u / half) ** 2 * 0.09 + (((v - top) / (foot - top)) * 2 - 1) ** 2 * 0.07, k = (0.95 - q) * (0.35 + 0.65 * power); put(i, 1, L, k, 0.6, 1);
    }); };
    slide();

    // The table, and a bowl of popcorn on it.
    each(-wide, wide, table, 1, (i, u, v) => { const y = v - table, edge = y < Math.max(0.01, one * 1.2), near = Math.exp(-((u / (half * 1.1)) ** 2)); put(i, edge ? 0.3 + 0.5 * near * (0.3 + 0.7 * power) : 0.18 + 0.035 * Math.sin(v * 210 + 5 * c.noise2(u * 3, v * 9)), [196, 132, 92], edge ? 1 : 0.9, 0.5); if (c.paper && !edge) alpha[i] = 0.32; });
    const face = 0.34 + 0.66 * power, bx = tall ? -wide * 0.34 : -half - 0.03, bz = 0.82 * z; for (let k = 0; k < 19; k++) { const f = k / 18 - 0.5, x = bx + f * 0.17 * bz, y = table - (0.112 + 0.05 * Math.cos(f * Math.PI) * c.hash(k, 6) + 0.012) * bz, s = (0.013 + 0.008 * c.hash(k, 2)) * bz; each(x - s, x + s, y - s, y + s, (i, u, v) => { const d = Math.hypot(u - x, v - y) / s; if (d < 1) put(i, (0.95 - 0.35 * ((v - y) / s) - 0.3 * d * d + 0.2 * ((u - x) / s)) * face, c.hash(k, 9) > 0.7 ? [255, 206, 104] : [255, 246, 224], 1, 0.3); }); }
    each(bx - 0.1 * bz, bx + 0.1 * bz, table - 0.115 * bz, table, (i, u, v) => { const f = (table - v) / (0.115 * bz), w = (0.066 + 0.03 * f) * bz, e = (u - bx) / w; if (f > 0 && f < 1 && Math.abs(e) < 1) put(i, (f > 0.93 ? 1 : 0.78 - 0.3 * e * e + 0.14 * e) * face, Math.floor((Math.asin(c.clamp(e, -1, 1)) / Math.PI + 0.5) * 7) % 2 ? [250, 238, 222] : RED, 1, 0.3); });

    // The projector, seen from behind: a round tray of slides over a box that leaks a little light.
    const ty = lensY + 0.032 * z + jolt, rx = 0.172 * z, ry = 0.046 * z, deep = 0.036 * z, by = ty + deep * 0.6;
    each(-0.24 * z, 0.24 * z, by, table, (i, u, v) => {
      const y = (v - by) / (table - by), w = (0.19 + 0.016 * y) * z, x = u / w, round = Math.hypot(Math.max(0, Math.abs(u) - w + 0.02), Math.max(0, v - table + 0.028)) > 0.02; if (Math.abs(x) > 1 || round) return; const vent = Math.abs(x) < 0.5 && y > 0.42 && y < 0.8, slot = vent && Math.floor((v / (0.0165 * z)) % 2) === 0;
      if (slot) put(i, 0.24 + 0.66 * power * (1 - 1.4 * Math.abs(x)), [255, 170, 82], 1, 0.2, 0); else put(i, 0.56 - 0.16 * y + 0.2 * Math.exp(-(((x + 0.8) / 0.12) ** 2)) - 0.24 * x * x, B, 1, 0.22);
      if (Math.hypot((u + w * 0.74) / z, (v - by - (table - by) * 0.62) / z) < 0.0095) put(i, 1, power > 0.1 ? [122, 236, 130] : [255, 120, 80], 1, 0.1); const kx = (u - w * 0.74) / z, ky = (v - by - (table - by) * 0.62) / z, kd = Math.hypot(kx, ky); if (kd < 0.0195) put(i, kd > 0.013 ? 0.3 : Math.abs(kx * Math.cos(notch) + ky * Math.sin(notch)) < 0.004 ? 0.95 : 0.55, B, 1.1, 0.1);
    });
    each(-rx * 1.05, rx * 1.05, ty - ry * 1.7, ty + ry + deep, (i, u, v) => {
      const e = Math.sqrt(Math.max(0, 1 - (u / rx) ** 2)) * ry, d = Math.hypot(u / rx, (v - ty) / ry); if (Math.abs(u) > rx) return;
      if (d <= 1) { const a = Math.atan2((v - ty) / ry, u / rx) + notch, rim = d > 0.92, ring = d > 0.5 && d < 0.9, slot = Math.abs(((((a / TAU) * 36) % 1) + 1) % 1 - 0.5) < 0.24; put(i, (rim ? 0.92 : ring ? (slot ? 0.94 : 0.18) : d < 0.16 ? 0.86 : 0.4 - 0.12 * ((v - ty) / ry)) * (0.55 + 0.45 * face), ring && slot ? [250, 246, 236] : ring ? NIGHT : d < 0.16 ? RED : B, ring ? 1 : 0.92, 0.15); }
      else if (v > ty && v < ty + e + deep) { const a = Math.acos(c.clamp(u / rx, -1, 1)) - notch, rib = Math.abs((((a / TAU) * 36) % 1 + 1) % 1 - 0.5) < 0.12; put(i, (0.62 - 0.3 * (u / rx) ** 2 - (rib ? 0.22 : 0)) * (0.6 + 0.4 * face), B, 0.86, 0.16); }
    });
    // One slide standing in the gate, going down as it is shown.
    const lift = age < DARK ? 1 - age / DARK : 0, gx = 0.03 * z, gy = ty - ry * 0.55 - lift * 0.05 * z; each(-gx, gx, gy - 0.036 * z, ty - ry * 0.5, (i, u, v) => { if (Math.abs(u) < gx && v > gy - 0.034 * z) put(i, Math.abs(u) < gx * 0.6 && v < gy - 0.006 * z ? 0.9 * power + 0.1 : 0.9, Math.abs(u) < gx * 0.6 && v < gy - 0.006 * z ? [255, 190, 110] : [250, 246, 236], 1, 0.12); });

    // And somebody who never misses a show.
    const kx = tall ? wide * 0.32 : half - 0.075, kz = tall ? 0.86 : show.pictures[index] ? 1.06 : 1.36, ear = clunk > 0.05 || (t % 5.3 < 0.14) ? 0.2 : 0, nod = pointer.inside ? c.clamp((pointer.x / cols - 0.5) * wide - kx, -0.5, 0.5) * 0.012 : -0.004, swish = Math.sin(t * 1.3) * 0.5 + 0.35 * Math.sin(t * 2.9);
    const cat = (x: number, y: number) => {
      const hx = x - nod, hy = y + 0.212, skull = Math.hypot(hx / 0.047, hy / 0.041), a = Math.abs(hx), tip = a - 0.031 - (hx > 0 ? ear * 0.03 : 0), e = -hy - 0.026, ears = e > 0 && e < 0.034 && Math.abs(tip) < 0.0155 * (1 - e / 0.034) + 0.0015, back = y + 0.095, trunk = Math.hypot(x / (0.05 + 0.036 * c.smoothstep(-0.17, -0.02, y)), back / 0.112);
      return Math.min(skull, y < 0 ? trunk : 9, ears ? 0.5 : 9, Math.hypot(Math.max(0, Math.abs(x) - 0.052) / 0.026, (y + 0.022) / 0.024));
    };
    for (let k = 0; k <= 34; k++) { const f = k / 34, x = kx + (0.06 + 0.1 * f) * kz * (1 - 0.25 * f), y = table - (0.012 + 0.075 * f * f * (1 + 0.6 * swish) + 0.006) * kz, s = 0.0125 * kz * (1 - 0.3 * f); each(x - s, x + s, y - s, y + s, (i, u, v) => { if (Math.hypot(u - x, v - y) < s) put(i, 0.3 + (v < y - s * 0.3 ? 0.4 * power : 0), v < y - s * 0.3 ? L : NIGHT, v < y - s * 0.3 ? 0.9 : 1.5, 0.2); }); }
    each(kx - 0.12 * kz, kx + 0.12 * kz, table - 0.3 * kz, table, (i, u, v) => { const x = (u - kx) / kz, y = (v - table) / kz, d = cat(x, y); if (d > 1) return; const rim = layer[i] === 0 && cat(x - (1.3 * one) / kz, y - (1.1 * one) / kz) > 1; put(i, rim ? 0.16 + 0.8 * power : 0.34 + 0.08 * c.noise2(u * 60, v * 26), rim ? L : NIGHT, rim ? 0.92 : 1.3, 0.18); });
    if (!c.paper) return trim(c);
    onPaper(c); for (let i = 0; i < lum.length; i++) if (layer[i] === 1 || depth[i] === 0.75) { const k = layer[i] ? 0.48 : 0.3; alpha[i] = layer[i] ? k : 0.45 * power; lum[i] = layer[i] ? 1 : 0.8; r[i] = 255 - (255 - L[0]) / k; g[i] = 255 - (255 - L[1]) / k; b[i] = 255 - (255 - L[2]) / k; }
  };
}

export default function SlideProjector(props: SlideProjectorProps) {
  const p = { ...defaults, ...props } as Live, root = useRef<HTMLDivElement>(null), [draw] = useState(createField), slides = useMemo(() => slidesOf(p.slides), [p.slides]), n = Math.max(1, slides.length), still = !!p.paused && p.seek !== undefined;
  const [index, setIndex] = useState(0), [hover, setHover] = useState(false), [inside, setInside] = useState(false), [moved, setMoved] = useState(false), k = index % n, s = slides[k];
  const go = (to: number) => { const q = (to + n) % n; setIndex(q); setMoved(true); if (!still) p.onSlide?.(q + 1); };
  const field = (c: FieldContext) => draw(c, p, { n, index: k, wait: hover || inside, alone: still, pictures: slides.map((q) => !!q.src) }, go, ([x, y, w, h], tall) => {
    const box = root.current; if (!box) return; const pc = (q: number) => `${q * 100}%`, sheet = box.querySelector<HTMLElement>("[data-slide]"); if (sheet) Object.assign(sheet.style, { left: pc(x), top: pc(y), width: pc(w), height: pc(h) });
    box.querySelectorAll<HTMLElement>("[data-go]").forEach((el, j) => Object.assign(el.style, tall ? { top: "90%", left: j ? "62%" : "38%" } : { top: pc(y + h / 2), left: pc(j ? (1 + x + w) / 2 : x / 2) })); const count = box.querySelector<HTMLElement>("[data-count]"); if (count) Object.assign(count.style, tall ? { left: "50%", top: "90%", bottom: "auto", translate: "-50% -50%" } : { left: "2.5%", top: "auto", bottom: "2.2%", translate: "none" });
  }, (dark) => { const sheet = root.current?.querySelector<HTMLElement>("[data-slide]"); if (sheet) sheet.style.opacity = dark ? "0" : "1"; });
  const stage = pieceStage(p, meta.defaultPreset), cells = useCells(root), style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style, pale = p.transparent;
  return (
    <div ref={root} role="group" aria-roledescription="carousel" aria-label={p.title} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} onFocus={() => setInside(true)} onBlur={() => setInside(false)} onKeyDown={(e: KeyboardEvent) => { const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (by && n > 1) { e.preventDefault(); go(k + by); } }} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} cols={p.cols === undefined || p.cols === "auto" ? cells : p.cols} style={style} field={field} posterT={meta.posterT} />
      <style>{`@keyframes slide-projector{0%,24%{opacity:0;filter:blur(9px)}34%{opacity:.85}to{opacity:1;filter:none}}.slide-projector-in{animation:slide-projector .95s linear}@media (prefers-reduced-motion:reduce){.slide-projector-in{animation:none}}`}</style>
      <div data-slide aria-live={p.interval > 0 && !hover && !inside ? "off" : "polite"} style={{ position: "absolute", left: "13%", top: "6.5%", width: "74%", height: "55.5%", containerType: "size", pointerEvents: "none", overflow: "hidden", borderRadius: 6 }}>
        {s && <div key={k} className={moved && !still ? "slide-projector-in" : undefined} role="group" aria-roledescription="slide" aria-label={`${k + 1} / ${n}`} style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: "clamp(5px, 4.5cqh, 18px)", padding: s.src ? 0 : "0 8cqw", textAlign: "center", fontFamily: "ui-sans-serif, system-ui, sans-serif", color: p.ink, textShadow: `0 0 5px ${p.lamp}, 0 0 2px ${p.lamp}` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.src ? <><img src={s.src} alt={s.text} style={{ width: "100%", height: "100%", objectFit: "cover" }} />{s.text && <span aria-hidden style={{ position: "absolute", left: 0, bottom: 0, padding: "0.4em 0.8em", background: "rgb(0 0 0 / .66)", color: "#fff", fontSize: "clamp(10.5px, 2cqw, 15px)", textShadow: "none" }}>{s.text}</span>}</>
            : <><p style={{ margin: 0, fontSize: `clamp(12.5px, max(${s.text.length > 130 ? 3.2 : 4.3}cqw, ${s.text.length > 130 ? 6 : 7.4}cqh), 38px)`, fontWeight: 500, letterSpacing: "-0.015em", lineHeight: 1.25, textWrap: "balance" }}>{s.text}</p>
              {s.name && <p style={{ margin: 0, fontSize: "clamp(10.5px, max(2.1cqw, 4.6cqh), 18px)", lineHeight: 1.3 }}><b style={{ fontWeight: 650 }}>{s.name}</b>{s.more && `, ${s.more}`}</p>}</>}
        </div>}
      </div>
      {n > 1 && [p.previous, p.next].map((w, j) => (
        <button key={j} type="button" data-go aria-label={w} onClick={() => go(k + (j ? 1 : -1))} style={{ position: "absolute", left: j ? "93.5%" : "6.5%", top: "34%", translate: "-50% -50%", display: "grid", placeItems: "center", width: "clamp(30px, 4.4cqw, 48px)", height: "clamp(30px, 4.4cqw, 48px)", padding: 0, borderRadius: "50%", border: `1.5px solid ${pale ? "rgb(40 28 40 / .6)" : "rgb(255 244 226 / .6)"}`, background: pale ? "rgb(255 255 255 / .85)" : "rgb(16 10 20 / .72)", color: pale ? "#2B1C24" : "#FFF4E2", cursor: "pointer" }}>
          <svg width="42%" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={j ? "M4 1.5 8.5 6 4 10.5" : "M8 1.5 3.5 6 8 10.5"} /></svg>
        </button>
      ))}
      {n > 1 && <span data-count aria-hidden style={{ position: "absolute", left: "2.5%", bottom: "2.2%", fontFamily: "ui-sans-serif, system-ui, sans-serif", fontSize: "clamp(10.5px, max(1.4cqw, 2cqh), 16px)", fontVariantNumeric: "tabular-nums", color: pale ? "#2B1C24" : "#F6E9D6", textShadow: pale ? "0 0 4px #fff" : "0 0 5px #000, 0 0 2px #000" }}>{k + 1} / {n}</span>}
    </div>
  );
}
