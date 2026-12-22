"use client";
// AsciiUI · Crane stack · https://asciiui.site/animations/crane-stack
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "crane-stack",
  name: "Crane stack",
  job: "Interaction and states",
  use: "A one-button game: stack the floors, build the tower",
  description: "A crane swings a floor over your tower. Drop it with a tap, a click or the space bar: what hangs over the edge breaks off, a perfect drop keeps its width, and the city falls away below. It builds by itself until someone presses Play. Reports the score to your page. For 404s, coming soon and maintenance pages, queues and launches.",
  tags: ["game", "stack", "blocks", "tower", "crane", "building", "404", "coming soon", "maintenance", "interactive"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 16.2,
  loopSeconds: 24,
  fps: 60,
  layers: ["Sky and city", "Tower and crane"],
} as const;

export type CraneStackProps = PieceProps & {
  /** How fast the crane swings, 0.5 (gentle) to 2. */
  difficulty?: number;
  /** The words on the button. */
  playLabel?: string;
  /** Show the Play button, the score and the keys. Off leaves the self-playing picture. */
  playable?: boolean;
  /** The first floor's colour; the ones above move round the colour wheel from it. */
  tower?: string;
  crane?: string;
  /** Called whenever the score changes in a visitor's game. */
  onScore?: (score: number) => void;
  /** Called once when a floor misses the tower. */
  onGameOver?: (score: number) => void;
  ariaLabel?: string;
};

export const defaults = { difficulty: 1, playLabel: "Play", playable: true, tower: "#FF7A59", crane: "#FFD04A" };

type Live = CraneStackProps & typeof defaults;
type Floor = { x: number; w: number; id: number };
type Bit = Floor & { y: number; vx: number; vy: number; a: number; va: number };
type Hud = { mode: "demo" | "play" | "over"; score: number; perfect: number };

/** Under the default look: everything in Round dots, the tower on its own layer so a style list can set it apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 }, SMALL = { fontSize: 20 / 3, minCols: 60, maxCols: 240 };
/** A floor's height, the first one's width, the ground, how high the floor hangs, and the game's clock. All in stage heights. */
const TALL = 0.085, WIDE = 0.46, GROUND = 0.88, HANG = 0.245, STEP = 1 / 120, DEMO = 24, EXACT = 0.014;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** A colour moved round the wheel by some degrees, keeping its strength. */
const turned = (C: number[], deg: number) => { const a = (deg * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a), k = (1 - cs) / 3, s = Math.sqrt(1 / 3) * sn; return [C[0] * (cs + k) + C[1] * (k - s) + C[2] * (k + s), C[0] * (k + s) + C[1] * (cs + k) + C[2] * (k - s), C[0] * (k - s) + C[1] * (k + s) + C[2] * (cs + k)].map((v) => Math.min(255, Math.max(40, v))); };

