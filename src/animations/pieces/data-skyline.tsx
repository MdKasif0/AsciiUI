"use client";
// AsciiUI · Data skyline · https://asciiui.site/animations/data-skyline
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "data-skyline",
  name: "Data skyline",
  job: "Brand and content",
  use: "Your numbers as a city at dusk, one tower each",
  description: "Give it a handful of numbers and it builds a waterfront: one tower for each, as tall as its number, rising floor by floor with the windows coming on behind. The tallest carries a red light, the whole street is mirrored in the water, and every figure is real text above its roof. Roofs are flat and start from zero, so it reads as honestly as a bar chart. For annual reports, growth stories, impact pages, investor updates and dashboards.",
  tags: ["chart", "data", "bar chart", "city", "skyline", "growth", "report", "stats", "numbers", "buildings"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5,
  loopSeconds: null,
  fps: 60,
  layers: ["Sky and water", "Towers"],
} as const;

export type DataSkylineProps = PieceProps & {
  /** Your numbers, divided by "|", each a name and then its value: "2023 1840 | 2024 2610". Up to 12. */
  data?: string;
  title?: string;
  note?: string;
  /** Written before and after each number. */
  before?: string;
  after?: string;
  /** When there are no numbers yet. */
  empty?: string;
  glass?: string;
  windows?: string;
  dusk?: string;
};

export const defaults = { data: "2020 1240 | 2021 1980 | 2022 2650 | 2023 3120 | 2024 4480 | 2025 5230 | 2026 7410", title: "Seven years, one street", note: "Members at the end of each year", before: "", after: "", empty: "No numbers yet", glass: "#3E6FA3", windows: "#FFD27A", dusk: "#F0765A" };

