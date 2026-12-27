"use client";
// AsciiUI · Gift box · https://asciiui.site/animations/gift-box
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "gift-box",
  name: "Gift box",
  job: "Interaction and states",
  use: "A present that opens on a code your visitor can copy",
  description: "A wrapped box that can't sit still. Press it and the lid flies off, light pours out, and a card rises with your code on it, ready to copy. The code is real text and stays out of the page until the box is opened. For welcome offers, birthdays, referrals, loyalty rewards, gift cards, and thanking someone for signing up.",
  tags: ["gift", "present", "coupon", "discount", "code", "reward", "referral", "birthday", "offer", "surprise"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5.6,
  loopSeconds: null,
  fps: 60,
  layers: ["Box", "Light"],
} as const;

export type GiftBoxProps = PieceProps & {
  /** What is on the card. */
  code?: string;
  title?: string;
  action?: string;
  /** Under the box once it is open. */
  note?: string;
  copy?: string;
  copied?: string;
  onOpen?: () => void;
  wrap?: string;
  ribbon?: string;
  /** Opens and closes by itself until someone presses it. For a picture, not for a page. */
  demo?: boolean;
  ariaLabel?: string;
};

export const defaults = { code: "HELLO15", title: "There's something in here for you", action: "Open it", note: "15% off your first order", copy: "Copy code", copied: "Copied", wrap: "#3B63D9", ribbon: "#FFC94A", demo: false };

type Live = GiftBoxProps & typeof defaults;

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** In stage heights: half the box, its height, half the lid and its thickness, and where the floor of the box sits. */
const HALF = 0.175, TALL = 0.235, LID = 0.192, THICK = 0.062, FLOOR = 0.79, PITCH = 0.44, CARD = [0.27, 0.105];
const CREAM = [255, 248, 230];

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

/** Where a ray first meets a box, half sizes hx hy hz about the origin: [distance, face, x, y, z], face 0 x, 1 y, 2 z. */
function meet(px: number, py: number, pz: number, dx: number, dy: number, dz: number, hx: number, hy: number, hz: number, out: number[]) {
  let near = -1e9, far = 1e9, face = 0; const P = [px, py, pz], D = [dx, dy, dz], H = [hx, hy, hz];
  for (let q = 0; q < 3; q++) { const d = Math.abs(D[q]) < 1e-6 ? 1e-6 : D[q], a = (-Math.sign(d) * H[q] - P[q]) / d, e = (Math.sign(d) * H[q] - P[q]) / d; if (a > near) { near = a; face = q; } if (e < far) far = e; }
  if (near > far) return false; out[0] = near; out[1] = face; out[2] = px + dx * near; out[3] = py + dy * near; out[4] = pz + dz * near; return true;
}

