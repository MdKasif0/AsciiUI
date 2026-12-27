"use client";
// AsciiUI · Desk lamp · https://asciiui.site/animations/desk-lamp
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "desk-lamp",
  name: "Desk lamp",
  job: "Interaction and states",
  use: "A lamp with a pull cord that switches your light and dark theme",
  description: "A lamp on a desk by a window. Pull the cord and the bulb flickers on, light spreads up the wall and over the books, and a moth turns up; pull it again and the room falls back to moonlight. It is a real switch, so it works from the keyboard, and it tells your page each time. For a theme switch, a settings page, a reading mode, or a quiet corner of a portfolio.",
  tags: ["lamp", "light", "theme", "dark mode", "switch", "toggle", "night", "desk", "reading", "settings"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3.4,
  loopSeconds: null,
  fps: 60,
  layers: ["Room", "Lights"],
} as const;

export type DeskLampProps = PieceProps & {
  /** Set it to hold the state yourself; leave it out and the lamp keeps its own. */
  on?: boolean;
  /** How the lamp starts when it keeps its own state. */
  defaultOn?: boolean;
  onChange?: (on: boolean) => void;
  /** What the switch is called for screen readers, and the words beside the cord until it is first pulled. */
  label?: string;
  hint?: string;
  light?: string;
  shade?: string;
  wall?: string;
};

export const defaults = { defaultOn: true, label: "Desk lamp", hint: "Pull the cord", light: "#FFC46B", shade: "#D9573F", wall: "#4C7D74" };

