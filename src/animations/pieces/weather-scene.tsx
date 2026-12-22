"use client";
// AsciiUI · Weather scene · https://asciiui.site/animations/weather-scene
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "weather-scene",
  name: "Weather scene",
  job: "Brand and content",
  use: "A little lake house that has the weather you give it",
  description: "Pass a condition, an hour and a temperature, and a house by a lake has that weather: sun, cloud, rain, thunder, snow or fog, by day or night. The sun and moon follow the hour, the windows light up at dusk, and one kind of weather rolls into the next when your data changes. Without a condition it plays all six. For weather widgets, travel pages, hotels, events and dashboards.",
  tags: ["weather", "forecast", "rain", "snow", "sun", "fog", "storm", "travel", "widget", "temperature"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2.9,
  loopSeconds: 24,
  fps: 60,
  layers: ["Sky and land", "Rain and snow"],
} as const;

type Sky = "clear" | "cloudy" | "rain" | "storm" | "snow" | "fog";

export type WeatherSceneProps = PieceProps & {
  /** Your weather. "demo" plays all six. */
  condition?: "demo" | Sky;
  /** The local hour, 0 to 24: moves the sun and brings the night. Leave out in the demo. */
  hour?: number;
  /** Wind, 0 to 1: slants the rain, hurries the clouds and bends the tree. */
  wind?: number;
  /** The big number, as you want it read: "18°", "64 °F". Empty hides it. */
  temperature?: string;
  place?: string;
  /** The words for the weather. Leave empty for the plain ones. */
  summary?: string;
  /** The house's roof and door. */
  roof?: string;
  ariaLabel?: string;
};

export const defaults = { condition: "demo" as "demo" | "clear" | "cloudy" | "rain" | "storm" | "snow" | "fog", hour: 15, wind: 0.35, temperature: "18°", place: "Lakeside", summary: "", roof: "#D9553F" };

type Live = WeatherSceneProps & typeof defaults;

/** Under the default look: everything in Round dots, rain and snow on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const KINDS: Sky[] = ["clear", "cloudy", "rain", "storm", "snow", "fog"], WORDS: Record<Sky, string> = { clear: "Clear", cloudy: "Cloudy", rain: "Rain", storm: "Thunderstorm", snow: "Snow", fog: "Fog" };
/** The demo: what comes after what, its hour and its temperature. Four seconds each. */
const DEMO: [Sky, number, string][] = [["clear", 16.5, "21°"], ["cloudy", 13, "16°"], ["rain", 15, "12°"], ["storm", 21, "14°"], ["snow", 18.4, "-3°"], ["fog", 7.4, "6°"]];
const SHORE = 0.7;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** What each kind of weather brings: cloud, rain, snow, fog. */
const BRINGS: Record<Sky, number[]> = { clear: [0.12, 0, 0, 0], cloudy: [0.72, 0, 0, 0], rain: [0.92, 0.8, 0, 0.12], storm: [1, 1, 0, 0.1], snow: [0.8, 0, 1, 0.15], fog: [0.5, 0, 0, 1] };

/** On a light page: the same picture in its real colours, with ink wherever it isn't white. */
function onPaper(c: FieldContext) {
  c.trueColour = true;
  const { lum, r, g, b } = c;
  for (let i = 0; i < lum.length; i++) { const l = Math.min(1, lum[i]), k = 0.4 + 0.6 * Math.min(1, l * 1.7), low = Math.min(r[i], g[i], b[i]) / 255; lum[i] = 1 - l * low * 0.95; r[i] *= k; g[i] *= k; b[i] *= k; }
}

