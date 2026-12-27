"use client";
// AsciiUI · Daylight map · https://asciiui.site/animations/daylight-map
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "daylight-map",
  name: "Daylight map",
  job: "Brand and content",
  use: "The world right now, with the time where your people are",
  description: "A map of the world with the real line between day and night crossing it, worked out from the date and the hour. Cities light up as the dark reaches them, the sun stands over the place where it is noon, and each of your places shows its own local time. For remote teams, support hours, offices, travel, shipping, and anyone who has ever asked if it's too late to call.",
  tags: ["map", "world", "time zones", "day", "night", "offices", "team", "support", "sun", "global"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 13.4,
  loopSeconds: null,
  fps: 60,
  layers: ["Land and sea", "City lights"],
} as const;

export type DaylightMapProps = PieceProps & {
  /** Your places, divided by "|": name, latitude, longitude, time zone. "Lisbon, 38.7, -9.1, Europe/Lisbon". */
  places?: string;
  /** "now" for the real thing, "day" to run a whole day in half a minute, or a moment such as "2027-06-21T12:00Z". */
  time?: string;
  /** 24-hour times; off for am and pm. */
  hours24?: boolean;
  land?: string;
  sea?: string;
  lights?: string;
  ariaLabel?: string;
};

export const defaults = { places: "San Francisco, 37.8, -122.4, America/Los_Angeles | New York, 40.7, -74, America/New_York | Lisbon, 38.7, -9.1, Europe/Lisbon | Nairobi, -1.3, 36.8, Africa/Nairobi | Singapore, 1.35, 103.8, Asia/Singapore | Sydney, -33.9, 151.2, Australia/Sydney", time: "now", hours24: true, land: "#7FB46A", sea: "#2E7FA8", lights: "#FFC868" };

type Live = DaylightMapProps & typeof defaults;
type Place = { name: string; lat: number; lon: number; zone: string };

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const TAU = Math.PI * 2;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
const RAD = Math.PI / 180, DAY = 86400000, START = Date.UTC(2027, 5, 14, 2);
/** Mercator, with the far south left off. Heights are in map widths, from the top edge. */
const NORTH = 75, SOUTH = -58, up = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / TAU, HIGH = up(NORTH), SPAN = HIGH - up(SOUTH);
/** Natural Earth's land (public domain) as 120 by 50 cells, 75° north to 58° south. */
const MW = 120, MH = 50;
const LAND =
  "00003e3bc07ff800000311fffe000003e03febf87ff8001c063fffffff8087ffffffbc3fe0007f8fffffffffffefffffff3e3f0e00ffffffffffffff07fffffdbc1c0403dfffffffffffff" +
  "07fffff8380c0007dfffffffffff780183fffc3f000022dfffffffffe0c00000ffffbf8000717fffffffffc0c000007fffffc0007ffffffffffff08000003fffffc0003ffffffffffff000" +
  "00003ffffe40001ffffffffffff00000003ffffe00001ffdf7ffffffd00000003ffff8000078fff3ffffff300000001fffe000007057fbfffff6200000001fffe000007f17fffffffa6000" +
  "00000fffc000007f00fffffff1c000000007ff8000007ffffffffff80000000003f0800000fffff7fffff80000000003f0400001fffff9fffff00000000000f0400003ffff7f1fffe80000" +
  "00000072200003ffffff0f9f8000000000003e080003ffffbe0f1f08000000000007000003fffff8060f08000000000001000003ffffe0060784000000000001ff0001fffff80601000000" +
  "000000003f8000fffff80204040000000000003fe00073fff0000e300000000000007fe00001ffe00006700000000000007ff80001ffc00006e88000000000007ffe0001ffc0000368f000" +
  "000000007fff8000ff800001803800000000003fff0000ff800000503400000000003fff0000ffc00000008000000000003ffe0000ffc80000039000000000001ffe0000ff98000007f800" +
  "000000000ffe0000ff3800000ff800000000000ffc0000ff3000003ffc00000000000ff800007f1000003ffe00000000000ff000007e0000003ffe00000000000fe000003e0000003ffe00" +
  "000000000fe000003c0000003efe00000000000fc0000000000000003c00000000001f80000000000000001c02000000001e00000000000000000006000000001e0000000000000000080c" +
  "000000001c00000000000000000008000000001c00000000000000000000000000001800000000000000000000000000000c00000000000000000000000000000000000000000000000000";
