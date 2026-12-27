"use client";
// AsciiUI · Moon tonight · https://asciiui.site/animations/moon-tonight
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "moon-tonight",
  name: "Moon tonight",
  job: "Brand and content",
  use: "The real moon for any night, over a dark treeline",
  description: "The moon as it is tonight, with its seas and craters where they belong and the shadow falling where it should, worked out from the date with no data to fetch. It says the phase, how much is lit and when the next full moon is, and a slider runs through the nights on either side. For astronomy and weather pages, gardening, fishing, sleep and wellness apps, night markets, and anything that happens after dark.",
  tags: ["moon", "phase", "lunar", "night", "astronomy", "full moon", "calendar", "sky", "sleep", "date"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 11,
  loopSeconds: null,
  fps: 60,
  layers: ["Sky and trees", "Moon"],
} as const;

export type MoonTonightProps = PieceProps & {
  /** "tonight" for the real thing, "month" to run through a whole month, or a date such as "2027-01-22". */
  date?: string;
  /** Seen from south of the equator, where the moon hangs the other way up. */
  southern?: boolean;
  /** The slider that runs through the nights either side. */
  slider?: boolean;
  /** Show the words. */
  words?: boolean;
  light?: string;
  sky?: string;
  ariaLabel?: string;
};

export const defaults = { date: "tonight", southern: false, slider: true, words: true, light: "#FFF1CF", sky: "#24407E" };

type Live = MoonTonightProps & typeof defaults;

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const TAU = Math.PI * 2;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
const RAD = Math.PI / 180, DAY = 86400000, NEW = Date.UTC(2027, 0, 7, 20);
/** The seas (dark) and bright craters, as longitude, latitude, half width, half height in degrees, and strength. */
const SEAS = [[-17, 34, 19, 17, 1], [18, 27, 11, 10, 1], [31, 8, 15, 11, 1], [59, 17, 8, 7, 1.1], [51, -7, 11, 13, 0.9], [35, -15, 6, 6, 0.9], [-55, 20, 17, 27, 0.9], [-42, 4, 16, 14, 0.75], [-16, -20, 13, 11, 0.8], [-38, -24, 8, 7, 0.95], [-23, -9, 8, 6, 0.8], [-4, 57, 34, 4.5, 0.65], [4, 13, 6, 6, 0.7], [-9, 51, 2.6, 1.8, 0.8], [-68, -5, 3.4, 5, 0.9]];
const RAYS = [[-11, -43, 2.8, 1, 58], [-20, 10, 3, 0.75, 21], [-38, 8, 1.7, 0.65, 15], [-47, 24, 1.8, 0.9, 9], [47, 16, 1.4, 0.5, 11], [61, -9, 2, 0.45, 14]];