function createField() {
  const w = [0, 0, 0, 0]; let flashy = 0, white = 0, hour = -1, told = -1, first = true;
  return (c: FieldContext, o: Live, tell: (q: number) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, alpha, layer, depth } = c, soft = (x: number, y: number) => 0.5 + 0.5 * c.noise2(x, y), z0 = Math.min(1, Math.max(0.5, (aspect * (cols / rows)) / 1.15)), wide = (aspect * (cols / rows)) / z0;
    let now: Sky;
    if (o.condition === "demo") {
      const k = (t % 24) / 4, q = Math.floor(k), f = c.smoothstep(0, 0.28, k - q), P = DEMO[(q + 5) % 6], N = DEMO[q]; now = N[0];
      for (let n = 0; n < 4; n++) w[n] = c.mix(BRINGS[P[0]][n], BRINGS[N[0]][n], f);
      const gap = ((N[1] - P[1] + 36) % 24) - 12; hour = P[1] + gap * f; flashy = c.mix(P[0] === "storm" ? 1 : 0, N[0] === "storm" ? 1 : 0, f); white = c.mix(P[0] === "snow" ? 1 : 0, N[0] === "snow" ? 1 : 0, f);
      if (told !== q) { told = q; tell(q); }
    } else {
      now = o.condition; const e = first || !c.dt ? 1 : 1 - Math.exp(-c.dt * 1.6); for (let n = 0; n < 4; n++) w[n] += (BRINGS[now][n] - w[n]) * e;
      const gap = ((o.hour - hour + 36) % 24) - 12; hour = first ? o.hour : hour + gap * e; flashy += ((now === "storm" ? 1 : 0) - flashy) * e; white += ((now === "snow" ? 1 : 0) - white) * e;
    }
    first = false;
    const [cloud, rain, snow, fog] = w, H = ((hour % 24) + 24) % 24, day = c.smoothstep(5.2, 7.6, H) * c.smoothstep(20.6, 18.2, H), low = day * (1 - c.smoothstep(0, 3.2, Math.min(Math.abs(H - 6.4), Math.abs(H - 19.2)))) , gray = c.clamp(cloud * 0.9);
    const arc = (H - 6) / 14, sx = (arc - 0.5) * Math.min(wide * 0.9, 1.5), sy = SHORE - 0.06 - Math.sin(Math.PI * c.clamp(arc)) * 0.52, ma = (((H + 5) % 24) / 11), mx = (ma - 0.5) * Math.min(wide * 0.8, 1.4), my = SHORE - 0.06 - Math.sin(Math.PI * c.clamp(ma)) * 0.5;
    const up = [c.mix(c.mix(30, 60, day), 92, gray * day), c.mix(c.mix(42, 128, day), 108, gray * day), c.mix(c.mix(104, 216, day), 130, gray * day)], dn = [c.mix(c.mix(30, 160, day), 255, low * (1 - gray)), c.mix(c.mix(42, 204, day), 158, low * (1 - gray)), c.mix(c.mix(82, 240, day), 104, low * (1 - gray))];
    // Lightning: two quick blinks, at times that follow from the clock.
    const beat = Math.floor(t / 1.7), since = t - beat * 1.7 - 0.5 * c.hash(beat, 3), flash = flashy * (since > 0 ? Math.max(Math.exp(-since * 14), since > 0.14 ? 0.8 * Math.exp(-(since - 0.14) * 11) : 0) : 0), boltX = (c.hash(beat, 5) - 0.5) * wide * 0.7;
    const roof = rgb(o.roof), gale = o.wind * (1 + 0.6 * flashy), lit = 1 - c.smoothstep(0.35, 0.8, day * (1 - 0.45 * Math.max(rain, fog))), land = (0.34 + 0.44 * day) * (1 - 0.4 * cloud * day) + 0.5 * flash, hx = Math.min(0.42, wide * 0.24), treeX = hx - 0.3;
    /** The sky and everything standing on the shore at (u, v): writes into out. The lake asks for it upside down. */
    const out = [0, 0, 0, 0, 0], set = (l: number, R: number, G: number, B: number, z: number) => { out[0] = l; out[1] = R; out[2] = G; out[3] = B; out[4] = z; };
    const scene = (u: number, v: number, x: number, y: number) => {
      const h = c.clamp(v / SHORE), sun = Math.hypot(u - sx, v - sy), moon = Math.hypot(u - mx, v - my), show = 1 - 0.92 * gray, halo = Math.exp(-sun * 5) * day * show;
      let l = 0.11 + 0.05 * h + day * (0.22 + 0.06 * h) + 0.3 * halo + 0.45 * flash * (1 - h * 0.5), R = c.mix(up[0], dn[0], h * h), G = c.mix(up[1], dn[1], h * h), B = c.mix(up[2], dn[2], h * h), z = 0.95;
      R = c.mix(R, 255, c.clamp(halo + flash * 0.6)); G = c.mix(G, 214, c.clamp(halo + flash * 0.6)); B = c.mix(B, c.mix(140, 255, flash), c.clamp(halo + flash * 0.6));
      if (day < 0.5 && c.hash(x, y, 9) > 0.993) l += (1 - day * 2) * show * (0.3 + 0.5 * Math.sin(t * (1 + c.hash(x, y)) + x) ** 2);
      if (sun < 0.078 && day > 0.02) { l = c.mix(l, 1, show * day); G = c.mix(G, c.mix(226, 170, low), show); R = c.mix(R, 255, show); B = c.mix(B, c.mix(120, 84, low), show); }
      if (day < 0.6 && moon < 0.055 && Math.hypot(u - mx - 0.026, v - my + 0.014) > 0.05) { const m = show * (1 - day); l = c.mix(l, 0.95, m); R = c.mix(R, 244, m); G = c.mix(G, 240, m); B = c.mix(B, 214, m); }
      if (cloud > 0.02 && v < 0.6) { // two decks of cloud, lit from the top
        for (let d = 0; d < 2; d++) {
          const f = 1.5 + d * 0.9, X = u * f - t * (0.03 + 0.07 * gale) * (1 + d * 0.5) + d * 13, Y = v * (4.2 + d), cut = c.mix(0.8, 0.27, cloud) + (v > 0.34 ? (v - 0.34) * 1.7 : 0), big = 0.6 * soft(X, Y); if (big + 0.4 < cut) continue; // no cloud here, whatever the detail
          const n = big + 0.28 * soft(X * 2.3, Y * 2.3) + 0.12 * soft(X * 5, Y * 5), a = c.smoothstep(cut, cut + 0.1, n);
          if (a > 0.01) { const edge = c.clamp(1 - (n - cut) * 3.4), L = (0.24 + day * (0.55 - 0.33 * cloud)) * (0.45 + 0.55 * edge) + 0.7 * flash * edge; l = c.mix(l, L, a); const warm = low * (1 - gray) * edge; R = c.mix(R, c.mix(c.mix(88, 238, day), 255, warm), a); G = c.mix(G, c.mix(c.mix(98, 243, day), 190, warm), a); B = c.mix(B, c.mix(c.mix(130, 252, day), 150, warm), a); }
        }
      }
      if (flash > 0.03 && v > 0.16 && v < SHORE) { const bx = boltX + 0.05 * Math.sin(v * 31 + beat) + 0.03 * Math.sin(v * 77 + beat * 3), d = Math.abs(u - bx); if (d < Math.max(0.006, 0.7 / rows)) { l = c.mix(l, 1, c.clamp(flash * 2.5)); R = 236; G = 238; B = 255; } }
      // Far hills, then the near shore with the house and the tree.
      const hill = v < SHORE - 0.21 ? 9 : SHORE - 0.05 - 0.13 * soft(u * 1.3 + 4, 2) - 0.02 * soft(u * 9, 6);
      if (v > hill) { const top = c.clamp(1 - (v - hill) * 12), s = c.smoothstep(0.1, 0.9, white) * (0.5 + 0.5 * top); l = land * (0.4 + 0.1 * top) + 0.3 * s * land; R = c.mix(c.mix(60, 92, day), 228, s); G = c.mix(c.mix(80, 132, day), 236, s); B = c.mix(c.mix(110, 128, day), 255, s); z = 0.8; }
      const bank = SHORE - 0.045 - 0.05 * Math.exp(-(((u - hx) / 0.36) ** 2)) + 0.004 * Math.sin(u * 40), shoreOn = c.smoothstep(hx - 0.75, hx - 0.45, u);
      if (v > bank + (1 - shoreOn) * 0.07) { const s = white; l = land * (0.52 + 0.16 * c.hash(x, y, 2)) + 0.3 * s * land; R = c.mix(86, 236, s); G = c.mix(150, 242, s); B = c.mix(82, 255, s); z = 0.5; }
      const X = u - hx, foot = SHORE - 0.09, Y = v - foot;
      const trunkBend = gale * 0.03 * (1 + 0.6 * Math.sin(t * (1.2 + 2 * gale))), ty = foot + 0.01 - v, bend = trunkBend * c.clamp(ty / 0.3) ** 2 * 1.5, TX = u - treeX + bend;
      if (ty > 0 && ty < 0.2 && Math.abs(TX) < 0.011 - ty * 0.02) { l = land * 0.62; R = 150; G = 104; B = 74; z = 0.4; }
      const crown = Math.abs(TX) > 0.13 || ty < 0.1 || ty > 0.36 ? 9 : Math.min(Math.hypot(TX / 0.088, (ty - 0.2) / 0.075), Math.hypot((TX - 0.03) / 0.066, (ty - 0.275) / 0.062), Math.hypot((TX + 0.032) / 0.06, (ty - 0.262) / 0.054)); if (crown < 0.86 + 0.22 * soft(TX * 34, ty * 34)) { const s = c.clamp(0.5 + (ty - 0.22) * 4 - TX * 3), k = white * c.smoothstep(0.3, 0.75, s + 0.5 * (soft(TX * 45, ty * 45) - 0.5)); l = land * (0.42 + 0.5 * s) + 0.25 * k * land; R = c.mix(74 + 60 * s, 240, k); G = c.mix(140 + 40 * s, 245, k); B = c.mix(76, 255, k); z = 0.38; }
      const rise = -Y; if (rise > -0.012 && rise < 0.115 && Math.abs(X) < 0.115) { // the house: boards, a door, two windows
        l = land * (1.1 - 0.16 * (Math.sin(rise * 330) > 0.6 ? 1 : 0)) + 0.06; R = 240; G = 228; B = 208; z = 0.35;
        const win = Math.abs(Math.abs(X) - 0.062) < 0.025 && Math.abs(rise - 0.062) < 0.026, bar = win && (Math.abs(Math.abs(X) - 0.062) < 0.0035 || Math.abs(rise - 0.062) < 0.0035);
        if (Math.abs(X) < 0.021 && rise < 0.078) { l = land * 0.7 + 0.08; [R, G, B] = roof; } else if (win && !bar) { l = c.mix(land * 0.5, 1, lit); R = c.mix(130, 255, lit); G = c.mix(176, 206, lit); B = c.mix(206, 110, lit); }
      }
      const rr = rise - 0.1; if (rr > 0 && rr < 0.095 && Math.abs(X) < 0.145 - rr * 1.3) { const s = white * (rr > 0.012 ? 1 : 0); l = land * (0.62 + 0.24 * (Math.sin(rr * 260) > 0 ? 1 : 0)) + 0.08 + 0.3 * s * land; R = c.mix(roof[0], 244, s); G = c.mix(roof[1], 248, s); B = c.mix(roof[2], 255, s); z = 0.33; }
      if (Math.abs(X - 0.07) < 0.014 && rise > 0.13 && rise < 0.215) { l = land * 0.6 + 0.05; R = 168; G = 108; B = 88; z = 0.34; }
      const sm = rise - 0.215; if (sm > 0 && sm < 0.3) { const px = X - 0.07 - sm * (0.25 + 1.1 * gale) - 0.012 * Math.sin(sm * 26 - t * 2.4), wd = 0.011 + sm * 0.12, a = Math.exp(-((px / wd) ** 2)) * (1 - sm / 0.3) * (0.35 + 0.5 * soft(sm * 16 - t * 1.4, X * 9)); if (a > 0.05) { l = c.mix(l, 0.3 + 0.4 * day, a); R = c.mix(R, 226, a); G = c.mix(G, 230, a); B = c.mix(B, 238, a); z = Math.min(z, 0.7); } }
      set(l, R, G, B, z);
    };

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide, v = ((y + 0.5) / rows - SHORE) / z0 + SHORE, wet = v > SHORE;
      if (!wet) scene(u, v, x, y);
      else { // the lake: the scene upside down, broken by ripples
        const d = v - SHORE, ripple = Math.sin(v * 190 / (1 + d * 5) + t * 2 + 2 * Math.sin(u * 5 + t * 0.4)), wob = ripple * (0.004 + d * 0.035) * (1 + gale + rain); scene(u + wob, Math.max(0, SHORE - d * 1.55), x, y);
        out[0] = out[0] * (0.62 + 0.13 * ripple) + 0.02; out[1] = c.mix(out[1], 70, 0.3); out[2] = c.mix(out[2], 120, 0.3); out[3] = c.mix(out[3], 170, 0.3); out[4] = 0.6;
        if (rain > 0.1 && c.hash(x >> 1, y, Math.floor(t * 9)) < rain * 0.02) out[0] += 0.35;
      }
      let [l, R, G, B] = out; const z = out[4];
      if (fog > 0.02) { const a = c.clamp(fog * (0.25 + 0.75 * c.clamp(z * 1.05)) * (0.55 + 0.7 * soft(u * 1.6 - t * 0.09, v * 5 + t * 0.03)) * c.smoothstep(-0.1, 0.45, v)), F = 0.18 + 0.36 * day; l = c.mix(l, F, a); R = c.mix(R, 196, a); G = c.mix(G, 208, a); B = c.mix(B, 220, a); }
      lum[i] = c.clamp(l); r[i] = R; g[i] = G; b[i] = B; layer[i] = 0; depth[i] = z;
    }
    const mark = (u: number, v: number, l: number, C: readonly number[]) => { const x = Math.floor((u / wide + 0.5) * cols), y = Math.floor(((v - SHORE) * z0 + SHORE) * rows); if (x < 0 || y < 0 || x >= cols || y >= rows) return; const i = y * cols + x; if (l < lum[i]) l = Math.min(1, lum[i] + 0.15); lum[i] = l; r[i] = C[0]; g[i] = C[1]; b[i] = C[2]; layer[i] = 1; depth[i] = 0.1; }, one = 1 / (rows * z0), span = wide + 0.8;
    if (rain > 0.02) for (let q = 0, n = Math.round(rain * 170 * wide); q < n; q++) { const near = c.hash(q, 1), v = ((t * (1.5 + near) + c.hash(q, 2)) % 1.15) - 0.1, turn = Math.floor((t * (1.5 + near) + c.hash(q, 2)) / 1.15), u = (c.hash(q, 3, turn) - 0.5) * span - v * gale * 0.5, len = 0.03 + 0.045 * near; for (let e = 0; e < len; e += one) mark(u + e * gale * 0.5, v - e, 0.28 + 0.4 * near * (0.5 + 0.5 * Math.max(day, flash)), [168, 196, 232]); }
    if (snow > 0.02) for (let q = 0, n = Math.round(snow * 150 * wide); q < n; q++) { const near = c.hash(q, 1), pace = 0.09 + 0.12 * near, k = t * pace + c.hash(q, 2) * 1.1, v = (k % 1.1) - 0.05, u = (c.hash(q, 3, Math.floor(k / 1.1)) - 0.5) * span - v * gale * 0.6 + 0.02 * Math.sin(t * 1.3 + q); mark(u, v, 0.6 + 0.4 * near, [240, 246, 255]); if (near > 0.7) { mark(u + (wide / cols), v, 0.8, [240, 246, 255]); mark(u, v + one, 0.8, [240, 246, 255]); mark(u + (wide / cols), v + one, 0.7, [220, 232, 255]); } }
    if (c.paper) onPaper(c);
    if (o.temperature || o.place) for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) { const q = Math.hypot(x / cols / 0.3, y / rows / 0.44); if (q < 1) { const k = c.smoothstep(0.62, 1, q); alpha[i] = c.paper ? 0.12 + 0.88 * k : 0.5 + 0.5 * k; } } // room for the words
  };
}

