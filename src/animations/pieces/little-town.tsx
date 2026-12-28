"use client";
// AsciiUI · Little town · https://asciiui.site/animations/little-town
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "little-town",
  name: "Little town",
  job: "Brand and content",
  use: "A model town with a pin on your door",
  description: "A tiny town at dusk, seen from above like a model: tiled roofs, a river, trees, lamps coming on and cars on their rounds, with a pin dropped on your place. Your name, address and a directions link sit in one corner as real text. Change the seed and it's a different town. It's a picture, not a map of real streets, so it needs no map service, key or tracking. For contact pages, shops, restaurants, offices, venues and events.",
  tags: ["contact", "location", "address", "find us", "map", "pin", "store", "directions", "isometric", "city"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4.2,
  loopSeconds: null,
  fps: 60,
  layers: ["Town", "Pin"],
} as const;

export type LittleTownProps = PieceProps & {
  place?: string;
  address?: string;
  /** Where the link goes: your place in any map app. Leave it empty for no link. */
  href?: string;
  linkText?: string;
  /** Any whole number: each one is a different town. */
  seed?: number;
  /** Cars on the road, 0 to 1. */
  traffic?: number;
  pin?: string;
  roofs?: string;
};

export const defaults = { place: "Acme Coffee", address: "12 Mill Lane, open until six", href: "", linkText: "Get directions", seed: 4, traffic: 0.6, pin: "#FF4F3E", roofs: "#D9694A" };

type Live = LittleTownProps & typeof defaults;