/** The whole game, moved on in even steps, so the same drops always give the same tower. */
function createGame(hard: number, swing: number, base: number) {
  const s = { time: 0, floors: [{ x: 0, w: base, id: 0 }] as Floor[], bits: [] as Bit[], fall: null as null | { x: number; y: number; v: number }, phase: -1.2, lift: 0, wait: 0, over: false, perfect: 0, flash: 9, thud: 9 };
  const top = () => s.floors[s.floors.length - 1], hook = () => swing * Math.sin(s.phase), rest = () => GROUND - (s.floors.length + 1) * TALL + s.lift;
  const step = (drop: boolean) => {
    s.time += STEP; s.flash += STEP; s.thud += STEP; s.wait -= STEP; s.phase += STEP * hard * Math.min(3.4, 1.7 + s.floors.length * 0.07);
    // The view climbs with the tower.
    const want = Math.max(0, (s.floors.length - 4) * TALL); s.lift += (want - s.lift) * Math.min(1, STEP * 4);
    for (const q of s.bits) { q.vy += 1.9 * STEP; q.y += q.vy * STEP; q.x += q.vx * STEP; q.a += q.va * STEP; } s.bits = s.bits.filter((q) => q.y < 1.6);
    if (s.over) return;
    if (drop && !s.fall && s.wait <= 0) s.fall = { x: hook(), y: HANG, v: 0.15 };
    if (!s.fall) return;
    s.fall.v += 5.2 * STEP; s.fall.y += s.fall.v * STEP; if (s.fall.y < rest()) return;
    const under = top(), off = s.fall.x - under.x, id = under.id + 1, left = under.w - Math.abs(off); s.thud = 0; s.wait = 0.28;
    if (left <= 0.012) { s.bits.push({ x: s.fall.x, y: rest() + TALL / 2, w: under.w, id, vx: Math.sign(off) * 0.25, vy: 0.1, a: 0, va: Math.sign(off) * 2.4 }); s.over = true; }
    else if (Math.abs(off) < EXACT) { s.perfect++; s.flash = 0; s.floors.push({ x: under.x, w: Math.min(base, under.w + (s.perfect > 2 ? 0.02 : 0)), id }); }
    else { s.perfect = 0; s.floors.push({ x: under.x + off / 2, w: left, id }); s.bits.push({ x: s.fall.x + Math.sign(off) * (left / 2), y: rest() + TALL * 1.5, w: Math.abs(off), id, vx: Math.sign(off) * 0.16, vy: 0, a: 0, va: Math.sign(off) * 3.2 }); }
    s.fall = null;
  };
  /** The self-player: lets go close to the middle, a little off now and then. */
  const pilot = (hash: (a: number, b?: number) => number) => { const n = s.floors.length, miss = hash(n, 7) < 0.45 ? 0 : (hash(n, 8) - 0.5) * 0.075; return s.wait < -0.45 && Math.abs(hook() - top().x - miss) < 0.007; };
  return { s, step, pilot, hook };
}

