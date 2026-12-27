"use client";
// AsciiUI · Prize wheel · https://asciiui.site/animations/prize-wheel
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "prize-wheel",
  name: "Prize wheel",
  job: "Interaction and states",
  use: "A wheel your visitor spins for a prize, with honest slices",
  description: "A fairground wheel with your own prizes on it. Press the button and it winds up, rattles past the pegs and settles on one. Each slice is as wide as its chance, so the wheel never lies about the odds. Let it choose, or tell it where to land when your server has already decided. For sign-up offers, giveaways, raffles, quizzes, and teams who can't pick a place for lunch.",
  tags: ["wheel", "spin", "prize", "giveaway", "raffle", "random", "discount", "game", "picker", "lottery"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 8.6,
  loopSeconds: null,
  fps: 60,
  layers: ["Wheel", "Lights"],
} as const;

export type PrizeWheelProps = PieceProps & {
  /** What can come up, divided by "|". Add "* 3" to make one three times as likely: its slice grows to match. */
  options?: string;
  /** Where it must land: the prize's name, when your server has already picked it. Empty: the wheel picks, by the odds. */
  result?: string;
  title?: string;
  note?: string;
  /** The button, the button after a spin, and the words before what came up. */
  action?: string;
  again?: string;
  won?: string;
  /** Let the same visitor spin more than once. */
  repeat?: boolean;
  /** Called when the wheel stops, with what it stopped on. */
  onResult?: (option: string, index: number) => void;
  /** Three slice colours; the fourth is cream. */
  first?: string;
  second?: string;
  third?: string;
  /** Spins by itself until someone presses the button. For a picture, not for a page. */
  demo?: boolean;
  ariaLabel?: string;
};

export const defaults = { options: "10% off * 3 | Free coffee * 2 | Try again * 3 | Tote bag | 20% off * 2 | Free delivery * 2 | Sticker pack * 2", result: "", title: "Spin for a treat", note: "The wider the slice, the better the chance.", action: "Spin the wheel", again: "Spin again", won: "You got", repeat: true, first: "#E5483B", second: "#F4B93A", third: "#1F9E93", demo: false };

