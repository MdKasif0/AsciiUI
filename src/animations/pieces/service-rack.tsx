"use client";
// AsciiUI · Service rack · https://asciiui.site/animations/service-rack
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "service-rack",
  name: "Service rack",
  job: "Interaction and states",
  use: "Your services as a server rack, with a robot on the one that's down",
  description: "Each of your services is a unit in a rack, its lights busy while it is well, amber when it is slow, dark and blinking when it is down. A small robot rides a rail beside them and goes straight to the one in trouble, sparks flying until you say it is fixed. The names and states are a real list, and the headline sums them up. For status pages, dashboards, incident pages and maintenance notices.",
  tags: ["status", "uptime", "server", "incident", "monitoring", "maintenance", "robot", "dashboard", "devops"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5.4,
  loopSeconds: 14,
  fps: 60,
  layers: ["Rack", "Lights"],
} as const;

type State = "ok" | "slow" | "down";

export type ServiceRackProps = PieceProps & {
  /** Your services, split by | or new lines. Add ": slow" or ": down" to one that isn't well. Up to seven. Until you pass your own, a sample list has one that fails and is mended. */
  services?: string;
  /** The headline when all is well, when something is slow and when something is down. */
  fine?: string;
  slow?: string;
  down?: string;
  robot?: string;
  lights?: string;
};

export const defaults = { services: "API | Website | Webhooks | Database | Email", fine: "All systems normal", slow: "Running slowly", down: "We're fixing a problem", robot: "#FFC93C", lights: "#46E0A4" };

type Live = ServiceRackProps & typeof defaults;

