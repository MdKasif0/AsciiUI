"use client";
// AsciiUI · Balance scale · https://asciiui.site/animations/balance-scale
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "balance-scale",
  name: "Balance scale",
  job: "Brand and content",
  use: "A brass scale that weighs one number against another",
  description: "Two numbers on a brass balance. Marbles drop into each pan in proportion, the beam swings, overshoots and settles, and the heavier side hangs lower, so a comparison is clear before it is read. Change a value and it swings again. The labels are real text and move with the pans. For live polls, before and after, plan comparisons, for and against, and match-ups.",
  tags: ["compare", "comparison", "poll", "vote", "versus", "balance", "scale", "before after", "data"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5.2,
  loopSeconds: null,
  fps: 60,
  layers: ["Scale", "Marbles"],
} as const;

export type BalanceScaleProps = PieceProps & {
  left?: string;
  right?: string;
  leftValue?: number;
  rightValue?: number;
  /** Written after both numbers: "%", " votes", " hrs". */
  after?: string;
  leftColour?: string;
  rightColour?: string;
  metal?: string;
};

export const defaults = { left: "Remote", right: "In the office", leftValue: 64, rightValue: 36, after: "%", leftColour: "#4FC3E8", rightColour: "#FF7F66", metal: "#E2B266" };

type Live = BalanceScaleProps & typeof defaults;

/** Under the default look: everything in Round dots, the accents on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const ARM = 0.47, TOP = 0.2, HANG = 0.36, PAN = 0.185, BALL = 0.0365, MOST = 15, STEEP = 0.3;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** Where marble n of a pile sits: rows of five, then four, three… each nesting in the row below. */
const SEATS = (() => { const s: [number, number][] = []; for (let row = 0; s.length < MOST; row++) { const n = Math.max(1, 5 - row); for (let k = 0; k < n && s.length < MOST; k++) s.push([(k - (n - 1) / 2) * BALL * 1.94, -row * BALL * 1.66 - BALL]); } return s; })();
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
  let tilt = 0, speed = 0, ran = -1; const held = [0, 0];
  return (c: FieldContext, o: Live, place: (left: number, right: number, reach: number) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c, wide = aspect * (cols / rows), z = Math.min(1, wide / 1.42), one = 1 / (rows * z), sum = Math.max(1e-6, Math.abs(o.leftValue) + Math.abs(o.rightValue));
    const share = [Math.abs(o.leftValue) / sum, Math.abs(o.rightValue) / sum], want = share.map((s) => (s > 0 ? Math.max(1, Math.round(s * MOST)) : 0));
    // A damped swing. Drawn at one moment (a poster, a scrub), it is worked out from the start in small steps.
    const step = (dt: number, at: number) => { const loaded = [0, 1].map((q) => { const goal = Math.min(want[q], Math.max(0, (at - 0.7 - q * 0.12) * 9)); held[q] += (goal - held[q]) * Math.min(1, dt * 14); return held[q]; }); const pull = ((loaded[1] - loaded[0]) / MOST) * STEEP * 1.12; speed += ((pull - tilt) * 13 - speed * 1.5) * dt; tilt = c.clamp(tilt + speed * dt, -STEEP, STEEP); };
    if (!c.dt || ran < 0 || t < ran) { tilt = speed = held[0] = held[1] = 0; for (let q = Math.max(0, t - 14); q < t; q += 1 / 60) step(1 / 60, q); } else for (let left = c.dt; left > 0; left -= 1 / 60) step(Math.min(left, 1 / 60), t);
    ran = t;
    const nudge = pointer.inside ? (pointer.x / cols - 0.5) * 0.035 : 0, a = tilt + nudge, ca = Math.cos(a), sa = Math.sin(a), ends = [[-ARM * ca, TOP - ARM * sa], [ARM * ca, TOP + ARM * sa]], sway = speed * 0.09;
    place((ends[0][1] + HANG - 0.5) * z + 0.5, (ends[1][1] + HANG - 0.5) * z + 0.5, (ARM * z) / wide);
    const M = rgb(o.metal), MARK = [rgb(o.leftColour), rgb(o.rightColour)], WHITE = [255, 250, 236];
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    /** Polished brass: a soft light side, one hard highlight, and a warm bounce at the far edge. */
    const brass = (i: number, n: number, near: number, dim = 1) => { const hi = Math.exp(-(((n + 0.42) / 0.2) ** 2)), l = 0.34 + 0.36 * c.clamp(0.6 - n) + 0.5 * hi + 0.18 * c.smoothstep(0.7, 1, n); put(i, l * dim, [c.mix(M[0], 255, hi * 0.6), c.mix(M[1], 250, hi * 0.6), c.mix(M[2], 236, hi * 0.6)], 0.8 + 0.2 * l, near); };
    /** The column's outline: a turned shape, half width at height v. */
    const post = (v: number) => (v < TOP + 0.02 ? 0 : v < TOP + 0.05 ? 0.024 : v < 0.7 ? 0.0145 + 0.012 * Math.exp(-(((v - 0.46) / 0.028) ** 2)) + 0.007 * Math.exp(-(((v - 0.42) / 0.01) ** 2)) + 0.007 * Math.exp(-(((v - 0.5) / 0.01) ** 2)) : v < 0.755 ? 0.018 + 0.05 * ((v - 0.7) / 0.055) ** 2 : v < 0.78 ? 0.145 : v < 0.8 ? 0.13 : v < 0.835 ? 0.18 : 0);

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = (((x + 0.5) / cols - 0.5) * wide) / z, v = ((y + 0.5) / rows - 0.5) / z + 0.5;
      // A dark room with a light over the scale, tinted by each side, and a polished table.
      const lamp = Math.exp(-((u / 0.62) ** 2) - ((v - 0.36) / 0.42) ** 2), side = MARK[u < 0 ? 0 : 1], tint = c.clamp(Math.abs(u) * 1.1) * 0.55, table = v > 0.82;
      const wall = table ? 0.2 * Math.exp(-((u / 0.8) ** 2)) * (1 - (v - 0.82) * 2.5) : 0.2 * lamp; put(i, Math.max(0.12, wall), [c.mix(150, side[0], tint), c.mix(140, side[1], tint), c.mix(150, side[2], tint)], c.clamp(wall / 0.12), 1);
      if (table && !c.paper) { const w = post(1.648 - v); if (w && Math.abs(u) < w) put(i, 0.24 * (1 - (v - 0.835) * 6), M, 1, 0.9); }
      const w = post(v); if (w && Math.abs(u) < w) brass(i, u / w, 0.5, v > 0.755 ? 0.9 : 1);

      // The beam: deep in the middle, fine at its ends, engraved, turning on the knife edge.
      const X = u * ca + (v - TOP) * sa, Y = -u * sa + (v - TOP) * ca, q = Math.abs(X) / ARM, deep = 0.0125 + 0.026 * (1 - q) ** 1.6, dr = Math.hypot(u, v - TOP);
      if (q < 1.02 && Math.abs(Y) < deep) { brass(i, Y / deep, 0.3, q > 0.1 && q < 0.6 && Math.abs(Y) < deep - 0.013 ? 0.45 : 1); }
      if (dr < 0.031) brass(i, (u + v - TOP) / 0.04, 0.2); if (Math.hypot(u, v - TOP + 0.052) < 0.021) brass(i, (u + v - TOP + 0.052) / 0.026, 0.3);

      // Pans on three chains, with the marbles in them.
      for (let s = 0; s < 2; s++) {
        const [ex, ey] = ends[s], dx = u - ex, dy = v - ey, py = ey + HANG; if (Math.abs(dx) > 0.26 || dy < -0.03 || dy > HANG + 0.1) continue;
        const X2 = dx - sway * (dy / HANG), pv = v - py; if (Math.hypot(dx, dy) < 0.015) { brass(i, (dx + dy) / 0.015, 0.2); continue; }
        // The bowl, seen a little from above: far rim, marbles, then the bowl's front.
        const rim = Math.hypot(X2 / PAN, pv / 0.02), bowl = pv > 0 && Math.hypot(X2 / PAN, pv / 0.062) < 1;
        if (rim < 1) put(i, 0.24, M, 0.6, 0.28);
        let done = false; const pile = held[s], fresh = MARK[s];
        for (let n = 0; n < Math.ceil(pile - 0.02) && n < MOST; n++) { const [sx, sy] = SEATS[n], fall = Math.max(0, 1 - (pile - n)), bx = X2 - sx, by = pv - sy + 0.008 + fall * fall * 0.4, e = Math.hypot(bx, by) / BALL; if (e < 1) { const hi = Math.hypot(bx + 0.012, by + 0.014) < 0.0088, l = 0.86 - 0.5 * c.clamp((bx + by) / (BALL * 1.7)) - 0.32 * e ** 6 + 0.12 * (c.hash(n, s, 3) - 0.5); if (hi) put(i, 1, [255, 255, 255], 1, 0.1, 1); else put(i, l, fresh, 0.78 + 0.22 * l, 0.12, 1); done = true; } }
        if (bowl) { brass(i, X2 / PAN, 0.08, 1 - 0.4 * c.clamp(pv / 0.062)); done = true; } else if (Math.abs(rim - 0.95) < 0.13 && pv > -0.002) { put(i, 0.95, WHITE, 1, 0.08); done = true; }
        if (!done && dy > 0.01 && pv < 0) for (const f of [-1, 0.16, 1]) { const cx = f * PAN * 0.95 * (dy / HANG); if (Math.abs(X2 - cx) < Math.max(0.0042, one * 0.55)) { put(i, (dy / 0.017) % 1 < 0.6 ? 0.8 : 0.36, M, 1, 0.3); break; } }
      }
    }
    if (c.paper) onPaper(c);
  };
}