type Live = PrizeWheelProps & typeof defaults;
type Slice = { label: string; from: number; size: number; tint: number };

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const TAU = Math.PI * 2;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
const CREAM = [255, 241, 214], GOLD = [255, 205, 110], R = 0.405, SPIN = 5.4, TOP = -Math.PI / 2;
/** Beside the picture on a wide stage, under it on a tall one. */
const WIDE = { left: "60%", right: "4%", top: "50%", bottom: "auto", transform: "translateY(-50%)", textAlign: "left", alignItems: "flex-start" }, TALL = { left: "6%", right: "6%", top: "auto", bottom: "5%", transform: "none", textAlign: "center", alignItems: "center" };
/** The slices round the wheel, each as wide as its share of the chances. Neighbours never share a colour. */
function slicesOf(options: string): Slice[] {
  const all = options.split(/\||\n/).map((s) => { const m = /^(.*?)(?:\s*\*\s*(\d+(?:\.\d+)?))?\s*$/.exec(s.trim()); return { label: (m?.[1] ?? "").trim(), weight: m?.[2] ? Number(m[2]) : 1 }; }).filter((s) => s.label && s.weight > 0).slice(0, 16);
  const sum = all.reduce((n, s) => n + s.weight, 0) || 1; let at = 0;
  return all.map((s, q) => { const from = at, size = (s.weight / sum) * TAU; at += size; return { label: s.label, from, size, tint: all.length % 4 === 1 && q === all.length - 1 ? 2 : q % 4 }; });
}
/** Fast away, then a long run down. */
const run = (k: number) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3.6;
/** The wheel's turn that puts a point of a slice (0 to 1 across it) under the pointer, some whole turns on from a start. */
const landing = (s: Slice, across: number, from: number, turns: number) => { const want = TOP - s.from - s.size * across; return want + Math.ceil((from - want) / TAU) * TAU + turns * TAU; };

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
  let turn = 0, from = 0, to = 0, clock = SPIN, seen = 0, land = -1, party = -1, flap = 0, shape = "";
  return (c: FieldContext, o: Live, slices: Slice[], ask: { n: number; index: number; across: number }, tell: (index: number) => void, place: (tall: boolean, z: number, turn: number, cx: number, cy: number, fresh: boolean) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c, dt = Math.min(0.05, c.dt || 0), wide = aspect * (cols / rows), tall = wide < 1.25, z = tall ? Math.min(1, wide / 0.98, 0.66 / 0.9) : 1, cx = tall ? 0 : -0.36, cy = tall ? 0.36 : 0.5, was = turn;
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    if (ask.n !== seen) { seen = ask.n; from = turn; land = ask.index; to = landing(slices[land], ask.across, from, 5); clock = 0; party = -1; }
    if (land >= 0 && seen) { clock = c.dt ? clock + dt : SPIN; turn = from + (to - from) * run(clock / SPIN); if (clock >= SPIN && party < 0) { party = t; tell(land); } }
    else if (slices.length && (o.demo || (o.paused && o.seek !== undefined))) { // a spin every eleven seconds, worked out from the clock alone
      const n = Math.floor(t / 11), pick = (q: number) => Math.floor(c.hash(q, 3) * slices.length), stop = (q: number) => landing(slices[pick(q)], 0.25 + 0.5 * c.hash(q, 4), q * 7 * TAU, 0), k = (t - n * 11 - 1) / SPIN; turn = c.mix(stop(n), stop(n + 1), run(k)); party = k >= 1 ? n * 11 + 1 + SPIN : -1; clock = (k * SPIN);
    } else turn = t * 0.16;
    const now = `${tall}/${z}/${cols}/${rows}`; place(tall, z, turn, cx, cy, now !== shape); shape = now;
    const rate = dt ? Math.abs(turn - was) / dt : 0, moving = rate > 0.4, joy = party >= 0 ? t - party : -1, C = [rgb(o.first), rgb(o.second), rgb(o.third), CREAM];
    // The pointer is knocked aside by each peg, and springs back.
    const lean = ((((TOP - turn) % TAU) + TAU) % TAU), near = slices.reduce((m, s) => { const d = (s.from - lean + TAU) % TAU; return Math.min(m, d); }, TAU); flap += ((moving || rate > 0.02) && near < 0.09 ? (0.5 * (1 - near / 0.09) - flap) * 0.6 : -flap * 0.35);

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = (((x + 0.5) / cols - 0.5) * wide - cx) / z, v = ((y + 0.5) / rows - cy) / z, d = Math.hypot(u, v), a = Math.atan2(v, u);
      // Behind: broad rays turning slowly, brightest near the wheel.
      const ray = Math.sin(a * 9 + t * 0.12) > 0 ? 1 : 0.45, glow = Math.exp(-Math.max(0, d - R) * 2.6); put(i, 0.03 + 0.26 * glow * ray * (joy >= 0 ? 1.25 : 1), [c.mix(70, 226, glow), c.mix(38, 92, glow), c.mix(86, 74, glow)], 1, 1);
      if (Math.abs(u) < 0.05 + 0.1 * Math.max(0, v - 0.2) && v > 0.3) put(i, 0.3 + 0.35 * Math.exp(-(((u + 0.02) / 0.018) ** 2)), [148, 84, 58], 1, 0.9); // the post
      const sh = Math.hypot(u - 0.02, v - 0.03); if (d > R + 0.05 && sh < R + 0.06) lum[i] *= 0.3;
      if (d < R + 0.05 && d > R) { // the rim, and its bulbs: they chase while it turns and all blink for a win
        const n = ((a / TAU) * 28 + 28) % 1, q = Math.floor(((a / TAU) * 28 + 28) % 28), bulb = Math.hypot((n - 0.5) * (TAU / 28) * (R + 0.025), d - R - 0.025), lit = joy >= 0 && joy < 3 ? Math.floor(t * 6) % 2 === q % 2 : (q + Math.floor(t * (moving ? 12 : 3))) % 4 === 0;
        put(i, 0.32 + 0.25 * Math.max(0, -v / d) + (d > R + 0.044 ? 0.25 : 0), [156, 52, 48], 1, 0.4); const halo = lit ? Math.exp(-((bulb / 0.02) ** 2)) : 0; if (bulb < 0.0125) put(i, lit ? 1 : 0.55, lit ? [255, 244, 206] : [196, 150, 96], 1, 0.2, 1); else if (halo > 0.2) put(i, 0.4 + 0.5 * halo, GOLD, 1, 0.3, 1); continue;
      }
      if (d <= R) {
        const la = (((a - turn) % TAU) + TAU) % TAU; let q = slices.length - 1; while (q > 0 && la < slices[q].from) q--; const s = slices[q]; if (!s) { put(i, 0.3, CREAM); continue; }
        const edge = Math.min(la - s.from, s.from + s.size - la) * d, sheen = Math.max(0, Math.cos(a + 2.3)) ** 6 + 0.55 * Math.max(0, Math.cos(a - 0.9)) ** 8, hit = joy >= 0 && la > 0 && q === slices.findIndex((w) => lean >= w.from && lean < w.from + w.size), dim = joy >= 0 && !hit ? 0.7 : 1;
        put(i, (0.6 + 0.16 * (d / R) + 0.16 * sheen + (hit ? 0.12 + 0.1 * Math.sin(t * 8) : 0)) * dim, C[s.tint], s.tint === 3 ? 0.98 : 1, 0.4);
        if (edge < 0.0035 && slices.length > 1) put(i, 0.9 * dim, CREAM, 1, 0.35);
        if (d > R - 0.018) lum[i] *= 0.62;
        if (Math.hypot(edge, d - R + 0.017) < 0.0085 && slices.length > 1) put(i, 1, [240, 244, 250], 1, 0.2, 1); // pegs
        if (d < 0.082) { const star = d < 0.04 + 0.02 * Math.cos((a - turn) * 5), l = d > 0.071 ? 0.95 : star ? 1 : 0.42 + 0.3 * Math.max(0, Math.cos(a + 2.3)); put(i, l, star ? [255, 250, 236] : d > 0.071 ? GOLD : [176, 60, 50], 1, 0.15, star ? 1 : 0); }
      }
    }
    // The pointer, hung from the top.
    const px = cx, py = cy - (R + 0.062) * z, ca = Math.cos(-flap), sa = Math.sin(-flap);
    for (let y = Math.max(0, Math.floor((py - 0.05 * z) * rows)); y < Math.min(rows, (py + 0.14 * z) * rows); y++) for (let x = Math.max(0, Math.floor(((px - 0.1) / wide + 0.5) * cols)); x < Math.min(cols, ((px + 0.1) / wide + 0.5) * cols); x++) {
      const X = (((x + 0.5) / cols - 0.5) * wide - px) / z, Y = ((y + 0.5) / rows - py) / z, u = X * ca + Y * sa, v = -X * sa + Y * ca, w = v < 0 ? Math.sqrt(Math.max(0, 0.034 ** 2 - v * v)) : 0.034 * (1 - v / 0.098); if (v < -0.034 || v > 0.098 || Math.abs(u) > w) continue;
      const i = y * cols + x; put(i, u < 0 ? 1 : 0.74, CREAM, 1, 0.05, 1);
    }
    // Paper strips for a win, thrown up from the hub.
    if (joy >= 0 && joy < 3.6) for (let q = 0; q < 90; q++) {
      const e = joy - 0.15 * c.hash(q, 1), dir = TOP + (c.hash(q, 2) - 0.5) * 4.4, sp = 0.7 + 0.9 * c.hash(q, 3), drag = (1 - Math.exp(-e * 1.8)) / 1.8, X = Math.cos(dir) * (0.1 + sp * drag * 1.3), Y = Math.sin(dir) * (0.1 + sp * drag) + 0.2 * e * e, fade = c.clamp((3.5 - e) / 0.8); if (e < 0 || fade <= 0) continue;
      const turnOver = Math.abs(Math.cos(e * (5 + 6 * c.hash(q, 4)) + q)); for (let k = -1; k <= 1; k++) { const x = Math.floor(((X * z + cx + k * 0.007 * Math.cos(q + e * 3)) / wide + 0.5) * cols), y = Math.floor((cy + Y * z + k * 0.007 * Math.sin(q + e * 3)) * rows); if (x >= 0 && y >= 0 && x < cols && y < rows) put(y * cols + x, (0.35 + 0.65 * turnOver) * fade * (!tall && x / cols > 0.58 ? 0.3 : 1), C[q % 4], 1, 0.05, 1); }
    }
    if (c.paper) onPaper(c); else trim(c);
  };
}