type Live = DataSkylineProps & typeof defaults;
type Row = { name: string; value: number };

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** In stage heights: the waterline, the tallest tower, and how far the side of a tower recedes. */
const SHORE = 0.8, TALLEST = 0.5, SIDE = 0.022, MARGIN = 0.06;
/** Your numbers. The value is the last thing in each entry; an entry without one is left out, and nothing goes below zero. */
const rowsOf = (data: string): Row[] => data.split(/\||\n/).map((s) => { const m = /^(.*?)[\s:]*(-?[\d,]*\.?\d+)\s*$/.exec(s.trim()); return m ? { name: m[1].trim(), value: Math.max(0, Number(m[2].replace(/,/g, ""))) } : null; }).filter((q): q is Row => !!q && Number.isFinite(q.value)).slice(0, 12);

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
  let shown: number[] = [], was = "";
  return (c: FieldContext, o: Live, data: Row[], raise: (heights: number[]) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c, dt = Math.min(0.05, c.dt || 0), wide = aspect * (cols / rows), n = data.length, most = Math.max(1e-9, ...data.map((q) => q.value)), slot = (wide * (1 - MARGIN * 2)) / Math.max(1, n), hw = Math.min(0.105, slot * 0.33), one = 1 / rows;
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    // Heights: up from the ground at the start, one after another, then eased to every new number.
    if (shown.length !== n) shown = data.map((q) => q.value / most); else shown = shown.map((h, q) => (dt ? h + (data[q].value / most - h) * (1 - Math.exp(-dt * 3.4)) : data[q].value / most));
    const tall = shown.map((h, q) => { const k = c.clamp((t - 0.25 - q * 0.16) / 1.5); return h * TALLEST * (1 - (1 - k) ** 3); }), key = `${t < 6 || dt === 0 ? tall.map((h) => h.toFixed(3)) : shown.map((h) => h.toFixed(3))}`, top = data.findIndex((q) => q.value === most), under = pointer.inside ? Math.floor(((pointer.x / cols - 0.5) * wide + wide * (0.5 - MARGIN)) / slot) : -1, G = rgb(o.glass), W = rgb(o.windows), D = rgb(o.dusk);
    if (key !== was) { was = key; raise(tall); }
    /** The street at a place: writes the cell, or says there is only sky. m dims it for the water. */
    const street = (i: number, u: number, v: number, m: number) => {
      const s = (u + wide * (0.5 - MARGIN)) / slot, q = Math.floor(s), mid = -wide * (0.5 - MARGIN) + (q + 0.5) * slot, dx = u - mid;
      if (q >= 0 && q < n) {
        const h = tall[q], roof = SHORE - h, a = dx + hw, front = dx > -hw && dx < hw - SIDE * 1.6, side = dx >= hw - SIDE * 1.6 && dx < hw, lift = side ? ((dx - hw + SIDE * 1.6) / 1.6) * 0.9 : 0, star = q === top, hot = q === under, lit = c.clamp((t - 1.1 - q * 0.16) / 1.6);
        // The roof, seen a little from above, and the red light on the tallest.
        const back = v < roof && v > roof - SIDE * 0.9 && dx > -hw + ((roof - v) / 0.9) * 1.6 && dx < hw - SIDE * 1.6 + ((roof - v) / 0.9) * 1.6; if (h > 0.004 && back) { put(i, 0.62 * m, [c.mix(G[0], 255, 0.45), c.mix(G[1], 240, 0.45), c.mix(G[2], 235, 0.45)], 1, 0.3, 1); return true; }
        if (star && h > 0.05) { const bu = Math.hypot(dx, v - roof + SIDE * 0.45), blink = 0.35 + 0.65 * (Math.sin(t * 2.6) > 0 ? 1 : 0.1); if (bu < 0.0085) { put(i, blink * m, [255, 92, 78], 1, 0.1, 1); return true; } if (bu < 0.04 && v < roof - SIDE * 0.9) { const f = Math.exp(-((bu / 0.018) ** 2)) * blink * 0.6; if (f > 0.05) { lum[i] = c.clamp(lum[i] + f * m); r[i] = c.mix(r[i], 255, f); g[i] = c.mix(g[i], 92, f); b[i] = c.mix(b[i], 78, f); } } }
        if ((front || side) && v > roof - lift && v < SHORE) {
          const y = v - roof + lift, fall = c.clamp((v - roof) / Math.max(0.05, h)), wx = side ? (dx - hw + SIDE * 1.6) / 0.0175 : a / 0.0235, wy = y / 0.0235, cx = wx % 1, cy2 = wy % 1, pane = cx > 0.22 && cx < 0.82 && cy2 > 0.28 && cy2 < 0.8 && y > 0.012 && SHORE - v > 0.03, id = c.hash(Math.floor(wx) + q * 31 + (side ? 500 : 0), Math.floor((SHORE - v) / 0.0235), 4), on = id < 0.52 * lit + (hot ? 0.3 : 0) && !(c.hash(Math.floor(wx) + q * 31, Math.floor((SHORE - v) / 0.0235), Math.floor(t * 0.35 + id * 9)) > 0.94), door = SHORE - v < 0.026 && Math.abs(dx + SIDE * 0.8) < 0.014;
          const sheen = 0.16 * Math.exp(-(((a + y * 0.35 - ((t * 0.05 + q * 0.37) % 1.4)) / 0.035) ** 2)), body = (side ? 0.2 : 0.36 + 0.1 * (1 - fall)) + (y < 0.006 ? 0.25 : 0) + (front ? sheen : 0) + (hot ? 0.12 : 0), mixD = side ? 0.05 : 0.3 * (1 - fall);
          if (door || (pane && on)) put(i, (side ? 0.62 : 0.84 + 0.16 * id) * m, [W[0], W[1], c.mix(W[2], 200, id > 0.42 ? 0.6 : 0)], 1, 0.2, 1); else put(i, (pane ? body * 0.66 : body) * m, [c.mix(G[0], D[0], mixD), c.mix(G[1], D[1], mixD), c.mix(G[2], D[2], mixD)], 1, 0.3, 1); return true;
        }
      }
      // The rest of town, far off and low: never as tall as a number.
      for (const [far, high] of [[0.075, 0.06], [0.052, 0.036]]) { const k = Math.floor((u + 9) / far), h = high * (0.35 + 0.65 * c.hash(k, far * 1000)); if (v > SHORE - h && v < SHORE) { const lamp = c.hash(Math.floor((u + 9) / 0.0115), Math.floor(v / 0.0135), 6) > 0.86; put(i, (lamp ? 0.42 : far > 0.06 ? 0.13 : 0.09) * m, lamp ? W : [84, 82, 130], 1, 0.7); return true; } }
      return false;
    };
    /** Dusk: warm by the water, deep blue overhead, long bars of cloud, a few early stars. */
    const sky = (i: number, x: number, y: number, u: number, v: number, m: number) => {
      const k = c.clamp(v / SHORE), warm = k ** 2.6, cloud = c.smoothstep(0.1, 0.62, c.noise2(u * 1.1 + t * 0.012, v * 9) + 0.4 * c.noise2(u * 3.2 + t * 0.02, v * 21)) * Math.exp(-(((v - 0.5) / 0.2) ** 2)), star = m === 1 && v < 0.36 && c.hash(x, y, 9) > 0.994 ? (0.4 + 0.4 * Math.sin(t * 1.5 + x)) * (1 - k) : 0;
      put(i, (0.12 + 0.36 * warm + 0.17 * cloud) * m + star, [c.mix(58, D[0], c.clamp(warm * 1.1 + 0.55 * cloud)), c.mix(66, D[1] * 1.12, c.clamp(warm * 1.05 + 0.4 * cloud)), c.mix(140, D[2] * 1.15, c.clamp(warm + 0.3 * cloud))], 1, 1);
    };
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows; if (v < SHORE) { sky(i, x, y, u, v, 1); street(i, u, v, 1); continue; }
      if (v < SHORE + 0.012) { put(i, v < SHORE + 0.005 + one * 0.3 ? 0.5 : 0.18, [214, 176, 160], 1, 0.25); continue; }
      // The water: the street again, upside down, broken by ripples that widen towards you.
      const e = v - SHORE - 0.012, wob = (0.004 + e * 0.07) * Math.sin(v * 190 - t * 1.6 + 2.5 * c.noise2(u * 5, v * 12 - t * 0.3)), m = 0.62 - e * 1.9, V = SHORE - e * 2.3 - 0.004, uu = u + wob, gap = Math.sin(v * 420 - t * 2.1 + 3 * c.noise2(u * 3, v * 20)) > 0.62; sky(i, x, y, uu, V, m); street(i, uu, V, m); depth[i] = 1; if (gap) lum[i] *= 0.45;
    }
    if (c.paper) onPaper(c); else trim(c);
  };
}

