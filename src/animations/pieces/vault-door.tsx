"use client";
// AsciiUI · Vault door · https://asciiui.site/animations/vault-door
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "vault-door",
  name: "Vault door",
  job: "Interaction and states",
  use: "A bank vault that opens when your visitor gets in",
  description: "A round steel vault door. While locked, its lamp glows red and the wheel gives a little and holds. Set state to \"open\" and the wheel spins, the bolts draw back and the door swings open on a room of gold light. Your title, message and button sit under it; without a state it plays a demo. For sign-in, members' areas, paywalls, plan limits and security pages.",
  tags: ["lock", "locked", "unlock", "security", "login", "sign in", "paywall", "members", "vault", "safe"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5.05,
  loopSeconds: 10,
  fps: 60,
  layers: ["Steel", "Light"],
} as const;

export type VaultDoorProps = PieceProps & {
  /** Your gate: "locked", "open", or "demo" to play both. */
  state?: "demo" | "locked" | "open";
  /** The words while locked, and once open. Real text. */
  title?: string;
  message?: string;
  openTitle?: string;
  /** Your sign-in or upgrade button, shown while locked. */
  children?: ReactNode;
  steel?: string;
  /** The light inside. */
  gold?: string;
  ariaLabel?: string;
};

export const defaults = { state: "demo" as "demo" | "locked" | "open", title: "Members only", message: "Sign in to open this part of the site.", openTitle: "Welcome back", steel: "#AEBBCB", gold: "#FFC65C" };

type Live = VaultDoorProps & typeof defaults;

/** Under the default look: everything in Round dots, the light on its own layer so a style list can set it apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const OPENING = 2.8, SWING = 1.32, TAU = Math.PI * 2;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };

/** On a light page: the same picture in its real colours, with ink wherever it isn't white. */
function onPaper(c: FieldContext) {
  c.trueColour = true;
  const { lum, r, g, b } = c;
  for (let i = 0; i < lum.length; i++) { const l = Math.min(1, lum[i]), k = 0.3 + 0.44 * Math.min(1, l * 1.7), low = Math.min(r[i], g[i], b[i]) / 255; lum[i] = 1 - l * low * 0.95; r[i] *= k; g[i] *= k; b[i] *= k; }
}

