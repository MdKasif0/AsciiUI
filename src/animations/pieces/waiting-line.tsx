"use client";
// AsciiUI · Waiting line · https://asciiui.site/animations/waiting-line
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "waiting-line",
  name: "Waiting line",
  job: "Transitions and loaders",
  use: "A queue at a lit door, with your visitor's place in it",
  description: "People wait their turn along a rainy street, coats, hats and umbrellas, and one of them, marked in your colour, is your visitor. Pass how many are ahead and the line steps forward each time the number drops, until the door comes into view and it's their turn. The number is real text and is announced as it changes. For waiting rooms, ticket drops, waitlists, support chat and appointments.",
  tags: ["queue", "waitlist", "waiting room", "tickets", "support", "position", "line", "loading", "people"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 8.6,
  loopSeconds: 24,
  fps: 60,
  layers: ["Street", "Lights"],
} as const;

export type WaitingLineProps = PieceProps & {
  /** How many people are ahead of your visitor. 0 is their turn. Leave it out and a demo counts down. */
  ahead?: number;
  /** The words under the number, when it is one, and when it's their turn. */
  many?: string;
  one?: string;
  turn?: string;
  /** A line below, until it's their turn: how long it should take. */
  note?: string;
  /** Your visitor's coat and marker. */
  colour?: string;
  light?: string;
  /** Rain, 0 to 1. */
  rain?: number;
};

export const defaults = { many: "people ahead of you", one: "person ahead of you", turn: "It's your turn", note: "Keep this page open and we'll hold your place", colour: "#FFC52E", light: "#FFB866", rain: 0.6 };

type Live = WaitingLineProps & typeof defaults;

