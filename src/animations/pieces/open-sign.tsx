"use client";
// AsciiUI · Open sign · https://asciiui.site/animations/open-sign
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiStage, ease, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "open-sign",
  name: "Open sign",
  job: "Brand and content",
  use: "A shop door sign that turns over at your opening hours",
  description: "A wooden sign on a shop door that says whether you are open right now. Set state to \"hours\", give it your opening hours and time zone, and it works out the rest: it turns over at the minute you open or close, the lights inside follow, and the line below says when that changes next. For restaurants, shops, clinics, salons and support desks.",
  tags: ["open", "closed", "hours", "shop", "restaurant", "store", "sign", "business", "support", "local"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4.6,
  loopSeconds: 12,
  fps: 60,
  layers: ["Shop front", "Sign"],
} as const;

export type OpenSignProps = PieceProps & {
  /** "hours" follows your opening hours; "open" and "closed" say so outright; "demo" turns the sign over and back. */
  state?: "demo" | "hours" | "open" | "closed";
  /** Like "Mon-Fri 09:00-18:00, Sat 10:00-16:00". Days you leave out are closed. Past midnight works: "Sat 18:00-02:00". */
  hours?: string;
  /** Where the shop is, like "Europe/Paris". Empty: the visitor's own time. */
  timeZone?: string;
  /** The words on each side of the sign. */
  openText?: string;
  closedText?: string;
  /** Show the line that says when you next open or close. */
  note?: boolean;
  /** The sign, the awning and the light inside. */
  board?: string;
  awning?: string;
  light?: string;
};

export const defaults = { state: "demo" as "demo" | "hours" | "open" | "closed", hours: "Mon-Fri 08:00-18:00, Sat 09:00-16:00", timeZone: "", openText: "OPEN", closedText: "CLOSED", note: true, board: "#2F6B57", awning: "#E4573D", light: "#FFC670" };

type Live = OpenSignProps & typeof defaults;

/** Under the default look: everything in Round dots, the sign on its own layer so a style list can set it apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], WEEK = 7 * 1440, FLIP = 1.1;
/** The sign, in stage heights: half its size, and the nail it hangs from. */
const HALF_W = 0.4, HALF_H = 0.155, NAIL = 0.265, MID = 0.565;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };

