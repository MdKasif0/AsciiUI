"use client";
// AsciiUI · Window seat · https://asciiui.site/animations/window-seat
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, ease, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "window-seat",
  name: "Window seat",
  job: "Brand and content",
  use: "The view from a plane window, at the hour of your trip",
  description: "The blind goes up on a wing over a sea of cloud. Set the hour and the light follows: pink dawn, high blue noon, a gold evening, or stars above with towns glowing through the gaps. Your destination and one line sit under the window, with a thin route line that fills as the flight goes on. For booking confirmations, trip pages, airlines, agencies and travel newsletters.",
  tags: ["travel", "flight", "plane", "airline", "booking", "trip", "clouds", "window", "destination"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5.5,
  loopSeconds: null,
  fps: 60,
  layers: ["Cabin", "View"],
} as const;

export type WindowSeatProps = PieceProps & {
  /** Local time outside, 0 to 24. Dawn is about 6, sunset about 19. */
  hour?: number;
  /** The blind: 0 is shut, 1 is right up. */
  blind?: number;
  destination?: string;
  line?: string;
  /** How much of the flight is done, 0 to 1. null hides the route line. */
  progress?: number | null;
  /** The wing tip and the route. */
  colour?: string;
  cabin?: string;
};

export const defaults = { hour: 18.4, blind: 1, destination: "Lisbon", line: "Seat 14A, landing at 20:35", progress: 0.62 as number | null, colour: "#FF6A4D", cabin: "#E9DDD0" };

type Live = WindowSeatProps & typeof defaults;

