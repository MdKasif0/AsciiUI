"use client";
// AsciiUI · Jelly raid · https://asciiui.site/animations/jelly-raid
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "jelly-raid",
  name: "Jelly raid",
  job: "Interaction and states",
  use: "A small game: hold off a wave of alien jellies",
  description: "Alien jellies drift down in a rippling swarm, and some peel off and dive. Steer the lamp boat with the arrow keys, a mouse or a finger, and light them up. It plays itself until someone presses Play, so it works as a moving picture too. Reports the score to your page. For 404s, offline screens, long waits and launch pages with a secret.",
  tags: ["game", "aliens", "arcade", "jellyfish", "404", "offline", "interactive", "easter egg"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 3.2,
  loopSeconds: 24,
  fps: 60,
  layers: ["Deep water", "Jellies and boat"],
} as const;

export type JellyRaidProps = PieceProps & {
  /** Boats to start with, 1 to 5. */
  lives?: number;
  /** How hard it is, 0.5 (gentle) to 2. */
  difficulty?: number;
  /** The words on the button. */
  playLabel?: string;
  /** Show the Play button, the score and the keys. Off leaves the self-playing picture. */
  playable?: boolean;
  /** The boat and its light. */
  lamp?: string;
  /** Called whenever the score changes in a visitor's game. */
  onScore?: (score: number) => void;
  /** Called once when the last boat is lost. */
  onGameOver?: (score: number) => void;
  ariaLabel?: string;
};

export const defaults = { lives: 3, difficulty: 1, playLabel: "Play", playable: true, lamp: "#FFD36B" };

type Live = JellyRaidProps & typeof defaults;
type Jelly = { row: number; col: number; x: number; y: number; dive: number; from: number; hit: number };
type Dot = { x: number; y: number; vx: number; vy: number; age: number; kind: number };
type Input = { left: boolean; right: boolean; fire: boolean; aim: number | null };
type Hud = { mode: "demo" | "play" | "over"; score: number; lives: number; wave: number };