type Live = DeskLampProps & typeof defaults;

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** In stage heights from the middle: the lamp, the desk, the shade's top and foot, and the end of the cord. */
const LX = 0.3, DESK = 0.8, HIGH = 0.17, LOW = 0.42, CORD = 0.605, CORD_X = 0.105;
const MOON = [150, 178, 232];
const BOOKS = [[-0.17, 0.13, 0.044, 206, 92, 70], [-0.15, 0.115, 0.036, 236, 196, 120], [-0.18, 0.125, 0.05, 70, 128, 150], [-0.155, 0.105, 0.034, 226, 214, 190]];
/** The top of the stack, where the pot stands. */
const SHELF = DESK + 0.035 - BOOKS.reduce((sum, book) => sum + book[2], 0);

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
  let glow = -1, seen = 0, since = 9, swing = 0, speed = 0, lastX = -1;
  return (c: FieldContext, o: Live, on: boolean, pulls: number) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c, dt = Math.min(0.05, c.dt || 0), wide = aspect * (cols / rows), z = Math.min(1, wide / 1.18), one = 1 / (rows * z), off = c.clamp(0.32 * (1.5 - wide), 0, 0.16);
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    if (pulls !== seen) { seen = pulls; since = 0; speed += 0.5; }
    since += dt; const pull = c.dt ? (since < 0.12 ? 0.05 * Math.sin((since / 0.12) * Math.PI * 0.5) : 0.05 * Math.exp(-(since - 0.12) * 7) * Math.cos((since - 0.12) * 30)) : 0;
    // The bulb answers at the bottom of the pull: a stutter on the way up, a quick fade on the way down.
    const to = on ? 1 : 0; if (glow < 0 || !c.dt) glow = to; else if (since > 0.1) glow += (to - glow) * (1 - Math.exp(-dt * (on ? 16 : 11)));
    const G = glow * (on && since < 0.42 && since > 0.1 ? (Math.sin(since * 88) > -0.2 ? 1 : 0.35) : 1) * (1 + 0.012 * Math.sin(t * 11));
    const near = pointer.inside ? ((pointer.x / cols - 0.5) * wide + off) / z : 9; if (pointer.inside && lastX < 9 && Math.abs(near - LX - CORD_X) < 0.12) speed += c.clamp(near - lastX, -0.05, 0.05) * 9; lastX = near; speed += -swing * 60 * dt; speed *= Math.exp(-dt * 1.6); swing = c.clamp(swing + speed * dt, -0.4, 0.4);
    const L = rgb(o.light), S = rgb(o.shade), W = rgb(o.wall), night = 1 - 0.75 * G, lean = swing + 0.03 * Math.sin(t * 1.3);
    const mt = t * 1.7, mx = LX + 0.27 * Math.cos(mt) + 0.05 * Math.sin(mt * 3.1), my = 0.27 + 0.13 * Math.sin(mt * 1.3) + 0.03 * Math.sin(mt * 4.7), wing = Math.abs(Math.sin(t * 24));
    /** Something in the room: its own colour under the lamp, blue and dim under the moon. */
    const lit = (i: number, l: number, C: readonly number[], lamp: number, moon: number, dp: number) => { const a = lamp * G, m = moon * night, k = a / (a + m * 0.8 + 1e-4); lum[i] = c.clamp(l * (a + m * 0.5)); r[i] = c.mix(MOON[0] * 0.6 + C[0] * 0.25, (C[0] * (150 + L[0])) / 400, k); g[i] = c.mix(MOON[1] * 0.6 + C[1] * 0.25, (C[1] * (150 + L[1])) / 400, k); b[i] = c.mix(MOON[2] * 0.7 + C[2] * 0.25, (C[2] * (150 + L[2])) / 400, k); depth[i] = dp; layer[i] = 0; };

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = (((x + 0.5) / cols - 0.5) * wide + off) / z, v = ((y + 0.5) / rows - 0.5) / z + 0.5, dx = u - LX, D = Math.abs(dx);
      // The lamp's light on the wall: a cone up, a wider cone down, and what bounces round the room.
      const up = v < HIGH ? c.smoothstep(0.05, -0.03, D - 0.1 - (HIGH - v) * 0.85) * Math.exp(-(HIGH - v) * 1.4) : 0, down = v > LOW ? c.smoothstep(0.07, -0.05, D - 0.2 - (v - LOW) * 1.15) * Math.exp(-(v - LOW) * 0.9) : 0, round = Math.exp(-((dx / 0.75) ** 2) - ((v - 0.36) / 0.6) ** 2), lamp = 0.16 + 0.34 * round + 0.75 * up + 0.72 * down;
      // Moonlight through the window lies across the wall in a slant of four panes.
      const mu = (u + 0.14 - (v - 0.2) * 0.42) / 0.3, mv = (v - 0.27) / 0.4, pane = mu > 0 && mu < 1 && mv > 0 && mv < 1 && Math.abs(mu - 0.5) > 0.03 && Math.abs(mv - 0.5) > 0.03 ? 1 : 0, moon = 0.34 + 0.5 * pane;
      const stripe = Math.abs((((u / 0.09) % 1) + 1) % 1 - 0.5) < 0.05 ? 1.22 : 1, sprig = Math.hypot(((((u / 0.09) % 1) + 1) % 1 - 0) * 0.09, (((v / 0.1 + (Math.floor(u / 0.09) % 2) * 0.5) % 1) + 1) % 1 * 0.1 - 0.05) < 0.011 ? 1.25 : 1;
      if (v < DESK) lit(i, 0.72 * stripe * sprig, W, lamp, moon, 0.95);
      else { const grain = 0.8 + 0.25 * Math.sin((v - DESK) * 210 + 4 * c.noise2(u * 2, v * 9)), pool = Math.exp(-((dx / 0.5) ** 2) - ((v - DESK - 0.05) / 0.12) ** 2), front = v > 0.925; lit(i, (front ? 0.42 : v < DESK + 0.01 ? 1 : 0.75) * grain, [190, 120, 74], front ? 0.4 : 0.35 + 0.75 * pool, 0.6, 0.6); }

      // The window: four panes of night with a moon, a few stars and a hill.
      const wx = u + 0.62, wy = v - 0.34; if (Math.abs(wx) < 0.2 && Math.abs(wy) < 0.25) {
        const bar = Math.abs(wx) > 0.178 || Math.abs(wy) > 0.228 || Math.abs(wx) < 0.009 || Math.abs(wy) < 0.009, md = Math.hypot(wx - 0.085, wy + 0.13), hill = wy > 0.13 + 0.035 * Math.sin(wx * 13 + 1) + 0.012 * Math.sin(wx * 41), star = c.hash(x, y, 7) > 0.988 ? 0.5 + 0.5 * Math.sin(t * 1.6 + x) : 0;
        if (bar) lit(i, 1, [236, 226, 206], 0.55, 0.95, 0.5); else if (md < 0.043) put(i, 0.98, [255, 246, 220], 1, 0.7, 1); else if (hill) put(i, 0.16, [70, 110, 130], 1, 0.75); else put(i, 0.2 + 0.4 * Math.exp(-md * 9) + 0.12 * (wy + 0.25) + star, [c.mix(66, 170, Math.exp(-md * 8)), c.mix(92, 192, Math.exp(-md * 8)), 208], 1, 0.8);
      } else if (Math.abs(wx) < 0.225 && wy > 0.25 && wy < 0.275) lit(i, 1, [236, 226, 206], 0.7, 0.9, 0.5);

      // On the desk: a stack of books, a pot of green, a mug.
      let foot = DESK + 0.035; if (v > 0.5 && u < 0) for (const [bx, hw, h, R0, G0, B0] of BOOKS) { if (v <= foot && v > foot - h && Math.abs(u - bx) < hw) { const e = (foot - v) / h, end = u - bx > hw - 0.02; lit(i, end ? (Math.abs(e - 0.5) < 0.32 ? 0.95 : 0.6) : Math.abs(u - bx + hw * 0.55) < 0.012 ? 1 : 0.62 + 0.3 * e, end && Math.abs(e - 0.5) < 0.32 ? [240, 230, 206] : [R0, G0, B0], 0.5 + 0.5 * c.smoothstep(-0.32, 0, u), 0.75, 0.3); } foot -= h; }
      const px = u + 0.165, base = SHELF; if (v <= base && v > base - 0.07 && Math.abs(px) < 0.043 - (v - base + 0.07) * 0.14) lit(i, 0.7 + 0.3 * c.clamp(px * 14 + 0.5), v < base - 0.055 ? [250, 236, 214] : [230, 160, 120], 0.95, 0.8, 0.25);
      if (Math.abs(px) < 0.17 && v < base) for (let q = 0; q < 9; q++) { const a = -Math.PI / 2 + (q - 4) * 0.33 + 0.03 * Math.sin(t * 0.9 + q), len = 0.12 + 0.035 * c.hash(q, 2), X = px * Math.cos(a) + (v - base + 0.065) * Math.sin(a), Y = -px * Math.sin(a) + (v - base + 0.065) * Math.cos(a) - 0.9 * X * X * Math.sign(q - 4); if (X > 0 && X < len && Math.abs(Y) < 0.0145 * Math.sin((X / len) * Math.PI) ** 0.7 + one * 0.2) lit(i, 0.55 + 0.4 * (Math.abs(Y) < one * 0.6 ? 1 : 0.4) + 0.1 * (q % 2), [120, 196, 110], 0.95, 0.8, 0.2); }
      const cu = u - 0.055, cv = v - DESK + 0.035; if (Math.abs(cu) < 0.042 && cv > -0.035 && cv < 0.062) lit(i, cv < -0.026 ? 0.45 : 0.7 + 0.3 * c.clamp(cu * 14 + 0.4), Math.abs(cv - 0.016) < 0.01 ? S : [240, 234, 220], 1, 0.8, 0.2); else if (Math.abs(Math.hypot(cu + 0.05, (cv - 0.012) * 0.8) - 0.022) < 0.007 && cu < -0.042) lit(i, 0.8, [240, 234, 220], 0.8, 0.8, 0.2);
      if (cv < -0.04 && cv > -0.2) { const s = Math.abs(cu - 0.014 * Math.sin(cv * 34 + t * 2.1) - 0.008 * Math.sin(cv * 71 - t * 1.4)), f = Math.exp(-((s / 0.011) ** 2)) * (1 + cv / 0.2) * 0.42; if (f > 0.05) { lum[i] = c.clamp(lum[i] + f * (0.35 + 0.65 * G)); r[i] = c.mix(r[i], 255, f); g[i] = c.mix(g[i], 244, f); b[i] = c.mix(b[i], 226, f); } }

      // The lamp: a turned base and stem in brass, then the shade.
      const h = DESK + 0.02 - v, stem = h > 0 && v > LOW - 0.02 && D < (h < 0.018 ? 0.105 : h < 0.036 ? 0.085 - (h - 0.018) * 2.2 : 0.012 + 0.019 * Math.exp(-(((h - 0.1) / 0.03) ** 2)) + 0.013 * Math.exp(-(((h - 0.22) / 0.018) ** 2)));
      const sh = v > DESK + 0.01 && Math.hypot(dx / 0.15, (v - DESK - 0.025) / 0.014) < 1; if (sh && !stem) lum[i] *= 0.4;
      if (stem) lit(i, 0.5 + 0.5 * Math.exp(-(((dx + 0.007) / 0.009) ** 2)), [244, 190, 104], 1, 0.9, 0.15);
      const k = (v - HIGH) / (LOW - HIGH), half = 0.1 + 0.1 * c.clamp(k) ** 1.15; if (k > 0 && k < 1 && D < half) {
        const rel = dx / half, pleat = 0.9 + 0.1 * Math.sin(Math.asin(c.clamp(rel, -1, 1)) * 26), heart = Math.exp(-((dx / 0.11) ** 2) - ((k - 0.62) / 0.42) ** 2), trim = k < 0.045 || k > 0.95, l = trim ? 0.55 + 0.4 * G : (0.3 + 0.12 * (1 - Math.abs(rel)) + G * (0.32 + 0.4 * heart)) * pleat, h2 = c.clamp(heart * 1.1) * G;
        lum[i] = c.clamp(l); r[i] = c.mix(S[0] * (0.62 + 0.38 * G), 255, h2 * 0.85); g[i] = c.mix(S[1] * (0.72 + 0.4 * G), 226, h2 * 0.75); b[i] = c.mix(S[2] * (0.95 - 0.1 * G), 158, h2 * 0.7); if (trim) { r[i] = c.mix(120, 255, G); g[i] = c.mix(110, 214, G); b[i] = c.mix(130, 140, G); } layer[i] = G > 0.5 ? 1 : 0; depth[i] = 0.1;
      } else if (k >= 1 && k < 1.05 && D < 0.16) put(i, 0.25 + 0.75 * G * Math.exp(-((dx / 0.1) ** 2)), [255, 236, 190], 1, 0.12, 1);
      // The cord and its bead, swinging from inside the shade.
      const drop = CORD + pull - LOW, cy = v - LOW, cx = u - LX - CORD_X - Math.sin(lean) * cy, bead = Math.hypot(u - LX - CORD_X - Math.sin(lean) * drop, v - LOW - drop) < 0.0175; if (bead) put(i, 0.75 + 0.25 * G, [255, 214, 130], 1, 0.02, 1); else if (cy > 0 && cy < drop && Math.abs(cx) < Math.max(0.0036, one * 0.55)) put(i, 0.55 + 0.35 * G, [250, 236, 210], 1, 0.05);
      // A moth, for as long as there is light.
      if (G > 0.5) { const ax = u - mx, ay = v - my; if (Math.abs(ax) < 0.03 && Math.abs(ay) < 0.02 && (Math.hypot(ax, ay) < 0.0055 || (Math.abs(ax) < 0.022 * (0.35 + wing * 0.65) && Math.abs(ay + Math.abs(ax) * 0.5 * (wing - 0.3)) < 0.0075))) put(i, 0.95, [255, 240, 208], 1, 0.03, 1); }
    }
    if (c.paper) onPaper(c); else trim(c);
  };
}