const mask = (x: number, y: number) => (y < 0 || y >= MH ? 0 : (parseInt(LAND[y * (MW / 4) + ((((x % MW) + MW) % MW) >> 2)], 16) >> (3 - (((x % MW) + MW) % 4))) & 1);
/** Big cities, latitude and longitude: the lights you would see. */
const CITIES = [41, -87, 34, -118, 19, -99, 40, -74, 26, -80, 45, -74, 30, -95, 5, -74, -12, -77, -33, -71, -35, -58, -23, -46, -23, -43, -8, -35, 51, 0, 49, 2, 40, -4, 52, 13, 41, 12, 55, 37, 60, 30, 41, 29, 30, 31, 6, 3, -26, 28, -1, 37, 33, 44, 25, 55, 36, 51, 25, 67, 19, 73, 28, 77, 13, 80, 24, 90, 14, 100, 1, 104, -6, 107, 14, 121, 22, 114, 31, 121, 40, 116, 37, 127, 35, 139, 34, 135, 30, 104, 10, 106, -34, 151, -38, 145, -32, 116, -37, 175, 47, -122, 33, -84, 60, 18, 50, 30, 5, -4, 15, 32, 9, 39, 43, 77, 55, 83];

/** Dry country and deep forest: latitude, longitude, half height, half width in degrees. */
const DRY = [23, 8, 10, 27, 24, 46, 9, 11, 41, 88, 6, 22, 42, 62, 6, 11, 30, 61, 5, 10, -25, 131, 8, 14, 31, -109, 7, 8, -24, 20, 7, 6, -40, -69, 11, 3, 9, 45, 6, 5], WET = [-5, -62, 10, 13, 0, 21, 6, 10, 1, 113, 6, 16];
const within = (list: number[], lat: number, lon: number, soft: number) => { let m = 0; for (let q = 0; q < list.length; q += 4) m = Math.max(m, 1.25 + soft - Math.hypot((lat - list[q]) / list[q + 2], (lon - list[q + 1]) / list[q + 3])); return Math.min(1, Math.max(0, m * 2)); };

/** Your places. A line without a name and two numbers is left out. */
const placesOf = (s: string): Place[] => s.split(/\||\n/).map((q) => { const [name = "", lat = "", lon = "", zone = ""] = q.split(",").map((w) => w.trim()); return { name, lat: lat ? Number(lat) : NaN, lon: lon ? Number(lon) : NaN, zone }; }).filter((q) => q.name && Number.isFinite(q.lat) && Number.isFinite(q.lon)).slice(0, 12);
/** Where the sun stands overhead at a moment: latitude and longitude, to about a tenth of a degree. */
function sunAt(ms: number) {
  const d = ms / DAY - 10957.5, m = (357.529 + 0.98560028 * d) * RAD, l = (280.459 + 0.98564736 * d + 1.915 * Math.sin(m) + 0.02 * Math.sin(2 * m)) * RAD, tilt = 23.439 * RAD, ra = Math.atan2(Math.cos(tilt) * Math.sin(l), Math.cos(l)) / RAD, turn = 280.46062 + 360.98564737 * d;
  return { lat: Math.asin(Math.sin(tilt) * Math.sin(l)) / RAD, lon: ((((ra - turn + 180) % 360) + 360) % 360) - 180 };
}
/** The moment to draw. A still picture always gets the same one. */
const momentOf = (o: Live, t: number) => { const w = o.time.trim(), set = Date.parse(w); if (w === "day" || (o.paused && o.seek !== undefined && !Number.isFinite(set))) return START + (t / 30) * DAY; return Number.isFinite(set) ? set : Date.now(); };
const clockOf = (ms: number, zone: string, h24: boolean) => { try { return new Intl.DateTimeFormat(h24 ? "en-GB" : "en-US", { hour: h24 ? "2-digit" : "numeric", minute: "2-digit", timeZone: zone || "UTC" }).format(ms); } catch { return ""; } };