/** Under the default look: everything in Round dots, the accents on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
/** The window: half its size, and how far apart they are along the cabin. */
const WW = 0.235, WH = 0.345, CY = 0.425, APART = 0.8, HORIZON = 0.43;
/** The light through the day: hour, then the sky high up, at the horizon, the cloud's lit side, its shade, and the sun's glow. */
const DAY: [number, number[], number[], number[], number[], number[]][] = [
  [0, [22, 28, 66], [44, 58, 112], [108, 122, 172], [38, 46, 90], [190, 204, 240]], [4.8, [30, 38, 86], [84, 78, 132], [124, 122, 172], [48, 52, 100], [220, 190, 210]], [6.3, [82, 104, 178], [255, 170, 150], [255, 206, 190], [128, 112, 164], [255, 214, 170]], [8.5, [66, 132, 214], [190, 220, 240], [255, 250, 242], [150, 176, 214], [255, 250, 226]],
  [15.5, [58, 126, 212], [184, 216, 240], [255, 252, 246], [150, 178, 216], [255, 250, 230]], [18.3, [72, 88, 164], [255, 176, 104], [255, 208, 160], [136, 100, 142], [255, 214, 130]], [19.8, [42, 46, 106], [206, 98, 104], [190, 122, 142], [74, 60, 112], [255, 150, 110]], [21.5, [22, 28, 66], [44, 58, 112], [108, 122, 172], [38, 46, 90], [190, 204, 240]], [24, [22, 28, 66], [44, 58, 112], [108, 122, 172], [38, 46, 90], [190, 204, 240]],
];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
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
  let shut = -1;
  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c, wide = aspect * (cols / rows), z = Math.min(1, wide / 0.66), one = 1 / (rows * z), hour = ((o.hour % 24) + 24) % 24;
    let q = 0; while (q < DAY.length - 2 && hour >= DAY[q + 1][0]) q++;
    const k = c.clamp((hour - DAY[q][0]) / (DAY[q + 1][0] - DAY[q][0])), [HI, LO, LIT, DIM, SUN] = [1, 2, 3, 4, 5].map((n) => (DAY[q][n] as number[]).map((s, m) => c.mix(s, (DAY[q + 1][n] as number[])[m], k)));
    const night = c.clamp(1 - Math.min(Math.abs(hour - 5), 99) / 1.4 * (hour > 5 && hour < 20 ? 1 : 0)) * (hour > 6.4 && hour < 19 ? 0 : 1), up = Math.sin(((hour - 6) / 13) * Math.PI), day = hour > 5.6 && hour < 19.6, su = day ? c.mix(-0.13, 0.05, (hour - 6) / 13) : -0.1, sv = day ? HORIZON - 0.012 - 0.33 * Math.max(0, up) : 0.2;
    // The blind goes up when it first shows, and eases when you move it.
    const goal = 1 - c.clamp(o.blind); shut = shut < 0 || !c.dt ? goal : shut + (goal - shut) * (1 - Math.exp(-c.dt * 5)); const cover = Math.max(shut, 1 - ease(c.clamp((t - 0.5) / 1.5)));
    const CAB = rgb(o.cabin), TIP = rgb(o.colour), bob = 0.006 * Math.sin(t * 0.9) + 0.002 * Math.sin(t * 5.3) * c.smoothstep(0.3, 0.8, c.noise2(t * 0.3, 1)), look = pointer.inside ? (pointer.x / cols - 0.5) * 0.05 : 0, flash = Math.exp(-(((t * 0.8) % 1) * 9)), open = 1 - cover;
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = (((x + 0.5) / cols - 0.5) * wide) / z, v = ((y + 0.5) / rows - CY) / z + CY, n = Math.round(u / APART), X = u - n * APART, Y = v - CY, e = ((Math.abs(X) / WW) ** 3.4 + (Math.abs(Y) / WH) ** 3.4) ** (1 / 3.4), edge = (e - 1) * WW, mine = n === 0 ? cover : c.clamp(n < 0 ? 0.42 : 0.12);
      if (edge < 0) {
        const shadeAt = CY - WH + (2 * WH - 0.02) * mine;
        if (v < shadeAt) { const lip = shadeAt - v < 0.03, grip = lip && Math.abs(X) < 0.05; put(i, grip ? 0.5 : lip ? 0.94 : 0.6 + 0.12 * Math.sin((v - shadeAt) * 170) + 0.1 * (1 - e), CAB, 1, 0.35); continue; }
        // Outside. The whole view is one scene, so it carries on from window to window.
        const U = X * 0.94 + look + n * 0.32, V = v + bob - U * 0.05, h = V - HORIZON;
        let R0: number, G0: number, B0: number, l: number;
        const sun = Math.exp(-Math.hypot(U - su, V - sv) * 7), k1 = c.clamp(V / HORIZON) ** 2.4;
        if (h < 0) {
          const disc = Math.hypot(U - su, V - sv) < (day ? 0.034 : 0.027), wisp = c.smoothstep(0.25, 0.7, c.noise2(U * 3 + t * 0.02, V * 24)) * 0.25 * k1, a = c.clamp(sun * 0.85 + wisp);
          l = 0.4 + 0.26 * k1 + 0.4 * sun - 0.16 * night * (1 - k1); R0 = c.mix(c.mix(HI[0], LO[0], k1), SUN[0], a); G0 = c.mix(c.mix(HI[1], LO[1], k1), SUN[1], a); B0 = c.mix(c.mix(HI[2], LO[2], k1), SUN[2], a);
          if (disc) { l = 1; [R0, G0, B0] = [255, 250, 232]; } else if (night > 0.3 && c.hash(Math.floor(U * 150), Math.floor(V * 150), 3) > 0.992) { l = 0.5 + 0.5 * c.hash(x, y); [R0, G0, B0] = [236, 240, 255]; }
        } else {
          // A floor of cloud in perspective, with lit tops, and gaps where the ground shows.
          const f = 0.05 / (h + 0.012), gx = U * f * 9, gy = f * 5 + t * 0.09, puff = 0.62 * c.noise2(gx, gy * 1.6) + 0.3 * c.noise2(gx * 2.3 + 5, gy * 3.6) + 0.14 * c.noise2(gx * 5, gy * 8), hollow = c.noise2(gx * 0.5 + 8, gy * 0.6), haze = Math.exp(-h * 26), gap = c.smoothstep(0.18, 0.42, hollow - puff * 0.35) * (1 - haze), lit = c.clamp(0.5 + puff * 0.8 + 0.3 * haze);
          l = c.mix(0.42 + 0.5 * lit, 0.36, gap) + 0.24 * sun; R0 = c.mix(c.mix(DIM[0], LIT[0], lit), LO[0], haze * 0.6); G0 = c.mix(c.mix(DIM[1], LIT[1], lit), LO[1], haze * 0.6); B0 = c.mix(c.mix(DIM[2], LIT[2], lit), LO[2], haze * 0.6);
          if (gap > 0) { const town = night * gap > 0.45 && c.hash(Math.floor(gx * 9), Math.floor(gy * 9), 6) > 0.78; R0 = town ? 255 : c.mix(R0, DIM[0] * 0.55, gap); G0 = town ? 204 : c.mix(G0, DIM[1] * 0.8, gap); B0 = town ? 120 : c.mix(B0, DIM[2] * 0.9, gap); if (town) l = 0.95; else l = c.mix(l, 0.34 - 0.12 * night, gap); }
          l -= 0.2 * night; const path = day ? Math.exp(-(((U - su) / (0.02 + h * 0.5)) ** 2)) * (1 - gap) * 0.24 * (1 - Math.max(0, up) * 0.7) : 0; l += path; R0 = c.mix(R0, SUN[0], path * 2); G0 = c.mix(G0, SUN[1], path * 2);
        }
        // The wing, from the lower right out to an upturned tip in your colour, with its light.
        const wx = U, wy = V - 0.004 * Math.sin(t * 1.7) * (0.3 - wx), s = c.clamp((0.3 - wx) / 0.37), lead = c.mix(0.6, 0.475, s), trail = c.mix(0.86, 0.503, s);
        if (n === 0 && wx > -0.07 && wx < 0.3 && wy > lead && wy < trail) { const f = (wy - lead) / (trail - lead), seam = Math.abs(f - 0.72) < Math.max(0.03, (one * 0.5) / (trail - lead)) || (f > 0.72 && Math.abs((s * 5.5) % 1) < 0.06), nose = f < 0.13; l = (nose ? 1 : seam ? 0.4 : 0.8 - 0.14 * f) * (1 - 0.4 * night) + 0.12 * sun; const w = nose ? 0.7 : 0.35; R0 = c.mix(c.mix(176, DIM[0], 0.35), LIT[0], w); G0 = c.mix(c.mix(184, DIM[1], 0.35), LIT[1], w); B0 = c.mix(c.mix(200, DIM[2], 0.35), LIT[2], w); }
        const fx = (wx + 0.07) / 0.05, fin = (0.503 - wy) / 0.115; if (n === 0 && fin > 0 && fin < 1 && fx + fin * 0.62 > 0 && fx < 0.62 - fin * 0.85) { l = 0.85 - 0.35 * night - 0.15 * fx; [R0, G0, B0] = TIP; }
        const lamp = n === 0 ? Math.hypot(wx + 0.066, wy - 0.503) : 9; if (lamp < 0.05) { const f = c.clamp(flash * (lamp < 0.011 ? 1 : 0.7 * Math.exp(-lamp * 60))) * (0.5 + 0.5 * night); l = Math.max(l, f); R0 = c.mix(R0, 255, f); G0 = c.mix(G0, 246, f); B0 = c.mix(B0, 230, f); }
        // The pane: a slanting reflection and a shadow under the frame.
        const glint = Math.abs(X * 0.8 + Y * 0.45 - 0.1) < 0.016 || Math.abs(X * 0.8 + Y * 0.45 - 0.145) < 0.005 ? 0.1 : 0, rim = c.smoothstep(0.86, 1, e); l = (l + glint) * (1 - 0.5 * rim); put(i, l, [R0, G0, B0], 1, 0.7, 1); continue;
      }
      // The cabin wall: soft panels, lit by the windows, with a deep moulded frame.
      const spill = 0.3 * Math.exp(-Math.max(0, edge) * 9) * (1 - mine) * (1 - 0.55 * night), T = [0, 1, 2].map((m) => c.mix(CAB[m], c.mix(LO[m], SUN[m], 0.4), c.clamp(spill * 2.2))), joint = Math.abs(Math.abs(X) - APART / 2) < Math.max(0.004, one * 0.5), slope = -Y / WH * 0.5 - (X / WW) * 0.3, dark = 1 - 0.35 * night;
      let l = (0.36 + spill - 0.16 * Math.abs(v - 0.4)) * dark; if (edge < 0.016) l = 0.16; else if (edge < 0.05) l = (0.66 - 0.3 * slope + spill * 0.5) * dark; else if (edge < 0.064) l = (0.42 + 0.3 * slope) * dark; else if (joint) l *= 0.5;
      put(i, l + (n === 0 ? 0.05 * open : 0), T, 1, 0.5);
      const foot = c.smoothstep(0.8, 0.87, (y + 0.5) / rows); if (foot > 0) c.alpha[i] = 1 - 0.8 * foot;
    }
    // Deeper on a light page, so it holds up against white.
    if (c.paper) { for (let i = 0; i < lum.length; i++) lum[i] *= 0.76; onPaper(c); }
  };
}