export default function PrizeWheel(props: PrizeWheelProps) {
  const p = { ...defaults, ...props } as Live, slices = useMemo(() => slicesOf(p.options), [p.options]);
  const latest = useRef(p), cut = useRef(slices), ask = useRef({ n: 0, index: 0, across: 0.5 }), root = useRef<HTMLDivElement>(null), [state, setState] = useState<"ready" | "turning" | number>("ready");
  useEffect(() => { latest.current = p; cut.current = slices; });
  const field = useMemo(() => {
    const draw = createField();
    const tell = (index: number) => { setState(index); const s = cut.current[index]; if (s) latest.current.onResult?.(s.label, index); };
    return (c: FieldContext) => draw(c, latest.current, cut.current, ask.current, tell, (tall, z, turn, cx, cy, fresh) => {
      const el = root.current; if (!el) return; const names = el.querySelector<HTMLElement>("[data-names]"); if (names) names.style.rotate = `${turn}rad`;
      if (!fresh) return; const words = el.querySelector<HTMLElement>("[data-words]"); if (words) Object.assign(words.style, tall ? TALL : WIDE);
      if (names) Object.assign(names.style, { width: `${R * 2 * z * 100}cqh`, left: `calc(50% + ${cx * 100}cqh)`, top: `${cy * 100}%`, fontSize: `${3.7 * z}cqh` });
    });
  }, []);
  const spin = () => {
    if (state === "turning" || !slices.length || (typeof state === "number" && !p.repeat)) return;
    const [a, b] = crypto.getRandomValues(new Uint32Array(2)), told = slices.findIndex((s) => s.label.toLowerCase() === p.result.trim().toLowerCase()), at = (a / 2 ** 32) * TAU, index = told >= 0 ? told : Math.max(0, slices.findIndex((s) => at < s.from + s.size));
    ask.current = { n: ask.current.n + 1, index, across: 0.2 + 0.6 * (b / 2 ** 32) }; setState("turning");
  };
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const got = typeof state === "number" ? slices[state] : undefined;
  return (
    <div ref={root} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      {/* The prizes are real text, turned with the wheel. */}
      <div data-names aria-hidden onClick={spin} style={{ position: "absolute", aspectRatio: "1", width: `${R * 200}cqh`, left: "calc(50% - 36cqh)", top: "50%", translate: "-50% -50%", borderRadius: "50%", cursor: state === "turning" ? "default" : "pointer", fontFamily: "ui-sans-serif, system-ui, sans-serif", fontSize: "3.7cqh", fontWeight: 700, letterSpacing: "-0.01em" }}>
        {slices.map((s, q) => <span key={q} style={{ position: "absolute", left: "50%", top: "50%", width: "46%", paddingRight: "3.5%", boxSizing: "border-box", textAlign: "right", transformOrigin: "0 50%", transform: `translateY(-50%) rotate(${s.from + s.size / 2}rad)`, whiteSpace: "nowrap", lineHeight: 1, color: "#FFFFFF", textShadow: "0 0 5px #1A0C0A, 0 0 3px #1A0C0A, 0 0 2px #1A0C0A" }}>{s.label}</span>)}
      </div>
      <div data-words style={{ position: "absolute", display: "flex", flexDirection: "column", gap: "clamp(4px, 1cqw, 12px)", pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", lineHeight: 1.2, color: p.transparent ? "currentColor" : "#F7F2E8", textShadow: p.transparent ? undefined : "0 0 8px #000, 0 0 3px #000", ...WIDE } as CSSProperties}>
        <p role="status" style={{ margin: 0, fontSize: "clamp(15px, 3.3cqw, 38px)", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.1, textWrap: "balance" }}>{got ? `${p.won} ${got.label}` : p.title}</p>
        {p.note && !got && <p style={{ margin: 0, fontSize: "clamp(11px, 1.6cqw, 17px)", opacity: 0.82, lineHeight: 1.35 }}>{p.note}</p>}
        {(!got || p.repeat) && <button type="button" onClick={spin} aria-disabled={state === "turning"} style={{ pointerEvents: "auto", marginTop: "clamp(2px, 0.6cqw, 8px)", padding: "0.45em 1.1em", minHeight: 28, border: 0, borderRadius: 8, background: p.second, color: "#17120E", font: "inherit", fontSize: "clamp(11px, 1.5cqw, 16px)", fontWeight: 600, textShadow: "none", cursor: "pointer" }}>{got ? p.again : p.action}</button>}
        <ul style={{ position: "absolute", width: 1, height: 1, margin: 0, padding: 0, overflow: "hidden", clipPath: "inset(50%)" }}>{slices.map((s, q) => <li key={q}>{s.label}, {Math.round((s.size / TAU) * 100)}% chance</li>)}</ul>
      </div>
    </div>
  );
}
