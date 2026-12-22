"use client";
// AsciiUI · Record player · https://asciiui.site/animations/record-player
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "record-player",
  name: "Record player",
  job: "Brand and content",
  use: "A turntable that plays your track, with the needle at the real place",
  description: "A record turns on a walnut deck, light sliding over its grooves, and the arm sits where the track has got to. Give it an audio file and it plays it: the button starts and stops the platter, the arm lifts and swings in, and the needle follows the music. Or drive it from your own player with playing and progress. For artists, podcasts, releases, radio, cafés and event pages.",
  tags: ["music", "audio", "vinyl", "record", "turntable", "podcast", "player", "album", "track"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 6.4,
  loopSeconds: null,
  fps: 60,
  layers: ["Deck", "Lights"],
} as const;

export type RecordPlayerProps = PieceProps & {
  /** An audio file to play. Leave it out to drive the deck yourself, or to use it as a picture. */
  src?: string;
  title?: string;
  artist?: string;
  /** From your own player: whether it is playing, and how far through, 0 to 1. */
  playing?: boolean;
  progress?: number;
  onToggle?: (playing: boolean) => void;
  /** Bands on the record. */
  tracks?: number;
  /** The record's label, and the deck's wood. */
  colour?: string;
  wood?: string;
};

export const defaults = { src: "", title: "Slow Morning", artist: "The Paper Lanterns", tracks: 5, colour: "#FF7A4D", wood: "#9A5B34" };

type Live = RecordPlayerProps & typeof defaults;

