"use client";
// AsciiUI · Birthday cake · https://asciiui.site/animations/birthday-cake
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "birthday-cake",
  name: "Birthday cake",
  job: "Interaction and states",
  use: "A cake with your number in candles, to blow out",
  description: "A frosted cake with your number standing on it in wax, a flame on every digit. The flames lean away from the cursor, and one press blows them out in a row, with smoke, a dark room and a wish. Any number up to four characters works: 30, 5, 100 or 10K. For birthdays, company anniversaries, subscriber milestones and thank you pages.",
  tags: ["birthday", "cake", "candles", "anniversary", "milestone", "celebration", "party", "wish", "number"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2.6,
  loopSeconds: null,
  fps: 60,
  layers: ["Cake", "Flames"],
} as const;

export type BirthdayCakeProps = PieceProps & {
  /** The number in candles, up to four letters or digits. */
  number?: string;
  title?: string;
  note?: string;
  action?: string;
  /** Once they are out: the words, and the button that lights them again. */
  wish?: string;
  relight?: string;
  onBlow?: () => void;
  icing?: string;
  sponge?: string;
  wax?: string;
  /** Goes out and lights again by itself until someone presses the button. For a picture, not for a page. */
  demo?: boolean;
  ariaLabel?: string;
};

export const defaults = { number: "30", title: "Happy birthday, Mia", note: "Take a breath and make a wish.", action: "Blow them out", wish: "Don't tell anyone what it was", relight: "Light them again", icing: "#FFC2D1", sponge: "#8E4A2E", wax: "#3FA9D6", demo: false };

type Live = BirthdayCakeProps & typeof defaults;

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** Beside the picture on a wide stage, under it on a tall one. */
const WIDE = { left: "60%", right: "4%", top: "50%", bottom: "auto", transform: "translateY(-50%)", textAlign: "left", alignItems: "flex-start" }, TALL = { left: "6%", right: "6%", top: "auto", bottom: "5%", transform: "none", textAlign: "center", alignItems: "center" };
/** In stage heights: the cake's half width, the back and front of its top, its foot, and how tall the digits stand. */
const HALF = 0.31, TOP = 0.555, DEEP = 0.052, FOOT = 0.79, DIGIT = 0.225, SEAT = TOP + 0.012;
const CREAM = [255, 246, 228], FIRE = [255, 196, 92];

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

/** The digits as coverage, 0 to 1, with where each one's wick stands (0 to 1 across, 0 to 1 down). */
const FH = 96;
function digits(text: string) {
  const cv = document.createElement("canvas"), x0 = cv.getContext("2d")!, face = "900 100px ui-rounded, 'Arial Rounded MT Bold', ui-sans-serif, system-ui, sans-serif", chars = [...text.trim().toUpperCase()].slice(0, 4); x0.font = face;
  const w = chars.map((s) => x0.measureText(s).width), sum = w.reduce((a, q) => a + q, 0) + 9 * Math.max(0, chars.length - 1), box = x0.measureText("0"), tall = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent || 72, k = (FH - 4) / tall, W = Math.max(1, Math.ceil(sum * k)); cv.width = W; cv.height = FH;
  const x = cv.getContext("2d", { willReadFrequently: true })!; x.scale(k, k); x.font = face; x.fillStyle = "#fff"; let at = 0; const mid = chars.map((s, q) => { x.fillText(s, at, box.actualBoundingBoxAscent + 2 / k); const m = at + w[q] / 2; at += w[q] + 9; return m * k; });
  const d = x.getImageData(0, 0, W, FH).data, mask = new Float32Array(W * FH); for (let i = 0; i < mask.length; i++) mask[i] = d[i * 4 + 3] / 255;
  const wicks = mid.map((m) => { let best = 0, y = 0; for (y = 0; y < FH; y++) { let from = -1, to = -1; for (let q = Math.max(0, Math.round(m - 30 * k)); q < Math.min(W, m + 30 * k); q++) if (mask[y * W + q] > 0.5) { if (from < 0) from = q; to = q; } if (from >= 0) { best = (from + to) / 2; break; } } return [best / W, y / FH]; });
  return { mask, W, wicks: wicks.length ? wicks : [], ratio: W / FH };
}