/** Under the default look: everything in Round dots, the accents on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const GROUND = 0.76, GAP = 0.185, DOOR = 0;
const COATS = [[92, 128, 196], [186, 92, 100], [98, 158, 134], [150, 116, 190], [206, 150, 104], [120, 132, 152], [212, 206, 196], [74, 146, 168]], SKIN = [[246, 208, 176], [214, 164, 124], [182, 130, 96], [154, 106, 80]], HAIR = [[92, 70, 68], [120, 76, 48], [214, 170, 96], [150, 150, 160], [176, 74, 44]];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** The demo: from six people to your turn, a step every three seconds. */
const demoAt = (t: number) => Math.max(0, 6 - Math.floor((t % 24) / 3));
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
  let shown = -1;
  return (c: FieldContext, o: Live, tell: (n: number) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c, wide = aspect * (cols / rows), z = Math.max(0.62, Math.min(1, wide / 1.1)), span = wide / z, one = 1 / (rows * z), goal = o.ahead === undefined ? demoAt(t) : Math.max(0, Math.round(o.ahead));
    tell(goal);
    // Everyone steps up together, one place at a time; a big jump is taken at a run.
    if (shown < 0 || !c.dt || goal > shown + 0.01) { shown = goal; if (o.ahead === undefined && t % 24 > 0) { const e = (t % 24) % 3; if (goal < 6 && t % 24 < 21) shown = goal + 1 - c.smoothstep(0, 1.1, e); } } else if (o.ahead === undefined) { const e = (t % 24) % 3; shown = goal < 6 && t % 24 < 21 ? goal + 1 - c.smoothstep(0, 1.1, e) : goal; } else shown = Math.max(goal, shown - c.dt * Math.max(0.9, (shown - goal) * 1.4));
    const you = DOOR - 0.23 - shown * GAP, cam = Math.min(you + span * 0.16, DOOR - span * 0.27), going = Math.abs(shown - goal) > 0.004, L = rgb(o.light), ME = rgb(o.colour);
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    /** One person: seeded coat, height, hat and something to hold. p is their place, id who they are. */
    const person = (i: number, X: number, up: number, id: number, me: boolean, step: number): boolean => {
      const h = me ? 0.36 : 0.32 + 0.055 * c.hash(id, 1), y = up / h, w = X / h, coat = me ? ME : COATS[Math.floor(c.hash(id, 2) * 8)], skin = SKIN[Math.floor(c.hash(id, 3) * 4)], hair = HAIR[Math.floor(c.hash(id, 4) * 5)], hat = c.hash(id, 5), thing = me ? 0.9 : c.hash(id, 6), breathe = 0.006 * Math.sin(t * 1.6 + id * 2), swing = step * Math.sin(t * 9 + id);
      if (y < 0 || Math.abs(w) > 0.55 || y > 1.5) return false;
      const lit = 0.62 + 0.55 * w + 0.3 * Math.exp(-Math.max(0, DOOR - you) * 0.9) * (w > 0 ? 1 : 0), hy = 0.875 + breathe, hd = Math.hypot(w, y - hy);
      if (!me && thing < 0.34) { // an umbrella
        const cx = w - 0.05, dome = Math.hypot(cx / 0.36, (y - 1.07) / 0.24), rib = Math.abs(((Math.atan2(cx, y - 0.9) * 3.4) % 1 + 1) % 1 - 0.5) > 0.42; if (y > 1.07 && dome < 1) { put(i, 0.76 - 0.3 * dome + 0.3 * cx - (rib ? 0.16 : 0), COATS[Math.floor(c.hash(id, 7) * 8)], 1, 0.2); return true; }
        if (Math.abs(cx - 0.11) < Math.max(0.011, one / h * 0.5) && y > 0.58 && y < 1.08) { put(i, 0.6, [170, 170, 184], 1, 0.2); return true; }
      }
      if (hd < 0.105) { const top = y > hy + 0.02 - w * 0.2 || w < -0.052, cap = !me && hat < 0.3, bobble = me || (hat > 0.3 && hat < 0.55); if (cap || bobble ? y > hy + 0.018 : top) put(i, cap || bobble ? 0.8 - (bobble && Math.abs(y - hy - 0.03) < 0.014 ? 0.28 : 0) + 0.8 * w : 0.42 + 1.1 * w, bobble ? (me ? [255, 255, 255] : COATS[Math.floor(c.hash(id, 8) * 8)]) : cap ? [70, 74, 96] : hair, 1, 0.18); else put(i, 0.88 + 1.1 * w, skin, 1, 0.18); return true; }
      if ((me || (hat > 0.3 && hat < 0.55)) && Math.hypot(w, y - hy - 0.12) < 0.032) { put(i, 1, me ? ME : [240, 240, 244], 1, 0.18); return true; }
      if (!me && hat < 0.3 && Math.abs(y - hy - 0.02) < 0.014 && w > 0 && w < 0.16) { put(i, 0.6, [70, 74, 96], 1, 0.18); return true; }
      if (y > 0.36 && y < 0.785) { // coat, scarf, sleeve
        const half = 0.125 + 0.05 * c.clamp((0.785 - y) / 0.42) - 0.06 * c.smoothstep(0.7, 0.785, y); if (Math.abs(w) < half) { const scarf = y > 0.7 && (me || c.hash(id, 9) > 0.55), sleeve = Math.abs(w - 0.02 - 0.02 * swing) < 0.043 && y > 0.45 && y < 0.7, hem = y < 0.385; put(i, scarf ? 0.86 : (sleeve ? 0.74 : 0.56) * lit * 1.18 - (hem ? 0.12 : 0) - (sleeve && Math.abs(Math.abs(w - 0.02 - 0.02 * swing) - 0.036) < 0.008 ? 0.2 : 0), scarf ? (me ? [255, 250, 240] : COATS[Math.floor(c.hash(id, 10) * 8)]) : coat, 1, 0.2); return true; }
        if (!me && thing > 0.72 && w < -0.1 && w > -0.215 && y > 0.45 && y < 0.72) { put(i, y > 0.67 ? 0.62 : 0.42 + 0.8 * (w + 0.2), COATS[Math.floor(c.hash(id, 11) * 8)], 1, 0.2); return true; } // a backpack
      }
      if (y <= 0.36) { for (const s of [-1, 1]) { const lx = 0.052 * s + swing * 0.1 * s * (1 - y / 0.36), foot = y < 0.05; if (Math.abs(w - lx - (foot ? 0.022 : 0)) < (foot ? 0.062 : 0.04)) { put(i, foot ? 0.34 : 0.4 * lit, foot ? [90, 78, 84] : [92, 98, 134], 1, 0.22); return true; } } }
      if (!me && thing >= 0.34 && thing < 0.6) { const px = w - 0.19, py = y - 0.62; if (Math.abs(px) < 0.024 && Math.abs(py) < 0.04) { put(i, 1, [206, 230, 255], 1, 0.1, 1); return true; } if (w > 0.06 && w < 0.19 && Math.abs(y - 0.585) < 0.03) { put(i, 0.62, coat, 1, 0.15); return true; } } // a phone
      if (!me && thing >= 0.6 && thing <= 0.72) { const dx = w + 0.33, dog = Math.hypot(dx / 0.13, (y - 0.2) / 0.062) < 1 || Math.hypot((dx - 0.13) / 0.058, (y - 0.285) / 0.05) < 1 || (Math.abs(Math.abs(dx) - 0.09) < 0.018 && y < 0.2) || Math.hypot(dx + 0.14 + 0.012 * Math.sin(t * 13), y - 0.27) < 0.03; if (dog) { put(i, 0.76, [226, 186, 130], 1, 0.2); return true; } } // a dog
      return false;
    };
    /** Everything standing at height up above the pavement at place X on the street. */
    const street = (i: number, X: number, up: number, mirror: boolean): void => {
      const row = Math.floor(up / 0.03), brick = X / 0.075 + (row & 1) * 0.5, joint = up / 0.03 - row < 0.2 || brick - Math.floor(brick) < 0.09, win = ((X % 0.62) + 0.62) % 0.62 - 0.31, wy = up - 0.47, dd = Math.hypot((X - DOOR) * 0.9, up - 0.22), glow = 0.85 * Math.exp(-dd * 2.6), lampX = (((X + 0.27) % 0.93) + 0.93) % 0.93 - 0.465, lampG = 0.5 * Math.exp(-Math.hypot(lampX, up - 0.6) * 5.2);
      const warm = c.clamp(glow + lampG); put(i, (joint ? 0.13 : 0.24 + 0.09 * (c.hash(Math.floor(brick), row, 5) - 0.5)) + 0.42 * warm, [c.mix(98, L[0], warm), c.mix(88, L[1], warm), c.mix(132, L[2], warm)], 1, 0.8);
      if (X < DOOR - 0.24 && Math.abs(win) < 0.115 && Math.abs(wy) < 0.115) { const id = Math.floor(X / 0.62), on = c.hash(id, 8) > 0.45, bar = Math.abs(win) < 0.006 || Math.abs(wy - 0.02) < 0.006, frame = Math.abs(win) > 0.1 || Math.abs(wy) > 0.1; put(i, frame ? 0.42 : bar ? 0.2 : on ? 0.66 + 0.16 * wy * 6 : 0.17 + (Math.abs(win + wy) < 0.02 ? 0.14 : 0), frame ? [150, 140, 160] : on ? [255, 206, 140] : [90, 108, 160], 1, 0.7, 1); }
      // The door you are all here for: an awning, light pouring out, a step.
      const x = X - DOOR; if (Math.abs(x) < 0.135 && up < 0.45) { const open = c.smoothstep(1.02, 0.2, shown), jamb = Math.abs(x) > 0.108 || up > 0.424, pane = !open || x > 0.108 - 0.216 * open; put(i, jamb ? 0.34 : pane && open < 0.98 && Math.abs(Math.abs(x) - 0.05) > 0.012 && up > 0.08 ? 0.86 : 0.98 - 0.2 * up, jamb ? [150, 96, 70] : [c.mix(255, L[0], 0.4), c.mix(238, L[1], 0.55), c.mix(200, L[2], 0.7)], 1, 0.5, 1); }
      const aw = (0.56 - up) / 0.095; if (aw > 0 && aw < 1 && Math.abs(x) < 0.15 + 0.045 * aw && !(aw > 0.82 && ((x + 1) / 0.036) % 1 > 0.8)) put(i, 0.86 - 0.3 * aw, Math.floor((x + 1) / 0.036) % 2 ? [255, 246, 230] : ME, 1, 0.4);
      if (Math.abs(lampX) < 0.0075 && up < 0.62) put(i, 0.42, [110, 112, 140], 1, 0.45); if (Math.hypot(lampX / 0.034, (up - 0.63) / 0.04) < 1) put(i, 1, [255, 240, 206], 1, 0.4, 1);
      // The line. Whoever is through the door has gone; those behind your visitor go on and on.
      const at = (DOOR - 0.23 - X) / GAP, served = 40 - shown; for (let q = Math.max(-1, Math.floor(at - 1.4)); q <= at + 2.4; q++) { const id = Math.ceil(served - 1e-6) + q, place = id - served; if (place < -0.98 || (place < -0.5 && id !== 40)) continue; const px = DOOR - 0.23 - place * GAP, me = id === 40; if (me && !mirror) { const my = up - 0.485 - 0.012 * Math.sin(t * 3.4), mx = Math.abs(X - px); if (my > 0 && my < 0.05 && mx < my * 0.75) { put(i, 1, ME, 1, 0.05, 1); return; } } if (person(i, X - px, up, id * 7 + 3, me, going ? 1 : 0)) return; }
    };

    const fall = c.clamp(o.rain);
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const X = (((x + 0.5) / cols - 0.5) * wide) / z + cam, v = ((y + 0.5) / rows - GROUND) / z + GROUND;
      if (v <= GROUND) street(i, X, GROUND - v, false);
      else {
        // The wet pavement gives it all back, broken up and dimmer.
        const d = v - GROUND, ripple = 0.012 * Math.sin(d * 210 + t * 2.4 + 3 * c.noise2(X * 6, d * 30)) * (0.3 + d * 5); street(i, X + ripple, d * 1.5 + 0.004, true); const k = 0.6 * Math.exp(-d * 5.5) + 0.1, slab = Math.abs(((X / 0.3 + d * 2) % 1 + 1) % 1) < 0.02 || d < one * 1.2; lum[i] = lum[i] * k + (slab ? 0.16 : 0.05); depth[i] = 0.9; layer[i] = 0;
        const spill = 0.5 * Math.exp(-(((X - DOOR) / (0.12 + d * 0.9)) ** 2)) * Math.exp(-d * 4); if (spill > 0.03) { lum[i] = c.clamp(lum[i] + spill); r[i] = c.mix(r[i], L[0], spill); g[i] = c.mix(g[i], L[1], spill); b[i] = c.mix(b[i], L[2], spill); }
      }
      if (fall > 0) { const col = Math.floor((x + y * 0.22) / 2), sp = 2.2 + c.hash(col, 3), w = (y / rows - t * sp + c.hash(col, 4) * 9) % 1, k = ((w % 1) + 1) % 1; if (c.hash(col, 5) < 0.5 * fall && k < 0.05 && (x + Math.floor(y * 0.22)) % 2 === 0) { lum[i] = c.clamp(lum[i] + 0.3); r[i] = c.mix(r[i], 210, 0.55); g[i] = c.mix(g[i], 224, 0.55); b[i] = c.mix(b[i], 255, 0.55); } }
      const foot = c.smoothstep(0.8, 0.88, (y + 0.5) / rows); if (foot) c.alpha[i] = 1 - 0.72 * foot;
    }
    if (c.paper) onPaper(c);
  };
}