/** Under the default look: everything in Round dots, the accents on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
/** The rack in shares of the frame, so the names, which are real text, always line up with their units. */
const LEFT = 0.1, RIGHT = 0.72, TOP = 0.17, FOOT = 0.93, RAIL = 0.845;
const AMBER = [255, 184, 64], RED = [255, 82, 70], STEEL = [128, 142, 172];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
const parse = (s: string) => s.split(/[|\n]/).map((q) => q.trim()).filter(Boolean).slice(0, 7).map((q) => { const m = /^(.*?)\s*:\s*(ok|slow|down)$/i.exec(q); return { name: m ? m[1] : q, state: (m ? m[2].toLowerCase() : "ok") as State }; });
/** The demo: the third unit fails at 2.5 s and is mended at 9 s, slow for a moment either side. */
const demoState = (t: number): State => { const k = t % 14; return k < 2.5 || k > 10.2 ? "ok" : k < 3.2 || k > 9 ? "slow" : "down"; };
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
  let ry = -1, arm = 0, eye = 0;
  return (c: FieldContext, o: Live, tell: (s: State) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, dt } = c, wide = aspect * (cols / rows), one = 1 / rows, list = parse(o.services), n = Math.max(1, list.length), sick = Math.min(2, n - 1), trial = o.services === defaults.services;
    const states = list.map((s, q) => (trial && q === sick ? demoState(t) : s.state)); if (trial) tell(demoState(t));
    const bad = states.includes("down") ? states.indexOf("down") : states.indexOf("slow"), H = (FOOT - TOP) / n, mid = (q: number) => TOP + (q + 0.5) * H, goal = bad < 0 ? 0.36 + 0.13 * Math.sin(t * 0.5) : mid(bad);
    if (!dt || ry < 0) { ry = goal; arm = bad < 0 ? 0 : 1; eye = bad < 0 ? 0 : 1; } else { ry += c.clamp((goal - ry) * 3, -0.5, 0.5) * dt; const there = bad >= 0 && Math.abs(goal - ry) < 0.03; arm += ((there ? 1 : 0) - arm) * (1 - Math.exp(-dt * 5)); eye += ((bad < 0 ? 0 : 1) - eye) * (1 - Math.exp(-dt * 6)); }
    const RB = rgb(o.robot), OK = rgb(o.lights), hue = (s: State) => (s === "ok" ? OK : s === "slow" ? AMBER : RED), W = RIGHT * wide - LEFT * wide, z = Math.min(1, wide / 1.3), rx = RAIL * wide, tip = c.mix(rx - 0.1 * z, RIGHT * wide - 0.035 * z, arm), busy = arm > 0.85 && bad >= 0, jab = busy ? 0.008 * Math.sin(t * 17) : 0;
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols) * wide, v = (y + 0.5) / rows, a = u - LEFT * wide, room = Math.exp(-(((u - rx) / 0.5) ** 2) - ((v - ry) / 0.4) ** 2);
      // A dim server room: racks further back, a grated floor, light around the robot.
      const far = Math.abs((u * 2.1 + 0.2) % 1 - 0.5) < 0.4 && v > 0.12 && v < 0.88, blink = far && c.hash(Math.floor(u * 42), Math.floor(v * 34), 4) > 0.95 ? 0.36 * (0.5 + 0.5 * Math.sin(t * 3 + c.hash(Math.floor(u * 42), Math.floor(v * 34)) * 60)) : 0, C = bad < 0 ? OK : hue(states[bad]);
      put(i, v > 0.95 ? 0.2 : Math.max(far ? 0.15 : 0.08, blink) + 0.12 * room, blink > 0.1 ? OK : [c.mix(84, C[0], room * 0.4), c.mix(98, C[1], room * 0.4), c.mix(146, C[2], room * 0.4)], 1, v > 0.95 ? 0.95 : 1);

      // The cabinet: posts with bolt holes, a top and a foot.
      const post = Math.max(0.022, W * 0.026); if (a > -post && a < W + post && v > TOP - 0.045 && v < FOOT + 0.03) {
        const side = a < 0 || a > W; put(i, v < TOP - 0.012 ? 0.62 - (v - TOP + 0.045) * 4 : v > FOOT ? 0.3 : side ? (Math.abs(((v - TOP) / 0.032) % 1 - 0.5) < 0.2 && Math.abs((a < 0 ? a + post / 2 : a - W - post / 2)) < post * 0.22 ? 0.08 : 0.5) : 0.06, STEEL, 1, 0.6);
        const q = Math.floor((v - TOP) / H), f = (v - TOP) / H - q, st = states[q]; if (!side && st && f > 0.5 * one / H + 0.03 && f < 0.95) {
          // One unit: a name plate, a busy display, a row of disks and a lamp.
          const X = a / W, D = hue(st), well = st === "down" ? 0 : st === "slow" ? 0.4 : 1, mend = st === "down" && busy && q === bad, edge = f < 0.1 + one / H * 0.6 ? 0.26 : f > 0.88 ? -0.14 : 0; let l = 0.3 + edge, K: readonly number[] = STEEL, ly = 0;
          const seat = (f - 0.5) * H;
          if (X > 0.4 && X < 0.68 && Math.abs(f - 0.5) < 0.27) { const col = Math.floor((X - 0.4) / 0.28 * 20), tick = t * (st === "slow" ? 1.4 : 7), v1 = c.hash(col + Math.floor(tick), q, 2), v2 = c.hash(col + 1 + Math.floor(tick), q, 2), h = c.mix(v1, v2, 0.5) * well, cut = Math.abs(((X - 0.4) / 0.28 * 20) % 1 - 0.5) < 0.36, bar = cut && (0.77 - f) / 0.54 < 0.14 + 0.82 * h; l = st === "down" ? (Math.abs(seat) < one * 0.8 && (t * 1.6) % 1 < 0.6 ? 0.8 : 0.07) : bar ? 0.9 : 0.09; K = D; ly = 1; }
          else if (X > 0.72 && X < 0.9 && Math.abs(f - 0.5) < 0.27) { const s = ((X - 0.72) / 0.18) * 4, bay = Math.floor(s), fs = s - bay, on = well && c.hash(bay, q, Math.floor(t * (3 + 6 * c.hash(bay, q)) * (st === "slow" ? 0.3 : 1))) > 0.4; l = fs < 0.14 ? 0.06 : f > 0.64 ? (on ? 1 : 0.12) : 0.46 - 0.16 * fs; K = f > 0.64 && fs >= 0.14 ? D : STEEL; ly = f > 0.64 ? 1 : 0; }
          const ld = Math.hypot((X - 0.95) * W, seat), size = Math.min(0.02, H * 0.2), lit = st === "ok" ? 0.85 + 0.15 * Math.sin(t * 2 + q) : (t * (st === "slow" ? 1.2 : 2.4)) % 1 < 0.55 ? 1 : 0.2; if (ld < size) { l = lit; K = D; ly = 1; } else if (ld < size * 3.4) { const h = lit * 0.5 * Math.exp(-(ld - size) / size); if (h > 0.08) { l = Math.max(l, h); K = D; } }
          if (st === "down" && K === STEEL) l *= 0.55; if (mend) l += 0.16 * (c.hash(Math.floor(t * 24)) > 0.5 ? 1 : 0);
          put(i, l, K, 1, 0.5, ly);
        }
      }

      // The rail, and the robot: a carriage, a round body with one big eye, an arm with a tool.
      if (Math.abs(u - rx) < 0.05 * z && v > 0.05 && v < 0.95) { const e = Math.abs(u - rx) / z; if (Math.abs(e - 0.032) < Math.max(0.006, one * 0.6 / z)) put(i, 0.5, STEEL, 1, 0.4); else if (e < 0.032 && (v / 0.036) % 1 < 0.22) put(i, 0.3, STEEL, 1, 0.45); }
      const X = (u - rx) / z, Y = (v - ry) / z, body = Math.max(Math.abs(X) - 0.075, Math.abs(Y) - 0.06), rd = Math.hypot(Math.max(0, body === Math.abs(X) - 0.075 ? Math.abs(X) - 0.062 : Math.abs(X) - 0.062), Math.max(0, Math.abs(Y) - 0.052));
      const ax = (u - tip) / (rx - tip), bow = v - ry - jab - 0.028 * z * Math.sin(Math.PI * c.clamp(ax)); if (ax > 0 && ax < 1 && Math.abs(bow) < Math.max(0.0115 * z, one * 0.9)) put(i, bow < 0 ? 0.82 : 0.5, Math.abs((ax * 4) % 1) < 0.16 ? [70, 74, 92] : [214, 218, 230], 1, 0.2);
      if (Math.hypot(X, (Y + 0.1) * 1) < 0.0145) put(i, eye > 0.5 ? ((t * 3) % 1 < 0.5 ? 1 : 0.3) : 0.8, eye > 0.5 ? C : OK, 1, 0.1, 1); else if (Math.abs(X) < Math.max(0.004, one * 0.5 / z) && Y < -0.05 && Y > -0.095) put(i, 0.7, STEEL, 1, 0.2);
      if (rd < 0.028) {
        const ex = X + 0.014 * arm, ed = Math.hypot(ex, Y + 0.006); let l = 0.74 - 2.6 * Y - 1.4 * X, K: readonly number[] = RB, ly = 0;
        if (rd > 0.02) l *= 0.62; if (ed < 0.043) { l = 0.1; K = [40, 44, 60]; const happy = eye < 0.5, arc = Math.abs(Math.hypot(ex, Y - 0.012) - 0.026) < Math.max(0.007, one * 0.7 / z) && Y < 0.004, blinkNow = (t % 3.7) < 0.13; if (happy ? arc : !blinkNow && Math.hypot(ex + 0.01 * arm, Y + 0.006) < 0.021) { l = 1; K = happy ? OK : [255, 255, 255]; ly = 1; } }
        else if (Y > 0.045 && Math.abs((X / 0.022) % 1) < 0.5) l *= 0.5;
        put(i, l, K, 1, 0.12, ly);
      }
      // Sparks at the tool, and the light they throw.
      if (busy && states[bad] === "down") { const sx = u - tip, sy = v - ry - jab, sd = Math.hypot(sx, sy), fl = 0.5 + 0.5 * c.hash(Math.floor(t * 26), 1); if (sd < 0.013) put(i, 1, [255, 255, 240], 1, 0.02, 1); else if (sd < 0.2) { const h = 0.75 * fl * Math.exp(-sd * 24); if (h > 0.05) { lum[i] = c.clamp(lum[i] + h); r[i] = c.mix(r[i], 255, h); g[i] = c.mix(g[i], 226, h); b[i] = c.mix(b[i], 170, h); } } }
    }
    if (busy && states[bad] === "down") for (let q = 0; q < 26; q++) { const life = 0.35 + 0.4 * c.hash(q, 1), age = (t + c.hash(q, 2) * life) % life, run = Math.floor((t + c.hash(q, 2) * life) / life), d = (c.hash(q, run, 3) - 0.35) * 2.6 - 1.2, sp = 0.35 + 0.5 * c.hash(q, run, 4), px = tip + Math.cos(d) * sp * age, py = ry + Math.sin(d) * sp * age + 1.1 * age * age, x = Math.floor((px / wide) * cols), y = Math.floor(py * rows); if (x >= 0 && y >= 0 && x < cols && y < rows) put(y * cols + x, 1 - age / life * 0.6, age < 0.12 ? [255, 250, 220] : [255, 190, 90], 1, 0.02, 1); }
    if (c.paper) onPaper(c);
  };
}

