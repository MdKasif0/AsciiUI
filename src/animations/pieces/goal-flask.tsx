"use client";
// AsciiUI · Goal flask · https://asciiui.site/animations/goal-flask
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "goal-flask",
  name: "Goal flask",
  job: "Transitions and loaders",
  use: "A glass flask that fills to show how close you are",
  description: "A laboratory flask filled with glowing liquid to your value out of your goal, measured by volume, so half full is half way. It pours in when it first shows, sloshes when the number changes or the pointer passes, and fizzes over when you reach the goal. For fundraisers, storage and usage limits, credits left, loyalty points and team targets.",
  tags: ["goal", "progress", "fundraiser", "quota", "usage", "storage", "credits", "liquid", "flask", "level"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 6.3,
  loopSeconds: null,
  fps: 60,
  layers: ["Glass", "Liquid"],
} as const;

export type GoalFlaskProps = PieceProps & {
  /** Your number so far, and the number that fills the flask. */
  value?: number;
  goal?: number;
  /** Written before and after both numbers: "$" and "", or "" and " GB". */
  before?: string;
  after?: string;
  /** The line under the numbers. */
  label?: string;
  /** The liquid, and the glint in it. */
  liquid?: string;
  glint?: string;
};

export const defaults = { value: 12400, goal: 20000, before: "$", after: "", label: "raised for the new library", liquid: "#35D0C0", glint: "#D9FF9E" };

type Live = GoalFlaskProps & typeof defaults;

/** Under the default look: everything in Round dots, the liquid on its own layer so a style list can set it apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const GLASS = [178, 208, 226], BASE = 0.71, FULL = 0.215, POUR = 2.2;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** Half the flask's width at height v (0 top of the stage, 1 bottom): a neck, a cone, round corners. */
const wall = (v: number) => {
  if (v < 0.055 || v > BASE) return 0;
  if (v < 0.085) return 0.092;
  const k = Math.min(1, Math.max(0, (v - 0.23) / (BASE - 0.23))), low = BASE - v;
  return 0.066 + 0.215 * (k < 0.12 ? (k * k) / 0.24 : k - 0.06) - (low < 0.05 ? 0.05 - Math.sqrt(0.0025 - (0.05 - low) ** 2) : 0);
};
/** The height the liquid reaches for a share of the goal, by volume. */
const HELD = (() => { const v = new Float32Array(201); for (let q = 1; q < 201; q++) v[q] = v[q - 1] + wall(c0(q)) ** 2; return v.map((x) => x / v[200]); })();
function c0(q: number) { return BASE - (q / 200) * (BASE - FULL); }
const levelOf = (share: number) => { let q = 0; while (q < 200 && HELD[q] < share) q++; const lo = HELD[Math.max(0, q - 1)]; return c0(q ? q - 1 + (share - lo) / (HELD[q] - lo || 1) : 0); };