function createField() {
  let text: string | null = null, wax = { mask: new Float32Array(1), W: 1, wicks: [] as number[][], ratio: 1 }, out = -1, lit = 9, gust = 0, lastX = -1, was: boolean | null = null;
  return (c: FieldContext, o: Live, blown: boolean, own: boolean, place: (tall: boolean) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c, dt = Math.min(0.05, c.dt || 0), wide = aspect * (cols / rows), tall = wide < 1.25, z = tall ? Math.min(0.78, wide / 0.8) : 1, ox = tall ? 0 : -0.36, oy = tall ? 0.36 : 0.5, one = 1 / (rows * z);
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    if (was !== tall) { was = tall; place(tall); } if (o.number !== text) { text = o.number; wax = digits(text.trim() || "1"); }
    // Seconds since they were blown out (below zero: burning), and since they were lit.
    if (!own && (o.demo || (o.paused && o.seek !== undefined))) { const k = t % 10; out = k > 5 && k < 9 ? k - 5 : -1; lit = k >= 9 ? k - 9 : 9; } else if (blown) out = out < 0 || !c.dt ? (c.dt ? 0 : 9) : out + dt; else { if (out >= 0) lit = 0; out = -1; lit = c.dt ? lit + dt : 9; }
    if (pointer.inside && lastX >= 0) gust += c.clamp((pointer.x - lastX) / cols, -0.04, 0.04) * 6; lastX = pointer.inside ? pointer.x : -1; gust = c.clamp(gust * Math.exp(-dt * 2.6), -1, 1);
    const n = wax.wicks.length, hw = Math.min(DIGIT * wax.ratio, 0.5) / 2, hh = hw * 2 / wax.ratio, foot = SEAT, head = foot - hh, I = rgb(o.icing), S = rgb(o.sponge), X = rgb(o.wax);
    const flames = wax.wicks.map(([a, e], q) => { const px = -hw + a * hw * 2, near = pointer.inside ? ((pointer.x / cols - 0.5) * wide - ox) / z - px : 9, puff = out < 0 ? 0 : c.clamp((out - q * 0.16) / 0.28), size = Math.min(1, Math.max(0, (lit - q * 0.14) / 0.3)) * (1 - puff) * (0.94 + 0.06 * Math.sin(t * 13 + q * 2) + 0.04 * Math.sin(t * 29 + q)); return { px, py: head + e * hh - 0.022, size, lean: gust * 0.9 - 0.5 * Math.sign(near) * Math.exp(-Math.abs(near) * 9) + 0.09 * Math.sin(t * 3.1 + q * 1.7) + puff * 2.4 }; });
    const light = n ? flames.reduce((m, f) => m + f.size, 0) / n : 0, dark = 0.3 + 0.7 * light;

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = (((x + 0.5) / cols - 0.5) * wide - ox) / z, v = ((y + 0.5) / rows - oy) / z + 0.5, U = Math.abs(u);
      // The room: warm round the flames, soft lights far off, bunting across the top.
      const halo = Math.exp(-((u / 0.55) ** 2) - ((v - 0.34) / 0.42) ** 2); put(i, 0.05 + 0.34 * halo * light + 0.05 * halo, [c.mix(96, 236, halo * light), c.mix(84, 128, halo * light), c.mix(150, 96, halo * light)], 1, 1);
      const gx = Math.floor((u + 5) / 0.27), gy = Math.floor((v + 5) / 0.27), bx = (gx + 0.25 + 0.5 * c.hash(gx, gy, 1)) * 0.27 - 5, by = (gy + 0.25 + 0.5 * c.hash(gx, gy, 2)) * 0.27 - 5, br = 0.022 + 0.032 * c.hash(gx, gy, 3), bd = Math.hypot(u - bx, v - by); if (v < 0.72 && bd < br && (tall || u < 0.42) && c.hash(gx, gy, 4) > 0.45) { const m = c.hash(gx, gy, 5), l = (bd > br - one * 1.4 ? 0.3 : 0.2) * (0.75 + 0.25 * Math.sin(t * 0.8 + gx * 3 + gy)); if (l > lum[i]) put(i, l, m < 0.35 ? [255, 180, 96] : m < 0.7 ? [255, 120, 150] : [110, 190, 230], 1, 0.95); }
      const gu = ((x + 0.5) / cols - 0.5) * wide, gv = (y + 0.5) / rows, sag = 0.02 + 0.055 * (1 - ((gu / wide) * 2) ** 2) + 0.004 * Math.sin(t * 0.9 + gu * 4), fl = (((gu / 0.115) % 1) + 1) % 1, dv = gv - sag; if (Math.abs(dv) < 0.004) put(i, 0.6 * dark, CREAM, 1, 0.5); else if (dv > 0 && dv < 0.085 * (1 - Math.abs(fl - 0.5) * 2.25)) { const q = ((Math.floor(gu / 0.115) % 4) + 4) % 4; put(i, (0.66 + 0.16 * Math.sin(fl * 5 + t)) * (0.42 + 0.58 * light), [I, X, FIRE, CREAM][q], 1, 0.5); }

      // The table and the stand.
      if (v > 0.885) { const pool = Math.exp(-((u / 0.6) ** 2)); put(i, (0.12 + 0.3 * pool) * dark * (v < 0.895 ? 1.4 : 1), [176, 108, 84], 1, 0.9); } if (Math.hypot(u / 0.2, (v - 0.9) / 0.018) < 1) lum[i] *= 0.4;
      const pl = Math.hypot(u / 0.385, (v - FOOT - 0.01) / 0.04); if (pl < 1 || (v > FOOT + 0.01 && v < FOOT + 0.022 && U < 0.385)) put(i, (0.62 + 0.3 * Math.exp(-(((u + 0.2) / 0.1) ** 2)) + (pl > 0.9 ? 0.15 : 0)) * dark, [236, 240, 246], 1, 0.45); else if (v > FOOT + 0.03 && v < 0.9 && U < 0.03 + 0.09 * c.clamp((v - 0.855) / 0.045) ** 2 + 0.05 * c.clamp((FOOT + 0.07 - v) / 0.04) ** 2) put(i, (0.45 + 0.4 * Math.exp(-(((u + 0.012) / 0.016) ** 2))) * dark, [226, 232, 242], 1, 0.46);

      // The cake: sponge and cream, icing running down the side, a ring of piping, sprinkles.
      const te = Math.hypot(u / HALF, (v - TOP) / DEEP), round = Math.sqrt(Math.max(0, 1 - (u / HALF) ** 2)), side = U < HALF && v >= TOP && v < FOOT + 0.024 * round - 0.012, an = Math.asin(c.clamp(u / HALF, -1, 1)), low = v - DEEP * round;
      if (side || te < 1) {
        const around = 0.42 + 0.5 * Math.max(0, Math.cos(an + 0.55)) + 0.12 * light, drip = TOP + 0.045 + 0.05 * Math.abs(Math.sin(an * 5.5 + 1)) ** 3 + 0.018 * Math.sin(an * 13), k = (low - TOP) / (FOOT - TOP), layerAt = Math.abs(k - 0.62) < 0.07;
        if (te < 1) { const pool = flames.reduce((m, f) => m + f.size * Math.exp(-((u - f.px) ** 2) / 0.02), 0); put(i, (0.72 + 0.12 * light + 0.16 * Math.min(1, pool)) * (0.45 + 0.55 * light), I, 1, 0.3); }
        else if (low < drip) put(i, (0.32 + 0.62 * around) * (0.42 + 0.58 * light) * (drip - low < 0.01 ? 1.12 : 1), I, 1, 0.3);
        else put(i, (layerAt ? 0.5 + 0.5 * around : (0.36 + 0.4 * around) * (0.86 + 0.2 * c.hash(Math.floor(an * 40), Math.floor(low * 130), 2))) * (0.42 + 0.58 * light) * (low - drip < 0.012 ? 0.6 : 1), layerAt ? CREAM : S, 1, 0.31);
        const sg = Math.floor(an * 17 + 40), sv = Math.floor(low / 0.03), sp = c.hash(sg, sv, 8); if (te >= 1 && low < drip - 0.012 && sp > 0.62 && Math.hypot((an * 17 + 40 - sg - 0.5) * 0.02, (low / 0.03 - sv - 0.5) * 0.03) < 0.0062) put(i, 0.95 * (0.45 + 0.55 * light), [X, FIRE, CREAM, [255, 104, 120]][sg % 4], 1, 0.25, 1);
        const pip = Math.abs((((an * 9.5) % 1) + 1) % 1 - 0.5), rim = low - FOOT + 0.028; if (te >= 1 && rim > 0 && rim > 0.026 * pip ** 2 * 3) put(i, (0.95 - 0.7 * pip) * (0.45 + 0.55 * light), CREAM, 1, 0.24);
      }
      // Cream blobs round the top, behind the digits, then the digits in striped wax.
      const a = (u + hw) / (hw * 2), e = (v - head) / hh; if (a >= 0 && a < 1 && e >= 0 && e < 1 && n) {
        const W = wax.W, fx = Math.floor(a * W), fy = Math.floor(e * FH), at = (p: number, q: number) => (p < 0 || q < 0 || p >= W || q >= FH ? 0 : wax.mask[q * W + p]), m = at(fx, fy);
        if (m > 0.5) { const step = Math.max(3, FH * one / hh * 1.3), edge = at(Math.round(fx - step), Math.round(fy - step)) < 0.5, under = at(Math.round(fx + step), Math.round(fy + step)) < 0.5, stripe = (((a * hw * 2 + e * hh * 0.7) / 0.042) % 1 + 1) % 1 < 0.42, top = flames.reduce((q, f) => q + f.size * Math.exp(-((u - f.px) ** 2 + (v - f.py) ** 2) / 0.006), 0); put(i, ((edge ? 1 : under ? 0.5 : stripe ? 0.92 : 0.76) + 0.25 * Math.min(1, top)) * (0.5 + 0.5 * light), edge || stripe ? CREAM : X, under ? 0.8 : 1, 0.15); }
      }
      if (Math.abs(v - foot) < 0.017 && n) { const q = (((u / 0.037) % 1) + 1) % 1 - 0.5; if (U < hw + 0.03 && Math.hypot(q * 0.037, v - foot - 0.004) < 0.0165) put(i, (0.94 - 0.3 * Math.abs(q)) * (0.45 + 0.55 * light), CREAM, 1, 0.12); }
      // Wicks, flames that lean, and the smoke when they are gone.
      for (let q = 0; q < n; q++) {
        const f = flames[q], wx = u - f.px, wy = f.py + 0.022 - v; if (Math.abs(wx) > 0.13 || wy < -0.01 || wy > 0.42) continue;
        if (wy < 0.024 && Math.abs(wx) < Math.max(0.0035, one * 0.55)) put(i, f.size > 0.1 ? 0.9 : 0.42, f.size > 0.1 ? [255, 160, 90] : [130, 110, 110], 1, 0.1);
        if (f.size > 0.05) { const H = 0.088 * f.size, k = (wy - 0.008) / H, sx = wx - f.lean * 0.035 * Math.max(0, k) ** 1.6; if (k > 0 && k < 1) { const w = 0.021 * f.size * Math.sin(Math.PI * k ** 0.62) ** 0.85, d = Math.abs(sx) / Math.max(0.002, w); if (d < 1) { const core = 1 - d; put(i, 0.78 + 0.22 * core, k < 0.16 ? [150, 180, 255] : [255, c.mix(140, 250, core), c.mix(50, 200, core * (1 - k * 0.5))], 1, 0.02, 1); continue; } } const h = Math.exp(-((wx * wx + (wy - H * 0.45) ** 2) / 0.0021)) * f.size * 0.55; if (h > 0.05 && depth[i] > 0.1) { lum[i] = c.clamp(lum[i] + h); r[i] = c.mix(r[i], 255, h); g[i] = c.mix(g[i], 190, h); b[i] = c.mix(b[i], 96, h); } }
        else if (out >= 0) { const s = out - q * 0.16 - 0.2, reach = s * 0.17, k = (wy - 0.02) / 0.4; if (s > 0 && wy > 0.02 && wy < reach + 0.02) { const mx = 0.028 * Math.sin(wy * 30 - t * 2.4 + q) * k * 2 + 0.05 * k, f2 = Math.exp(-(((wx - mx) / (0.007 + 0.022 * k)) ** 2)) * (1 - k) * c.clamp((5 - s) / 1.6) * 0.62; if (f2 > 0.06 && f2 > lum[i] * 0.4) put(i, Math.max(lum[i], f2), [206, 206, 224], 1, 0.09); } }
      }
    }
    if (c.paper) onPaper(c); else trim(c);
  };
}