/** Under the default look: everything in Round dots, the accents on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
/** The town is a grid of lots three to a block, streets between. A lot is SIDE across on screen; heights are in lots. */
const SIDE = 0.205, TALL = 0.17, HOME = [4.5, 4.5], HIGH = 1.45, STEP = 0.02;
const WALLS = [[244, 226, 200], [232, 196, 172], [206, 214, 224], [238, 214, 160], [196, 208, 186]], ROAD = [86, 88, 118], GRASS = [104, 146, 92], WATER = [66, 118, 168], LAMP = [255, 208, 128];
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
  type Lot = { kind: number; h: number; roof: number; wall: number; ridge: boolean; id: number };
  let key = "", base = new Float32Array(0), tint = new Uint8ClampedArray(0), near = new Float32Array(0), tag = new Float32Array(0);
  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c, wide = aspect * (cols / rows), z = Math.max(0.72, Math.min(1, wide / 1.2)), seed = Math.round(o.seed) * 31 + 7, S = SIDE * z, T = TALL * z, cx = wide > 1.2 ? 0.08 * wide : 0, cy = 0.56;
    // The projection: a lot along x goes right and down, along y left and down, and up is up.
    const sx = (x: number, y: number) => (x - y - HOME[0] + HOME[1]) * S * 0.86 + cx, sy = (x: number, y: number, h: number) => (x + y - HOME[0] - HOME[1]) * S * 0.46 - h * T + cy;
    const lots = new Map<number, Lot>(), lot = (x: number, y: number): Lot => {
      const X = Math.floor(x), Y = Math.floor(y), k = (X + 500) * 1000 + Y + 500, hit = lots.get(k); if (hit) return hit;
      const H = (n: number) => c.hash(X + 40, Y + 40, seed + n), mx = ((X % 4) + 4) % 4, my = ((Y % 4) + 4) % 4, river = X - Y === 7 || X - Y === 8, home = X === 4 && Y === 4, green = c.hash(Math.floor(X / 4) + 9, Math.floor(Y / 4) + 9, seed) > 0.8 && !(X < 8 && X >= 4 && Y < 8 && Y >= 4);
      const kind = river ? (mx === 3 || my === 3 ? 1 : 2) : mx === 3 || my === 3 ? 1 : home ? 5 : green || H(1) > 0.8 ? 3 : 4, made = { kind, h: home ? 0.5 : 0.4 + 0.42 * H(2) ** 1.4, roof: H(3), wall: Math.floor(H(4) * 5), ridge: H(5) > 0.5, id: H(6) }; lots.set(k, made); return made;
    };
    /** How high the town is at a point, and what is there. */
    const top = (x: number, y: number): number => {
      const L = lot(x, y), fx = x - Math.floor(x), fy = y - Math.floor(y); if (L.kind === 2) return -0.09; if (L.kind === 1) return 0;
      if (L.kind === 3) { let h = 0.02; for (let n = 0; n < 3; n++) { const px = 0.25 + 0.5 * c.hash(Math.floor(L.id * 999), n, 1), py = 0.25 + 0.5 * c.hash(Math.floor(L.id * 999), n, 2), R = 0.17 + 0.09 * c.hash(Math.floor(L.id * 999), n, 3), d = Math.hypot(fx - px, fy - py); if (d < R) h = Math.max(h, 0.3 + 1.7 * Math.sqrt(R * R - d * d)); } return h; }
      if (fx < 0.1 || fx > 0.9 || fy < 0.1 || fy > 0.9) return 0.02; const w = L.ridge ? fx : fy, chimney = Math.hypot(fx - 0.3, fy - 0.3) < 0.07 && L.roof > 0.4 ? 0.12 : 0; return L.h + (L.roof > 0.16 || L.kind === 5 ? 0.36 * (1 - Math.abs(w - 0.5) / 0.4) : 0) + chimney;
    };
    const RF = rgb(o.roofs), P = rgb(o.pin), now = `${cols}/${rows}/${seed}/${o.roofs}/${o.pin}`, m = cols * rows;
    if (key !== now) {
      // The town is worked out once per size: for each cell, walk down the line of sight until something is in the way.
      key = now; base = new Float32Array(m); tint = new Uint8ClampedArray(m * 3); near = new Float32Array(m); tag = new Float32Array(m);
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
        const u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows, dif = (u - cx) / (S * 0.86) + HOME[0] - HOME[1]; let X = 0, Y = 0, h = HIGH;
        for (; h > -0.1; h -= STEP) { const sum = (v - cy + h * T) / (S * 0.46) + HOME[0] + HOME[1]; X = (sum + dif) / 2; Y = (sum - dif) / 2; if (top(X, Y) >= h) break; }
        const L = lot(X, Y), fx = X - Math.floor(X), fy = Y - Math.floor(Y), H = top(X, Y), back = (STEP * T) / (S * 0.46) / 2, sideX = fx + back >= 0.9, inside = (p: number, q: number) => p > 0.1 && p < 0.9 && q > 0.1 && q < 0.9, over = inside(fx + back, fy + back), grain = 0.06 * (c.hash(x, y, 2) - 0.5);
        let l: number, C: readonly number[], what = 0;
        if (L.kind === 1) { const mx = ((Math.floor(X) % 4) + 4) % 4 === 3, my = ((Math.floor(Y) % 4) + 4) % 4 === 3, along = mx ? fy : fx, across = mx ? fx : fy, wet = Math.floor(X) - Math.floor(Y) === 7 || Math.floor(X) - Math.floor(Y) === 8, kerb = !(mx && my) && (across < 0.1 || across > 0.9); l = kerb ? (wet ? 0.8 : 0.52) : !(mx && my) && Math.abs(across - 0.5) < 0.03 && (along * 3) % 1 < 0.5 ? 0.66 : 0.3 + grain; C = kerb ? [186, 178, 190] : ROAD; what = 1; const lamp = Math.hypot(across - 0.06, along - 0.5); if (!wet && lamp < 0.5 && !(mx && my)) { l += 0.34 * Math.exp(-lamp * 5); C = [c.mix(C[0], LAMP[0], 0.5 * Math.exp(-lamp * 3)), c.mix(C[1], LAMP[1], 0.5 * Math.exp(-lamp * 3)), c.mix(C[2], LAMP[2], 0.4 * Math.exp(-lamp * 3))]; } }
        else if (L.kind === 2) { l = 0.42; C = WATER; what = 2; }
        else if (L.kind === 3) { const tree = H > 0.1; l = tree ? 0.4 + 0.4 * c.clamp((h - 0.25) / 0.4) + 0.2 * (fx - fy) + grain * 2 : 0.42 + grain; C = tree ? (L.id > 0.72 ? [206, 150, 74] : [92, 150, 104]) : GRASS; }
        else if (H < 0.1) { l = 0.4 + grain; C = L.kind === 5 ? [210, 196, 178] : GRASS; }
        else if (over) { const w = L.ridge ? fx : fy, sun = w < 0.5, flat = L.roof <= 0.16 && L.kind !== 5, tile = (h / 0.075) % 1 < 0.28; C = L.kind === 5 ? P : flat ? [178, 178, 196] : L.roof > 0.78 ? [96, 126, 148] : L.roof > 0.62 ? [164, 104, 88] : RF; l = flat ? 0.62 : (sun ? 0.86 : 0.54) - (tile ? 0.13 : 0); if (Math.hypot(fx - 0.3, fy - 0.3) < 0.08 && L.roof > 0.4) { l = 0.6; C = [150, 110, 104]; } }
        else { // a wall, with windows, some lit
          const s = sideX ? fy : fx, a = (s - 0.1) / 0.8, col = Math.floor(a * 2), fa = a * 2 - col, lev = Math.floor(h / 0.4), fh = h / 0.4 - lev, pane = fa > 0.28 && fa < 0.72 && fh > 0.3 && fh < 0.78 && h < L.h - 0.04; C = WALLS[L.wall]; l = sideX ? 0.42 : 0.68; const id = c.hash(Math.floor(L.id * 9999) + col * 7, lev, sideX ? 1 : 2); if (pane) { const on = id > 0.42 || L.kind === 5; C = on ? LAMP : [80, 96, 140]; l = on ? 0.95 : 0.3; if (on) what = 3 + id; }
          if (L.kind === 5) { const door = Math.abs(a - 0.5) < 0.14 && h < 0.3, shade = h > 0.32 && h < 0.42; if (shade) { C = Math.floor(a * 8) % 2 ? [255, 248, 236] : P; l = 0.9; what = 0; } else if (door || h < 0.3) { C = door ? [150, 84, 60] : LAMP; l = door ? 0.5 : 0.96; } }
        }
        base[i] = l; tint[i * 3] = C[0]; tint[i * 3 + 1] = C[1]; tint[i * 3 + 2] = C[2]; near[i] = X + Y + h * 0.9; tag[i] = what;
      }
    }
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    // Evening over the model: clouds' shadows pass, the river moves, windows go on and off.
    const drop = c.clamp(t / 0.7), land = drop < 1 ? 1 - drop * drop : 0.1 * Math.exp(-(t - 0.7) * 5) * Math.abs(Math.sin((t - 0.7) * 11)), px = sx(HOME[0], HOME[1]), py = sy(HOME[0], HOME[1], 0.86), lift = land * 0.8 + 0.008 * Math.sin(t * 2), PR = 0.062 * Math.max(0.9, z), PY = py - 0.118 * Math.max(0.9, z) - lift;
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows, what = tag[i], cloud = 1 - 0.3 * c.smoothstep(0.05, 0.4, c.noise2(u * 1.5 - t * 0.04, v * 2.4 - t * 0.015)), far = c.clamp((0.24 - v) / 0.3); let l = base[i], R0 = tint[i * 3], G0 = tint[i * 3 + 1], B0 = tint[i * 3 + 2];
      if (what >= 3) { const f = what - 3; if (f > 0.42 && Math.sin(t * 0.25 + f * 90) > 0.86) l = 0.34; } else l *= cloud;
      if (what === 2) { const w = Math.sin(u * 60 + v * 40 + t * 1.7) * Math.sin(v * 130 - t * 1.1 + u * 20); l += 0.3 * c.smoothstep(0.5, 0.95, w); R0 += 40 * c.clamp(w); G0 += 30 * c.clamp(w); }
      l = c.mix(l, 0.3, far * 0.8); R0 = c.mix(R0, 126, far * 0.8); G0 = c.mix(G0, 108, far * 0.8); B0 = c.mix(B0, 158, far * 0.8);
      // Rings on the ground around your door.
      const e = Math.hypot(u - px, (v - sy(HOME[0], HOME[1], 0)) / 0.53), ring = t > 0.7 ? ((t - 0.7) * 0.32) % 1 : -1, rw = ring < 0 ? 0 : Math.exp(-(((e - 0.14 - ring * 0.4) / 0.012) ** 2)) * (1 - ring) * (what === 1 || what === 2 ? 1 : 0.35); if (rw > 0.05) { l = c.clamp(l + rw * 0.7); R0 = c.mix(R0, P[0], rw); G0 = c.mix(G0, P[1], rw); B0 = c.mix(B0, P[2], rw); }
      put(i, l, [R0, G0, B0], 1, 0.6);
    }
    // Cars keep to their side of the street, and buildings hide them.
    const cars = Math.round(o.traffic * 34); for (let n = 0; n < cars; n++) {
      const down = n % 2 === 0, way = c.hash(n, 3) > 0.5 ? 1 : -1, street = -9 + 4 * Math.floor(c.hash(n, 4) * 6) + 0.5 + (down ? way : -way) * 0.2, run = ((c.hash(n, 5) * 28 + t * way * (0.55 + 0.35 * c.hash(n, 6))) % 28 + 28) % 28 - 9.5, C = [[240, 236, 230], [226, 84, 70], [90, 150, 214], [246, 196, 84]][n % 4];
      for (let q = -5; q <= 9; q += 0.5) for (let w = -2; w <= 2; w += 0.5) for (const h of [0.03, 0.06, 0.09, 0.12, 0.14]) {
        const al = q * 0.034 * way, beam = q > 4, X = down ? street + w * 0.036 : run + al, Y = down ? run + al : street + w * 0.036; if (h > 0.1 && (q > 1.5 || q < -3) || (beam && h > 0.04)) continue; const x = Math.floor((sx(X, Y) / wide + 0.5) * cols), y = Math.floor(sy(X, Y, h) * rows); if (x < 0 || y < 0 || x >= cols || y >= rows) continue; const i = y * cols + x; if (near[i] > X + Y + h * 0.9 + 0.2) continue;
        if (beam) { if (Math.abs(w) < 2) { lum[i] = c.clamp(lum[i] + 0.09 * (1 - (q - 5) / 5)); r[i] = c.mix(r[i], 255, 0.6); g[i] = c.mix(g[i], 236, 0.6); b[i] = c.mix(b[i], 176, 0.6); } } else if (q > 3.6) put(i, 1, [255, 246, 210], 1, 0.3); else if (q < -4.6) put(i, 0.9, [255, 70, 56], 1, 0.3); else put(i, h > 0.13 ? 1 : h > 0.1 ? 0.34 : h < 0.05 ? 0.3 : 0.8, C, 1, 0.3);
      }
    }
    // The pin: a glossy drop with a white eye, over its shadow. Then room for the words.
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows, X = (u - px) / PR, Y = (v - PY) / PR, d = Math.hypot(X, Y), tail = Y > 0 && Y < 1.95 && Math.abs(X) < 0.96 * (1 - Y / 1.95) ** 0.8;
      if (d < 1 || tail) { const eye = Math.hypot(X, Y) < 0.42, hi = Math.hypot(X + 0.42, Y + 0.5) < 0.2; put(i, eye || hi ? 1 : 0.84 - 0.32 * c.clamp(X * 0.7 + 0.3 * Y), eye || hi ? [255, 255, 255] : P, 1, 0.05, 1); } else if (d < 1.22 && Y < 0.6) lum[i] *= 0.45;
      if (o.place || o.address) { const q = Math.hypot(((x + 0.5) / cols) / (wide > 1.2 && cols > 90 ? 0.44 : wide > 1.2 ? 0.72 : 0.95), (1 - v) / (wide > 1.2 ? (cols > 90 ? 0.5 : 0.7) : 0.3)); if (q < 1) c.alpha[i] = 0.1 + 0.9 * c.smoothstep(0.55, 1, q); }
    }
    if (c.paper) onPaper(c);
  };
}