/** The angle from new moon round to new again, 0 to 360, at a moment (Meeus' short formula, good to about half a degree). */
function phaseAt(ms: number) {
  const d = ms / DAY - 10957.5, D = (297.8502 + 12.19074912 * d) * RAD, m = (357.5291 + 0.98560028 * d) * RAD, q = (134.9634 + 13.06499295 * d) * RAD;
  const i = 180 - D / RAD - 6.289 * Math.sin(q) + 2.1 * Math.sin(m) - 1.274 * Math.sin(2 * D - q) - 0.658 * Math.sin(2 * D) - 0.214 * Math.sin(2 * q) - 0.11 * Math.sin(D);
  return (((180 - i) % 360) + 360) % 360;
}
const nameOf = (a: number) => a < 6 || a > 354 ? "New moon" : a < 84 ? "Waxing crescent" : a < 96 ? "First quarter" : a < 173 ? "Waxing gibbous" : a < 187 ? "Full moon" : a < 264 ? "Waning gibbous" : a < 276 ? "Last quarter" : "Waning crescent";
/** The next time the moon is full after a moment. */
function nextFull(ms: number) { let at = ms; for (let q = 0; q < 6; q++) { const left = q ? ((180 - phaseAt(at) + 540) % 360) - 180 : (180 - phaseAt(at) + 360) % 360; at += (left / 12.19) * DAY; } return at; }
/** The night to draw. A still picture always gets the same one. */
const nightOf = (o: Live, t: number) => { const w = o.date.trim(), set = Date.parse(w.length === 10 ? `${w}T21:00` : w); if (w === "month" || (o.paused && o.seek !== undefined && !Number.isFinite(set))) return NEW + (t / 28) * 29.53 * DAY; return Number.isFinite(set) ? set : Date.now(); };
const dayOf = (ms: number) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" }).format(ms);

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
  let size = "", face = new Float32Array(0), nx = new Float32Array(0), ny = new Float32Array(0), nz = new Float32Array(0), shown = -1, said = 0;
  return (c: FieldContext, o: Live, shift: number, tell: (ms: number) => void) => {
    const night = nightOf(o, c.t), ms = night + shift * DAY, part = Math.floor(night / (DAY / 4)); if (part !== said) { said = part; tell(night); }
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c, dt = Math.min(0.05, c.dt || 0), wide = aspect * (cols / rows), tall = wide < 1.25, R = tall ? Math.min(0.25, wide * 0.38) : 0.375, mx = tall ? 0 : Math.min(0.36, wide / 2 - R - 0.05), my = tall ? 0.6 : 0.455, key = `${cols}/${rows}/${o.southern}`;
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    if (size !== key) { // the near side, once for this size: how bright each spot is, and which way it faces, craters and all
      size = key; const n = cols * rows; face = new Float32Array(n); nx = new Float32Array(n); ny = new Float32Array(n); nz = new Float32Array(n);
      const pits = Array.from({ length: 150 }, (_, q) => { const a = c.hash(q, 1) * TAU, d = Math.sqrt(c.hash(q, 2)) * 0.97; return [Math.cos(a) * d, Math.sin(a) * d * (q < 90 ? 1 : 0.6) + (q < 90 ? 0.18 * (1 - d) : 0), 0.016 + 0.05 * c.hash(q, 3) ** 3]; });
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
        const s = o.southern ? -1 : 1, X = ((((x + 0.5) / cols - 0.5) * wide - mx) / R) * s, Y = (((y + 0.5) / rows - my) / R) * s, d2 = X * X + Y * Y; if (d2 > 1.03) { face[i] = -1; continue; }
        const Z = Math.sqrt(Math.max(0.0001, 1 - d2)), lat = Math.asin(c.clamp(-Y, -1, 1)) / RAD, lon = Math.atan2(X, Z) / RAD, wob = 5 * c.noise2(lon * 0.09 + 5, lat * 0.09) + 2 * c.noise2(lon * 0.24, lat * 0.24 + 7); let al = 0.86 + 0.09 * c.noise2(X * 7, Y * 7) + 0.07 * c.noise2(X * 19, Y * 19), sea = 0;
        for (const [a, e, w, h, k] of SEAS) { const q = Math.hypot((lon + wob - a) / w, (lat + wob * 0.6 - e) / h); sea = Math.max(sea, k * c.smoothstep(1.16, 0.74, q)); } al -= sea * (0.42 + 0.05 * c.noise2(X * 11, Y * 11 + 4));
        for (const [a, e, w, k, far] of RAYS) { const dx = (lon - a) * Math.cos(lat * RAD), dy = lat - e, q = Math.hypot(dx, dy), ray = Math.max(0, Math.cos(Math.atan2(dy, dx) * 5.5 + 1.3 * Math.sin(Math.atan2(dy, dx) * 3 + a))) ** 5; al += k * (q < w ? 0.3 : 0.24 * Math.exp(-(q - w) / (w * 1.5)) + 0.2 * ray * Math.max(0, 1 - q / far)); }
        let gx = 0.05 * c.noise2(X * 15, Y * 15) * (1 - sea), gy = 0.05 * c.noise2(X * 15 + 40, Y * 15) * (1 - sea); for (const [px, py, pr] of pits) { const ax = X - px, ay = Y - py, q = Math.hypot(ax, ay) / pr; if (q < 1.5) { const bowl = q < 1 ? -0.55 * q : 0.7 * (1.5 - q); gx += (bowl * ax) / (pr * Math.max(0.2, q)); gy += (bowl * ay) / (pr * Math.max(0.2, q)); al += q > 0.85 && q < 1.15 ? 0.05 : 0; } }
        const L = Math.hypot(X + gx, Y + gy, Z); face[i] = c.clamp(al, 0.2, 1.15); nx[i] = ((X + gx) / L) * s; ny[i] = ((Y + gy) / L) * s; nz[i] = Z / L;
      }
    }
    // The slider is followed smoothly, the short way round.
    const want = phaseAt(ms); if (shown < 0 || !dt || o.date.trim() === "month") shown = want; else shown = (shown + ((((want - shown) % 360) + 540) % 360 - 180) * (1 - Math.exp(-dt * 9)) + 360) % 360;
    const a = shown * RAD, sx = Math.sin(a) * (o.southern ? -1 : 1), sz = -Math.cos(a), full = (1 - Math.cos(a)) / 2, M = rgb(o.light), S = rgb(o.sky), bright = 0.25 + 0.75 * full;

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows, dx = u - mx, dy = v - my, d = Math.hypot(dx, dy), halo = Math.exp(-Math.max(0, d - R) * 5.2) * bright, wide2 = Math.exp(-Math.max(0, d - R) * 1.7) * bright;
      const star = c.hash(x, y, 9), tw = star > 0.9935 ? (0.35 + 0.65 * c.hash(x, y, 10)) * (0.72 + 0.28 * Math.sin(t * (1 + 2 * c.hash(x, y, 11)) + x)) * (1 - 0.8 * wide2) * (o.words ? 1 - c.smoothstep(0.5, 0.4, v) * c.smoothstep(0.02, -0.12, u) : 1) : 0;
      let l = 0.1 + 0.13 * v + 0.3 * halo + 0.16 * wide2; const w = c.clamp(0.75 * halo + 0.3 * wide2); put(i, Math.max(l, tw), tw > l ? [236, 240, 255] : [c.mix(S[0], M[0], w), c.mix(S[1], M[1], w), c.mix(S[2], M[2], w * 0.8)], 1, 1, tw > l ? 1 : 0);
      if (face[i] >= 0 && d < R) { // sunlight on dust: flat across a full moon, long shadows by the line; earthlight on the rest
        const sun = nx[i] * sx + nz[i] * sz, lit = sun > 0 ? c.clamp((sun / (sun + Math.max(0.12, nz[i]))) * 1.75) ** 0.8 : 0, earth = 0.1 + 0.1 * (1 - full); l = face[i] * lit + earth * face[i] * (1 - lit); const k = c.clamp(lit * 1.3), al = face[i]; put(i, l, [c.mix(120, M[0], k), c.mix(142, c.mix(M[1] * 0.93, M[1], al), k), c.mix(196, c.mix(M[2] * 0.96, M[2], al), k)], 1, 0.6, 1);
      }
      // Thin cloud crossing in front, lit from behind.
      const cl = c.noise2(u * 1.7 - t * 0.045, v * 7.5) + 0.5 * c.noise2(u * 4.4 - t * 0.075, v * 17 + 3), band = Math.exp(-(((v - my - R * 0.52) / 0.1) ** 2)) + 0.7 * Math.exp(-(((v - my + R * 0.78) / 0.05) ** 2)), q = c.smoothstep(0.12, 0.75, cl) * band * 0.72; if (q > 0.02) { const back = 0.16 + 0.62 * Math.max(halo, d < R ? bright : 0) * (0.75 + 0.25 * cl); lum[i] = c.mix(lum[i], back, q); r[i] = c.mix(r[i], c.mix(S[0] + 50, M[0], 0.45), q); g[i] = c.mix(g[i], c.mix(S[1] + 50, M[1], 0.45), q); b[i] = c.mix(b[i], c.mix(S[2] + 40, M[2], 0.4), q); }
      // Two ridges of pines, the near one black.
      for (const [base, gap, high, n] of [[0.9, 0.046, 0.13, 1], [0.985, 0.1, 0.27, 2]]) {
        const at = Math.floor(u / gap); let tree = v > base + 0.012 * Math.sin(u * 5 + n * 2); for (let e = -1; e <= 1 && !tree; e++) { const id = at + e, cx = (id + 0.5 + 0.5 * (c.hash(id + 90, n) - 0.5)) * gap + 0.002 * Math.sin(t * 0.8 + id), h = high * (0.4 + 0.6 * c.hash(id + 90, n, 2)), k = (v - (base - h)) / h, tier = (k * (n === 2 ? 7 : 5)) % 1; tree = k > 0 && k < 1.2 && Math.abs(u - cx) < h * 0.3 * (0.12 + 0.88 * k) * (0.42 + 0.58 * tier) + 0.0015; }
        if (tree) put(i, n === 1 ? 0.2 + 0.12 * wide2 : 0.03, n === 1 ? [66, 104, 146] : [40, 60, 90], 1, n === 1 ? 0.4 : 0.2);
      }
    }
    if (c.paper) { onPaper(c); for (let i = 0; i < lum.length; i++) if (depth[i] < 0.5) { lum[i] = depth[i] < 0.3 ? 0.95 : 0.6; c.alpha[i] = 1; r[i] = 34; g[i] = 52; b[i] = 72; } } else trim(c);
  };
}