function createField() {
  let roofs = new Float32Array(0), demo: ReturnType<typeof createGame> | null = null, game: ReturnType<typeof createGame> | null = null, run = 0, owed = 0, size = 0, shown = "";
  return (c: FieldContext, o: Live, press: { drop: boolean }, start: number, hud: (h: Hud) => void) => {
    const { cols, rows, t, aspect, lum, r, g, b, layer, depth } = c, wide = aspect * (cols / rows), first = Math.min(WIDE, wide * 0.4), swing = Math.min(0.5, wide / 2 - first * 0.32);
    if (start !== run) { run = start; owed = 0; game = start ? createGame(c.clamp(o.difficulty, 0.5, 2), swing, first) : null; press.drop = false; }
    let G = game;
    if (G) { owed = Math.min(0.1, owed + c.dt); while (owed >= STEP) { G.step(press.drop); press.drop = false; owed -= STEP; } }
    else {
      // Nobody playing: the demo is worked out from the clock alone, so any moment can be sought to.
      const at = t % DEMO; if (!demo || size !== swing || demo.s.time > at + STEP) { size = swing; demo = createGame(1, swing, first); }
      while (demo.s.time + STEP <= at) demo.step(demo.pilot(c.hash)); G = demo;
    }
    const s = G.s, score = s.floors.length - 1, mode = !game ? "demo" : s.over ? "over" : "play", now = `${mode}|${score}|${s.perfect}`; if (now !== shown) { shown = now; hud({ mode, score, perfect: s.perfect }); }
    const base = rgb(o.tower), Y = rgb(o.crane), high = c.clamp(s.lift / 1.6), shake = s.thud < 0.25 ? 0.005 * Math.sin(s.thud * 80) * (1 - s.thud * 4) : 0, one = 1 / rows, px = wide / cols;

    // The skyline's shape: one roof height per column, for the far row and the near one.
    if (roofs.length !== cols * 2) { roofs = new Float32Array(cols * 2); for (let d = 0; d < 2; d++) for (let x = 0; x < cols; x++) roofs[d * cols + x] = 0.8 + d * 0.07 - (0.12 + 0.24 * c.hash(Math.floor((((x + 0.5) / cols - 0.5) * wide + d * 0.05) / (0.1 + d * 0.035)) + 90, d, 4)) * (1 - 0.3 * d); }
    // The sky: dusk that deepens to stars as the tower climbs, with the city dropping out of view.
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows, k = c.clamp(v * 1.15 - high * 0.75), moon = Math.hypot(u + wide * 0.32, v - 0.24 - high * 0.1);
      let l = 0.08 + 0.36 * k * k, R = c.mix(40, 250, k), G0 = c.mix(48, 132, k), B = c.mix(112, 122, k), z = 0.95;
      if (c.hash(x, Math.floor(y - s.lift * rows * 0.12), 9) > 0.9935 - 0.004 * high) { l += (1 - k) * (0.3 + 0.5 * Math.sin(t * (1 + c.hash(x, 2)) + x) ** 2); R = 232; G0 = 234; B = 255; }
      if (moon < 0.062) { l = 0.92 - 0.2 * c.clamp(c.noise2(u * 26, v * 26)); R = 255; G0 = 236; B = 206; } else if (moon < 0.4) l += 0.18 * Math.exp(-moon * 9);
      for (let d = 0; d < 2; d++) {
        const roof = roofs[d * cols + x] + s.lift * (0.35 + 0.3 * d); if (v <= roof) continue;
        const S = 0.1 + d * 0.035, lot = Math.floor((u + d * 0.05) / S), at = ((((u + d * 0.05) / S) % 1) + 1) % 1;
        if (at > 0.04) { const wx = (at * 5) % 1, wy = ((v - s.lift * (0.35 + 0.3 * d)) / 0.032) % 1, win = wx > 0.3 && wx < 0.74 && Math.abs(wy) > 0.3 && Math.abs(wy) < 0.74 && c.hash(lot * 7 + Math.floor(at * 5) + 300, Math.floor((v - s.lift * (0.35 + 0.3 * d)) / 0.032) + 60, d) > 0.62; l = win ? 0.5 + 0.12 * d : 0.14 - 0.05 * d; R = win ? 255 : 92 - 26 * d; G0 = win ? 202 : 78 - 18 * d; B = win ? 128 : 132 - 34 * d; z = 0.8 - 0.1 * d; }
      }
      if (v > GROUND + s.lift) { l = 0.16 + (v < GROUND + s.lift + 0.012 ? 0.35 : 0); R = 120; G0 = 104; B = 116; z = 0.5; }
      lum[i] = c.clamp(l); r[i] = R; g[i] = G0; b[i] = B; layer[i] = 0; depth[i] = z;
    }
    const put = (x: number, y: number, l: number, C: readonly number[], k = 1, near = 0.2) => { if (x < 0 || y < 0 || x >= cols || y >= rows) return; const i = y * cols + x; l = c.clamp(l); lum[i] = l; r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; layer[i] = 1; depth[i] = near; };
    /** One floor: a slab, a row of windows, lit from the left. Turned by a as it falls. */
    const floor = (cx: number, topY: number, w: number, id: number, a = 0, glow = 0) => {
      const C = turned(base, id * 17), W = C.map((v) => c.mix(v, 255, 0.72)), ca = Math.cos(a), sa = Math.sin(a), cy = topY + TALL / 2, reach = a ? Math.hypot(w, TALL) / 2 : 0, hw = a ? reach : w / 2, hh = a ? reach : TALL / 2;
      for (let y = Math.max(0, Math.floor((cy - hh) * rows)); y <= Math.min(rows - 1, (cy + hh) * rows); y++) for (let x = Math.max(0, Math.floor(((cx - hw) / wide + 0.5) * cols)); x <= Math.min(cols - 1, ((cx + hw) / wide + 0.5) * cols); x++) {
        const dx = ((x + 0.5) / cols - 0.5) * wide - cx, dy = (y + 0.5) / rows - cy, X = dx * ca + dy * sa, V = -dx * sa + dy * ca; if (Math.abs(X) > w / 2 || Math.abs(V) > TALL / 2) continue;
        const k = X / WIDE + 0.5, q = V / TALL + 0.5, slab = q < 0.17, foot = q > 0.93, n = Math.floor(X / 0.052 + 200), wx = (((X / 0.052) % 1) + 1) % 1, win = !slab && q > 0.34 && q < 0.8 && wx > 0.2 && wx < 0.8 && w / 2 - Math.abs(X) > 0.012, on = c.hash(n, id, 5) > 0.35;
        if (win) put(x, y, on ? 0.95 : 0.2, on ? [255, 232, 166] : C, on ? 1 : 0.5); else put(x, y, (slab ? 0.92 : foot ? 0.24 : 0.62) - 0.24 * k + glow, slab || glow > 0.2 ? W : C, slab ? 1 : 0.72 + 0.28 * (1 - k));
      }
    };
    for (let q = 0; q < s.floors.length; q++) { const f = s.floors[q], y = GROUND - (q + 1) * TALL + s.lift, last = q === s.floors.length - 1; if (y < 1.05) floor(f.x, y + (last ? shake : 0), f.w, f.id, 0, last && s.flash < 0.5 ? 0.6 * (1 - s.flash * 2) : 0); }
    for (const q of s.bits) floor(q.x, q.y - TALL / 2, q.w, q.id, q.a || 0.001);
    if (s.flash < 0.6) { const f = s.floors[s.floors.length - 1], y = Math.floor((GROUND - (s.floors.length - 1) * TALL + s.lift) * rows), e = f.w / 2 + s.flash * 0.14; for (const d of [-1, 1]) for (let q = 0; q < 0.07; q += px) put(Math.floor(((f.x + d * (e - q)) / wide + 0.5) * cols), y, (1 - s.flash / 0.6) * (1 - q / 0.07), [255, 250, 226]); }

    // The crane: a lattice jib across the top, a trolley, two cables and the floor it holds.
    const jib = 0.085, deep = 0.045, hx = s.fall ? s.fall.x : G.hook(), free = !s.over && !s.fall;
    for (let y = Math.floor(jib * rows); y <= (jib + deep) * rows; y++) for (let x = 0; x < cols; x++) { const u = ((x + 0.5) / cols - 0.5) * wide, q = ((y + 0.5) / rows - jib) / deep, w = (((u / 0.075) % 1) + 1) % 1, tie = Math.abs(q - (w < 0.5 ? w * 2 : 2 - w * 2)) < 0.17; if (q < 0.17 || q > 0.8 || tie) put(x, y, q < 0.17 ? 0.95 : 0.66, Y, 1, 0.3); }
    const at = c.clamp(G.hook() * 0.72, -swing, swing), sag = s.wait > 0 ? 0.05 * Math.sin(c.clamp(1 - s.wait / 0.28) * Math.PI) : 0, hy = HANG - 0.03 - sag;
    for (let y = Math.floor((jib + deep) * rows); y < (jib + deep + 0.022) * rows; y++) for (let x = Math.floor(((at - 0.035) / wide + 0.5) * cols); x <= ((at + 0.035) / wide + 0.5) * cols; x++) put(x, y, 0.8, c.paper ? [96, 92, 104] : [240, 236, 226]);
    const line = (ax: number, ay: number, bx: number, by: number) => { const n = Math.ceil(Math.max(Math.abs(bx - ax) / px, Math.abs(by - ay) / one)) || 1; for (let q = 0; q <= n; q++) put(Math.floor(((ax + ((bx - ax) * q) / n) / wide + 0.5) * cols), Math.floor((ay + ((by - ay) * q) / n) * rows), 0.7, c.paper ? [96, 92, 104] : [232, 228, 218]); };
    const gx = G.hook(); line(at, jib + deep + 0.02, gx, hy); for (let y = Math.floor(hy * rows); y < (hy + 0.02) * rows; y++) for (let x = Math.floor(((gx - 0.014) / wide + 0.5) * cols); x <= ((gx + 0.014) / wide + 0.5) * cols; x++) put(x, y, 0.95, Y);
    const next = s.floors[s.floors.length - 1];
    if (free && s.wait <= 0) { line(gx, hy + 0.012, gx - next.w * 0.4, HANG); line(gx, hy + 0.012, gx + next.w * 0.4, HANG); floor(gx, HANG, next.w, next.id + 1); }
    if (s.fall) floor(hx, s.fall.y, next.w, next.id + 1);
    // On a light page: real colours, with ink wherever they aren't white, and only a trace of the sky.
    if (c.paper) { c.trueColour = true; for (let i = 0; i < lum.length; i++) { const l = lum[i], k = 0.3 + 0.44 * Math.min(1, l * 1.7); if (layer[i]) lum[i] = 1 - (l * Math.min(r[i], g[i], b[i]) * 0.95) / 255; else lum[i] = Math.min(1, l * 0.9); r[i] *= k; g[i] *= k; b[i] *= k; } }
  };
}