export default function BirthdayCake(props: BirthdayCakeProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), root = useRef<HTMLDivElement>(null), live = useRef({ blown: false, own: false }), [blown, setBlown] = useState(false);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, live.current.blown, live.current.own, (tall) => { const el = root.current?.querySelector<HTMLElement>("[data-words]"); if (el) Object.assign(el.style, tall ? TALL : WIDE); });
  }, []);
  const press = () => { live.current = { blown: !blown, own: true }; setBlown(!blown); if (!blown) p.onBlow?.(); };
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div ref={root} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      <div data-words style={{ position: "absolute", display: "flex", flexDirection: "column", gap: "clamp(4px, 1cqw, 12px)", pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", lineHeight: 1.2, color: p.transparent ? "currentColor" : "#F7F2E8", textShadow: p.transparent ? undefined : "0 0 8px #000, 0 0 3px #000", ...WIDE } as CSSProperties}>
        <p style={{ margin: 0, fontSize: "clamp(15px, 3.3cqw, 38px)", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.1, textWrap: "balance" }}>{p.title}</p>
        <p role="status" style={{ margin: 0, fontSize: "clamp(11px, 1.6cqw, 17px)", opacity: 0.82, lineHeight: 1.35 }}>{blown ? p.wish : p.note}</p>
        <button type="button" onClick={press} style={{ pointerEvents: "auto", marginTop: "clamp(2px, 0.6cqw, 8px)", padding: "0.45em 1.1em", minHeight: 28, border: 0, borderRadius: 8, background: p.icing, color: "#17120E", font: "inherit", fontSize: "clamp(11px, 1.5cqw, 16px)", fontWeight: 600, textShadow: "none", cursor: "pointer" }}>{blown ? p.relight : p.action}</button>
      </div>
    </div>
  );
}