export default function WindowSeat(props: WindowSeatProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), done = typeof p.progress === "number" ? Math.min(1, Math.max(0, p.progress)) : null, has = p.destination || p.line;
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size", overflow: "hidden" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel="Clouds and a wing from a plane window" />
      {(has || done !== null) && <div style={{ position: "absolute", left: "50%", bottom: "clamp(8px, 2.6cqw, 30px)", width: "min(62%, 520px)", transform: "translateX(-50%)", textAlign: "center", pointerEvents: "none", lineHeight: 1.2, fontFamily: "ui-sans-serif, system-ui, sans-serif", color: p.transparent ? "currentColor" : "#FFF6EA" }}>
        {has && <p style={{ margin: 0, fontSize: "clamp(12px, 1.7cqw, 19px)" }}><span style={{ fontWeight: 600 }}>{p.destination}</span>{p.destination && p.line ? "  " : ""}<span style={{ opacity: 0.8 }}>{p.line}</span></p>}
        {done !== null && <div role="progressbar" aria-label="Flight" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(done * 100)} style={{ position: "relative", height: 3, marginTop: "clamp(6px, 1cqw, 12px)", borderRadius: 2, background: p.transparent ? "rgb(0 0 0 / .18)" : "rgb(255 255 255 / .24)" }}><div style={{ width: `${done * 100}%`, height: "100%", borderRadius: 2, background: p.colour }} /><span style={{ position: "absolute", left: `${done * 100}%`, top: "50%", width: 9, height: 9, borderRadius: "50%", transform: "translate(-50%, -50%)", background: p.colour }} /></div>}
      </div>}
    </div>
  );
}