export default function MoonTonight(props: MoonTonightProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), shift = useRef(0), [ms, setMs] = useState<number | null>(null), [nights, setNights] = useState(0);
  useEffect(() => { latest.current = p; shift.current = nights; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, shift.current, setMs);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const at = ms === null ? null : ms + nights * DAY, a = at === null ? 0 : phaseAt(at), lit = Math.round(((1 - Math.cos(a * RAD)) / 2) * 100), when = nights === 0 ? "Tonight" : nights === 1 ? "Tomorrow night" : nights === -1 ? "Last night" : `${Math.abs(nights)} nights ${nights > 0 ? "from now" : "ago"}`, real = p.date.trim() === "tonight";
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      {p.words && <div style={{ position: "absolute", left: "5%", top: "8%", maxWidth: "44%", fontFamily: "ui-sans-serif, system-ui, sans-serif", lineHeight: 1.25, pointerEvents: "none", color: p.transparent ? "currentColor" : "#F6F1E4", textShadow: p.transparent ? undefined : "0 0 8px rgb(8 12 30 / .9), 0 0 3px rgb(8 12 30 / .9)", minHeight: "1em" }}>
        {at !== null && <>
          <p style={{ margin: 0, fontSize: "clamp(11px, 1.5cqw, 16px)", opacity: 0.86 }}>{real ? `${when}, ${dayOf(at)}` : dayOf(at)}</p>
          <p style={{ margin: "0.1em 0 0.25em", fontSize: "clamp(17px, 4cqw, 46px)", fontWeight: 600, letterSpacing: "-0.025em", lineHeight: 1.05 }}>{nameOf(a)}</p>
          <p style={{ margin: 0, fontSize: "clamp(11px, 1.5cqw, 16px)", opacity: 0.86 }}>{lit}% lit{nameOf(a) === "Full moon" ? "" : `, full on ${dayOf(nextFull(at))}`}</p>
          {p.slider && <input type="range" min={-15} max={15} step={1} value={nights} onChange={(e) => setNights(Number(e.target.value))} aria-label="Nights from now" aria-valuetext={`${when}: ${nameOf(a)}, ${lit}% lit`} style={{ pointerEvents: "auto", display: "block", width: "min(100%, 30cqw)", minWidth: 110, height: 24, margin: "0.5em 0 0", accentColor: p.transparent ? "#6B5F3C" : p.light, cursor: "pointer" }} />}
        </>}
      </div>}
    </div>
  );
}
