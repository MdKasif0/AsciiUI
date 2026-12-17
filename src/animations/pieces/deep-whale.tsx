"use client";
// AsciiUI · Deep whale · https://asciiui.site/animations/deep-whale
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type Callout, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "deep-whale",
  name: "Deep whale",
  job: "Brand and content",
  use: "A whale passing through shafts of light",
  description: "A whale far bigger than the frame glides past in the deep, never seen whole, with light from the surface falling across its back. Plankton drifts at three depths and parts around its body as it goes. Labels read its depth in metres and its speed in knots. Your pointer is a diver's torch. For storytelling sections about scale, depth and patience.",
  tags: ["whale", "ocean", "deep", "scale", "story", "calm", "light", "nature"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 10,
  loopSeconds: 24,
  fps: 60,
  layers: ["Whale", "Water and light", "Plankton"],
} as const;

export type DeepWhaleProps = PieceProps & {
  /** Labels for the whale's depth in metres and its speed in knots. */
  callouts?: boolean;
  /** The depth the whale swims at, in metres (the label drifts a few metres around it). */
  depthStart?: number;
  /** The water: "abyss" (deep blue) or "teal". */
  scheme?: "abyss" | "teal";
  ariaLabel?: string;
};

export const defaults = { callouts: true, scheme: "abyss" as "abyss" | "teal", depthStart: 380 };

type Live = DeepWhaleProps & typeof defaults;

const TAU = Math.PI * 2, LOOP = 24, METRES = 16, KN = 1.944;
/** Under the default look: the whale and the water in Round dots (the whale in big ones), plankton in Classic. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots", "classic"];
const SCHEMES = {
  abyss: { top: [34, 74, 118], deep: [2, 6, 16], shaft: [150, 196, 232], back: [110, 142, 178], belly: [22, 32, 48], speck: [200, 228, 244] },
  teal: { top: [26, 104, 104], deep: [2, 14, 16], shaft: [150, 224, 210], back: [100, 156, 150], belly: [18, 40, 42], speck: [200, 240, 230] },
};
/** Plankton at three depths: how many (per 160 × 90 cells), drift (heights a loop), brightness. */
const DEPTHS = [[240, 1, 0.16], [130, 1, 0.3], [50, 2, 0.6]] as const;

/** The whale's state, shared with the labels. */
type Whale = { eyeX: number; eyeY: number; finX: number; finY: number; depth: number; knots: number; seen: boolean };

