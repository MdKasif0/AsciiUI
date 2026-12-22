"use client";
// AsciiUI · Parcel run · https://asciiui.site/animations/parcel-run
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "parcel-run",
  name: "Parcel run",
  job: "Transitions and loaders",
  use: "A delivery van that shows where the order has got to",
  description: "A little van with a parcel on its roof drives through town and out to the hills while an order is on its way, and pulls up at a lit front door when it arrives. Pass progress from 0 to 1 and your own stops: they sit on a road below as a real list, with the van's place marked. For order tracking, checkout pages, food delivery, moving and couriers.",
  tags: ["delivery", "order", "tracking", "shipping", "progress", "van", "parcel", "checkout", "food", "loader"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5.6,
  loopSeconds: 17,
  fps: 60,
  layers: ["Town and road", "Van"],
} as const;

export type ParcelRunProps = PieceProps & {
  /** 0 to 1, controlled: how far along the order is. Leave out to play the whole trip. */
  progress?: number;
  /** Your stops, first to last, with a | or a new line between them. Two to five read best. */
  stops?: string;
  /** The line above the road, like "Arriving by 15:40". Empty hides it. */
  eta?: string;
  /** Shown instead once it has arrived. */
  arrived?: string;
  /** The van, and the stripe along its side. */
  van?: string;
  stripe?: string;
};

export const defaults = { stops: "Ordered | Packed | On its way | Delivered", eta: "Arriving by 15:40", arrived: "Your order is here", van: "#F6C445", stripe: "#E2553D" };

type Live = ParcelRunProps & typeof defaults;

/** Under the default look: everything in Round dots, the van on its own layer so a style list can set it apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
/** The played-through trip: driving, then standing at the door. The road's height, the van's speed and how long it takes to stop. */
const TRIP = 12, REST = 5, ROAD = 0.655, PACE = 0.52, BRAKE = 1.9, DOOR = 0.47;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
const listOf = (stops: string) => stops.split(/\||\n/).map((s) => s.trim()).filter(Boolean).slice(0, 6);

/** On a light page: the same picture in its real colours, with ink wherever it isn't white. */
function onPaper(c: FieldContext) {
  c.trueColour = true;
  const { lum, r, g, b } = c;
  for (let i = 0; i < lum.length; i++) { const l = Math.min(1, lum[i]), k = 0.4 + 0.6 * Math.min(1, l * 1.7), low = Math.min(r[i], g[i], b[i]) / 255; lum[i] = 1 - l * low * 0.95; r[i] *= k; g[i] *= k; b[i] *= k; }
}