/** Under the default look: everything in Round dots, the accents on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const TAU = Math.PI * 2, R = 0.395, INNER = 0.165, LABEL = 0.135, CX = -0.36, PIVOT = [0.215, 0.165], REACH = 0.62;
const STEEL = [206, 212, 222], CREAM = [250, 236, 212];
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
  let spin = 0, rate = 0, arm = -1, lift = 1, wood = new Float32Array(0), shade = new Float32Array(0), size = "";
  return (c: FieldContext, o: Live, on: boolean, at: number, place: (tall: boolean) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c, wide = aspect * (cols / rows), tall = wide < 1.25, z = tall ? Math.min(0.98, wide / 1.12) : 1, one = 1 / (rows * z), ox = tall ? CX + 0.12 : 0, oy = tall ? 0.36 : 0.5;
    place(tall);
    // The motor gets up to speed and runs down; the arm lifts, swings, and is let down. Drawn at one moment, it is already there.
    const dt = Math.min(0.05, c.dt), to = on ? 1 : 0, near = PIVOT[0] - CX, down = PIVOT[1] - 0.5, D = Math.hypot(near, down), toward = Math.atan2(0.5 - PIVOT[1], CX - PIVOT[0]);
    const groove = c.mix(R - 0.022, INNER, c.clamp(at)), bend = Math.acos(c.clamp((D * D + REACH * REACH - groove * groove) / (2 * D * REACH), -1, 1)), play = toward - bend, rest = Math.PI * 0.5 + 0.04, goal = on ? play : rest;
    if (!dt || arm < 0) { rate = to; spin = t * 3.5; arm = goal; lift = 1 - to; }
    else { rate += (to - rate) * (1 - Math.exp(-dt * 1.8)); spin += rate * 3.5 * dt; const far = Math.abs(goal - arm); lift += ((far > 0.03 || !on ? 1 : 0) - lift) * (1 - Math.exp(-dt * 5)); if (lift > 0.6 || far < 0.03) arm += c.clamp(goal - arm, -dt * 0.75, dt * 0.75); }
    const W = rgb(o.wood), L = rgb(o.colour), ax = Math.cos(arm), ay = Math.sin(arm), cs = Math.cos(spin), sn = Math.sin(spin), key = `${cols}/${rows}`;
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    if (size !== key) {
      size = key; wood = new Float32Array(cols * rows); shade = new Float32Array(cols * rows);
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) { const u = ((x + 0.5) / cols - 0.5) * wide / z + ox, v = ((y + 0.5) / rows - oy) / z + 0.5; wood[i] = 0.62 + 0.13 * Math.sin((v + 0.05 * c.noise2(u * 1.6, v * 3)) * 120 + 5 * c.noise2(u * 2.2, v * 7)) + 0.12 * c.noise2(u * 30, v * 160); shade[i] = 0.62 + 0.42 * Math.exp(-((u + 0.35) ** 2) * 1.3 - ((v - 0.2) ** 2) * 1.6); }
    }
    const nx = PIVOT[0] + ax * REACH, ny = PIVOT[1] + ay * REACH, gap = 0.008 + 0.022 * lift;

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide / z + ox, v = ((y + 0.5) / rows - oy) / z + 0.5, sh = shade[i];
      put(i, wood[i] * sh * 0.92, W, 1, 0.8);
      const du = u - CX, dv = v - 0.5, d = Math.hypot(du, dv), a = Math.atan2(dv, du);
      // The platter: a machined rim of strobe dots, then the record.
      if (d < R + 0.075 && d > R + 0.036) { lum[i] *= 0.35 + 0.6 * ((d - R - 0.036) / 0.039); }
      if (d < R + 0.038) {
        if (d > R + 0.006) { const n = (((a - spin) / TAU) * 72 + 720) % 1, dot = Math.abs(n - 0.5) < 0.25 && d > R + 0.014 && d < R + 0.03; put(i, dot ? 0.95 : 0.34 + 0.2 * Math.max(0, Math.cos(a + 2.2)), STEEL, 1, 0.5); }
        else if (d > LABEL) {
          // Grooves: two bright fans of light that stay put while the record turns, a shiny gap between tracks, one speck to see it move by.
          const fan = Math.abs(Math.cos(a + 0.72)) ** 9 + 0.4 * Math.abs(Math.cos(a - 0.55)) ** 22, ring = Math.floor(d / Math.max(0.0055, one * 0.8)), fine = 0.7 + 0.5 * c.hash(ring, 5), band = ((d - INNER) / (R - 0.022 - INNER)) * Math.max(1, Math.round(o.tracks)), cut = band > 0.4 && band < o.tracks - 0.4 && Math.abs(band - Math.round(band)) < 0.06, run = d < INNER || d > R - 0.014, wob = 1 + 0.12 * Math.sin(a * 2 - spin * 2);
          const l = (0.12 + 0.5 * fan * fine * wob) * (cut || run ? 0.6 : 1) + (cut ? 0.16 : 0) + (d > R - 0.003 ? 0.2 : 0), warm = c.clamp(fan);
          put(i, l, [c.mix(126, 255, warm), c.mix(130, 238, warm), c.mix(156, 216, warm)], 1, 0.4);
        } else {
          // The label turns: a sun and its rays, a ring, the spindle.
          const X = du * cs + dv * sn, Y = -du * sn + dv * cs, ray = Math.cos(Math.atan2(Y, X) * 6) > 0.1, core = d < 0.05;
          if (d < 0.0095) put(i, 1, STEEL, 1, 0.2); else if (d > LABEL - 0.012) put(i, 0.86, CREAM, 1, 0.3); else put(i, core ? 0.96 : d < 0.062 ? 0.4 : ray ? 0.9 : 0.6, core ? CREAM : L, core || ray ? 1 : 0.7, 0.3, core ? 1 : 0);
        }
      }
      // Controls: a pitch slider and a power lamp.
      const px = u - 0.79, py = v - 0.27; if (!tall && Math.abs(px) < 0.03 && Math.abs(py) < 0.155) { const kn = Math.abs(py + 0.02) < 0.026; put(i, kn ? (Math.abs(py + 0.02) < 0.004 ? 1 : 0.66) : Math.abs(px) < 0.006 ? 0.04 : 0.2, kn ? STEEL : [120, 110, 108], 1, 0.5); }
      const ld = Math.hypot(u - 0.79, v - 0.065); if (!tall && ld < 0.06) { const f = ld < 0.013 ? 1 : 0.5 * Math.exp(-ld * 46), q = 0.2 + 0.8 * rate; if (f * q > 0.06) { lum[i] = c.clamp(Math.max(lum[i], f * q)); r[i] = c.mix(r[i], 255, f); g[i] = c.mix(g[i], 116, f); b[i] = c.mix(b[i], 84, f); layer[i] = 1; } }
      // The arm and its shadow, which slides away from it as it lifts.
      for (const s of [1, 0]) {
        const X0 = u - PIVOT[0] - s * gap, Y0 = v - PIVOT[1] - s * gap, al = X0 * ax + Y0 * ay, ac = -X0 * ay + Y0 * ax, pd = Math.hypot(X0, Y0), hx = u - nx - s * gap, hy = v - ny - s * gap, ha = arm + 0.38, hl = hx * Math.cos(ha) + hy * Math.sin(ha), hc = -hx * Math.sin(ha) + hy * Math.cos(ha);
        const tube = al > -0.13 && al < REACH - 0.035 && Math.abs(ac) < Math.max(0.0085, one * 0.8), weight = al > -0.15 && al < -0.075 && Math.abs(ac) < 0.03, shell = hl > -0.062 && hl < 0.018 && Math.abs(hc) < 0.0195, base = pd < 0.068;
        if (!(tube || weight || shell || base)) continue;
        if (s) { lum[i] *= 0.3; continue; }
        if (shell) put(i, hl > 0.003 ? 1 : hc < -0.008 ? 0.95 : 0.62, hl > 0.003 ? L : STEEL, 1, 0.05); else if (weight) put(i, 0.5 + 0.5 * Math.exp(-(((ac + 0.012) / 0.01) ** 2)) - (Math.abs((al / 0.02) % 1) < 0.24 ? 0.22 : 0), STEEL, 1, 0.08); else if (tube) put(i, ac < 0 ? 1 : 0.72, STEEL, 1, 0.08); else put(i, pd < 0.026 ? 0.95 : pd < 0.05 ? 0.42 : 0.72 - 0.2 * (X0 + Y0) * 10, STEEL, 1, 0.2);
      }
      // Room for the words: the wood darkens under them, so they read in every style.
      const q = tall ? c.smoothstep(0.74, 0.8, (y + 0.5) / rows) : c.smoothstep(0.62, 0.72, (x + 0.5) / cols) * c.smoothstep(0.46, 0.56, (y + 0.5) / rows); if (q > 0 && depth[i] === Math.fround(0.8)) c.alpha[i] = 1 - 0.78 * q;
    }
    if (c.paper) onPaper(c);
  };
}

export default function RecordPlayer(props: RecordPlayerProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), live = useRef({ on: true, at: -1 }), root = useRef<HTMLDivElement>(null), audio = useRef<HTMLAudioElement>(null), [own, setOwn] = useState(!p.src);
  const on = p.playing ?? own;
  useEffect(() => { latest.current = p; live.current.on = on; });
  // Your own player can stop and start the file too.
  useEffect(() => { const a = audio.current; if (!a) return; if (on) a.play().catch(() => setOwn(false)); else a.pause(); }, [on, p.src]);
  const field = useMemo(() => {
    const draw = createField(); let was: boolean | null = null;
    return (c: FieldContext) => {
      const o = latest.current, a = audio.current, at = o.progress ?? (o.src ? (a && a.duration ? a.currentTime / a.duration : 0) : 0.12 + ((c.t * 0.012) % 0.8));
      draw(c, o, live.current.on, at, (tall) => { const el = root.current?.querySelector<HTMLElement>("[data-words]"); if (!el || was === tall) return; was = tall; Object.assign(el.style, tall ? { left: "8%", right: "8%", top: "auto", bottom: "4%" } : { left: "73%", right: "3%", top: "53%", bottom: "auto" }); });
    };
  }, []);
  const toggle = () => { setOwn(!on); p.onToggle?.(!on); if (!on) root.current?.querySelector<HTMLButtonElement>('button[aria-label="Play animation"]')?.click(); };
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div ref={root} role="group" aria-label={`${p.title}, ${p.artist}`} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size", overflow: "hidden" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} />
      {p.src && <audio ref={audio} src={p.src} preload="metadata" onEnded={() => setOwn(false)} />}
      <div data-words style={{ position: "absolute", pointerEvents: "none", left: "73%", right: "3%", top: "53%", fontFamily: "ui-sans-serif, system-ui, sans-serif", color: p.transparent ? "currentColor" : "#FFF4E2", lineHeight: 1.2 }}>
        <p style={{ margin: 0, fontSize: "clamp(13px, 2.2cqw, 25px)", fontWeight: 600, letterSpacing: "-0.02em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.title}</p>
        <p style={{ margin: "2px 0 0", fontSize: "clamp(11px, 1.45cqw, 16px)", opacity: 0.8, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.artist}</p>
        <button type="button" onClick={toggle} aria-label={`${on ? "Stop" : "Play"} ${p.title}`} style={{ pointerEvents: "auto", marginTop: "clamp(4px, 0.9cqw, 10px)", padding: "0.4em 1em", minHeight: 28, border: 0, borderRadius: 8, background: p.colour, color: "#1B120C", font: "inherit", fontSize: "clamp(11px, 1.35cqw, 15px)", fontWeight: 600, cursor: "pointer" }}>{on ? "Stop" : "Play"}</button>
      </div>
    </div>
  );
}