function createField(st: Whale) {
  let W = 1, L = 1;
  const B = [0, 0, 0];

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, lum, r, g, b, layer, depth, pointer } = c;
    const S = SCHEMES[o.scheme] ?? SCHEMES.abyss;
    W = (cols * aspect) / rows; L = 1.4 * W;
    const t = c.t, tt = ((t % LOOP) + LOOP) % LOOP, w = (TAU * tt) / LOOP;
    // The crossing: head in at the left edge as the loop starts, tail out at the right as it ends.
    const head = -0.02 * W + (W + L + 0.04 * W) * (tt / LOOP), cy = 0.54 + 0.03 * Math.sin(w), pitch = -0.03 * Math.cos(w);
    const stroke = (s: number) => 0.05 * s * s * Math.sin(w * 4 - s * 3.2);
    const centre = (s: number) => cy + pitch * (s - 0.3) + stroke(s);
    /** Body half-heights at s (0 snout, 1 tail): back above, belly below, the hump of the dorsal fin. */
    const body = (s: number, out: number[]) => {
      const cap = s < 0.06 ? Math.sqrt(Math.max(0, 1 - ((0.06 - s) / 0.06) ** 2)) : 1, h = 0.27 * Math.pow(1 - s, 1.1) * (0.62 + 0.38 * c.smoothstep(0, 0.28, s)) * cap + 0.008;
      out[0] = h * 0.88 + 0.025 * Math.exp(-(((s - 0.64) / 0.035) ** 2)); out[1] = h * 1.12; out[2] = h;
    };
    const tx = (pointer.x / cols) * W, ty = pointer.y / rows, torch = pointer.inside ? 1 : 0;

    // Labels: depth in metres and speed in knots, read from the whale itself.
    const speed = ((W + L + 0.04 * W) / LOOP) * (METRES / L);
    st.eyeX = ((head - 0.1 * L) / W) * cols; st.eyeY = centre(0.1) * rows; st.finX = ((head - 0.64 * L) / W) * cols; st.finY = (centre(0.64) - 0.2) * rows;
    st.depth = Math.round(o.depthStart + 6 * Math.sin(w) + (cy - 0.54) * 40); st.knots = Math.round(speed * KN * (1 + 0.04 * Math.sin(w * 4)) * 10) / 10; st.seen = true;

    for (let y = 0, i = 0; y < rows; y++) {
      const ny = (y + 0.5) / rows, down = ny;
      for (let x = 0; x < cols; x++, i++) {
        const nx = ((x + 0.5) / cols) * W;
        // Shafts of light from the surface, slanting the same way everywhere, swaying slowly, fading with depth.
        const xs = nx - ny * 0.32;
        let shaft = 0;
        for (let k = 0; k < 5; k++) { const at = (0.12 + 0.2 * k) * W + 0.05 * Math.sin(w + k * 1.7), wd = 0.04 + 0.03 * Math.sin(w * 2 + k); shaft += Math.exp(-(((xs - at) / wd) ** 2)) * (0.6 + 0.4 * Math.sin(w * 3 + k * 2.3)); }
        shaft *= Math.pow(1 - down, 1.6);
        const lamp = torch * Math.exp(-Math.hypot(nx - tx, ny - ty) / 0.12);
        // The whale: where this cell sits along the body, and above or below its line.
        const s = (head - nx) / L;
        if (s > -0.01 && s < 1.08) {
          const sc = Math.min(1, Math.max(0, s));
          body(sc, B);
          const v = ny - centre(sc);
          const inBody = s >= 0 && s <= 0.93 && v > -B[0] && v < B[1];
          // Flukes: a thin tapering blade, tilting with the stroke.
          const fl = s > 0.88 && Math.abs(v - (s - 0.9) * 0.5 * Math.cos(w * 4 - 3)) < Math.max(0, 0.035 - (s - 0.9) * 0.15) * (1 + (s - 0.88) * 6);
          // The long pectoral fin, hanging back and down from the chest.
          const fq = (s - 0.2) / 0.22, fv = v - B[1] * 0.55 - fq * 0.2;
          const fin = fq > 0 && fq < 1 && Math.abs(fv) < 0.03 * (1 - fq) + 0.006;
          if (inBody || fl || fin) {
            // Lit from above: the back catches the light, the belly falls into shadow.
            const up = inBody ? c.clamp(-v / B[0]) : 0, down2 = inBody ? c.clamp(v / B[1]) : 0.5;
            const eye = Math.hypot((s - 0.1) * L * 0.9, v + 0.01) < 0.008 ? 0.4 : 1;
            const rim = inBody && v > B[1] * 0.86 ? 0.25 : 0, litv = c.clamp((0.18 + 0.5 * up * up + 0.9 * shaft * (0.4 + up) - 0.12 * down2 + rim) * eye + lamp * 0.5);
            const k2 = c.clamp(up * 0.8 + shaft * 0.5);
            lum[i] = c.clamp(0.22 + litv * 0.75); r[i] = S.belly[0] + (S.back[0] - S.belly[0]) * k2 + 80 * lamp; g[i] = S.belly[1] + (S.back[1] - S.belly[1]) * k2 + 70 * lamp; b[i] = S.belly[2] + (S.back[2] - S.belly[2]) * k2 + 50 * lamp;
            layer[i] = 0; depth[i] = 0.4;
            continue;
          }
        }
        // Water: lighter towards the surface, the shafts on top, a little grain so it never goes flat.
        const k3 = Math.pow(1 - down, 1.4), grain = (c.hash(x, y, 7) - 0.5) * 0.03 * k3;
        lum[i] = c.clamp(0.03 + 0.2 * k3 + 0.32 * shaft + grain + lamp * 0.15);
        r[i] = S.deep[0] + (S.top[0] - S.deep[0]) * k3 + (S.shaft[0] - S.top[0]) * shaft * 0.5; g[i] = S.deep[1] + (S.top[1] - S.deep[1]) * k3 + (S.shaft[1] - S.top[1]) * shaft * 0.5; b[i] = S.deep[2] + (S.top[2] - S.deep[2]) * k3 + (S.shaft[2] - S.top[2]) * shaft * 0.5;
        layer[i] = 1; depth[i] = 0.9;
      }
    }

    // Plankton: three depths, sinking slowly (a whole number of heights a loop); the whale's body parts them as it passes.
    const area = (cols * rows) / 14400;
    for (let d = 0; d < 3; d++) {
      const [per, sink, bright] = DEPTHS[d], n = Math.round(per * area);
      for (let q = 0; q < n; q++) {
        const x = (c.hash(q, d, 3) + 0.02 * Math.sin(w * (1 + (q % 3)) + q)) * W;
        let y = (c.hash(q, d, 4) + (sink * tt) / LOOP) % 1;
        const s = (head - x) / L;
        if (s > -0.05 && s < 0.98) {
          // Pushed aside: out from the body's line, hardest just beside it.
          const sc = Math.min(1, Math.max(0, s));
          body(sc, B);
          const v = y - centre(sc), edge = v < 0 ? B[0] : B[1], reach = edge + 0.07;
          if (Math.abs(v) < reach) y = centre(sc) + Math.sign(v || 1) * (edge + 0.07 * (Math.abs(v) / reach) ** 0.5);
        }
        const X = Math.floor((x / W) * cols), Y = Math.floor(y * rows);
        if (X < 0 || Y < 0 || X >= cols || Y >= rows) continue;
        const i = Y * cols + X;
        if (layer[i] === 0 && d < 2) continue;
        const lamp = torch * Math.exp(-Math.hypot(x - tx, y - ty) / 0.15), tw = 0.7 + 0.3 * Math.sin(w * 6 + q * 2.1);
        const l = c.clamp((bright * tw + lamp * 0.5) * (1.1 - y * 0.6));
        if (l <= lum[i] && layer[i] === 2) continue;
        lum[i] = l; r[i] = S.speck[0]; g[i] = S.speck[1]; b[i] = S.speck[2]; layer[i] = 2; depth[i] = 0.8 - d * 0.3;
      }
    }
  };
}

export default function DeepWhale(props: DeepWhaleProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const whale = useMemo<Whale>(() => ({ eyeX: -1, eyeY: -1, finX: -1, finY: -1, depth: 0, knots: 0, seen: false }), []);
  const field = useMemo(() => {
    const draw = createField(whale);
    return (c: FieldContext) => draw(c, latest.current);
  }, [whale]);
  const callouts = useMemo<Callout[]>(() => [
    { side: "right", anchor: (c) => (whale.seen && whale.eyeX > 2 && whale.eyeX < c.cols - 2 ? { x: whale.eyeX, y: whale.eyeY } : null), label: () => `${whale.depth} m\ndepth` },
    { side: "left", anchor: (c) => (whale.seen && whale.finX > 2 && whale.finX < c.cols - 2 ? { x: whale.finX, y: whale.finY } : null), label: () => `${whale.knots.toFixed(1)} kn\nspeed` },
  ], [whale]);
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} style={style} field={field} callouts={callouts} annotate={p.callouts} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A huge whale gliding through shafts of light in the deep sea, plankton parting around it"} />
    </div>
  );
}