export default function BalanceScale(props: BalanceScaleProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), a = useRef<HTMLDivElement>(null), b = useRef<HTMLDivElement>(null);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, (left, right, reach) => {
      // The labels hang under their pans.
      if (a.current) { a.current.style.top = `${left * 100}%`; a.current.style.left = `${(0.5 - reach) * 100}%`; }
      if (b.current) { b.current.style.top = `${right * 100}%`; b.current.style.left = `${(0.5 + reach) * 100}%`; }
    });
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), say = (n: number) => `${n.toLocaleString("en-US")}${p.after}`;
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const side = (ref: typeof a, name: string, n: number, left: string) => (
    <div ref={ref} style={{ position: "absolute", left, top: "56%", width: "34%", transform: "translateX(-50%)", paddingTop: "clamp(12px, 4.4cqw, 54px)", textAlign: "center", lineHeight: 1.15 }}>
      <p style={{ margin: 0, fontSize: "clamp(17px, 3.6cqw, 40px)", fontWeight: 600, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}>{say(n)}</p>
      <p style={{ margin: "2px 0 0", fontSize: "clamp(12px, 1.7cqw, 18px)", opacity: 0.8 }}>{name}</p>
    </div>
  );
  return (
    <div role="group" aria-label={`${p.left} against ${p.right}`} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size", overflow: "hidden" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} />
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", color: p.transparent ? "currentColor" : "#F4F1EA" }}>{side(a, p.left, p.leftValue, "24%")}{side(b, p.right, p.rightValue, "76%")}</div>
    </div>
  );
}