export default function CraneStack(props: CraneStackProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), root = useRef<HTMLDivElement>(null), press = useRef({ drop: false }), start = useRef(0), was = useRef(0);
  const [hud, setHud] = useState<Hud>({ mode: "demo", score: 0, perfect: 0 }), [small, setSmall] = useState(false);
  useEffect(() => { latest.current = p; });
  useEffect(() => {
    const seen = new ResizeObserver(([e]) => setSmall(e.contentRect.width < 520));
    if (root.current) seen.observe(root.current);
    return () => seen.disconnect();
  }, []);
  useEffect(() => {
    if (hud.mode === "demo") return;
    if (hud.score !== was.current) { was.current = hud.score; latest.current.onScore?.(hud.score); }
    if (hud.mode === "over") latest.current.onGameOver?.(hud.score);
  }, [hud.mode, hud.score]);
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, press.current, start.current, setHud);
  }, []);
  const play = () => {
    start.current++; was.current = 0; root.current?.focus({ preventScroll: true });
    // Pressing Play is asking for motion: start a stage that reduced motion, or its own Pause button, has stopped.
    root.current?.querySelector<HTMLButtonElement>('button[aria-label="Play animation"]')?.click();
  };
  const stage = pieceStage(p, meta.defaultPreset), playing = hud.mode === "play", colour = p.transparent ? "currentColor" : "#F4F1EA";
  const key = (e: KeyboardEvent) => {
    if (!playing || e.target !== root.current || e.repeat) return;
    if (e.key === " " || e.key === "Enter" || e.key === "ArrowDown") press.current.drop = true; else if (e.key === "Escape") start.current = 0; else return;
    e.preventDefault();
  };
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div ref={root} tabIndex={playing ? 0 : -1} role="group" aria-label={playing ? "Crane stack. Space drops the floor, Escape stops." : "Crane stack, a small game"} className={p.className}
      onKeyDown={key} onPointerDown={(e) => { if (playing && !(e.target as HTMLElement).closest("button")) press.current.drop = true; }}
      style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size", touchAction: playing ? "manipulation" : undefined, userSelect: playing ? "none" : undefined, outlineOffset: 2 }}>
      <AsciiStage {...stage} {...(small ? SMALL : CELLS)} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A crane stacking floors into a tower over a city at dusk"} />
      {p.playable && hud.mode !== "demo" && (
        <div style={{ position: "absolute", left: "clamp(10px, 3cqw, 36px)", top: "24%", pointerEvents: "none", color: colour, fontFamily: "ui-sans-serif, system-ui, sans-serif", textShadow: p.transparent ? undefined : "0 0 8px #000" }}>
          <p style={{ margin: 0, fontSize: "clamp(28px, 7cqw, 80px)", lineHeight: 1, fontWeight: 700, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.03em" }}>{hud.score}</p>
          <p style={{ margin: "4px 0 0", fontSize: "clamp(11px, 1.6cqw, 16px)" }}>{hud.perfect > 0 && playing ? `Perfect${hud.perfect > 1 ? ` × ${hud.perfect}` : ""}` : hud.score === 1 ? "floor" : "floors"}</p>
        </div>
      )}
      {p.playable && !playing && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: "clamp(8px, 3cqw, 28px)", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", color: colour }}>
          {hud.mode === "over" && <p role="status" style={{ margin: 0, fontSize: "clamp(14px, 2.6cqw, 26px)", fontWeight: 600, padding: "0.2em 0.8em", borderRadius: 8, background: p.transparent ? "rgb(255 255 255 / .86)" : "rgb(0 0 0 / .72)" }}>{`You built ${hud.score} ${hud.score === 1 ? "floor" : "floors"}.`}</p>}
          <button type="button" onClick={play} style={{ pointerEvents: "auto", padding: "0.6em 1.4em", minHeight: 40, border: 0, borderRadius: 8, background: p.crane, color: "#141210", font: "inherit", fontSize: "clamp(12px, 1.8cqw, 16px)", fontWeight: 600, cursor: "pointer" }}>{hud.mode === "over" ? "Play again" : p.playLabel}</button>
        </div>
      )}
    </div>
  );
}