export default function DeskLamp(props: DeskLampProps) {
  const p = { ...defaults, ...props } as Live;
  const [own, setOwn] = useState(p.defaultOn), [pulls, setPulls] = useState(0), on = p.on ?? own, latest = useRef(p), live = useRef({ on, pulls });
  useEffect(() => { latest.current = p; live.current = { on, pulls }; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, live.current.on, live.current.pulls);
  }, []);
  const pull = () => { setOwn(!on); setPulls(pulls + 1); p.onChange?.(!on); };
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  // The same sums as the field's, so the switch and the words stay on the lamp at any shape.
  const z = "min(100cqh, 84.75cqw)", at = (u: number, v: number) => ({ left: `calc(50% + ${u} * ${z} - max(0px, min(16cqh, 48cqh - 32cqw)))`, top: `calc(50% + ${(v - 0.5).toFixed(3)} * ${z})` });
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} />
      <button type="button" role="switch" aria-checked={on} aria-label={p.label} onClick={pull} style={{ position: "absolute", ...at(LX - 0.21, HIGH - 0.02), width: `calc(0.42 * ${z})`, height: `calc(0.5 * ${z})`, padding: 0, border: 0, borderRadius: 12, background: "transparent", cursor: "pointer" }} />
      {p.hint && !pulls && <span aria-hidden style={{ position: "absolute", ...at(LX + CORD_X + 0.045, CORD), transform: "translateY(-50%)", pointerEvents: "none", padding: "0.2em 0.6em", borderRadius: 6, background: p.transparent ? "rgb(255 255 255 / .86)" : "rgb(0 0 0 / .66)", color: p.transparent ? "#1C1B19" : "#FFF3DC", whiteSpace: "nowrap", fontFamily: "ui-sans-serif, system-ui, sans-serif", fontSize: "clamp(10.5px, 1.45cqw, 15px)", fontWeight: 500, lineHeight: 1.3 }}>{p.hint}</span>}
    </div>
  );
}