export default function WeatherScene(props: WeatherSceneProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), [step, setStep] = useState(0);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, setStep);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), demo = p.condition === "demo", sky = demo ? DEMO[step][0] : KINDS.includes(p.condition as Sky) ? (p.condition as Sky) : "clear", words = (!demo && p.summary) || WORDS[sky], degrees = p.temperature && demo ? DEMO[step][2] : p.temperature;
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      {/* Real text. Without a background it takes the page's colour. */}
      <div style={{ position: "absolute", left: "clamp(12px, 3.6cqw, 44px)", top: "clamp(10px, 3cqw, 36px)", pointerEvents: "none", lineHeight: 1.1, fontFamily: "ui-sans-serif, system-ui, sans-serif", color: p.transparent ? "currentColor" : "#FFFFFF", textShadow: p.transparent ? undefined : "0 0 10px rgb(0 0 0 / .8), 0 0 3px rgb(0 0 0 / .9)" }}>
        {p.place && <p style={{ margin: 0, fontSize: "clamp(12px, 1.9cqw, 20px)", fontWeight: 600 }}>{p.place}</p>}
        {degrees && <p style={{ margin: "0.06em 0", fontSize: "clamp(30px, 7.4cqw, 84px)", fontWeight: 600, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums" }}>{degrees}</p>}
        <p style={{ margin: 0, fontSize: "clamp(12px, 1.9cqw, 20px)", fontWeight: 500 }}>{words}</p>
      </div>
    </div>
  );
}