function createField() {
  let clock = -1, seen = false; const hit = [0, 0, 0, 0, 0];
  return (c: FieldContext, o: Live, open: boolean, own: boolean, risen: (up: boolean) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c, dt = Math.min(0.05, c.dt || 0), wide = aspect * (cols / rows), z = Math.min(1, wide / 0.86), one = 1 / (rows * z);
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    // Seconds since the lid came off; below zero while it is on.
    if (!own && (o.demo || (o.paused && o.seek !== undefined))) { const k = t % 10; clock = k > 2.6 ? k - 2.6 : -1; } else if (!open) clock = -1; else clock = clock < 0 || !c.dt ? (c.dt ? 0 : 9) : clock + dt;
    const s = clock, up = s > 1.25; if (up !== seen) { seen = up; risen(up); }
    const beat = (t % 2.6) - 1.7, fidget = s < 0 && beat > 0 && beat < 0.7 ? Math.sin(beat * 34) * Math.sin((beat / 0.7) * Math.PI) : 0, hop = s < 0 && beat > 0 && beat < 0.7 ? 0.02 * Math.abs(Math.sin((beat / 0.7) * Math.PI * 2)) : 0;
    const look = pointer.inside && s < 0 ? (pointer.x / cols - 0.5) * 0.5 : 0, yaw = 0.62 + 0.05 * Math.sin(t * 0.5) + look + fidget * 0.05, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(PITCH), sp = Math.sin(PITCH);
    // The lid: a hop, a slow turn over, and down beside the box.
    const fly = s < 0 ? 0 : c.clamp(s / 0.95), arc = 4 * fly * (1 - fly), lx = 0.5 * fly * c.clamp(wide / 1.5, 0.8, 1), ly = TALL + THICK / 2 + hop * 1.4 + 0.3 * arc - (TALL - 0.004) * fly * fly, roll = -fly * 0.0 - 1.1 * arc, cr = Math.cos(roll), sr = Math.sin(roll), glow = s < 0 ? 0 : c.clamp(s / 0.4) * (0.86 + 0.14 * Math.sin(t * 3)), rise = s < 0 ? 0 : 1 - (1 - c.clamp((s - 0.35) / 0.95)) ** 3;
    const A = rgb(o.wrap), B = rgb(o.ribbon), cardV = c.mix(FLOOR - 0.2, 0.285 + 0.006 * Math.sin(t * 1.6), rise);
    /** Wrapping paper or ribbon, at a place on a face. */
    const paper = (i: number, a: number, e: number, l: number, near: number) => {
      const rib = Math.abs(a) < 0.027, fine = Math.abs(Math.abs(a) - 0.021) < 0.003; if (rib) { put(i, l * (fine ? 0.78 : 1.12), B, 1, near); return; }
      const X = (a + 9.02) / 0.084, Y = (e + 9.01) / 0.068, row = Math.floor(Y), qx = (((X + (row % 2) * 0.5) % 1) + 1) % 1 - 0.5, qy = (Y % 1) - 0.5, star = Math.hypot(qx * 0.084, qy * 0.068) < 0.0135; put(i, star ? l * 1.15 : l * 0.86, star ? CREAM : A, 1, near);
    };

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = (((x + 0.5) / cols - 0.5) * wide) / z, v = ((y + 0.5) / rows - 0.5) / z + 0.5;
      // The room: a pool of light on the table, and what comes out of the box.
      const lift = FLOOR - 0.19 - v, cone = lift > 0 ? Math.max(0, 1 - (u / (0.13 + lift * 0.75)) ** 2) * (1 - lift * 0.9) : 0, rays = 0.75 + 0.25 * Math.sin((u / (0.16 + Math.max(0, lift))) * 13 + t * 0.6), halo = Math.exp(-((u / 0.5) ** 2) - ((v - 0.55) / 0.36) ** 2), fl = Math.exp(-((u / 0.62) ** 2) - ((v - FLOOR - 0.02) / 0.13) ** 2), k = glow * cone * rays;
      put(i, 0.05 + 0.13 * halo + 0.16 * fl * (1 + glow) + 0.62 * k, [c.mix(96, 255, c.clamp(k * 1.5 + 0.35 * glow * fl)), c.mix(74, 214, c.clamp(k * 1.5 + 0.3 * glow * fl)), c.mix(140, 130, c.clamp(k * 1.4))], 1, 1);
      const shade = Math.hypot(u / (0.27 + hop), (v - FLOOR - 0.045) / 0.075); if (shade < 1) lum[i] *= 0.35 + 0.65 * shade ** 3; if (fly > 0.6) { const q = Math.hypot((u - lx) / 0.29, (v - FLOOR - 0.05) / 0.08); if (q < 1) lum[i] *= 1 - (1 - q) * 1.3 * (fly - 0.4); }

      // One ray for this cell, turned into the box's own space. The box stands on y = 0.
      const Y = FLOOR - 0.045 - v, ray = (ox: number, oy: number) => { const a = u - ox, e = Y - oy; return [a * cy + e * sp * sy, e * cp, -a * sy + e * sp * cy]; }, dx = -cp * sy, dy = -sp, dz = -cp * cy;
      if (Math.abs(u) < 0.3 && Math.abs(v - 0.6) < 0.34) {
        const [ax, ay, az] = ray(0, hop); if (meet(ax - dx * 2, ay - TALL / 2 - dy * 2, az - dz * 2, dx, dy, dz, HALF, TALL / 2, HALF, hit)) {
          const [, face, X, Yb, Zb] = hit;
          if (face !== 1) paper(i, face === 0 ? Zb : X, Yb, (face === 0 ? 0.42 : 0.66) + 0.1 * (Yb / TALL) + 0.1 * glow * c.smoothstep(0.02, 0.11, Yb), 0.3);
          else if (s >= 0) { // looking in: the walls, lit from below
            const rim = Math.max(Math.abs(X), Math.abs(Zb)) > HALF - 0.012; put(i, rim ? 0.95 : 0.72 + 0.28 * Math.exp(-((X * X + Zb * Zb) / 0.012)), rim ? CREAM : [255, c.mix(170, 246, Math.exp(-((X * X + Zb * Zb) / 0.01))), 110], 1, 0.35, 1);
          }
        }
      }
      // The card, in front of the light and behind the front of the box.
      if (rise > 0.02) { const X = u / CARD[0], Yc = (v - cardV) / CARD[1], e = Math.max(Math.abs(X), Math.abs(Yc)), cut = Math.hypot(Math.abs(X) - 1, Yc) < 0.09 || Math.hypot(Math.abs(X * CARD[0]) - CARD[0], Yc * CARD[1]) < 0.026; if (e < 1 && !cut && !(depth[i] === Math.fround(0.3))) { const line = (1 - Math.abs(X)) * CARD[0] < 0.014 || (1 - Math.abs(Yc)) * CARD[1] < 0.014, dash = Math.abs(Math.abs(X * CARD[0]) - CARD[0] + 0.055) < one * 0.5 && Math.floor(v / (one * 3)) % 2 === 0; put(i, line ? 0.8 : 0.97, line ? B : dash ? [200, 170, 120] : CREAM, 1, 0.25, 1); if (v > cardV + CARD[1] - 0.02) lum[i] *= 0.9; } }
      // The lid, and the bow on it.
      const bu = u - lx, bv = v - (FLOOR - 0.045) + ly * cp, tu = bu * cr + bv * sr, tv = -bu * sr + bv * cr;
      if (Math.abs(bu) < 0.36 && Math.abs(bv) < 0.36) {
        const a = tu, e = -tv, px = a * cy + e * sp * sy, py = e * cp, pz = -a * sy + e * sp * cy;
        if (meet(px - dx * 2, py - dy * 2, pz - dz * 2, dx, dy, dz, LID, THICK / 2, LID, hit)) { const [, face, X, Yb, Zb] = hit; if (face === 1) { const rx = Math.abs(X) < 0.027, rz = Math.abs(Zb) < 0.027; if (rx || rz) put(i, 1, B, 1, 0.12); else paper(i, X + 0.031, Zb + 0.031, 0.92, 0.12); if (!rx && !rz && Math.abs(X + 0.031) < 0.027) put(i, 0.76, A, 1, 0.12); } else paper(i, face === 0 ? Zb : X, Yb + 0.03, (face === 0 ? 0.5 : 0.78) * (Yb < -THICK / 2 + 0.008 ? 0.7 : 1), 0.12); }
        const wob = 1 + 0.05 * Math.sin(t * 2.2) + 0.12 * fidget, ky = tv + THICK * 0.45 * cp + 0.028; let bow = 0;
        for (const q of [-1, 1]) { const X = tu * q - 0.068, Yb = ky + 0.03, an = -0.42 * wob, X2 = X * Math.cos(an) - Yb * Math.sin(an), Y2 = X * Math.sin(an) + Yb * Math.cos(an), d = Math.hypot(X2 / 0.072, Y2 / (0.036 + 0.014 * c.clamp(X2 / 0.07 + 0.5))); if (d < 1) bow = Math.max(bow, d < 0.52 ? 0.36 : 0.66 + 0.34 * c.clamp(0.5 - Y2 * 16)); const T2 = tu * q - 0.05 - Math.max(0, ky) * 0.35, tail = ky > 0 && ky < 0.075 - (Math.abs(T2) < 0.008 ? 0.014 : 0) && Math.abs(T2) < 0.019; if (tail) bow = Math.max(bow, 0.72); }
        if (Math.hypot(tu / 0.026, ky / 0.023) < 1) bow = 0.98 - 0.2 * c.clamp(ky * 30 + 0.4); if (bow) put(i, bow, B, 1, 0.08);
      }
    }
    // Sparks: a burst as it opens, then a slow stream up the light.
    if (s >= 0) for (let q = 0; q < 110; q++) {
      const burst = q < 70, life = burst ? s - 0.05 * c.hash(q, 1) : ((t * (0.16 + 0.12 * c.hash(q, 2)) + c.hash(q, 3)) % 1) * 1, dir = -Math.PI / 2 + (c.hash(q, 4) - 0.5) * 2.1, sp2 = 0.8 + 0.9 * c.hash(q, 5), drag = (1 - Math.exp(-life * 2.1)) / 2.1;
      const X = burst ? Math.cos(dir) * sp2 * drag * 1.25 : (c.hash(q, 6) - 0.5) * (0.2 + life * 0.85) + 0.02 * Math.sin(life * 14 + q), V = burst ? FLOOR - 0.27 + Math.sin(dir) * sp2 * drag + 0.19 * life * life : FLOOR - 0.27 - life * 0.55, fade = burst ? c.clamp((3.1 - life) / 0.8) : Math.sin(Math.min(1, life) * Math.PI) * c.clamp(s - 0.6); if (life < 0 || fade <= 0.05) continue;
      const flip = burst ? Math.abs(Math.cos(life * (5 + 6 * c.hash(q, 7)) + q)) : 0.6 + 0.4 * Math.sin(t * 7 + q), col = burst ? [B, A, CREAM, [255, 120, 110]][q % 4] : [255, 236, 180];
      for (let e = 0; e < (burst ? 3 : 1); e++) { const x = Math.floor((((X + (e - 1) * 0.008 * Math.cos(q + life * 3)) * z) / wide + 0.5) * cols), y = Math.floor(((V + (e - 1) * 0.008 * Math.sin(q + life * 3) - 0.5) * z + 0.5) * rows), i = y * cols + x; if (x >= 0 && y >= 0 && x < cols && y < rows && depth[i] > 0.36) put(i, (0.4 + 0.6 * flip) * fade, col, 1, 0.5, 1); }
    }
    if (c.paper) onPaper(c); else trim(c);
  };
}