/** Under the default look: all in Round dots, the jellies and the boat on their own layer, so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge; 3px on a phone, so a jelly keeps its eyes. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 }, SMALL = { ...CELLS, fontSize: 5 };
const STEP = 1 / 60, DEMO = 24, ROWS = 3, COLS = 6, BOAT_Y = 0.885, TAU = Math.PI * 2, KINDS = [[255, 122, 168], [150, 134, 255], [94, 226, 214]];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };

/** The whole game, in stage heights, with x from the middle. Fixed steps and hashed chance: the same play always gives the same game. */
function createGame(hash: FieldContext["hash"], lives: number, hard: number, across: number) {
  const many = Math.max(3, Math.min(COLS, Math.floor((across * 1.5) / 0.115))); // fewer in a row on a narrow stage
  const s = { time: 0, x: 0, v: 0, cool: 0, safe: 0, lives, score: 0, wave: 0, over: false, jellies: [] as Jelly[], shots: [] as Dot[], stings: [] as Dot[], sparks: [] as Dot[], born: 0, n: 0 };
  const burst = (x: number, y: number, kind: number, n: number) => { for (let q = 0; q < n; q++) { const a = (q / n) * TAU + hash(s.n, q), v = 0.12 + 0.3 * hash(q, s.n, 2); s.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, kind }); } s.n++; };
  const spawn = () => { s.wave++; s.born = s.time; s.jellies = []; for (let row = 0; row < ROWS; row++) for (let col = 0; col < many; col++) s.jellies.push({ row, col, x: 0, y: -0.3, dive: -1, from: 0, hit: -1 }); };
  spawn();
  const step = (input: Input, half: number) => {
    const dt = STEP, pace = hard * (1 + 0.14 * (s.wave - 1)), age = s.time - s.born; s.time += dt;
    // The boat: keys push it, a pointer pulls it; both with a little glide.
    const want = input.aim !== null ? Math.max(-1.5, Math.min(1.5, (input.aim - s.x) * 12)) : (input.right ? 1 : 0) * 0.95 - (input.left ? 1 : 0) * 0.95;
    s.v += (want - s.v) * Math.min(1, dt * 14); s.x = Math.max(-half + 0.07, Math.min(half - 0.07, s.x + s.v * dt));
    s.cool -= dt; s.safe -= dt;
    if (input.fire && s.cool <= 0 && !s.over) { s.cool = 0.24; s.shots.push({ x: s.x, y: BOAT_Y - 0.055, vx: 0, vy: -1.05, age: 0, kind: 0 }); }
    // The swarm: rows on a rippling curve that swings, breathes and sinks; now and then one dives at the boat.
    const gap = Math.min(0.2, (half * 1.5) / many), swing = half * 0.3 * Math.sin(age * 0.75 * pace), sink = Math.min(0.2, age * 0.006 * pace), enter = Math.min(1, age / 1.4), drop = (1 - enter) ** 2 * 0.7;
    for (const j of s.jellies) {
      const ph = age * 1.9 + j.col * 0.8 + j.row * 0.9, home = { x: (j.col - (many - 1) / 2) * gap * (1 + 0.1 * Math.sin(age * 0.9)) + swing + (j.row % 2 ? gap * 0.25 : -gap * 0.25), y: 0.15 + j.row * 0.125 + 0.035 * Math.sin(ph) + sink - drop };
      if (j.dive >= 0) {
        j.dive += dt * 0.42 * pace; const k = j.dive, loop = Math.sin(k * Math.PI);
        if (k >= 1) j.dive = -1; else { const tx = j.from; j.x = home.x + (tx - home.x) * loop + 0.09 * Math.sin(k * TAU * 1.5); j.y = home.y + (1.0 - home.y) * loop ** 1.4; continue; }
      }
      j.x = home.x; j.y = home.y;
      if (enter === 1 && hash(Math.floor(s.time * 60), j.row * 9 + j.col, 5) < 0.00055 * pace && s.jellies.filter((o) => o.dive >= 0).length < 2 + s.wave / 2) { j.dive = 0; j.from = s.x; }
      if (enter === 1 && hash(Math.floor(s.time * 60), j.row * 9 + j.col, 6) < 0.0009 * pace) s.stings.push({ x: j.x, y: j.y + 0.05, vx: (s.x - j.x) * 0.12, vy: 0.34 + 0.06 * pace, age: 0, kind: j.row });
    }
    for (const l of [s.shots, s.stings, s.sparks]) for (const d of l) { d.x += d.vx * dt; d.y += d.vy * dt; d.age += dt; }
    for (const d of s.sparks) { d.vx *= 0.96; d.vy *= 0.96; }
    for (const q of s.shots) for (const j of s.jellies) if (q.age < 9 && Math.hypot((q.x - j.x) * 1.05, q.y - j.y) < 0.05) { q.age = 9; j.hit = 1; s.score += j.dive >= 0 ? 30 : 10; burst(j.x, j.y, j.row, 16); }
    s.jellies = s.jellies.filter((j) => j.hit < 0);
    if (s.safe <= 0 && !s.over) {
      const hurt = s.stings.find((d) => Math.hypot(d.x - s.x, d.y - BOAT_Y) < 0.042) ?? s.jellies.find((j) => Math.hypot(j.x - s.x, j.y - BOAT_Y) < 0.07);
      if (hurt) { s.lives--; s.safe = 2.2; burst(s.x, BOAT_Y, 3, 30); s.stings = []; if (s.lives <= 0) s.over = true; }
    }
    s.shots = s.shots.filter((d) => d.age < 2 && d.y > -0.05); s.stings = s.stings.filter((d) => d.y < 1.05); s.sparks = s.sparks.filter((d) => d.age < 0.8);
    if (!s.jellies.length && !s.over) spawn();
  };
  /** The self-player: lines up with the nearest jelly and steps out of the way of stings. */
  const pilot = (): Input => {
    let aim = 0, best = 9;
    for (const j of s.jellies) { const d = Math.abs(j.x - s.x) - j.y * 0.25; if (d < best) { best = d; aim = j.x + 0.05 * Math.cos(s.time * 0.75); } }
    for (const d of s.stings) if (d.y > 0.55 && Math.abs(d.x - s.x) < 0.09) aim = s.x + (d.x > s.x ? -0.2 : 0.2);
    return { left: false, right: false, fire: Math.abs(aim - s.x) < 0.07, aim };
  };
  return { s, step, pilot };
}

