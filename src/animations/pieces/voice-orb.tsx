"use client";
// AsciiUI · Voice orb · https://asciiui.site/animations/voice-orb
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "voice-orb",
  name: "Voice orb",
  job: "Interaction and states",
  use: "The face of a voice assistant: listening, thinking, speaking",
  description: "A living sphere that shows what a voice assistant is doing. Rings run in while it listens, the inside swirls while it thinks, and the surface leaps and rings run out while it speaks. Pass state, and level from 0 to 1 for the real loudness of a microphone or voice; without a state it plays a demo. For AI assistants, voice agents, calls and dictation.",
  tags: ["voice", "assistant", "ai", "listening", "thinking", "speaking", "microphone", "orb", "agent", "call"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 12.3,
  loopSeconds: 15,
  fps: 60,
  layers: ["Orb", "Rings"],
} as const;

type Mode = "idle" | "listening" | "thinking" | "speaking";

export type VoiceOrbProps = PieceProps & {
  /** What your assistant is doing. "demo" plays a short exchange. */
  state?: "demo" | Mode;
  /** 0 to 1: how loud the microphone or the voice is now. Leave out for a natural made-up voice. */
  level?: number;
  /** The words under the orb for each state. Real text, announced as it changes. */
  idle?: string;
  listening?: string;
  thinking?: string;
  speaking?: string;
  /** Makes the orb a real button: tap to talk, tap to stop. */
  onPress?: () => void;
  colour?: string;
  accent?: string;
  ariaLabel?: string;
};

export const defaults = { state: "demo" as "demo" | "idle" | "listening" | "thinking" | "speaking", idle: "Tap to talk", listening: "Listening", thinking: "Thinking", speaking: "Speaking", colour: "#5B7CFF", accent: "#FF8FD0" };

type Live = VoiceOrbProps & typeof defaults;

/** Under the default look: everything in Round dots, the rings on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const MODES: Mode[] = ["idle", "listening", "thinking", "speaking"], FADE = 0.55;
/** The demo: when each state starts, over 15 seconds. */
const DEMO = [0, 2, 6, 9, 15];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** A made-up voice: words with gaps between them, and syllables inside each. */
const voice = (t: number, c: FieldContext) => c.clamp(c.smoothstep(-0.25, 0.25, Math.sin(t * 2.1) + 0.6 * Math.sin(t * 1.3 + 1)) * (0.35 + 0.65 * Math.abs(Math.sin(t * 7.3 + Math.sin(t * 3.1)))) * (0.75 + 0.25 * Math.sin(t * 12.7)));

/** Soft noise, 0 to 1. */
const soft = (c: FieldContext, x: number, y: number) => 0.5 + 0.5 * c.noise2(x, y);

