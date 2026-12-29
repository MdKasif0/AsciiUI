"use client";
// AsciiUI · Weather card · https://asciiui.site/components/weather-card
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

export type Sky = "clear" | "partly" | "cloudy" | "rain" | "storm" | "snow" | "fog";
export type WeatherDay = { /** "Mon", "Today". */ day: string; sky: Sky; low: number; high: number; /** Chance of rain, 0 to 100. */ rain?: number };
export type WeatherCardProps = {
  place?: string;
  sky?: Sky;
  /** Temperature now. */
  now?: number;
  /** The days ahead. Their temperatures share one scale, so they can be compared. */
  days?: WeatherDay[];
  /** A few more readings, a name and a value: [["Wind", "18 km/h"]]. */
  readings?: [name: string, value: string][];
  /** Moon and stars in place of the sun. */
  night?: boolean;
  /** What the numbers are in. Nothing is converted. */
  unit?: "C" | "F";
  /** When the readings were taken: "at 14:20". */
  updated?: string;
  /** Width in characters, or "auto" to fill the container, up to 60. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is rain and cold, --ascii-3 the sun and warmth. */
  palette?: string[];
  /** Speed of the weather: 2 is twice as fast. */
  speed?: number;
  /** Hold the sky still. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const SHEET: CSSProperties = { position: "relative", minWidth: 0, fontFamily: FONT, lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none" };
/** A place on the grid, in characters and rows. */
const at = (x: number, y: number, more?: CSSProperties): CSSProperties => ({ position: "absolute", left: `${x}ch`, top: `${y}em`, whiteSpace: "pre", ...more });
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const FAINT: CSSProperties = { color: "color-mix(in srgb, currentColor 26%, transparent)" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const MARK: CSSProperties = { color: "var(--ascii-3, #BF8700)" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
type Cell = [string, CSSProperties | undefined];
/** A row of characters as few spans as it takes, each keyed by where it starts: a span that slid along the row would count as layout shift. */
const runs = (cells: Cell[]) => cells.reduce<[...Cell, number][]>((out, [c, s], x) => { const p = out[out.length - 1]; if (p && p[1] === s) p[0] += c; else out.push([c, s, x]); return out; }, []).map(([c, s, x]) => <span key={x} style={s}>{c}</span>);
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const SKY = 10, NAMES: Record<Sky, string> = { clear: "Clear", partly: "Some cloud", cloudy: "Cloudy", rain: "Rain", storm: "Storms", snow: "Snow", fog: "Fog" };
// Figures drawn for this card, five wide and eight high, two pixels to a row.
const FIGURES: Record<string, string> = {
  0: "0111011011110111101111011110111101101110", 1: "0011001110111100011000110001100011011111", 2: "0111011011000110011001100110001100011111", 3: "0111011011000110011000011000111101101110", 4: "0001100111011111101111011111110001100011",
  5: "1111111000110001111000011000111101101110", 6: "0111011011110001111011011110111101101110", 7: "1111100011000110011000110011000110001100", 8: "0111011011110110111011011110111101101110", 9: "0111011011110111101101111000111101101110", "-": "0000000000000001111011110000000000000000",
};
const QUARTERS = " ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█", ROWS: CSSProperties = { display: "block", height: "1em", clipPath: "inset(-0.4px -1px)", textShadow: "0.3px 0 currentColor, -0.3px 0 currentColor" };
/** An even spread of thresholds. A tone between light and dark becomes that share of its points. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Whole-number noise, the same on every machine, so the first frame matches wherever it is drawn. */
const hash = (x: number, y: number) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mix = (x: number, y: number) => { const a = Math.floor(x), b = Math.floor(y), s = (t: number) => t * t * (3 - 2 * t), u = s(x - a), v = s(y - b); return (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v) + (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v; };
const PALE: CSSProperties = { opacity: 0.6 }, FAR: CSSProperties = { opacity: 0.38 };
/** Clouds: middle (0 to 1 across), base row, size, and whether one is further off. */
const CLOUDS: Partial<Record<Sky, [number, number, number, boolean?][]>> = { partly: [[0.74, 7.6, 1]], cloudy: [[0.88, 4.6, 0.75, true], [0.72, 7.4, 1.15]], rain: [[0.6, 4.4, 0.8, true], [0.79, 5.4, 1.1]], storm: [[0.6, 4.6, 0.9, true], [0.79, 5.6, 1.2]], snow: [[0.6, 4.4, 0.8, true], [0.79, 5.3, 1.05]] };
const PUFFS = [[-3.6, 0.9], [-2, 1.7], [0.2, 2.5], [2.3, 1.7], [3.8, 0.95]];

/** The sky at a point, in font sizes from the top left: how light it is, 0 to 1, and which ink. The left side stays open for the temperature. */
function look(sky: Sky, night: boolean, wide: number, x: number, y: number, t: number, i: number, j: number): [number, CSSProperties | undefined] {
  const clouds = CLOUDS[sky] ?? [], edge = Math.min(1, Math.max(0, (x / wide - 0.36) / 0.16));
  // Clouds pass in front of everything: round on top, flat below, lit from above.
  for (let c = clouds.length - 1; c >= 0; c--) {
    const [mid, base, k, far] = clouds[c], u = (x - mid * wide - Math.sin(t * (far ? 0.13 : 0.2) + c * 2) * (far ? 0.7 : 1.1)) / k, v = (base - y) / k;
    if (v < 0 || Math.abs(u) > 4.8) continue;
    const inside = Math.max(...PUFFS.map(([ox, r]) => r - Math.hypot(u - ox, Math.max(0, v - 0.55) * 1.1)));
    if (inside > 0) return [Math.min(1, 0.3 + v * 0.2 + mix(u * 1.1 + 9 + t * 0.1, v * 1.6) * 0.42 - Math.max(0, 0.35 - v) * 0.5 + (inside < 0.28 ? 0.3 : 0)) * (sky === "storm" ? 0.8 : 1), far ? FAR : sky === "rain" || sky === "storm" ? PALE : undefined];
  }
  if (sky === "storm") {
    // A flash every few seconds, down a path that is new each time.
    const n = Math.floor(t / 2.6), age = t - n * 2.6, step = Math.max(0, y - 5.6), at = wide * (0.7 + hash(n, 3) * 0.18) + (step < 1.5 ? -step * 0.45 : step < 1.9 ? -0.7 + (step - 1.5) * 1.9 : 0.05 - (step - 1.9) * 0.5);
    if (y > 5.5 && y < 9.6 && age < 0.45 && !(age > 0.15 && age < 0.23) && Math.abs(x - at) < 0.2) return [1, MARK];
  }
  if ((sky === "rain" || sky === "storm") && y > 4.5) {
    // Slanted lanes, each with drops of its own length and speed.
    const lane = Math.floor((x + y * 0.42) / 0.3), fall = (((y - t * (8 + hash(lane, 1) * 4) + hash(lane, 7) * 40) % 5) + 5) % 5;
    return [hash(lane, 2) < 0.4 * edge && fall < 0.7 + hash(lane, 5) * 0.7 && (x + y * 0.42) / 0.3 - lane < 0.5 ? 1 : 0, HOT];
  }
  if (sky === "snow" && y > 4.3) {
    const lane = Math.floor((x - Math.sin(t * 0.7 + y * 0.6) * 0.35) / 0.9), fall = (((y - t * (0.9 + hash(lane, 1) * 0.7) + hash(lane, 7) * 30) % 3.4) + 3.4) % 3.4, off = (x - Math.sin(t * 0.7 + y * 0.6) * 0.35) / 0.9 - lane - 0.2 - hash(lane, 9) * 0.5, big = hash(lane, 4) < 0.55 ? 0.24 : 0.14;
    return [hash(lane, 2) < 0.85 * edge && fall < big * 2 && Math.abs(off) * 0.9 < big ? 1 : 0, undefined];
  }
  if (sky === "fog") { const band = Math.floor(y / 0.75), v = mix(x * 0.16 - t * 0.35 * (band % 2 ? 1 : -0.7) + band * 7, band * 3.3) * edge; return [y > 1 && y - band * 0.75 < 0.42 ? Math.max(0, (v - 0.3) * 1.7) : 0, PALE]; }
  if (sky !== "clear" && sky !== "partly") return [0, undefined];
  const far = sky === "clear", dx = x - wide * (far ? 0.78 : 0.83), dy = y - (far ? 4.7 : 3.5), R = far ? 2.5 : 1.9, d = Math.hypot(dx, dy);
  if (night) {
    const bite = Math.hypot(dx + R * 0.62, dy + R * 0.3) < R * 0.95;
    if (d < R && !bite) return [0.62 + mix(x * 1.4, y * 1.4) * 0.5, undefined];
    // Stars, each with its own flicker.
    const s = hash(Math.floor(i / 2), j + 50);
    return [edge > 0.1 && i % 2 === 0 && s > 0.988 && Math.sin(t * 1.5 + s * 9e4) > -0.5 ? 1 : 0, s > 0.995 ? undefined : PALE];
  }
  if (d < R) return [1, MARK];
  // Rays that breathe in and out, one after the other.
  const n = 12, turn = (Math.atan2(dy, dx) / (Math.PI * 2)) * n + n + 0.5, ray = Math.floor(turn), side = Math.abs(turn - ray - 0.5) * ((Math.PI * 2) / n) * d, tip = R + 1 + (ray % 2 ? 0.9 : 0.25) + Math.sin(t * 1.3 + ray * 1.9) * 0.28;
  return [d > R + 0.55 && d < tip && side < 0.13 ? 1 : 0, MARK];
}

/** The weather in one place: a sky that does what the forecast says, the temperature in large figures, and the days ahead on one shared scale. Give it your own readings. */
export default function WeatherCard({ place = "Your town", sky = "clear", now, days = [], readings = [], night = false, unit = "C", updated, width = "auto", palette, speed = 1, paused = false, color, className }: WeatherCardProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null);
  const [autoCols, setAutoCols] = useState(50), [t, setT] = useState(1.3);
  const W = Math.min(60, width === "auto" ? autoCols : Math.max(34, Math.round(width)));

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(34, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  useEffect(() => {
    const el = box.current;
    if (!el || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, last = 0, seen = false;
    // Twelve frames a second are plenty for characters, and only while it can be seen.
    const tick = (n: number) => { if (n - last > 82) { const dt = last ? Math.min(n - last, 200) : 0; last = n; setT((v) => v + (dt / 1000) * speed); } raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting !== seen) { seen = e.isIntersecting; cancelAnimationFrame(raf); last = 0; if (seen) raf = requestAnimationFrame(tick); } });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [paused, speed]);

  // Four points to a character each way, at half size: fine enough for a round sun.
  const scene = Array.from({ length: SKY * 2 }, (_, y) => runs(Array.from({ length: W * 2 }, (_, x): Cell => {
    let bits = 0, ink: CSSProperties | undefined;
    for (let k = 0; k < 4; k++) { const i = x * 2 + (k % 2), j = y * 2 + (k >> 1), [v, s] = look(sky, night, W * 0.6, (i + 0.5) * 0.15, (j + 0.5) * 0.25, t, i, j); if (v > (BAYER[(j % 4) * 4 + (i % 4)] + 0.5) / 16) { bits |= 1 << k; ink = s; } }
    return [QUARTERS[bits], bits ? ink : undefined];
  })));
  const big = now === undefined ? "" : `${Math.round(now)}`.replace("−", "-");
  const figures = useMemo(() => Array.from({ length: 4 }, (_, y) => [...big].map((c) => Array.from({ length: 5 }, (_, x) => { const f = FIGURES[c] ?? "", a = f[y * 10 + x] === "1", b = f[y * 10 + 5 + x] === "1"; return a && b ? "█" : a ? "▀" : b ? "▄" : " "; }).join("")).join(" ")), [big]);
  const lo = Math.min(...days.map((d) => d.low)), hi = Math.max(...days.map((d) => d.high), lo + 1), names = Math.max(3, ...days.map((d) => Math.min(9, d.day.length))), wide = W >= 46, skyW = wide ? 11 : 0, wet = days.some((d) => d.rain !== undefined) ? 6 : 0;
  // Name, sky, rain, low, the bar, high.
  const barX = names + 2 + skyW + wet + 5, bar = Math.max(6, W - barX - 5), spot = (v: number) => ((v - lo) / (hi - lo)) * bar, deg = (v: number) => `${Math.round(v)}°`, tint = (v: number) => `color-mix(in oklab, var(--ascii-3, #BF8700) ${Math.round(((v - lo) / (hi - lo)) * 100)}%, var(--ascii-1, #2F81F7))`, said = NAMES[sky];
  const per = Math.max(1, Math.min(readings.length, wide ? 4 : 2)), cell = Math.floor(W / per);
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <p style={HIDE}>{`${place}: ${said.toLowerCase()}${now === undefined ? "" : `, ${Math.round(now)} degrees ${unit === "C" ? "Celsius" : "Fahrenheit"}`}${readings.map(([k, v]) => `, ${k.toLowerCase()} ${v}`).join("")}.${updated ? ` Taken ${updated}.` : ""}`}</p>
      <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: `${SKY}em`, marginTop: 4 }}>
        <pre style={{ ...PRE, position: "absolute", left: 0, top: 0, fontSize: "0.5em" }}>{scene.map((r, y) => <span key={y} style={ROWS}>{r}</span>)}</pre>
        <span style={at(0, 0, { fontWeight: 700 })}>{cut(place, Math.floor(W * 0.5))}</span>
        <span style={at(0, 1.5, DIM)}>{updated ?? ""}</span>
        <pre style={{ ...PRE, ...at(0, 3.75) }}>{figures.map((r, y) => <span key={y} style={ROWS}>{r}</span>)}</pre>
        {big ? <span style={at(big.length * 6, 3.6, { fontWeight: 700 })}>°{unit}</span> : <span style={at(0, 5, DIM)}>No reading</span>}
        <span style={at(0, 8.5)}>{said}</span>
      </div>
      {readings.length ? (
        <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: `${Math.ceil(readings.length / per) * 2.75 + 1}em` }}>
          <span style={at(0, 0, LINE)}>{"─".repeat(W)}</span>
          {readings.map(([k, v], i) => <span key={k}><span style={at((i % per) * cell, Math.floor(i / per) * 2.75 + 1.25, DIM)}>{cut(k, cell - 1)}</span><span style={at((i % per) * cell, Math.floor(i / per) * 2.75 + 2.5)}>{cut(v, cell - 1)}</span></span>)}
        </div>
      ) : null}
      {days.length ? (
        <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: `${days.length * 1.75 + 1.25}em`, marginTop: readings.length ? "0.5em" : 0, marginBottom: 4 }}>
          <span style={at(0, 0, LINE)}>{"─".repeat(W)}</span>
          {days.map((d, i) => {
            const y = i * 1.75 + 1.4, a = spot(d.low), b = spot(d.high), at1 = Math.round(a), len = Math.max(1, Math.round(b) - at1);
            return (
              <span key={i}>
                <span style={at(0, y, i ? undefined : { fontWeight: 700 })}>{cut(d.day, 9)}</span>
                {skyW ? <span style={at(names + 2, y, DIM)}>{NAMES[d.sky]}</span> : null}
                {d.rain ? <span style={at(names + 2 + skyW, y, HOT)}>{`${d.rain}%`.padStart(4)}</span> : null}
                <span style={at(barX - 5, y, DIM)}>{deg(d.low).padStart(4)}</span>
                <span style={at(barX, y, FAINT)}>{"─".repeat(bar)}</span>
                <span style={at(barX + at1, y)}>{Array.from({ length: len }, (_, k) => <span key={k} style={{ color: tint(lo + ((at1 + k + 0.5) / bar) * (hi - lo)) }}>━</span>)}</span>
                <span style={at(W - 4, y)}>{deg(d.high).padStart(4)}</span>
              </span>
            );
          })}
        </div>
      ) : null}
      {days.length ? <div style={HIDE}><table><caption>{`${place}, the days ahead`}</caption><thead><tr>{["Day", "Sky", "Chance of rain", "Low", "High"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{days.map((d, i) => <tr key={i}><th scope="row">{d.day}</th><td>{NAMES[d.sky]}</td><td>{d.rain === undefined ? "" : `${d.rain}%`}</td><td>{deg(d.low)}</td><td>{deg(d.high)}</td></tr>)}</tbody></table></div> : null}
    </div>
  );
}