/** Where a name can sit round its pin: the middle of its box, in its own widths and heights, and the CSS for it. */
const SIDES = [
  { x: 0.5, y: 0, css: { left: "0.6em", top: 0, transform: "translateY(-50%)" } }, { x: -0.5, y: 0, css: { right: "0.6em", top: 0, transform: "translateY(-50%)" } },
  { x: 0, y: -1, css: { left: 0, bottom: "0.6em", transform: "translateX(-50%)" } }, { x: 0, y: 1, css: { left: 0, top: "0.6em", transform: "translateX(-50%)" } },
];
/** Gives each name the first side where it covers no pin and no other name, and stays on the map. */
function settle(list: Place[], em: number, h24: boolean) {
  const pins = list.map((q) => ({ ...q, x: ((q.lon + 180) / 360) * 100, y: (HIGH - up(q.lat) - SPAN / 2) * 100, side: 0 })), taken: number[][] = [];
  for (const q of pins) {
    const w = (q.name.length * 0.51 + (h24 ? 3.7 : 5.2)) * em, h = 1.7 * em, box = SIDES.map((s) => [q.x + s.x * (w + 1.2 * em), q.y + s.y * (h * 0.5 + 0.6 * em), w, h]);
    const cost = box.map(([x, y]) => taken.reduce((n, [a, b, w2]) => n + (Math.abs(a - x) < (w + w2) / 2 && Math.abs(b - y) < h ? 2 : 0), 0) + pins.reduce((n, k) => n + (k !== q && Math.abs(k.x - x) < w / 2 + 0.3 * em && Math.abs(k.y - y) < h / 2 + 0.3 * em ? 1 : 0), 0) + (x - w / 2 < 0.5 || x + w / 2 > 99.5 ? 4 : 0));
    q.side = cost.indexOf(Math.min(...cost)); taken.push(box[q.side]);
  }
  return pins;
}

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
  let size = "", ground = new Float32Array(0), rough = new Float32Array(0), glow = new Float32Array(0), dry = new Float32Array(0), lats = new Float32Array(0), said = 0;
  return (c: FieldContext, o: Live, tell: (ms: number) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c, high = 1 / (aspect * (cols / rows)), top = (high - SPAN) / 2, key = `${cols}/${rows}`;
    if (size !== key) { // the coast, the relief and the cities, once for this size
      size = key; ground = new Float32Array(cols * rows); rough = new Float32Array(cols * rows); glow = new Float32Array(cols * rows); dry = new Float32Array(cols * rows); lats = new Float32Array(rows);
      for (let y = 0, i = 0; y < rows; y++) {
        const lat = (2 * Math.atan(Math.exp((HIGH - ((y + 0.5) / rows) * high + top) * TAU)) - Math.PI / 2) / RAD; lats[y] = lat;
        for (let x = 0; x < cols; x++, i++) {
          const mx = ((x + 0.5) / cols) * MW - 0.5, my = ((NORTH - lat) / (NORTH - SOUTH)) * MH - 0.5, x0 = Math.floor(mx), y0 = Math.floor(my), fx = mx - x0, fy = my - y0;
          ground[i] = lat > 80 ? 0 : c.mix(c.mix(mask(x0, y0), mask(x0 + 1, y0), fx), c.mix(mask(x0, y0 + 1), mask(x0 + 1, y0 + 1), fx), fy) + 0.16 * c.noise2(x * 0.42, y * 0.42); rough[i] = c.noise2(x * 0.09, y * 0.09) + 0.5 * c.noise2(x * 0.27 + 9, y * 0.27);
          const lon = ((x + 0.5) / cols) * 360 - 180; let s = 0; for (let q = 0; q < CITIES.length; q += 2) { const dx = (lon - CITIES[q + 1]) * Math.cos(lat * RAD), dy = lat - CITIES[q], d2 = dx * dx + dy * dy; if (d2 < 60) s += Math.exp(-d2 / 3.4) + 0.16 * Math.exp(-d2 / 13); } glow[i] = s * (0.55 + 0.75 * c.hash(x, y, 3)); dry[i] = within(DRY, lat, lon, 0.2 * rough[i]) - within(WET, lat, lon, 0.2 * rough[i]);
        }
      }
    }
    const ms = momentOf(o, t), sun = sunAt(ms), sl = Math.sin(sun.lat * RAD), cl = Math.cos(sun.lat * RAD), G = rgb(o.land), S = rgb(o.sea), N = rgb(o.lights); const step = o.time.trim() === "now" ? 60000 : 600000, at = Math.floor(ms / step) * step; if (at !== said) { said = at; tell(at); }
    const sx = ((sun.lon + 180) / 360) * cols, sy = ((top + HIGH - up(sun.lat)) / high) * rows, cellY = 1 / aspect;
    for (let y = 0, i = 0; y < rows; y++) {
      const lat = lats[y], a = Math.sin(lat * RAD) * sl, e = Math.cos(lat * RAD) * cl, out = lat > 79 || lat < -60 ? 0.4 : 1;
      for (let x = 0; x < cols; x++, i++) {
        const lon = ((x + 0.5) / cols) * 360 - 180, h = a + e * Math.cos((lon - sun.lon) * RAD), day = c.smoothstep(-0.12, 0.16, h), dusk = Math.exp(-(((h - 0.01) / 0.075) ** 2)), noon = c.clamp(h);
        const dx = Math.abs(((x + 0.5 - sx + cols * 1.5) % cols) - cols * 0.5) * aspect, dy = y + 0.5 - sy, sd = (Math.hypot(dx, dy) * cellY) / (1 / aspect) / rows; let l: number, R: number, Gg: number, B: number;
        if (ground[i] > 0.5) {
          const sand = Math.max(0, dry[i]), wood = Math.max(0, -dry[i]), cold = c.smoothstep(63, 75, lat + 5 * rough[i] + (lon < -15 && lon > -56 ? 12 : 0)), shore = ground[i] < 0.66 ? 0.12 : 0, lamp = c.clamp(glow[i] * 0.95) * (1 - c.smoothstep(-0.08, 0.05, h)) * (0.88 + 0.12 * Math.sin(t * 2.2 + x * 1.9 + y * 2.7));
          l = day * (0.42 + 0.3 * noon + 0.16 * rough[i] + shore + 0.1 * sand - 0.12 * wood) + (1 - day) * (0.21 + 0.05 * rough[i] + shore * 0.5); R = c.mix(c.mix(G[0] * (1 - 0.3 * wood), 236, sand * 0.85), 240, cold); Gg = c.mix(c.mix(G[1], 196, sand * 0.85), 246, cold); B = c.mix(c.mix(G[2], 124, sand * 0.85), 252, cold);
          R = c.mix(84 + 0.1 * G[0], R, day); Gg = c.mix(96 + 0.1 * G[1], Gg, day); B = c.mix(150, B, day); if (lamp > 0.08) { l = Math.max(l, 0.25 + 0.75 * lamp); R = c.mix(R, N[0], c.clamp(lamp * 2)); Gg = c.mix(Gg, N[1], c.clamp(lamp * 2)); B = c.mix(B, N[2], c.clamp(lamp * 2)); layer[i] = 1; } else layer[i] = 0;
        } else {
          const swell = 0.5 + 0.5 * Math.sin(x * 0.55 + 2.4 * c.noise2(x * 0.06, y * 0.11 + t * 0.1) + y * 0.9 + t * 0.6), near = c.smoothstep(0.1, 0.5, ground[i]), glint = day * Math.exp(-((sd / 0.2) ** 2)) * swell; l = day * (0.24 + 0.12 * noon + 0.07 * swell + 0.12 * near) + (1 - day) * (0.075 + 0.03 * swell) + 0.35 * glint; R = c.mix(40, S[0] + 60 * near, day) + 160 * glint; Gg = c.mix(56, S[1] + 40 * near, day) + 110 * glint; B = c.mix(122, S[2] + 20 * near, day) + 40 * glint; layer[i] = 0;
        }
        l += dusk * 0.1; R = c.mix(R, 255, dusk * 0.42); Gg = c.mix(Gg, 142, dusk * 0.32); B = c.mix(B, 96, dusk * 0.3);
        if (sd < 0.024) { l = 1; R = 255; Gg = 244; B = 196; layer[i] = 1; } else { const f = Math.exp(-(((sd - 0.024) / 0.03) ** 2)) * 0.85, ray = sd < 0.056 && sd > 0.034 && Math.abs(((Math.atan2(dy, dx) / TAU) * 12 + 12.5) % 1 - 0.5) < 0.16 ? 1 : f; if (ray > 0.05) { l = Math.max(l, ray); R = c.mix(R, 255, ray); Gg = c.mix(Gg, 220, ray); B = c.mix(B, 130, ray); } }
        lum[i] = c.clamp(l * out); r[i] = R; g[i] = Gg; b[i] = B; depth[i] = ground[i] > 0.5 ? 0.5 : 0.9;
      }
    }
    if (c.paper) onPaper(c); else trim(c);
  };
}