function createField() {
  let since = -1, gone = 0, shown = "";
  return (c: FieldContext, o: Live, paint: (share: number) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c, wide = aspect * (cols / rows), z = Math.min(1, wide / 1.25);
    // How far along, and how long ago it arrived (below zero: still driving).
    let share: number, home: number, way: number;
    if (o.progress === undefined) { const k = t % (TRIP + REST); share = c.clamp(k / TRIP); home = k - (TRIP - BRAKE); way = PACE * Math.min(k, TRIP - BRAKE); }
    else { share = c.clamp(o.progress); if (share < 1) { since = -1; gone += c.dt * PACE; } else if (since < 0) since = c.dt && gone ? 0 : 9; else since += c.dt; home = share < 1 ? -1 : since; way = gone; }
    const slow = c.clamp(home / BRAKE), dist = way + PACE * BRAKE * (slow - (slow * slow) / 2), end = way + PACE * BRAKE * 0.5, drive = home < 0 ? 1 : 1 - slow, stopped = home > BRAKE ? home - BRAKE : 0;
    const say = share.toFixed(3); if (say !== shown) { shown = say; paint(share); }

    const Y0 = rgb(o.van), S0 = rgb(o.stripe), one = 1 / (rows * z), hx = home < 0 && o.progress === undefined && t % (TRIP + REST) < TRIP - BRAKE - 4 ? 99 : home < 0 && o.progress !== undefined ? 99 : (home < 0 ? PACE * -home + PACE * BRAKE * 0.5 : end - dist) + DOOR;
    const town = o.progress === undefined ? 1 - c.smoothstep(0.35, 0.75, share) : 1 - c.smoothstep(0.3, 0.8, share), lampOn = c.smoothstep(0, 0.5, stopped);
    const put = (i: number, l: number, C: readonly number[], k: number, ly: number, near: number) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; layer[i] = ly; depth[i] = near; };
    const bounce = drive * (0.004 * Math.sin(t * 13) + 0.003 * Math.sin(t * 21)) - (slow > 0 && slow < 1 ? 0.004 * Math.sin(slow * 9) : 0), vx = -0.17, wheel = dist / 0.045;

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = (((x + 0.5) / cols - 0.5) * wide) / z, v = ((y + 0.5) / rows - ROAD) / z + ROAD, up = ROAD - v;
      // Late afternoon: a warm sky, a sun, slow cloud.
      const sun = Math.hypot(u - 0.42, v - 0.27), glow = Math.exp(-sun * 3.4), k = c.clamp(v / ROAD), puff = v < 0.42 && v > 0.03 ? c.smoothstep(0.62, 0.8, 0.5 + 0.35 * c.noise2(u * 1.6 + dist * 0.05 + t * 0.012, v * 7) + 0.15 * c.noise2(u * 4 + dist * 0.12, v * 16)) : 0;
      let l = 0.13 + 0.17 * k + 0.35 * glow + 0.26 * puff, C: readonly number[] = [c.mix(82, 255, c.clamp(k * 0.85 + glow)), c.mix(108, 186, c.clamp(k * 0.8 + glow)), c.mix(172, 132, c.clamp(k * 0.9 + glow * 0.6))], near = 0.95;
      if (puff > 0.1) C = [255, 226, 206]; if (sun < 0.07) { l = 1; C = [255, 226, 150]; }
      // Hills far off, then a street that turns from town to country as the order gets closer, each at its own pace.
      const far = u + dist * 0.09, hill = 0.12 + 0.07 * c.noise2(far * 1.1, 3) + 0.02 * c.noise2(far * 4, 8); if (up < hill) { l = 0.2 + 0.1 * c.clamp(1 - (hill - up) * 9); C = [126, 116, 156]; near = 0.85; }
      const mid = u + dist * 0.36, lot = Math.floor(mid / 0.2), at = (((mid / 0.2) % 1) + 1) % 1, seen = c.hash(lot + 400, 5) < town, tall = seen ? 0.13 + 0.19 * c.hash(lot + 400, 1) : 0;
      if (seen && up < tall && up > 0 && at > 0.03 && at < 0.97) { const wx = (at * 6) % 1, wy = (up / 0.036) % 1, win = wx > 0.3 && wx < 0.72 && wy > 0.3 && wy < 0.76 && up < tall - 0.02 && at > 0.1 && at < 0.9, onn = c.hash(lot * 9 + Math.floor(at * 6) + 900, Math.floor(up / 0.036), 3) > 0.45; l = win ? (onn ? 0.72 : 0.1) : 0.2 + (up > tall - 0.012 ? 0.16 : 0) + 0.08 * at; C = win ? (onn ? [255, 206, 120] : [70, 74, 110]) : c.hash(lot + 400, 2) < 0.5 ? [150, 104, 112] : [112, 104, 146]; near = 0.7; }
      const wood = u + dist * 0.55, cell = Math.floor(wood / 0.15), tx = ((((wood / 0.15) % 1) + 1) % 1 - 0.5) * 0.15, grows = c.hash(cell + 700, 1) > 0.25 + 0.4 * town, th = 0.1 + 0.07 * c.hash(cell + 700, 2), leaf = Math.hypot(tx / 0.052, (up - th) / 0.058); if (grows && up > 0) { if (leaf < 0.86 + 0.2 * c.noise2(tx * 40, up * 40 + cell)) { const s = c.clamp(0.5 + tx * 8 + (up - th) * 6); l = 0.22 + 0.4 * s; C = [92 + 90 * s, 140 + 26 * s, 84]; near = 0.6; } else if (Math.abs(tx) < 0.006 && up < th) { l = 0.2; C = [104, 74, 66]; near = 0.6; } }
      // The front door it is heading for.
      const H = u - hx - 0.15; if (up > 0 && up < 0.37 && Math.abs(H) < 0.22) {
        const roofed = up > 0.2 && Math.abs(H) < 0.21 - (up - 0.2) * 1.15, wall = up <= 0.2 && Math.abs(H) < 0.175; if (roofed) { l = 0.36 + 0.2 * (Math.sin(up * 240) > 0 ? 1 : 0); C = [196, 84, 70]; near = 0.45; }
        if (wall) { l = 0.62 - 0.1 * (Math.sin(up * 260) > 0.6 ? 1 : 0); C = [246, 232, 210]; near = 0.45; const dr = Math.abs(H + 0.095) < 0.037 && up < 0.135, wn = Math.abs(H - 0.062) < 0.058 && Math.abs(up - 0.1) < 0.04, bar = Math.abs(H - 0.062) < 0.005 || Math.abs(up - 0.1) < 0.005; if (dr) { l = lampOn > 0.5 && Math.abs(H + 0.095) < 0.028 && up < 0.126 ? 1 : 0.4; C = lampOn > 0.5 ? [255, 214, 130] : [70, 126, 122]; } else if (wn && !bar) { l = 0.55 + 0.4 * lampOn; C = [255, 206, 124]; } }
        const lm = Math.hypot(H + 0.095, up - 0.158); if (lm < 0.012) { l = 0.4 + 0.6 * lampOn; C = [255, 236, 180]; } else if (lampOn > 0 && up < 0.2) { const h = Math.exp(-lm * 15) * lampOn; l = c.clamp(l + 0.4 * h); C = [c.mix(C[0], 255, h), c.mix(C[1], 224, h), c.mix(C[2], 150, h)]; }
      }
      // The road: a kerb, the tarmac and dashes running by.
      if (up <= 0) { const d = -up, dash = d > 0.062 && d < 0.074 && (((u + dist) / 0.17) % 1 + 1) % 1 < 0.55; l = d < 0.014 ? 0.46 : dash ? 0.85 : 0.14 + 0.05 * c.hash(Math.floor((u + dist) * 90), y, 2); C = d < 0.014 ? [206, 190, 176] : dash ? [255, 238, 200] : [104, 102, 124]; near = 0.35; if (d > 0.135) { l = 0.05 * Math.exp(-(d - 0.135) * 14); } }
      const sh = up < 0.004 && up > -0.05 ? Math.exp(-(((u - vx - 0.01) / 0.24) ** 4) - ((up + 0.026) / 0.018) ** 2) : 0; l *= 1 - 0.75 * sh;
      put(i, l, C, 1, 0, near);

      // The van: a tall box, a cab with a window, a stripe, lights, and a parcel strapped on top.
      const X = u - vx, Y = up - 0.02 + bounce, wy = up + 0.024, w1 = Math.hypot(X + 0.115, wy - 0.045), w2 = Math.hypot(X - 0.125, wy - 0.045), wh = Math.min(w1, w2);
      if (wh < 0.045) { const a = Math.atan2(wy - 0.045, w1 < w2 ? X + 0.115 : X - 0.125) + wheel, spoke = Math.abs(Math.sin(a * 2.5)) < 0.3; put(i, wh > 0.027 ? 0.12 + (wh > 0.041 ? 0.1 : 0) : wh < 0.008 ? 0.95 : spoke ? 0.42 : 0.84, wh > 0.027 ? [96, 98, 120] : [232, 236, 244], 1, 1, 0.08); continue; }
      const nose = 0.205 - (Y > 0.1 ? (Y - 0.1) * 0.62 : 0), cab = X > 0.045 && X < nose && Y > 0 && Y < 0.215, bx = Math.max(Math.abs(X + 0.075) - 0.115, Math.abs(Y - 0.125) - 0.105), box = Math.hypot(Math.max(0, bx + 0) , 0) < 0.02 && bx < 0.018 && Y > 0 && X < 0.05;
      if ((cab || box) && wh > 0.056) {
        const glass = cab && X > 0.078 && X < nose - 0.016 && Y > 0.112 && Y < 0.19, band = Y > 0.075 && Y < 0.1, seam = Math.abs(X - 0.047) < one * 0.6, rim = Y < 0.014, lampF = X > nose - 0.016 && Math.abs(Y - 0.058) < 0.015, lampB = X < -0.196 && Math.abs(Y - 0.06) < 0.02, lit = 0.5 + 0.32 * c.clamp(Y / 0.22) + 0.14 * c.smoothstep(0.2, 0.236, Y);
        if (lampF) put(i, 1, [255, 246, 206], 1, 1, 0.05); else if (lampB) put(i, slow > 0 ? 1 : 0.6, [255, 84, 64], 1, 1, 0.05);
        else if (glass) { const gl = Math.abs(X - Y * 0.5 - 0.055) < 0.012, driver = Math.hypot(X - 0.112, Y - 0.143) < 0.018, cap = Math.hypot(X - 0.112, Y - 0.155) < 0.018 && Y > 0.153; put(i, cap ? 0.8 : driver ? 0.86 : gl ? 0.8 : 0.3, cap ? S0 : driver ? [240, 190, 150] : [160, 206, 232], 1, 1, 0.07); }
        else { const mark = box && Math.hypot(X + 0.075, Y - 0.163) < 0.037, box2 = mark && Math.abs(X + 0.075) < 0.019 && Math.abs(Y - 0.163) < 0.017; if (box2) put(i, Math.abs(X + 0.075) < 0.004 ? 0.3 : 0.75, S0, 1, 1, 0.05); else if (mark) put(i, 1, [255, 250, 236], 1, 1, 0.05); else put(i, seam || rim ? lit * 0.5 : lit, band ? S0 : Y0, seam || rim ? 0.6 : 0.82 + 0.18 * lit, 1, 0.06); }
        continue;
      }
      // The parcel: on the roof, then carried down to the doorstep.
      const hop = c.smoothstep(0.5, 1.5, stopped), px = c.mix(vx - 0.075, hx - 0.03, hop), py = c.mix(0.02 + 0.238 - bounce, 0, hop) + 0.16 * Math.sin(Math.PI * hop), BX = u - px, BY = up - py, wob = drive * 0.05 * Math.sin(t * 6.5), QX = BX - BY * wob;
      if (Math.abs(QX) < 0.052 && BY > 0 && BY < 0.074) { const tape = Math.abs(QX) < 0.009, side = QX > 0.024; put(i, tape ? 0.95 : (side ? 0.5 : 0.7) + (BY > 0.066 ? 0.16 : 0), tape ? S0 : [222, 164, 104], 1, 1, 0.05); continue; }
      const cone = X > 0.2 && X < 0.6 && Y < 0.1 && up > -0.05 ? Math.exp(-(((Y - 0.052 + (X - 0.2) * 0.1) / (0.012 + (X - 0.2) * 0.1)) ** 2)) * Math.exp(-(X - 0.2) * 6) * 0.35 : 0; if (cone > 0.02) { lum[i] = c.clamp(lum[i] + cone); r[i] = c.mix(r[i], 255, cone * 1.4); g[i] = c.mix(g[i], 236, cone * 1.4); b[i] = c.mix(b[i], 180, cone * 1.4); }
      if (drive > 0.05 && X < -0.2 && X > -0.42) { const e = -0.2 - X, a = drive * c.clamp(0.5 + 0.5 * c.noise2(e * 26 - t * 9, up * 40)) * Math.exp(-(((up - 0.015 - e * 0.16) / (0.012 + e * 0.13)) ** 2)) * (1 - e / 0.22); if (a > 0.12) { lum[i] = c.mix(lum[i], 0.6, a); r[i] = c.mix(r[i], 236, a); g[i] = c.mix(g[i], 226, a); b[i] = c.mix(b[i], 222, a); } }
    }
    if (c.paper) onPaper(c);
    // The words go under the road, which is narrower in a small frame, where they need more of it.
    const small = rows < 45; if (c.paper || small) for (let y = 0, i = 0; y < rows; y++) { const under = ((y + 0.5) / rows - ROAD) / z; for (let x = 0; x < cols; x++, i++) if (under > (small ? 0.055 : 0.135)) c.alpha[i] = 0; }
  };
}