export default function ServiceRack(props: ServiceRackProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), [trial, setTrial] = useState<State>("ok");
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, setTrial);
  }, []);
  const list = parse(p.services), trying = p.services === defaults.services, states = list.map((s, q) => (trying && q === Math.min(2, list.length - 1) ? trial : s.state));
  const worst: State = states.includes("down") ? "down" : states.includes("slow") ? "slow" : "ok", ink = { ok: p.lights, slow: "#FFB840", down: "#FF5246" }, H = (FOOT - TOP) / Math.max(1, list.length), stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} />
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>
        <p role={trying ? undefined : "status"} style={{ position: "absolute", left: `${LEFT * 100}%`, top: "2.6%", margin: 0, display: "flex", alignItems: "center", gap: "0.5em", fontSize: "clamp(13px, 2.2cqw, 24px)", fontWeight: 600, letterSpacing: "-0.01em", color: p.transparent ? "currentColor" : "#F2F4FA", textShadow: p.transparent ? undefined : "0 0 8px #000" }}><span aria-hidden style={{ width: "0.6em", height: "0.6em", borderRadius: "50%", background: ink[worst] }} />{worst === "ok" ? p.fine : worst === "slow" ? p.slow : p.down}</p>
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>{list.map((s, q) => (
          <li key={q} style={{ position: "absolute", left: `${(LEFT + 0.012) * 100}%`, width: `${(RIGHT - LEFT) * 36}%`, top: `${(TOP + q * H) * 100}%`, height: `${H * 100}%`, display: "flex", alignItems: "center" }}><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", padding: "0.15em 0.6em", borderRadius: 6, background: "rgb(10 12 20 / .82)", color: "#F2F4FA", fontSize: "clamp(10px, 1.7cqw, 19px)", fontWeight: 500 }}>{s.name}<span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>{`: ${states[q] === "ok" ? "normal" : states[q]}`}</span></span></li>
        ))}</ul>
      </div>
    </div>
  );
}