export default function LittleTown(props: LittleTownProps) {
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
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel="A small town seen from above, with a pin on one building" />
      <div style={{ position: "absolute", left: "clamp(12px, 3.4cqw, 42px)", bottom: "clamp(10px, 3.2cqw, 40px)", maxWidth: "min(72%, 420px)", pointerEvents: "none", lineHeight: 1.25, fontFamily: "ui-sans-serif, system-ui, sans-serif", color: p.transparent ? "currentColor" : "#FFF6EA", textShadow: p.transparent ? undefined : "0 0 8px #000" }}>
        {p.place && <p style={{ margin: 0, fontSize: "clamp(16px, 3cqw, 34px)", fontWeight: 600, letterSpacing: "-0.025em", lineHeight: 1.1 }}>{p.place}</p>}
        {p.address && <p style={{ margin: "0.3em 0 0", fontSize: "clamp(12px, 1.6cqw, 18px)", opacity: 0.85 }}>{p.address}</p>}
        {p.href && <a href={p.href} style={{ pointerEvents: "auto", display: "inline-block", marginTop: "0.6em", padding: "0.45em 1em", borderRadius: 8, background: p.pin, color: "#1A0F0C", textShadow: "none", textDecoration: "none", fontSize: "clamp(12px, 1.5cqw, 16px)", fontWeight: 600 }}>{p.linkText}</a>}
      </div>
    </div>
  );
}