export default function ParcelRun(props: ParcelRunProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), root = useRef<HTMLDivElement>(null);
  useEffect(() => { latest.current = p; });
  const stops = listOf(p.stops), last = Math.max(1, stops.length - 1);
  const field = useMemo(() => {
    const draw = createField();
    // Moves the marker and lights the stops behind it, without drawing the page again on every frame.
    return (c: FieldContext) => draw(c, latest.current, (share) => {
      const el = root.current; if (!el) return;
      el.style.setProperty("--share", String(share)); el.dataset.home = String(share >= 1);
      el.querySelectorAll<HTMLElement>("[data-stop]").forEach((s, q, all) => { const past = share >= q / Math.max(1, all.length - 1) - 1e-6; s.style.opacity = past ? "1" : "0.6"; (s.firstElementChild as HTMLElement).style.background = past ? "var(--on)" : "var(--off)"; });
      const line = el.querySelector<HTMLElement>("[data-line]"), say = share >= 1 ? latest.current.arrived : latest.current.eta; if (line && line.textContent !== say) line.textContent = say;
    });
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), share = p.progress === undefined ? 0 : Math.min(1, Math.max(0, p.progress)), at = p.progress === undefined ? -1 : Math.floor(share * last + 1e-6);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div ref={root} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size", ["--on" as string]: p.van, ["--off" as string]: p.transparent ? "#B9B5AC" : "#4A4852" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} />
      {/* Small frames leave room on the right for the stage's own button. The words are real text and the stops a real list. Without a background they take the page's colour. */}
      <div style={{ position: "absolute", left: "7%", right: "max(7%, min(84px, 560px - 100cqw))", bottom: "clamp(6px, 3cqw, 34px)", pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", color: p.transparent ? "currentColor" : "#F7F2E8" }}>
        <p data-line role={p.progress === undefined ? undefined : "status"} style={{ margin: "0 0 clamp(4px, 1.1cqw, 12px)", textAlign: "center", fontSize: "clamp(13px, 2.3cqw, 24px)", lineHeight: 1.1, fontWeight: 600, letterSpacing: "-0.01em" }}>{p.progress === undefined || share < 1 ? p.eta : p.arrived}</p>
        <ol style={{ position: "relative", listStyle: "none", display: "flex", justifyContent: "space-between", margin: 0, padding: 0, fontSize: "clamp(10px, 1.45cqw, 15px)", lineHeight: 1.2 }}>
          <span aria-hidden role="presentation" style={{ position: "absolute", left: `${50 / (last + 1)}%`, right: `${50 / (last + 1)}%`, top: "0.36em", height: 3, borderRadius: 2, background: "linear-gradient(90deg, var(--on) calc(var(--share, 0) * 100%), var(--off) 0)" }} />
          {stops.map((s, q) => <li key={q} data-stop aria-current={at === q ? "step" : undefined} style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "0.35em", textAlign: "center" }}><span style={{ width: "1em", height: "1em", borderRadius: "50%", background: "var(--off)" }} />{s}</li>)}
        </ol>
      </div>
    </div>
  );
}
