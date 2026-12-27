"use client";
// AsciiUI · Stage curtain · https://asciiui.site/animations/stage-curtain
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "stage-curtain",
  name: "Stage curtain",
  job: "Transitions and loaders",
  use: "A velvet curtain that opens on whatever you put behind it",
  description: "Heavy velvet, a gold fringe, and a stage. The curtain opens by itself when it scrolls into view, or when you say so, gathers into its ties at the sides, and leaves your own content standing in the light: a product shot, a video, a headline, the name of the winner. With nothing behind it, it lights a bare stage for your title. For launches, premieres, event pages, awards and big reveals.",
  tags: ["curtain", "reveal", "launch", "theatre", "stage", "premiere", "event", "announcement", "award", "transition"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4.6,
  loopSeconds: null,
  fps: 60,
  layers: ["Stage", "Curtain"],
} as const;

export type StageCurtainProps = PieceProps & {
  /** Set it to open and close the curtain yourself; leave it out and it opens once, by itself, when it is first seen. */
  open?: boolean;
  /** Seconds to wait before it opens by itself, and seconds it takes. */
  delay?: number;
  duration?: number;
  /** The words on the stage, when you put nothing else there. */
  title?: string;
  subtitle?: string;
  velvet?: string;
  trim?: string;
  /** What the curtain hides: anything you like, centred on the stage. */
  children?: ReactNode;
  /** Called when it has finished opening. */
  onOpened?: () => void;
  /** Opens and closes over and over. For a picture, not for a page. */
  demo?: boolean;
};

export const defaults = { delay: 0.8, duration: 2.6, title: "The new season starts tonight", subtitle: "Doors at seven, curtain at half past", velvet: "#B3202C", trim: "#F2C25B", demo: false };

type Live = StageCurtainProps & typeof defaults;

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const TAU = Math.PI * 2;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
const FLOOR = 0.84, TIE = 0.6;
const glide = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);
/** How wide each curtain is once open, in stage heights, down the stage: full at the rail, pulled in at the tie, loose below. */
const gathered = (v: number) => v < TIE ? 0.115 + 0.27 * (1 - v / TIE) ** 1.5 : 0.115 + 0.075 * Math.min(1, (v - TIE) / 0.3) ** 0.7;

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