function createField() {
  let q = -1, told: boolean | null = null;
  return (c: FieldContext, o: Live, tell: (open: boolean) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c;
    // How far open, 0 to 1: from the clock in the demo, eased towards your state otherwise.
    if (o.state === "demo") { const k = t % 10; q = c.clamp((k - 1.9) / OPENING) * (1 - c.clamp((k - 7.4) / 2.2)); }
    else { const to = o.state === "open" ? 1 : 0; q = q < 0 || !c.dt ? to : c.clamp(q + (to ? 1 : -1.25) * (c.dt / OPENING)); }
    if (told !== q > 0.5) { told = q > 0.5; tell(told); }
    const wheel = c.smoothstep(0, 0.42, q), bolts = c.smoothstep(0.3, 0.5, q), k0 = c.clamp((q - 0.46) / 0.54), swing = SWING * (k0 * k0 * (3 - 2 * k0));
    // Locked, the wheel is tried now and then and holds.
    const tryIt = q < 0.01 ? 0.09 * Math.max(0, Math.sin(t * 1.9)) ** 8 * Math.sin(t * 40) : 0;
    const wide = aspect * (cols / rows), z = Math.min(1, wide / 0.95), cy = 0.4, R = 0.3, ca = Math.cos(swing), sa = Math.sin(swing), S = rgb(o.steel), G = rgb(o.gold), spin = wheel * TAU * 1.25 + tryIt, glare = pointer.inside ? (pointer.x / cols - 0.5) * 1.6 : 0.25 * Math.sin(t * 0.5);
    const lamp = q > 0.3 ? [92, 240, 150] : [255, 84, 72], pulse = q > 0.3 ? 1 : 0.7 + 0.3 * Math.sin(t * 3.4), shine = c.smoothstep(0, 0.7, swing);
    const put = (i: number, l: number, C: readonly number[], k: number, near: number, warm = 0) => {
      const R0 = c.mix(C[0] * k, G[0], warm), G0 = c.mix(C[1] * k, G[1], warm), B0 = c.mix(C[2] * k, G[2], warm);
      lum[i] = c.clamp(l); r[i] = R0; g[i] = G0; b[i] = B0;
      layer[i] = 0; depth[i] = near;
    };
    /** The door's face at (fx, fy), in door radii: how bright, and how much of the steel's colour. */
    const face = (fx: number, fy: number): [number, number] => {
      const d = Math.hypot(fx, fy), a = Math.atan2(fy, fx), brushed = 0.5 + 0.5 * Math.cos(2 * (a - 0.7 - glare)), wa = a - spin, ring = Math.abs(d - 0.4);
      const spoke = d < 0.56 && Math.abs(Math.sin(((wa % (TAU / 5)) + TAU / 5) % (TAU / 5) - TAU / 10)) * d < 0.032, knob = d > 0.5 && d < 0.6 && Math.abs(Math.sin((((wa % (TAU / 5)) + TAU / 5) % (TAU / 5)) - TAU / 10)) * d < 0.05;
      if (d < 0.13) return [d < 0.05 ? 0.25 : 0.62 + 0.36 * brushed - 0.5 * fy, 1];
      if (ring < 0.042 || spoke || knob) return [0.66 + 0.3 * (ring < 0.042 ? -fy * 1.4 + (0.02 - (d - 0.4)) * 6 : brushed) + (knob ? 0.12 : 0), 1];
      // The wheel's shadow, so it stands off the plate.
      const sx = fx - 0.045, sy = fy - 0.06, sd = Math.hypot(sx, sy), sw = Math.atan2(sy, sx) - spin; if (Math.abs(sd - 0.4) < 0.045 || (sd < 0.56 && Math.abs(Math.sin((((sw % (TAU / 5)) + TAU / 5) % (TAU / 5)) - TAU / 10)) * sd < 0.034)) return [0.07, 0.6];
      if (d > 0.955) return [0.72 - 0.4 * fy, 1];
      if (d > 0.79) { const n = ((((a + 0.13) * 18) / TAU) % 1 + 1) % 1, bd = Math.hypot((n - 0.5) * (TAU / 18) * 0.87, d - 0.87); return bd < 0.042 ? [0.86 - 0.5 * (fy > 0 ? 0.35 : 0) + (0.02 - bd) * 5, 1] : bd < 0.062 ? [0.08, 0.6] : [0.28 + 0.2 * brushed, 0.85]; }
      if (d > 0.755) return [0.06, 0.5];
      return [0.17 + 0.34 * brushed ** 2 * (0.55 + 0.45 * d) + 0.05 * Math.sin(d * 150), 0.85];
    };

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = ((x + 0.5) / cols - 0.5) * wide / z, v = ((y + 0.5) / rows - cy) / z, d = Math.hypot(u, v);
      // The door, hinged on its left edge and swinging out towards you, so its far side grows as it comes.
      const from = u + R, den = ca + from * sa * 0.55, s = from / den, grow = 1 - s * sa * 0.55, fy = v * grow, fx = s - R;
      if (from > 0 && den > 0.02 && grow > 0.2 && Math.hypot(fx, fy) < R) { const [l, k] = face(fx / R, fy / R), dim = 1 - 0.35 * (swing / SWING); put(i, l * dim, S, k * (0.75 + 0.25 * l), 0.2, 0.1 * shine);
        const ld = Math.hypot(fx / R, fy / R + 0.63); if (ld < 0.075) { lum[i] = pulse; r[i] = lamp[0]; g[i] = lamp[1]; b[i] = lamp[2]; layer[i] = 1; } continue; }
      if (swing > 0.02) { // its thick edge, seen as it turns
        const e = u + R - 0.075 * sa, den2 = ca + e * sa * 0.55, s2 = e / den2, g2 = 1 - s2 * sa * 0.55; if (e > 0 && den2 > 0.02 && g2 > 0.2 && Math.hypot(s2 - R, v * g2) < R) { put(i, 0.2 + 0.2 * (Math.sin((v * g2) / R * 14) > 0.7 ? 1 : 0) + 0.5 * shine * c.clamp((u + 0.1) * 2), S, 0.7, 0.3, 0.75 * shine); continue; }
      }
      if (d < R) {
        // The room behind: walls of numbered boxes running back to a glow that floods out as the door clears.
        const back = 0.42, X = u / R, Y = v / R, m = Math.max(Math.abs(X), Math.abs(Y) * 1.1), zc = m < back ? 1 : back / m, bx = m < back ? X / back : Math.abs(X) > Math.abs(Y) * 1.1 ? Y / m : X / m, by = m < back ? Y / back : 1 / zc;
        const line = Math.abs((((bx * 3.5) % 1) + 1) % 1 - 0.5) > 0.42 || Math.abs((((by * 3) % 1) + 1) % 1 - 0.5) > 0.42, twinkle = c.hash(Math.floor(bx * 3.5 + 40), Math.floor(by * 3 + 40), Math.floor(t * 2.5)) > 0.93 ? 0.35 : 0;
        const glow = Math.exp(-(d / R) * (d / R) * 1.4), ray = 0.12 * Math.max(0, Math.sin(Math.atan2(v, u) * 11 + t * 0.6)), l = (line ? 0.2 : 0.42 + twinkle) + 0.5 * glow + ray;
        lum[i] = c.clamp(l) * (0.15 + 0.85 * shine); const h = c.clamp(glow * 0.8 + twinkle); r[i] = c.mix(G[0], 255, h); g[i] = c.mix(G[1] * 0.92, 250, h); b[i] = c.mix(G[2] * 0.8, 225, h); layer[i] = 1; depth[i] = 0.6; continue;
      }
      if (d < R * 1.2) { // the frame, with eight bolts across the gap
        const a = Math.atan2(v, u), n = ((((a / TAU) * 8 + 0.5) % 1) + 1) % 1, across = Math.abs(n - 0.5) * (TAU / 8) * d, reach = R * c.mix(1.12, 1.0, bolts);
        if (across < 0.021 && d < reach) { put(i, 0.92 - (across / 0.021) * 0.35, S, 1, 0.25); continue; }
        const lip = d < R * 1.03, e = (d - R * 1.03) / (R * 0.17); put(i, lip ? 0.07 + 0.6 * shine : 0.34 + 0.32 * (-(v / d) * 0.8 - (u / d) * 0.3) + 0.2 * Math.exp(-(((e - 0.1) / 0.1) ** 2)), S, 0.8, 0.45, lip ? 0.9 * shine : 0.25 * shine); continue;
      }
      // The wall: plates and rivets in the dark, lit gold from the doorway once it opens.
      const gu = (((u + 10.31) / 0.62) % 1), gv = (((v + 10.12) / 0.52) % 1), seam = gu < 0.014 || gv < 0.016, rivet = Math.hypot((((gu * 6.2) % 1) - 0.5) / 6.2, (gv - 0.07) * 0.84) < 0.008 || Math.hypot((gu - 0.06) * 0.62, (((gv * 5.2) % 1) - 0.5) / 5.2 * 0.52) < 0.007;
      const spill = shine < 0.004 ? 0 : shine * Math.exp(-(d - R) * 3.1) * (0.75 + 0.25 * Math.sin(Math.atan2(v, u) * 14 + t * 0.5)), near = Math.exp(-((d - R * 1.2) ** 2) * 9), l = (seam ? 0.03 : 0.15 + (rivet ? 0.3 : 0)) * (0.55 + 0.45 * near) + 0.42 * spill;
      lum[i] = c.clamp(l); const h = c.clamp(spill * 2.2); r[i] = c.mix(S[0] * 0.62, G[0], h); g[i] = c.mix(S[1] * 0.66, G[1], h); b[i] = c.mix(S[2] * 0.74, G[2], h); layer[i] = 0; depth[i] = 0.9;
    }
    // On a light page the wall all but goes, so the door stands on the page and the words under it are clear.
    if (c.paper) { onPaper(c); for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) if (depth[i] > 0.85) { const d = Math.hypot(((x + 0.5) / cols - 0.5) * wide, (y + 0.5) / rows - cy) / z; c.alpha[i] = shine * 0.7 * Math.exp(-(d - R) * 6) * (y / rows < 0.77 ? 1 : 0.35); } }
    // In the dark the rays fade under the words, so they read in the filled styles too.
    else for (let y = Math.floor(rows * 0.7), i = y * cols; y < rows; y++) { const v = (y + 0.5) / rows; for (let x = 0; x < cols; x++, i++) if (depth[i] > 0.85) c.alpha[i] = 1 - 0.85 * c.smoothstep(0.7, 0.8, v) * (1 - c.smoothstep(0.14, 0.46, Math.abs((x + 0.5) / cols - 0.5))); }
  };
}

