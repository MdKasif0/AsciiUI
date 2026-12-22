"use client";
// AsciiUI · Status coin · https://asciiui.site/animations/status-coin
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "status-coin",
  name: "Status coin",
  job: "Interaction and states",
  use: "A coin that spins while you wait, then lands on yes or no",
  description: "A steel coin spins while a request is out, then lands face up: a green tick with a burst, or a red cross with a shake. One prop, state, takes it from loading to success or error (without it, a demo plays), and the words change with it and are read to screen readers. For payments, sign-ups, contact forms, uploads and deploys.",
  tags: ["success", "error", "loading", "payment", "checkout", "form", "check mark", "result", "coin"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4.15,
  loopSeconds: 13,
  fps: 60,
  layers: ["Coin", "Burst"],
} as const;

type Mode = "loading" | "success" | "error";

export type StatusCoinProps = PieceProps & {
  /** Your request's state. "demo" plays all of them in turn. */
  state?: "demo" | Mode;
  /** The words for each state. Real text, announced as it changes. */
  loading?: string;
  success?: string;
  error?: string;
  /** Shown once the coin has landed: a link onwards, or a "Try again" button. */
  children?: ReactNode;
  successColour?: string;
  errorColour?: string;
  /** The coin while it spins. */
  metal?: string;
  ariaLabel?: string;
};

export const defaults = { state: "demo" as "demo" | "loading" | "success" | "error", loading: "Confirming your payment", success: "Payment received", error: "That card was declined", successColour: "#3FD08A", errorColour: "#FF6B5E", metal: "#C3CDDA" };

type Live = StatusCoinProps & typeof defaults;

/** Under the default look: everything in Round dots, the burst on its own layer so a style list can set it apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const SPIN = 5.2, LAND = 0.95, TAU = Math.PI * 2;
/** The demo: when each state starts, over 13 seconds. */
const DEMO: [number, Mode][] = [[0, "loading"], [3.2, "success"], [6.7, "loading"], [9.9, "error"], [13, "loading"]];
const TICK = [[-0.4, 0.04], [-0.12, 0.32], [0.44, -0.28]], CROSS = [[[-0.3, -0.3], [0.3, 0.3]], [[0.3, -0.3], [-0.3, 0.3]]];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** Distance to the first part (0 to 1) of a stroke from a to b. */
const stroke = (x: number, y: number, a: number[], b: number[], part: number) => { if (part <= 0) return 9; const dx = (b[0] - a[0]) * part, dy = (b[1] - a[1]) * part, k = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };

function createField() {
  let mode: Mode | "" = "", since = 0, spun = 0, told: Mode | "" = "";
  return (c: FieldContext, o: Live, tell: (m: Mode) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c;
    c.trueColour = c.paper;
    // Which state, how long ago it began, and how far the coin had turned when it did.
    let now: Mode, s: number, from: number;
    if (o.state === "demo") {
      const k = t % 13; let q = 0; while (q < DEMO.length - 2 && k >= DEMO[q + 1][0]) q++;
      now = DEMO[q][1]; s = k - DEMO[q][0]; from = SPIN * 3.2;
    } else {
      if (mode !== o.state) { if (mode === "loading") spun = SPIN * since; mode = o.state; since = c.dt === 0 && mode !== "loading" ? 9 : 0; } else since += c.dt;
      now = mode; s = since; from = spun;
    }
    if (told !== now) { told = now; tell(now); }

    const wide = aspect * (cols / rows), R = Math.min(0.25, wide * 0.36), done = now !== "loading", land = c.clamp(s / LAND), out = 1 - (1 - land) ** 3;
    const end = (Math.ceil(from / TAU) + 1) * TAU, turn = done ? c.mix(from, end, out) : SPIN * s, ca = Math.cos(turn), sa = Math.sin(turn);
    const shake = now === "error" ? 0.028 * Math.sin((s - 0.75) * 46) * Math.exp(-Math.max(0, s - 0.75) * 6) * (s > 0.75 ? 1 : 0) : 0;
    const hop = done ? 0.1 * Math.sin(Math.PI * land) ** 1.4 : 0.012 * Math.sin(t * 2.4), cx = shake, cy = 0.385 - hop, th = 0.05;
    const M = rgb(o.metal), W = rgb(now === "error" ? o.errorColour : o.successColour), wash = done ? c.smoothstep(0.35, 0.95, s) : 0, draw = done ? c.clamp((s - 0.55) / 0.45) : 0;
    const C = M.map((v, q) => c.mix(v, W[q], wash));
    const put = (i: number, l: number, R0: number, G0: number, B0: number, ly = 0, solid = true) => {
      // On a light page the coin keeps its real colours: the ink goes wherever it isn't white.
      const ink = !c.paper ? c.clamp(l) : solid ? 1 - (c.clamp(l) * Math.min(R0, G0, B0) * 0.95) / 255 : c.clamp(l), k = !c.paper ? 1 : solid ? 0.4 + 0.6 * c.clamp(l * 1.7) : 0.7; lum[i] = ink; r[i] = R0 * k; g[i] = G0 * k; b[i] = B0 * k;
      layer[i] = ly; depth[i] = ly ? 0.1 : 0.3;
    };
    const wave = done ? R + (s - 0.6) * 0.85 : 0, floor = 0.385 + R + 0.075;

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide - cx, v = (y + 0.5) / rows - cy, side = Math.sqrt(Math.max(0, R * R - v * v));
      depth[i] = 0.9;
      const front = u + Math.sign(ca) * sa * th * 0.5, fx = front / (Math.abs(ca) + 1e-3), d = Math.hypot(fx, v) / R;
      if (d < 1) {
        // The face: a beaded rim, a dished field that catches the light as it turns, and the mark struck into it.
        const nx = fx / R, ny = v / R, a = Math.atan2(ny, nx), glint = Math.exp(-(((nx * 0.75 + ny * 0.65 - Math.sin(turn + 0.5) * 1.5) / 0.26) ** 2)), sheen = 0.5 + 0.5 * Math.cos(2 * (a + 0.9 - turn * 0.5));
        let l = d > 0.86 ? 0.62 + 0.3 * -(nx * 0.5 + ny * 0.75) : d > 0.8 ? 0.16 : 0.26 + 0.2 * sheen * d + 0.16 * -(ny * 0.8 + nx * 0.4), k = 0.72 + 0.28 * l;
        if (d > 0.88 && d < 0.97 && Math.cos(a * 36) > 0.3) l += 0.22;
        if (!done || draw < 1) { const ring = Math.abs(d - 0.52) < 0.05 && Math.cos(a * 3 + 0.6) > -0.35; if (ring) l = c.mix(0.78, l, draw); }
        if (draw > 0) {
          const X = nx * Math.sign(ca || 1), at = (dx: number) => now === "success"
            ? Math.min(stroke(X - dx, ny - dx, TICK[0], TICK[1], c.clamp(draw * 3)), stroke(X - dx, ny - dx, TICK[1], TICK[2], c.clamp(draw * 1.5 - 0.5)))
            : Math.min(stroke(X - dx, ny - dx, CROSS[0][0], CROSS[0][1], c.clamp(draw * 2)), stroke(X - dx, ny - dx, CROSS[1][0], CROSS[1][1], c.clamp(draw * 2 - 1)));
          if (at(0) < 0.095) { put(i, 1, c.mix(C[0], 255, 0.82), c.mix(C[1], 255, 0.82), c.mix(C[2], 255, 0.82)); continue; }
          if (at(0.055) < 0.095) { l = 0.08; k = 0.4; }
        }
        l = c.clamp(l + 0.75 * glint * (1 - 0.6 * draw)); const m = c.clamp(l - 0.72) * 1.6;
        put(i, l, c.mix(C[0] * k, 255, m), c.mix(C[1] * k, 255, m), c.mix(C[2] * k, 255, m)); continue;
      }
      if (Math.abs(v) < R && Math.abs(u) < side * Math.abs(ca) + th * 0.5 * Math.abs(sa)) { // the milled edge
        const reed = 0.5 + 0.5 * Math.sin(Math.asin(v / R) * 58), l = 0.2 + 0.5 * reed * (0.7 - 0.5 * (v / R)); put(i, l, C[0] * 0.72, C[1] * 0.72, C[2] * 0.72); continue;
      }
      // The table: a soft pool of light, and the coin's shadow, tighter as it lands.
      const fv = (y + 0.5) / rows - floor, q = Math.hypot(u / (wide * 0.42), fv / 0.075);
      if (q < 1) { const sh = Math.exp(-((u / (R * (0.35 + 0.65 * Math.abs(ca)) + 0.03 + hop)) ** 2) - (fv / 0.02) ** 2) * (1 - 3 * hop); put(i, (1 - q) * 0.3 * (1 - 0.95 * sh), c.mix(120, C[0], 0.6), c.mix(130, C[1], 0.6), c.mix(150, C[2], 0.6), 0, false); }
      if (now === "success" && s > 0.6) { const w = Math.abs(Math.hypot(u, v) - wave), f = Math.exp(-(s - 0.6) * 2.4) * Math.exp(-((w / 0.022) ** 2)); if (f > 0.06) put(i, f, W[0], W[1], W[2], 1, false); }
    }

    // The burst: strips thrown up from behind the coin, turning as they fall.
    if (now === "success" && s > 0.6) for (let q = 0; q < 70; q++) {
      const a = s - 0.6 - 0.1 * c.hash(q, 1), dir = -Math.PI / 2 + (c.hash(q, 2) - 0.5) * 3.6, sp = 0.55 + 0.75 * c.hash(q, 3), drag = (1 - Math.exp(-a * 1.9)) / 1.9, X = Math.cos(dir) * sp * drag * 1.5, Y = Math.sin(dir) * sp * drag + 0.21 * a * a;
      const start = R * 0.75, X0 = X + Math.cos(dir) * start, Y0 = Y + Math.sin(dir) * start + 0.385, fade = c.clamp((3.2 - a) / 0.9), flip = Math.cos(a * (5 + 7 * c.hash(q, 4)) + q), tint = c.hash(q, 5), len = 0.011 + 0.009 * c.hash(q, 6);
      if (a < 0 || fade <= 0) continue;
      for (let e = -2; e <= 2; e++) {
        const x = Math.floor(((X0 + e * 0.5 * len * Math.cos(q + a * 3)) / wide + 0.5) * cols), y = Math.floor((Y0 + e * 0.5 * len * Math.sin(q + a * 3)) * rows), i = y * cols + x;
        if (x < 0 || y < 0 || x >= cols || y >= rows || (Math.hypot(((x + 0.5) / cols - 0.5) * wide - cx, (y + 0.5) / rows - cy) < R * 1.02)) continue;
        const w = tint < 0.4 ? 0 : tint < 0.7 ? 0.65 : 1; put(i, (0.35 + 0.65 * Math.abs(flip)) * fade, c.mix(W[0], w === 1 ? 255 : 240, w), c.mix(W[1], w === 1 ? 214 : 246, w), c.mix(W[2], w === 1 ? 96 : 250, w), 1, false);
      }
    }
  };
}

export default function StatusCoin(props: StatusCoinProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), [mode, setMode] = useState<Mode>(p.state === "demo" ? "loading" : p.state);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, setMode);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), now = p.state === "demo" ? mode : p.state;
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      {/* Real text. Without a background it takes the page's colour. The demo is a picture, so it isn't announced. */}
      <div style={{ position: "absolute", left: 0, right: 0, top: "77%", display: "flex", flexDirection: "column", alignItems: "center", gap: "clamp(4px, 1cqw, 10px)", padding: "0 16px", textAlign: "center", fontFamily: "ui-sans-serif, system-ui, sans-serif", color: p.transparent ? "currentColor" : "#F4F1EA" }}>
        <p role={p.state === "demo" ? undefined : "status"} style={{ margin: 0, fontSize: "clamp(14px, 2.9cqw, 30px)", fontWeight: 600, lineHeight: 1.15, letterSpacing: "-0.01em" }}>{p[now]}</p>
        {p.children && now !== "loading" && <div>{p.children}</div>}
      </div>
    </div>
  );
}