function createField() {
  let part = -1, told = false;
  return (c: FieldContext, o: Live, full: boolean, back: (left: string, right: string, open: number) => void, opened: () => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, alpha, layer, depth } = c, dt = Math.min(0.05, c.dt || 0), wide = aspect * (cols / rows), W = wide / 2, fit = Math.min(1, wide / 1.4), T = Math.max(0.3, o.duration);
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    // How far open: worked out from the clock when it opens by itself, eased towards your own prop otherwise.
    const still = o.paused && o.seek !== undefined, k = t % 11;
    if (o.demo) part = k < 7.4 ? c.clamp((k - 0.8) / 2.6) : 1 - c.clamp((k - 7.4) / 2.4); else if (o.open === undefined || still) part = c.clamp((t - o.delay) / T); else if (part < 0 || !c.dt) part = o.open ? 1 : 0; else part = c.clamp(part + ((o.open ? 1 : -1) * dt) / T);
    if (part >= 1 && !told) { told = true; opened(); } if (part <= 0) told = false;
    const P = glide(part), V = rgb(o.velvet), G = rgb(o.trim), moving = part > 0 && part < 1 ? 1 : 0;
    /** The curtain's inner edge, from the middle of the stage. The hem trails behind the rail as it goes. */
    const edge = (v: number) => { const lag = c.clamp(P * 1.12 - 0.12 * Math.min(1, v * 1.4)), at = W - gathered(v) * (0.72 + 0.28 * fit) * 1.12; return c.mix(-0.012, at, lag) + moving * 0.01 * Math.sin(v * 9 - t * 5); };
    const step = 14, left: string[] = [], right: string[] = []; for (let q = 0; q <= step; q++) { const e = Math.max(0, edge(q / step) + 0.004) / wide * 100, y = ((q / step) * 100).toFixed(1); left.push(`${(50 - e).toFixed(2)}% ${y}%`); right.push(`${(50 + e).toFixed(2)}% ${y}%`); }
    back(`polygon(0% 0%, ${left.join(", ")}, 0% 100%)`, `polygon(100% 0%, ${right.join(", ")}, 100% 100%)`, P);

    for (let y = 0; y < rows; y++) {
      const v = (y + 0.5) / rows, e = edge(v), cover = W - e, tieAt = P * c.smoothstep(0.55, 1, P);
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x, u = ((x + 0.5) / cols - 0.5) * wide, U = Math.abs(u), side = u < 0 ? 0 : 1;
        // The swag across the top hangs over everything: scallops with a gold fringe.
        const n = Math.max(3, Math.round(wide / 0.3)), w = wide / n, a = (((u + W) / w) % 1 + 1) % 1, q = Math.floor((u + W) / w), sag = Math.sqrt(Math.max(0, 1 - (a * 2 - 1) ** 2)), foot = 0.085 + 0.075 * sag + 0.002 * Math.sin(t * 1.1 + q);
        if (v < foot + 0.026) {
          if (v > foot) { put(i, 0.62 + 0.38 * Math.sin((u + W) * 190) * Math.sin(v * 40 + t), G, 1, 0.03, 1); continue; }
          const fold = 0.5 + 0.5 * Math.sin((v / Math.max(0.03, foot)) * 15 - sag * 4), l = 0.34 + 0.42 * fold * (0.5 + 0.5 * sag) - (a < 0.06 || a > 0.94 ? 0.18 : 0); put(i, l, V, 1, 0.05, 1); if (foot - v < 0.012) put(i, 0.92, G, 1, 0.04, 1); continue;
        }
        if (U > e) {
          // Velvet: eleven folds a side however tightly it is gathered, a slow ripple through them, a sheen along each crest.
          const f = ((U - e) / Math.max(0.02, cover)) * 11 + 0.22 * Math.sin(v * 5 + side * 2 + t * 0.7) + moving * 0.35 * Math.sin(v * 11 - t * 4), wave = Math.cos(f * TAU), crest = c.clamp(0.5 + 0.5 * wave), sheen = crest ** 5, shade = 1 - 0.35 * v + 0.1 * (1 - U / W), lead = U - e < 0.02;
          let l = (0.16 + 0.42 * crest + 0.24 * sheen) * shade, C: readonly number[] = V, kk = 0.78 + 0.22 * crest;
          if (lead) { C = G; l = 0.6 + 0.35 * Math.sin(v * 210); kk = 1; }
          if (v > 0.945 && v < 0.965) { C = G; l = 0.75 * (0.6 + 0.4 * crest); kk = 1; }
          const rope = Math.abs(v - TIE - (W - U) * 0.1 + 0.012); if (tieAt > 0.02 && rope < 0.019 * tieAt) { C = G; l = 0.55 + 0.45 * Math.sin((U * 1.4 + v) * 150); kk = 1; }
          l *= 1 - 0.55 * Math.exp(-((v - foot - 0.026) / 0.035)); put(i, l, C, kk, 0.1, 1); continue;
        }
        if (full) { alpha[i] = 0; lum[i] = 0; layer[i] = 0; depth[i] = 1; continue; } // your own content shows here
        // A bare stage: two crossed beams, dust in them, boards with a pool of light.
        const shut = c.smoothstep(0.02, 0.5, P), beam = (s: number) => { const ax = u - s * 0.62 * Math.min(1, W), len = v + 0.12, dir = -s * 0.62 * Math.min(1, W) / (FLOOR + 0.12), off = Math.abs(ax - dir * len) / (0.07 + 0.2 * len); return Math.max(0, 1 - off * off) * (1 - 0.35 * v); }, lit = beam(-1) + beam(1), dust = c.hash(x, Math.floor(y + t * 2.2 * (1 + (x % 3))), 5) > 0.993 ? 0.5 : 0;
        if (v < FLOOR) put(i, (0.05 + 0.3 * lit + dust * lit) * (0.25 + 0.75 * shut), [c.mix(70, 255, c.clamp(lit * 0.75)), c.mix(74, 226, c.clamp(lit * 0.75)), c.mix(128, 190, c.clamp(lit * 0.7))], 1, 1);
        else { const far = (v - FLOOR) / (1 - FLOOR), px = u / (0.55 + 0.6 * far), seam = Math.abs((((px * 9) % 1) + 1) % 1 - 0.5) > 0.455, pool = Math.exp(-((u / (0.5 * fit + 0.12)) ** 2) - ((far - 0.42) / 0.5) ** 2); put(i, (0.14 + 0.72 * pool) * (seam ? 0.55 : 1) * (0.3 + 0.7 * shut), [c.mix(120, 255, pool), c.mix(72, 206, pool), c.mix(52, 140, pool)], 1, 0.9); }
        const sh = U - e; if (sh > -0.05) lum[i] *= 0.45 + 0.55 * c.clamp(-sh / 0.05);
      }
    }
    if (c.paper) onPaper(c); else trim(c);
  };
}