function createField() {
  const w = [1, 0, 0, 0]; let loud = 0, told = "", first = true;
  return (c: FieldContext, o: Live, tell: (m: Mode) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c;
    // How much of each state there is: a cross-fade, worked out from the clock in the demo.
    let now = 0;
    if (o.state === "demo") {
      const k = t % 15; while (k >= DEMO[now + 1]) now++;
      const f = c.smoothstep(0, FADE, k - DEMO[now]); w.fill(0); w[now] += f; w[(now + 3) % 4] += 1 - f;
    } else { now = MODES.indexOf(o.state); const e = first || !c.dt ? 1 : 1 - Math.exp(-c.dt * 6); for (let q = 0; q < 4; q++) w[q] += ((q === now ? 1 : 0) - w[q]) * e; }
    first = false;
    if (told !== MODES[now]) { told = MODES[now]; tell(MODES[now]); }
    const want = o.level === undefined ? voice(t, c) : c.clamp(o.level); loud = o.level === undefined || !c.dt ? want : loud + (want - loud) * (1 - Math.exp(-c.dt * 18));
    const [idle, hear, think, talk] = w, L = loud * (hear * 0.8 + talk) + 0.12 * idle * (0.5 + 0.5 * Math.sin(t * 1.6));

    const wide = aspect * (cols / rows), cx = 0, cy = 0.43, R = Math.min(0.225, wide * 0.3) * (1 + 0.1 * L - 0.07 * think + 0.012 * Math.sin(t * 1.7)), A = rgb(o.colour), B = rgb(o.accent);
    const px = pointer.inside ? c.clamp((pointer.x / cols - 0.5) * 2, -1, 1) * 0.35 : 0, py = pointer.inside ? c.clamp((pointer.y / rows - 0.5) * 2, -1, 1) * 0.35 : 0;
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide - cx, v = (y + 0.5) / rows - cy, d = Math.hypot(u, v), a = Math.atan2(v, u), ux = u / (d + 1e-6), uy = v / (d + 1e-6);
      depth[i] = 0.9;
      // The edge: smooth at rest, thrown into waves by the voice.
      const bump = (0.05 * idle + 0.09 * think + (0.07 + 0.3 * L) * (hear * 0.55 + talk)) * (soft(c, ux * 1.5 + 7 + t * 0.5, uy * 1.5 + t * 0.9) - 0.45) + talk * L * 0.035 * Math.sin(a * 9 + t * 11), edge = R * (1 + bump), n = d / edge;
      if (n < 1) {
        const z = Math.sqrt(1 - n * n), nx = ux * n, ny = uy * n, sw = think * (2.6 * (1 - n) + t * 2.2) + t * 0.18, cs = Math.cos(sw), sn = Math.sin(sw), X = nx * cs - ny * sn, Y = nx * sn + ny * cs;
        // Folds of light under the skin, bent by their own noise.
        const bend = soft(c, X * 0.62 + t * 0.2, Y * 0.62 - t * 0.17), f = soft(c, X * 0.5 + bend * 1.15 + 3, Y * 0.8 + bend * 0.9 + t * 0.16), fold = 1 - Math.abs(Math.sin((f * 2.6 + bend * 1.7 + (X * 0.35 - Y * 0.5)) * Math.PI + t * (0.35 + 0.5 * talk)));
        const lit = c.clamp(0.55 - 0.55 * (nx + px * -1) * 0.6 - 0.6 * (ny - py) * 0.7), rim = (1 - z) ** 2.4, spot = Math.exp(-(((nx + 0.36 - px * 0.5) / 0.17) ** 2) - ((ny + 0.44 - py * 0.5) / 0.12) ** 2);
        const l = 0.13 + 0.62 * fold ** 2.6 * (0.45 + 0.55 * z) + 0.24 * lit + 0.55 * rim + 0.8 * spot + 0.22 * L * z, m = c.smoothstep(0.2, 0.85, 0.62 * f + 0.38 * bend + 0.22 * (nx + ny) + 0.12 * rim), h = c.clamp(spot * 0.9 + (l - 0.8) * 0.8), k = 0.62 + 0.38 * c.clamp(l * 1.3);
        const e = c.paper ? 1.05 - 0.75 * c.clamp(l) : l;
        lum[i] = c.clamp(e); r[i] = c.mix(c.mix(A[0], B[0], m) * k, 255, h); g[i] = c.mix(c.mix(A[1], B[1], m) * k, 255, h); b[i] = c.mix(c.mix(A[2], B[2], m) * k, 255, h); layer[i] = 0; depth[i] = 0.5 - 0.4 * z; continue;
      }
      // Rings round it: in while it listens, out while it speaks, and three sparks that circle while it thinks.
      const far = (d - edge) / 0.4, fall = Math.exp(-far * 2.6), crest = (p: number) => Math.max(0, Math.sin(p)) ** 7;
      let l = (0.2 + 0.25 * L) * Math.exp(-far * 9) + hear * crest(d * 62 + t * 6.5) * fall * (0.22 + 0.6 * L) + talk * crest(d * 62 - t * 8.5) * fall * (0.2 + 0.75 * L), m = c.clamp(far * 1.5);
      if (think > 0.02) for (let q = 0; q < 3; q++) {
        const da = (((a - t * 3.1 - (q * Math.PI * 2) / 3) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), trail = Math.PI * 2 - da, rr = R * 1.24;
        const near = Math.abs(d - rr); if (near < 0.018 && trail < 1.5) { const s = (1 - trail / 1.5) ** 1.6 * (1 - near / 0.018) ** 0.5 * think; if (s > l) { l = s; m = q / 2; } }
      }
      if (l > 0.03) { lum[i] = c.clamp(l); r[i] = c.mix(A[0], B[0], m); g[i] = c.mix(A[1], B[1], m); b[i] = c.mix(A[2], B[2], m); layer[i] = 1; depth[i] = 0.6; }
    }
  };
}

export default function VoiceOrb(props: VoiceOrbProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), [mode, setMode] = useState<Mode>(p.state === "demo" ? "idle" : p.state);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, setMode);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), now = p.state === "demo" ? mode : p.state;
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      {/* The orb itself is the button, so its focus ring goes round it. */}
      {p.onPress && <button type="button" onClick={p.onPress} aria-label={p[now]} style={{ position: "absolute", left: "50%", top: "43%", width: "min(52cqh, 68cqw)", aspectRatio: "1", transform: "translate(-50%, -50%)", border: 0, borderRadius: "50%", background: "none", cursor: "pointer", outlineOffset: 4 }} />}
      <p role={p.state === "demo" ? undefined : "status"} style={{ position: "absolute", left: 0, right: 0, bottom: "9%", margin: 0, textAlign: "center", pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", fontSize: "clamp(13px, 2.4cqw, 24px)", fontWeight: 500, letterSpacing: "-0.01em", color: p.transparent ? "currentColor" : "#F4F1EA" }}>{p[now]}</p>
    </div>
  );
}