export default function GiftBox(props: GiftBoxProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), live = useRef({ open: false, own: false }), [open, setOpen] = useState(false), [up, setUp] = useState(false), [took, setTook] = useState(false);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, live.current.open, live.current.own, setUp);
  }, []);
  const press = () => { live.current = { open: true, own: true }; setOpen(true); p.onOpen?.(); };
  const take = () => { navigator.clipboard?.writeText(p.code).then(() => { setTook(true); setTimeout(() => setTook(false), 2000); }, () => undefined); };
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const shown = open || up, z = "min(100cqh, 116.3cqw)", font = { fontFamily: "ui-sans-serif, system-ui, sans-serif" }, button = { position: "relative", padding: "0.45em 1.1em", minHeight: 28, border: 0, borderRadius: 8, background: p.ribbon, color: "#17120E", font: "inherit", fontSize: "clamp(11px, 1.5cqw, 16px)", fontWeight: 600, cursor: "pointer" } as const;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      {/* The whole box can be pressed; the button under it is the one for keyboards and screen readers. */}
      {!shown && <div onClick={press} style={{ position: "absolute", left: `calc(50% - 0.26 * ${z})`, top: `calc(50% - 0.1 * ${z})`, width: `calc(0.52 * ${z})`, height: `calc(0.42 * ${z})`, cursor: "pointer" }} />}
      {up && <p style={{ ...font, position: "absolute", left: "50%", top: `calc(50% - 0.215 * ${z})`, translate: "-50% -50%", margin: 0, width: `calc(0.4 * ${z})`, textAlign: "center", color: "#2A1C10", fontSize: `calc(${Math.min(0.074, 0.56 / Math.max(4, p.code.length)).toFixed(4)} * ${z})`, fontWeight: 700, letterSpacing: "0.02em", lineHeight: 1, whiteSpace: "nowrap" }}>{p.code}</p>}
      <div style={{ ...font, position: "absolute", left: "4%", right: "4%", bottom: "3.5%", display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: "4px clamp(8px, 1.6cqw, 18px)", textAlign: "center", color: p.transparent ? "currentColor" : "#F7F2E8" }}>
        <p role="status" style={{ margin: 0, fontSize: "clamp(12px, 2cqw, 23px)", fontWeight: 600, letterSpacing: "-0.01em", lineHeight: 1.2, textShadow: p.transparent ? undefined : "0 0 8px #000, 0 0 3px #000" }}>{shown ? p.note : p.title}{open && <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>. Code {p.code}</span>}</p>
        {open ? <button type="button" onClick={take} style={button}>{took ? `✓ ${p.copied}` : p.copy}</button> : <button type="button" onClick={press} style={button}>{p.action}</button>}
      </div>
    </div>
  );
}