function createField() {
  let demo: ReturnType<typeof createGame> | null = null, game: ReturnType<typeof createGame> | null = null, run = 0, owed = 0, size = 0, shown = "";
  return (c: FieldContext, o: Live, input: Input, start: number, hud: (h: Hud) => void) => {
    const { cols, rows, t, aspect, lum, r, g, b, layer, depth } = c, wide = aspect * (cols / rows), half = Math.min(1.05, wide / 2);
    if (start !== run) { run = start; owed = 0; game = start ? createGame(c.hash, Math.round(c.clamp(o.lives, 1, 5)), c.clamp(o.difficulty, 0.5, 2), half) : null; }
    let G = game;
    if (G) { owed = Math.min(0.1, owed + c.dt); while (owed >= STEP) { G.step(input, half); owed -= STEP; } }
    else {
      // Nobody playing: the demo is worked out from the clock alone, so any moment can be sought to.
      const at = t % DEMO; if (!demo || size !== half || demo.s.time > at + STEP) { size = half; demo = createGame(c.hash, 9, 1, half); }
      while (demo.s.time + STEP <= at) demo.step(demo.pilot(), half);
      G = demo;
    }
    const s = G.s, mode = !game ? "demo" : s.over ? "over" : "play", now = `${mode}|${s.score}|${s.lives}|${s.wave}`;
    if (now !== shown) { shown = now; hud({ mode, score: s.score, lives: s.lives, wave: s.wave }); }
    const L = rgb(o.lamp), px = (x: number) => ((x + wide / 2) / wide) * cols, flick = 0.94 + 0.06 * Math.sin(t * 13);

    // Deep water: lighter near the top, the boat's beam, drifting motes.
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows, up = BOAT_Y - v, cone = up > 0 && !s.over ? Math.exp(-(((u - s.x) / (0.03 + up * 0.17)) ** 2)) * (0.22 - 0.16 * up) * flick : 0, ray = c.clamp(Math.sin(u * 5 + v * 1.6 + t * 0.25) * Math.sin(u * 2.3 - t * 0.17)) * (1 - v) ** 2 * 0.16, bed = c.smoothstep(0.93, 0.97, v + 0.012 * Math.sin(u * 9));
      const w = c.clamp(cone * 4);
      lum[i] = 0.035 + ray + cone + bed * 0.16; r[i] = c.mix(22 + 20 * bed, L[0], w); g[i] = c.mix(58 + 40 * ray, L[1], w); b[i] = c.mix(104 + 60 * ray, L[2], w); layer[i] = 0; depth[i] = 0.9;
    }
    const put = (x: number, y: number, l: number, C: readonly number[], k = 1) => { if (x < 0 || y < 0 || x >= cols || y >= rows) return; const i = (y | 0) * cols + (x | 0); if (l < lum[i] && layer[i]) return; lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; layer[i] = 1; depth[i] = 0.2; };
    for (let q = 0; q < 70; q++) { const z = 0.4 + 0.6 * c.hash(q, 1), y = (c.hash(q, 2) + t * 0.035 * z) % 1, x = (c.hash(q, 3) + 0.012 * Math.sin(t * 0.6 + q)) % 1; const i = Math.floor(y * rows) * cols + Math.floor(x * cols); if (lum[i] < 0.3) { lum[i] = 0.18 + 0.3 * z; r[i] = 110; g[i] = 168; b[i] = 200; } }

    // The jellies: a glassy bell that pulses, two eyes, a frilled rim and trailing arms.
    for (const j of s.jellies) {
      const C = KINDS[j.row % 3], beat = Math.sin(t * 5 + j.col * 1.3 + j.row), W = 0.046 * (1 + 0.1 * beat), H = 0.048 * (1 - 0.12 * beat), lean = j.dive >= 0 ? 0.5 * Math.cos(j.dive * Math.PI) : 0;
      for (let y = Math.floor((j.y - 0.06) * rows); y <= (j.y + 0.085) * rows; y++) for (let x = Math.floor(px(j.x - 0.07)); x <= px(j.x + 0.07); x++) {
        const v = (y + 0.5) / rows - j.y, u = ((x + 0.5) / cols - 0.5) * wide - j.x + lean * v * 0.5, rim = 0.012 + 0.006 * Math.cos((u / W) * 11), d = Math.hypot(u / W, v < 0 ? v / H : (v / rim) * 0.9);
        if (d < 1) {
          const eye = Math.min(Math.hypot(u - 0.016, v + 0.009), Math.hypot(u + 0.016, v + 0.009)), sh = Math.hypot(u / W + 0.4, v / H + 0.6) < 0.22;
          if (eye < 0.0105) put(x, y, eye < 0.005 ? 1 : 0.1, eye < 0.005 ? [255, 255, 255] : C, eye < 0.005 ? 1 : 0.25);
          else put(x, y, sh ? 1 : 0.42 + 0.5 * d ** 3, sh ? [255, 255, 255] : C, 0.62 + 0.38 * d);
        } else if (v > 0 && v < 0.078) for (let q = -1.5; q <= 1.5; q++) { const ax = q * 0.019 + 0.011 * Math.sin(v * 75 - t * 7 + q * 2 + j.col); if (Math.abs(u - ax) < Math.max(0.0035, (0.5 * wide) / cols)) put(x, y, 0.75 * (1 - v / 0.09), C, 0.8); }
      }
    }
    // Light bolts, stings and sparks.
    for (const d of s.shots) for (let q = 0; q < 5; q++) put(px(d.x), (d.y + q * 0.011) * rows, 1 - q * 0.17, q ? L : [255, 255, 255]);
    for (const d of s.stings) for (let q = 0; q < 4; q++) put(px(d.x + 0.007 * Math.sin(d.age * 20 - q)), (d.y - q * 0.011) * rows, 0.95 - q * 0.2, KINDS[d.kind % 3]);
    for (const d of s.sparks) put(px(d.x), d.y * rows, 1 - d.age / 0.8, d.kind === 3 ? L : KINDS[d.kind % 3], 1);
    // The lamp boat: a round hull with a bright port, fins and a lamp on top. It blinks while it can't be hurt.
    if (!s.over && !(s.safe > 0 && Math.floor(s.safe * 9) % 2)) for (let y = Math.floor((BOAT_Y - 0.06) * rows); y < Math.min(rows, (BOAT_Y + 0.045) * rows); y++) for (let x = Math.floor(px(s.x - 0.09)); x <= px(s.x + 0.09); x++) {
      const u = ((x + 0.5) / cols - 0.5) * wide - s.x - s.v * 0.012 * ((BOAT_Y - (y + 0.5) / rows) / 0.04), v = (y + 0.5) / rows - BOAT_Y, hull = Math.hypot(u / 0.056, v / 0.032), fin = Math.abs(u) > 0.04 && Math.abs(u) < 0.074 && Math.abs(v - 0.006) < 0.022 * ((Math.abs(u) - 0.03) / 0.044), port = Math.hypot(u, v), lamp = Math.hypot(u, v + 0.043), neck = Math.abs(u) < 0.008 && v < -0.02 && v > -0.04;
      if (lamp < 0.0125) put(x, y, 1, [255, 255, 255]); else if (port < 0.016) put(x, y, 1, [255, 250, 226]); else if (port < 0.022) put(x, y, 0.2, L, 0.3); else if (hull < 1) put(x, y, 0.5 + 0.45 * c.clamp(0.6 - v * 16 - u * 4), L, 0.75 + 0.25 * c.clamp(0.5 - v * 18)); else if (fin || neck) put(x, y, 0.55, L, 0.62);
    }
  };
}