export default function DataSkyline(props: DataSkylineProps) {
  const p = { ...defaults, ...props } as Live, data = useMemo(() => rowsOf(p.data), [p.data]);
  const root = useRef<HTMLDivElement>(null), latest = useRef(p), numbers = useRef(data);
  useEffect(() => { latest.current = p; numbers.current = data; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, numbers.current, (heights) => root.current?.querySelectorAll<HTMLElement>("[data-roof]").forEach((el, q) => { const h = heights[q] ?? 0; el.style.bottom = `${(1 - SHORE + h + SIDE + 0.012) * 100}%`; }));
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const most = Math.max(1e-9, ...data.map((q) => q.value)), n = Math.max(1, data.length), say = (v: number) => `${p.before}${v.toLocaleString("en-US")}${p.after}`, small = `clamp(8.5px, ${Math.min(1.7, 11 / n).toFixed(2)}cqw, 19px)`, at = (q: number) => `${(MARGIN + ((q + 0.5) / n) * (1 - MARGIN * 2)) * 100}%`, ink = p.transparent ? "#1C1B19" : "#FFF7EA", halo = p.transparent ? "0 0 4px #fff, 0 0 2px #fff" : "0 0 6px rgb(16 12 34 / .95), 0 0 2px rgb(16 12 34 / .95)", hidden = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" } as const;
  return (
    <div ref={root} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} />
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", color: ink, textShadow: halo, lineHeight: 1.15 }}>
        <div style={{ position: "absolute", left: "5%", top: "7%", maxWidth: "52%" }}>
          <p style={{ margin: 0, fontSize: "clamp(14px, 3cqw, 34px)", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.08 }}>{data.length ? p.title : p.empty}</p>
          {p.note && data.length > 0 && <p style={{ margin: "0.4em 0 0", fontSize: "clamp(10.5px, 1.5cqw, 16px)", opacity: 0.88 }}>{p.note}</p>}
        </div>
        <div aria-hidden style={{ fontSize: small, fontVariantNumeric: "tabular-nums" }}>
          {data.map((q, k) => <span key={k}>
            <span data-roof style={{ position: "absolute", left: at(k), bottom: `${(1 - SHORE + (q.value / most) * TALLEST + SIDE + 0.012) * 100}%`, translate: "-50% 0", fontWeight: 600, whiteSpace: "nowrap" }}>{say(q.value)}</span>
            <span style={{ position: "absolute", left: at(k), top: `${(SHORE + 0.035) * 100}%`, translate: "-50% 0", whiteSpace: "nowrap" }}>{q.name}</span>
          </span>)}
        </div>
        {data.length > 0 && <div style={hidden}><table><caption>{p.title}{p.note && `. ${p.note}`}</caption><tbody>{data.map((q, k) => <tr key={k}><th scope="row">{q.name}</th><td>{say(q.value)}</td></tr>)}</tbody></table></div>}
      </div>
    </div>
  );
}