export default function VaultDoor(props: VaultDoorProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), [seen, setSeen] = useState(p.state === "open");
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, setSeen);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), open = p.state === "demo" ? seen : p.state === "open", shade = p.transparent ? undefined : "0 0 8px #000, 0 0 3px #000";
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      {/* Real text. Without a background it takes the page's colour. */}
      <div role={p.state === "demo" ? undefined : "status"} style={{ position: "absolute", left: 0, right: 0, top: "79%", display: "flex", flexDirection: "column", alignItems: "center", gap: "clamp(1px, 0.5cqw, 6px)", padding: "0 16px", textAlign: "center", fontFamily: "ui-sans-serif, system-ui, sans-serif", color: p.transparent ? "currentColor" : "#F4F1EA", textShadow: shade }}>
        <p style={{ margin: 0, fontSize: "clamp(14px, 2.9cqw, 30px)", fontWeight: 600, lineHeight: 1.15, letterSpacing: "-0.01em" }}>{open ? p.openTitle : p.title}</p>
        {!open && p.message && <p style={{ margin: 0, fontSize: "clamp(11px, 1.6cqw, 16px)", lineHeight: 1.35, opacity: 0.75 }}>{p.message}</p>}
        {!open && p.children && <div style={{ marginTop: "clamp(2px, 0.6cqw, 6px)", textShadow: "none" }}>{p.children}</div>}
      </div>
    </div>
  );
}