/** Your hours as spans of minutes from Sunday 00:00. Lines it can't read are left out. */
function spansOf(hours: string) {
  const day = (s: string) => DAYS.findIndex((d) => d.slice(0, 3).toLowerCase() === s.slice(0, 3).toLowerCase()), out: [number, number][] = [];
  for (const line of hours.split(/\n|,/)) {
    const m = /^\s*([a-z]+)(?:\s*[-–]\s*([a-z]+))?\s+(\d{1,2})[:.](\d\d)\s*[-–]\s*(\d{1,2})[:.](\d\d)\s*$/i.exec(line); if (!m) continue;
    const a = day(m[1]), b = m[2] ? day(m[2]) : a, from = Number(m[3]) * 60 + Number(m[4]); let to = Number(m[5]) * 60 + Number(m[6]); if (a < 0 || b < 0) continue; if (to <= from) to += 1440;
    for (let d = a; ; d = (d + 1) % 7) { out.push([d * 1440 + from, d * 1440 + to]); if (d === b) break; }
  }
  return out;
}
/** Open or not at a moment, and the words for what comes next. */
function read(hours: string, zone: string, now: Date) {
  let part: Record<string, string>;
  try { part = Object.fromEntries(new Intl.DateTimeFormat("en-US", { weekday: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zone || undefined }).formatToParts(now).map((q) => [q.type, q.value])); } catch { return { open: false, note: "" }; }
  const today = DAYS.indexOf(part.weekday), at = today * 1440 + Number(part.hour) * 60 + Number(part.minute), spans = spansOf(hours), clock = (m: number) => `${String(Math.floor((m % 1440) / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const inside = (m: number) => spans.filter(([a, b]) => (m >= a && m < b) || (m + WEEK >= a && m + WEEK < b));
  if (inside(at).length) { let left = 0; while (left < WEEK && inside((at + left) % WEEK).length) left++; return { open: true, note: left >= WEEK ? "Open all week" : `Open until ${clock(at + left)}` }; }
  const wait = Math.min(...spans.map(([a]) => (a - at + WEEK) % WEEK)); if (!Number.isFinite(wait)) return { open: false, note: "" };
  const then = at + wait, ahead = Math.floor(then / 1440) - today; return { open: false, note: `Opens ${ahead === 0 ? "today" : ahead === 1 ? "tomorrow" : `on ${DAYS[Math.floor(then / 1440) % 7]}`} at ${clock(then)}` };
}

/** One side of the sign as coverage, 0 to 1, on a fine grid the sign is sampled from. */
const FW = 320, FH = 124;
function letters(text: string) {
  const cv = document.createElement("canvas"); cv.width = FW; cv.height = FH; const x = cv.getContext("2d", { willReadFrequently: true })!, face = "ui-rounded, 'Arial Rounded MT Bold', ui-sans-serif, system-ui, sans-serif";
  x.font = `800 100px ${face}`; const m = x.measureText(text || " "), tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 72, size = Math.min((FW * 0.8) / Math.max(1, m.width), (FH * 0.56) / tall) * 100;
  x.font = `800 ${size}px ${face}`; x.textAlign = "center"; x.fillStyle = "#fff"; x.fillText(text, FW / 2, FH / 2 + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * size) / 200);
  const d = x.getImageData(0, 0, FW, FH).data, out = new Float32Array(FW * FH); for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] / 255; return out;
}

/** On a light page: the same picture in its real colours, with ink wherever it isn't white. */
function onPaper(c: FieldContext) {
  c.trueColour = true;
  const { lum, r, g, b } = c;
  for (let i = 0; i < lum.length; i++) { const l = Math.min(1, lum[i]), k = 0.4 + 0.6 * Math.min(1, l * 1.7), low = Math.min(r[i], g[i], b[i]) / 255; lum[i] = 1 - l * low * 0.95; r[i] *= k; g[i] *= k; b[i] *= k; }
}

function createField() {
  let words = "", sides: Float32Array[] = [], turn = -1, sway = 0, speed = 0, lastX = -1, told: boolean | null = null;
  return (c: FieldContext, o: Live, isOpen: boolean, tell: (open: boolean) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c, dt = Math.min(0.05, c.dt || 0);
    const w = `${o.openText}|${o.closedText}`; if (w !== words) { words = w; sides = [letters(o.openText), letters(o.closedText)]; }
    // How far the sign has turned: 0 open, 1 closed.
    let knock = 0;
    if (o.state === "demo") { const k = t % 12, a = c.clamp((k - 6.2) / FLIP), z = c.clamp((k - 0.4) / FLIP); turn = k < 6 ? 1 - ease(z) : ease(a); const s = k < 6 ? k - 0.4 : k - 6.2; knock = s > 0 ? Math.sin(s * 5.2) * Math.exp(-s * 0.9) * 0.1 : 0; }
    else { const to = isOpen ? 0 : 1; if (turn < 0 || !c.dt) turn = to; else if (turn !== to) { turn = c.clamp(turn + Math.sign(to - turn) * (dt / FLIP)); speed += dt * 0.9; } }
    if (told !== turn < 0.5) { told = turn < 0.5; tell(told); }
    if (pointer.inside && lastX >= 0) speed += c.clamp((pointer.x - lastX) / cols, -0.04, 0.04) * 5; lastX = pointer.inside ? pointer.x : -1;
    speed += -sway * 27 * dt; speed *= Math.exp(-dt * 0.9); sway = c.clamp(sway + speed * dt, -0.3, 0.3);

    const flip = o.state === "demo" ? turn : ease(turn), wide = aspect * (cols / rows), z = Math.min(1, wide / 1.0), tilt = sway + knock + 0.012 * Math.sin(t * 1.1), ca = Math.cos(tilt), sa = Math.sin(tilt), yaw = flip * Math.PI, cy = Math.cos(yaw), sy = Math.sin(yaw), face = cy >= 0 ? 0 : 1, on = 1 - c.smoothstep(0.25, 0.75, flip);
    const L = rgb(o.light), A = rgb(o.awning), W = rgb(o.board), one = 1 / (rows * z), door = Math.min(0.62, (wide / z) * 0.36);
    const put = (i: number, l: number, C: readonly number[], k: number, ly: number, near: number) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; layer[i] = ly; depth[i] = near; };
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = (((x + 0.5) / cols - 0.5) * wide) / z, v = (y + 0.5) / rows, V = (v - 0.5) / z + 0.5, U = Math.abs(u);
      // The sign: turn the cell back by the swing about the nail, then by the flip.
      const dx = u, dy = V - NAIL, X = dx * ca + dy * sa, Y = -dx * sa + dy * ca + NAIL - MID, sx = Math.abs(cy) < 0.02 ? 9 : X / cy, persp = 1 + (sx * sy) * 0.35, sY = Y * persp, SX = sx * persp;
      if (Math.abs(SX) < HALF_W && Math.abs(sY) < HALF_H) {
        const ex = HALF_W - Math.abs(SX), ey = HALF_H - Math.abs(sY), round = ex < 0.05 && ey < 0.05 ? Math.hypot(0.05 - ex, 0.05 - ey) : 0;
        if (round < 0.05) {
          const e = Math.min(ex, ey, 0.05 - round), px = face ? -SX : SX, fx = Math.floor(((face ? px : SX) / (HALF_W * 2) + 0.5) * FW), fy = Math.floor((sY / (HALF_H * 2) + 0.5) * FH), spot = (a: number, d: number) => sides[face][Math.min(FH - 1, Math.max(0, fy + d)) * FW + Math.min(FW - 1, Math.max(0, fx + a))], ink = (spot(-1, -1) + spot(1, -1) + spot(-1, 1) + spot(1, 1)) / 4, grain = 0.5 + 0.5 * Math.sin(sY * 130 + 3 * c.noise2(SX * 3, sY * 14)), shine = Math.exp(-(((SX + sY * 0.6 - 1.2 * Math.sin(yaw * 2 + tilt * 5 + t * 0.35)) / 0.1) ** 2)), dim = 0.55 + 0.45 * Math.abs(cy), C = face ? [150, 74, 66] : W;
          if (ink > 0.5) put(i, dim, [255, 246, 226], 1, 1, 0.05);
          else if (e > 0.015 && e < Math.max(0.026, 0.0155 + one * 1.05)) put(i, 0.85 * dim, [255, 236, 200], 1, 1, 0.08);
          else put(i, (0.3 + 0.1 * grain + 0.22 * shine + (e < 0.012 ? 0.18 : 0)) * dim, C, 1, 1, 0.1);
          continue;
        }
      }
      // Two cords up to the nail.
      const k = Y + MID - NAIL, cord = Y < -HALF_H && k > 0 && Math.abs(Math.abs(X) - (k / (MID - HALF_H - NAIL)) * (HALF_W * 0.7 * Math.abs(cy) + 0.01)) < Math.max(0.0065, one * 0.8), nail = Math.hypot(u, V - NAIL) < 0.014; if (cord || nail) { put(i, nail ? 1 : 0.9, nail ? [255, 250, 236] : [214, 92, 66], 1, 1, 0.12); continue; }

      const top = 0.2, scallop = 0.045 * Math.sqrt(Math.max(0, 1 - ((((u / 0.13) % 1) + 1) % 1 * 2 - 1) ** 2)), stripe = Math.floor(u / 0.13) % 2 === 0;
      if (v < top - 0.045 + scallop) { // the awning, sunk in shadow under its edge
        const hem = v > top - 0.052, l = (0.42 + 0.5 * (v / top)) * (hem ? 0.72 : 1) * (0.72 + 0.28 * on); put(i, l, stripe ? A : [250, 240, 222], hem ? 0.85 : 1, 0, 0.3); continue;
      }
      const shadow = c.smoothstep(0.34, 0.16, v) * 0.6, frame = U > door && U < door + 0.075, sill = v > 0.9 && U < door + 0.075;
      if (frame || sill) { const s = frame ? Math.exp(-(((U - door - 0.02) / 0.014) ** 2)) : v < 0.925 ? 1 : 0.25; put(i, (0.2 + 0.26 * s + 0.2 * on * (U < door + 0.02 ? 1 : 0)) * (1 - shadow), A, 0.55, 0, 0.35); if (frame && u > 0 && Math.abs(v - 0.6) < 0.075 && Math.abs(U - door - 0.034) < 0.011) put(i, 0.95, [255, 214, 130], 1, 0, 0.2); continue; }
      // Through the glass: lamps, shelves with things on them, and the sign's shadow. Outside the door, brick and a window.
      const inside = U < door, gx = inside ? u : u - Math.sign(u) * 0.02, lampAt = ((((gx + 0.13) / 0.42) % 1) + 1) % 1 - 0.5, ly = v - 0.335 - 0.012 * Math.sin(Math.floor((gx + 0.13) / 0.42) * 2 + t * 0.7), glow = Math.exp(-Math.hypot(lampAt * 0.42, ly) * 7.5), bulb = Math.hypot(lampAt * 0.42, ly) < 0.021;
      const pane = !inside && U < door + 0.075 + 0.62 && v > 0.27 && v < 0.78, brick = !inside && !pane;
      if (brick) { const row = Math.floor(v / 0.045), bx = (((u / 0.13 + (row % 2) * 0.5) % 1) + 1) % 1, by = (v / 0.045) % 1, seam = bx < 0.06 || by < 0.16; put(i, (seam ? 0.05 : 0.15 + 0.08 * c.hash(Math.floor(u / 0.13 + (row % 2) * 0.5) + 50, row) + 0.12 * on) * (1 - shadow), [172, 96, 78], 1, 0, 0.6); continue; }
      const shelf = v > 0.52 && v < 0.88 ? ((v - 0.52) / 0.12) % 1 : -1, plank = shelf >= 0 && shelf > 0.9, slot = Math.floor(gx / 0.052), tall = 0.3 + 0.5 * c.hash(slot + 80, Math.floor((v - 0.52) / 0.12), 1), jar = shelf >= 0 && !plank && 0.9 - shelf < tall && Math.abs((((gx / 0.052) % 1) + 1) % 1 - 0.5) < 0.34, hue = c.hash(slot + 80, Math.floor((v - 0.52) / 0.12), 2);
      let l = 0.1 + 0.05 * v + on * (0.05 + 0.85 * glow), C = [c.mix(70, L[0], 0.25 + 0.75 * on), c.mix(86, L[1], 0.25 + 0.7 * on), c.mix(120, L[2], 0.25 + 0.6 * on)];
      if (plank) l = 0.1 + 0.3 * on; else if (jar) { l = 0.17 + on * (0.2 + 0.24 * hue); C = hue < 0.33 ? [214, 122, 84] : hue < 0.66 ? [116, 176, 150] : [236, 198, 130]; }
      if (bulb) { l = 0.16 + 0.84 * on; C = [255, 240, 206]; }
      if (Math.abs(lampAt * 0.42) < one * 0.5 && ly < -0.02) { l = 0.16 + 0.1 * on; }
      const gleam = Math.exp(-((((u + v * 0.5 + 0.18) % 0.9) / 0.03) ** 2)) + 0.6 * Math.exp(-((((u + v * 0.5 + 0.1) % 0.9) / 0.012) ** 2)); l += 0.1 * gleam;
      const cast = Math.abs(u - 0.03) < HALF_W * Math.abs(cy) + 0.02 && Math.abs(V - MID - 0.035) < HALF_H + 0.01 ? 0.2 + 0.25 * on : 0; l *= (1 - shadow) * (1 - cast);
      lum[i] = c.clamp(l); r[i] = C[0]; g[i] = C[1]; b[i] = C[2]; layer[i] = 0; depth[i] = 0.8;
    }
    if (c.paper) onPaper(c);
  };
}

export default function OpenSign(props: OpenSignProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), [demo, setDemo] = useState(true), [clock, setClock] = useState({ open: false, note: "" }), live = useRef(false);
  const byHours = p.state === "hours", open = p.state === "open" || (byHours && clock.open);
  useEffect(() => { latest.current = p; live.current = open; });
  // The hours are read in the browser, at once and then every few seconds, so a page built yesterday is right today.
  useEffect(() => {
    if (!byHours) return;
    const look = () => setClock((was) => { const now = read(p.hours, p.timeZone.trim(), new Date()); return now.open === was.open && now.note === was.note ? was : now; });
    const first = setTimeout(look, 0), every = setInterval(look, 5000);
    return () => { clearTimeout(first); clearInterval(every); };
  }, [byHours, p.hours, p.timeZone]);
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, live.current, setDemo);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), shown = p.state === "demo" ? demo : open, note = byHours ? clock.note : p.state === "demo" ? (demo ? "Open until 18:00" : "Opens tomorrow at 08:00") : "";
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} />
      {/* The sign in words, for screen readers; the line below it is real text. */}
      <div role={p.state === "demo" ? undefined : "status"} style={{ position: "absolute", left: 0, right: 0, bottom: "clamp(8px, 2.4cqw, 28px)", textAlign: "center", pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", fontSize: "clamp(12px, 2.1cqw, 22px)", fontWeight: 600 }}>
        <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>{shown ? p.openText : p.closedText}. </span>
        {p.note && note && <span style={{ display: "inline-block", padding: "0.25em 0.8em", borderRadius: 8, background: p.transparent ? "rgb(255 255 255 / .86)" : "rgb(0 0 0 / .72)", color: p.transparent ? "#1C1B19" : "#FFF6E2" }}>{note}</span>}
      </div>
    </div>
  );
}