function createField() {
  let shown = -1, slosh = 0, speed = 0, lastX = -1;
  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c, dt = Math.min(0.05, c.dt || 0);
    const share = c.clamp(o.value / (o.goal || 1)), wide = aspect * (cols / rows), z = Math.min(1, wide / 0.72), full = share >= 1;
    // The number moves the liquid with a little weight; the pointer and every change rock it.
    const was = shown; shown = shown < 0 || !dt ? share : shown + (share - shown) * (1 - Math.exp(-dt * 2.6));
    const pour = 1 - (1 - c.clamp(t / POUR)) ** 3, P = shown * pour, level = levelOf(P), filling = t < POUR || Math.abs(share - shown) > 0.004;
    if (pointer.inside && lastX >= 0) speed += c.clamp((pointer.x - lastX) / cols, -0.05, 0.05) * 2.2; lastX = pointer.inside ? pointer.x : -1;
    speed += (dt ? (shown - was) * 1.6 : 0) - slosh * 60 * dt; speed *= Math.exp(-dt * 1.7); slosh = c.clamp(slosh + speed * dt, -0.12, 0.12);
    const S = rgb(o.liquid), G = rgb(o.glint), rock = slosh + 0.05 * Math.exp(-t * 0.9) * Math.sin(t * 8), one = 1 / (rows * z), sway = 0.0042 + 0.004 * (1 - pour);
    const top = (u: number) => level + rock * u + sway * Math.sin(u * 34 + t * 3.1) + sway * 0.7 * Math.sin(u * 21 - t * 2.2);
    const drop = (t * 0.9) % 1, dropV = 0.02 + drop * drop * 0.9;

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = (((x + 0.5) / cols - 0.5) * wide) / z, v = ((y + 0.5) / rows - 0.39) / z + 0.39, U = Math.abs(u), w = wall(v), T = top(u);
      // Light from behind, in the liquid's colour, so the glass has something to stand against.
      const back = Math.exp(-((u / 0.42) ** 2) - ((v - 0.44) / 0.33) ** 2) * (0.1 + 0.2 * P); lum[i] = v < BASE ? back : 0; r[i] = S[0]; g[i] = S[1]; b[i] = S[2]; layer[i] = 0; depth[i] = 0.9;
      // The liquid's light on the table, brighter the more there is.
      const pv = v - BASE - 0.02, q = Math.hypot(u / 0.62, pv / 0.05);
      if (q < 1 && v > BASE) { const wob = 0.6 + 0.4 * Math.sin(u * 24 + t * 1.7) * Math.sin(u * 11 - t * 1.1); lum[i] = (1 - q) * (0.12 + 0.5 * P * wob); r[i] = S[0]; g[i] = S[1]; b[i] = S[2]; continue; }
      // Drops fall in from above while there is still some way to go.
      if (!full && U < Math.max(0.0055, one * 0.6) && v < T && Math.abs(v - dropV) < 0.012) { lum[i] = 0.95; r[i] = G[0]; g[i] = G[1]; b[i] = G[2]; layer[i] = 1; depth[i] = 0.2; continue; }
      if (filling && t < POUR && U < 0.008 + one * 0.4 && v < T) { lum[i] = 0.6 + 0.4 * c.hash(y - Math.floor(t * 70), 2); r[i] = S[0]; g[i] = S[1]; b[i] = S[2]; layer[i] = 1; continue; }
      if (!w || U > w + 0.02) {
        if (full) { const f = c.hash(x, Math.floor(y + t * 26), 4), h = Math.exp(-((u / 0.16) ** 2)) * c.smoothstep(-0.02, 0.08, v) * (v < 0.1 ? 1 : 0); if (f < h * 0.3) { lum[i] = 0.8; r[i] = G[0]; g[i] = G[1]; b[i] = G[2]; layer[i] = 1; } }
        continue;
      }
      const rel = U / w, rim = c.clamp(1 - Math.abs(U - w) / Math.max(0.011, one * 0.85));
      const mark = [0.25, 0.5, 0.75].some((m) => Math.abs(v - levelOf(m)) < one * 0.55) && u > w * 0.52 && u < w * 0.86;
      const shine = Math.exp(-(((u / w + 0.72) / 0.07) ** 2)) * c.smoothstep(0.24, 0.34, v) * c.smoothstep(0.69, 0.6, v);
      if (v > T && U < w - 0.006) {
        // Liquid: deep at the foot, lit near the surface, with slow folds of light and bubbles that wobble up.
        const down = c.clamp((v - T) / (BASE - T + 1e-3)), fold = 0.5 + 0.5 * Math.sin(u * 19 + 3 * c.noise2(u * 7, v * 9 - t * 0.5) + t * 0.9), skin = c.clamp(1 - (v - T) / (one * 1.7));
        let l = 0.42 + 0.28 * (1 - down) + 0.2 * fold * (1 - rel ** 3) + 0.14 * rel ** 4, m = 0.3 * fold * (1 - down) + 0.75 * skin;
        for (let n = 0; n < 22; n++) { const k = (t * (0.16 + 0.16 * c.hash(n, 1)) + c.hash(n, 2)) % 1, bv = c.mix(BASE - 0.02, T, k), bu = (c.hash(n, 3) - 0.5) * 1.5 * (wall(bv) - 0.03) + 0.008 * Math.sin(k * 26 + n), e = Math.hypot(u - bu, v - bv), rr = 0.004 + 0.012 * c.hash(n, 4) ** 2 * (0.5 + 0.7 * k); if (e < Math.max(rr, one * 0.55)) { l = 0.9 - 0.25 * c.clamp((u - bu + v - bv) / rr); m = Math.max(m, 0.55); } }
        if (mark) { l = 0.95; m = 1; }
        l = c.clamp(l + 0.42 * skin + 0.45 * shine); const h = c.clamp(m + 0.6 * shine);
        lum[i] = l; r[i] = c.mix(S[0] * (0.6 + 0.4 * l), G[0], h); g[i] = c.mix(S[1] * (0.6 + 0.4 * l), G[1], h); b[i] = c.mix(S[2] * (0.6 + 0.4 * l), G[2], h); layer[i] = 1; depth[i] = 0.2 + 0.4 * down; continue;
      }
      // Glass: a bright wall, a rolled lip, one long highlight, and the marks for each quarter.
      const lip = v < 0.085 ? 0.75 : 0, l = Math.max(rim * 0.8, lip, 0.9 * shine, mark ? 0.7 : 0, U < w ? 0.07 + 0.09 * rel ** 3 + back * 1.2 : 0), near = c.clamp((v - 0.2) / 0.5) * P;
      if (l > 0.02) { lum[i] = l; r[i] = c.mix(GLASS[0], S[0], near * 0.5); g[i] = c.mix(GLASS[1], S[1], near * 0.5); b[i] = c.mix(GLASS[2], S[2], near * 0.5); layer[i] = 0; depth[i] = 0.35; }
    }
  };
}

export default function GoalFlask(props: GoalFlaskProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), say = (n: number) => `${p.before}${n.toLocaleString("en-US")}${p.after}`;
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div role="meter" aria-label={p.label || "Goal"} aria-valuemin={0} aria-valuemax={p.goal} aria-valuenow={Math.min(p.goal, p.value)} aria-valuetext={`${say(p.value)} of ${say(p.goal)}`} className={p.className}
      style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} />
      {/* Drawn without a background, the text takes the page's colour. */}
      <div aria-hidden style={{ position: "absolute", left: 0, right: 0, top: "79%", textAlign: "center", pointerEvents: "none", lineHeight: 1.2, fontFamily: "ui-sans-serif, system-ui, sans-serif", color: p.transparent ? "currentColor" : "#F4F1EA" }}>
        <p style={{ margin: 0, fontSize: "clamp(15px, 3.2cqw, 34px)", fontWeight: 600, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>{say(p.value)} <span style={{ opacity: 0.6, fontWeight: 400 }}>of {say(p.goal)}</span></p>
        {p.label && <p style={{ margin: "2px 0 0", fontSize: "clamp(11px, 1.6cqw, 16px)", opacity: 0.7 }}>{p.label}</p>}
      </div>
    </div>
  );
}