export default function DaylightMap(props: DaylightMapProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), root = useRef<HTMLDivElement>(null), [ms, setMs] = useState<number | null>(null), [em, setEm] = useState(1.36);
  useEffect(() => { latest.current = p; });
  // A stopped stage (reduced motion, or paused) is given the time again now and then, so the clocks are never left behind.
  useEffect(() => { const every = setInterval(() => { if (latest.current.seek === undefined) setMs(Math.floor(momentOf(latest.current, 0) / 60000) * 60000); }, 20000); return () => clearInterval(every); }, []);
  // How big the names are against the map (in hundredths of its width), so they can keep out of each other's way.
  useEffect(() => { const el = root.current; if (!el) return; const watch = new ResizeObserver(() => { const w = el.clientWidth || 1000; setEm(Math.round((Math.min(15, Math.max(9.5, w * 0.0136)) / w) * 10000) / 100); }); watch.observe(el); return () => watch.disconnect(); }, []);
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, setMs);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const places = useMemo(() => settle(placesOf(p.places), em, p.hours24), [p.places, em, p.hours24]), ink = p.transparent ? "#1C1B19" : "#FFF8E8";
  return (
    <div ref={root} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      {/* Your places are a real list: a pin, a name and the time there. */}
      <ul style={{ listStyle: "none", margin: 0, padding: 0, pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", fontSize: "clamp(9.5px, 1.36cqw, 15px)", lineHeight: 1.15, color: ink }}>
        {places.map((q) => {
          const time = ms === null ? "" : clockOf(ms, q.zone, p.hours24);
          return <li key={q.name} style={{ position: "absolute", left: `${q.x.toFixed(2)}%`, top: `calc(50% + ${q.y.toFixed(2)}cqw)`, whiteSpace: "nowrap" }}>
            <span aria-hidden style={{ position: "absolute", left: "-0.3em", top: "-0.3em", width: "0.6em", height: "0.6em", borderRadius: "50%", background: "#FF5A45", border: `1.5px solid ${p.transparent ? "#fff" : "#FFF8E8"}`, boxSizing: "border-box" }} />
            <span style={{ position: "absolute", ...SIDES[q.side].css, padding: "0.2em 0.5em", borderRadius: 6, background: p.transparent ? "rgb(255 255 255 / .86)" : "rgb(6 10 22 / .74)" }}><span style={{ fontWeight: 600 }}>{q.name}</span>{" "}<time style={{ opacity: 0.86, fontVariantNumeric: "tabular-nums" }}>{time}</time></span>
          </li>;
        })}
      </ul>
    </div>
  );
}