export default function WaitingLine(props: WaitingLineProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), line = useRef<HTMLParagraphElement>(null);
  useEffect(() => { latest.current = p; });
  const live = p.ahead !== undefined, say = (o: Live, n: number) => (n <= 0 ? o.turn : `${n.toLocaleString("en-US")} ${n === 1 ? o.one : o.many}`);
  const field = useMemo(() => {
    const draw = createField();
    // In the demo the words follow the picture; with your own number React writes them.
    return (c: FieldContext) => draw(c, latest.current, (n) => { const el = line.current, o = latest.current; if (!el || o.ahead !== undefined) return; const s = say(o, n); if (el.textContent !== s) el.textContent = s; });
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: "clamp(6px, 2cqw, 24px)", padding: "0 max(16px, min(76px, 560px - 100cqw))", textAlign: "center", pointerEvents: "none", lineHeight: 1.2, fontFamily: "ui-sans-serif, system-ui, sans-serif", color: p.transparent ? "currentColor" : "#FFF6E8", textShadow: p.transparent ? undefined : "0 0 6px rgb(0 0 0 / .8)" }}>
        <p ref={line} role={live ? "status" : undefined} style={{ margin: 0, fontSize: "clamp(14px, 2.6cqw, 28px)", fontWeight: 600, letterSpacing: "-0.015em", fontVariantNumeric: "tabular-nums" }}>{live ? say(p, Math.max(0, Math.round(p.ahead!))) : say(p, 6)}</p>
        {p.note && p.ahead !== 0 && <p style={{ margin: "2px 0 0", fontSize: "clamp(10px, 1.45cqw, 16px)", opacity: 0.8 }}>{p.note}</p>}
      </div>
    </div>
  );
}