export default function JellyRaid(props: JellyRaidProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), root = useRef<HTMLDivElement>(null), input = useRef<Input>({ left: false, right: false, fire: false, aim: null }), start = useRef(0), was = useRef(0);
  const [hud, setHud] = useState<Hud>({ mode: "demo", score: 0, lives: p.lives, wave: 1 });
  useEffect(() => { latest.current = p; });
  const [small, setSmall] = useState(false);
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
    return (c: FieldContext) => draw(c, latest.current, input.current, start.current, setHud);
  }, []);
  const release = () => { input.current = { left: false, right: false, fire: false, aim: null }; };
  const play = () => {
    release(); start.current++; was.current = 0; root.current?.focus({ preventScroll: true });
    // Pressing Play is asking for motion: start a stage that reduced motion, or its own Pause button, has stopped.
    root.current?.querySelector<HTMLButtonElement>('button[aria-label="Play animation"]')?.click();
  };
  const quit = () => { release(); start.current = 0; };
  const key = (e: KeyboardEvent, down: boolean) => {
    if (hud.mode !== "play" || e.target !== root.current) return;
    const k = e.key.toLowerCase(), i = input.current;
    if (k === "arrowleft" || k === "a") i.left = down; else if (k === "arrowright" || k === "d") i.right = down; else if (k === " ") i.fire = down; else if (k === "escape" && down) quit(); else return;
    if (k !== "escape") i.aim = null;
    e.preventDefault();
  };
  const aim = (e: PointerEvent) => { if (hud.mode !== "play") return; const q = root.current!.getBoundingClientRect(); input.current.aim = ((e.clientX - q.left) / q.width - 0.5) * (q.width / q.height); input.current.fire = true; };
  const stage = pieceStage(p, meta.defaultPreset), playing = hud.mode === "play", font = "ui-sans-serif, system-ui, sans-serif";
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div ref={root} tabIndex={playing ? 0 : -1} role="group" aria-label={playing ? "Jelly raid. Arrow keys steer, space fires, Escape stops." : "Jelly raid, a small game"} className={p.className}
      onKeyDown={(e) => key(e, true)} onKeyUp={(e) => key(e, false)} onPointerMove={aim} onPointerDown={aim} onPointerLeave={() => { if (playing) { input.current.fire = false; input.current.aim = null; } }} onBlur={release}
      style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size", touchAction: playing ? "none" : undefined, outlineOffset: 2 }}>
      <AsciiStage {...stage} {...(small ? SMALL : CELLS)} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "Glowing alien jellies drifting down on a small boat with a lamp"} />
      {p.playable && hud.mode !== "demo" && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, display: "flex", justifyContent: "space-between", padding: "clamp(8px, 2cqw, 20px)", pointerEvents: "none", color: p.transparent ? "currentColor" : "#F4F1EA", fontFamily: "ui-monospace, Menlo, monospace", fontSize: "clamp(12px, 2cqw, 18px)", fontVariantNumeric: "tabular-nums" }}>
          <span>Score {hud.score}</span><span>Wave {hud.wave}</span><span>Boats {hud.lives}</span>
        </div>
      )}
      {p.playable && !playing && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: "clamp(8px, 3cqw, 28px)", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, fontFamily: font, color: p.transparent ? "currentColor" : "#F4F1EA" }}>
          {hud.mode === "over" && <p role="status" style={{ margin: 0, fontSize: "clamp(14px, 2.6cqw, 26px)", fontWeight: 600, textShadow: p.transparent ? undefined : "0 0 8px #000" }}>Game over. You scored {hud.score}.</p>}
          <button type="button" onClick={play} style={{ padding: "0.6em 1.4em", minHeight: 40, border: 0, borderRadius: 8, background: p.lamp, color: "#141210", font: "inherit", fontSize: "clamp(12px, 1.8cqw, 16px)", fontWeight: 600, cursor: "pointer" }}>{hud.mode === "over" ? "Play again" : p.playLabel}</button>
        </div>
      )}
    </div>
  );
}