export default function StageCurtain(props: StageCurtainProps) {
  const p = { ...defaults, ...props } as Live, full = p.children !== undefined && p.children !== null && p.children !== false;
  const latest = useRef(p), filled = useRef(full), root = useRef<HTMLDivElement>(null);
  useEffect(() => { latest.current = p; filled.current = full; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, filled.current, (left, right, open) => {
      const el = root.current; if (!el) return;
      // The cloth behind the glyphs, so nothing shows between them. What is on the stage can be reached once it can be seen.
      const [a, b, show] = ["a", "b", "show"].map((k) => el.querySelector<HTMLElement>(`[data-${k}]`)); if (a) a.style.clipPath = left; if (b) b.style.clipPath = right;
      if (show) { const seen = open > 0.35; show.style.zIndex = open > 0.97 ? "2" : "0"; show.style.visibility = seen || open > 0.02 ? "visible" : "hidden"; if (!filled.current) show.style.opacity = String(Math.min(1, Math.max(0, (open - 0.45) / 0.4))); }
    }, () => latest.current.onOpened?.());
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const cloth = { position: "absolute", inset: 0, pointerEvents: "none", background: `color-mix(in srgb, ${p.velvet} 32%, #000)` } as const;
  return (
    <div ref={root} className={p.className} style={{ position: "relative", isolation: "isolate", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <div data-show style={{ position: "absolute", inset: full ? "11% max(12%, 14cqh) 0" : "20% max(14%, 16cqh) 22%", display: "grid", placeItems: "center", textAlign: "center", fontFamily: "ui-sans-serif, system-ui, sans-serif", color: p.transparent ? "currentColor" : "#FFF6E4", pointerEvents: full ? undefined : "none", zIndex: full ? 0 : 2 }}>
        {full ? p.children : <div>
          <p style={{ margin: 0, fontSize: "clamp(16px, 5cqw, 60px)", fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1.04, textWrap: "balance", textShadow: p.transparent ? undefined : "0 0 18px rgb(0 0 0 / .8), 0 0 4px rgb(0 0 0 / .8)" }}>{p.title}</p>
          {p.subtitle && <p style={{ margin: "0.7em 0 0", fontSize: "clamp(11px, 1.8cqw, 20px)", textShadow: p.transparent ? undefined : "0 0 8px #000, 0 0 3px #000" }}>{p.subtitle}</p>}
        </div>}
      </div>
      <div style={{ ...cloth, bottom: "91%" }} /><div data-a style={cloth} /><div data-b style={cloth} />
      <div style={{ position: "absolute", inset: 0, zIndex: 1 }}><AsciiStage {...stage} {...CELLS} style={style} background={full ? "transparent" : stage.background} field={field} posterT={meta.posterT} /></div>
    </div>
  );
}
