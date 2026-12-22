"use client";
// AsciiUI · Bank card · https://asciiui.site/animations/bank-card
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, ease, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "bank-card",
  name: "Bank card",
  job: "Interaction and states",
  use: "A payment card that fills in as they type and flips for the code",
  description: "A payment card in space, engraved like a banknote, with a gold chip and a foil mark that catches the light as it turns. Pass what your visitor types and it appears on the card; set side to \"back\" when they reach the security code and it flips over. It leans towards the pointer. The words are real text, and the card only draws them: nothing is stored or sent. For checkouts, wallets, fintech and card programmes.",
  tags: ["checkout", "payment", "credit card", "fintech", "wallet", "bank", "form", "flip", "3D"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 1.7,
  loopSeconds: 12,
  fps: 60,
  layers: ["Card", "Foil"],
} as const;

export type BankCardProps = PieceProps & {
  /** The side to show: "back" for the security code. "demo" turns it over now and then. */
  side?: "demo" | "front" | "back";
  /** What has been typed so far. Missing digits show as dots, so an empty string is a blank card. */
  number?: string;
  holder?: string;
  expiry?: string;
  code?: string;
  /** Your bank or shop, on the top left. */
  issuer?: string;
  /** The card, and the light across it. */
  colour?: string;
  accent?: string;
};

export const defaults = { side: "demo" as "demo" | "front" | "back", number: "•••• •••• •••• 4821", holder: "Your name", expiry: "08/29", code: "•••", issuer: "Acme", colour: "#2B3A8C", accent: "#FF7A59" };

type Live = BankCardProps & typeof defaults;

/** Under the default look: everything in Round dots, the accents on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
/** Half the card's size, how far the eye is, and the card's thickness, all in stage heights. */
const HW = 0.452, HH = 0.285, FAR = 2.4, CY = 0.47, ROUND = 0.034;
const GOLD = [255, 208, 122];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** Four groups of four; what isn't typed yet is a dot. */
const digits = (n: string) => { const d = [...String(n).replace(/[^0-9•*]/g, "").replace(/\*/g, "•")].slice(0, 16); while (d.length < 16) d.push("•"); return [0, 4, 8, 12].map((k) => d.slice(k, k + 4).join("")).join(" "); };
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
  let turned = -1, from = 0, to = 0, since = 9, px = 0, py = 0;
  return (c: FieldContext, o: Live, place: (rx: number, ry: number, z: number, wide: number) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c, wide = aspect * (cols / rows), z = Math.min(1, wide / 1.16), one = 1 / (rows * z);
    // Turning over: half a turn with a lift, from whatever angle it had reached.
    const k12 = t % 12, back = o.side === "demo" ? k12 > 6 && k12 < 10 : o.side === "back";
    let flip: number;
    if (o.side === "demo") flip = Math.PI * (ease(c.clamp((k12 - 6) / 1.1)) + ease(c.clamp((k12 - 10) / 1.1)));
    else { const goal = back ? Math.PI : 0; if (turned !== goal) { from = turned < 0 ? goal : c.mix(from, to, ease(c.clamp(since / 0.9))); to = goal; turned = goal; since = c.dt ? 0 : 9; } else since += c.dt; flip = c.mix(from, to, ease(c.clamp(since / 0.9))); }
    const f = c.dt ? 1 - Math.exp(-c.dt * 6) : 1; px += ((pointer.inside ? pointer.x / cols - 0.5 : 0) - px) * f; py += ((pointer.inside ? pointer.y / rows - 0.5 : 0) - py) * f;
    const calm = pointer.inside ? 0.25 : 1, rx = -0.16 + calm * 0.07 * Math.sin(t * 0.8 + 1) - py * 0.6, ry = flip - 0.3 + calm * 0.2 * Math.sin(t * (Math.PI / 6)) + px * 1, float = 0.008 * Math.sin(t * 1.3);
    const ca = Math.cos(rx), sa = Math.sin(rx), cb = Math.cos(ry), sb = Math.sin(ry), front = cb > 0, A = rgb(o.colour), B = rgb(o.accent), lean = Math.sin(ry) * 1.3 + rx;
    place(rx, ry, z, wide);
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = (((x + 0.5) / cols - 0.5) * wide) / z, v = ((y + 0.5) / rows - CY) / z - float;
      // The room: a wash of the card's own colours, and its shadow with a spill of accent light below.
      const wash = Math.exp(-((u / 0.8) ** 2) - ((v - 0.05) / 0.4) ** 2), pool = Math.exp(-(((v - 0.4) / 0.032) ** 2) - (u / (0.12 + 0.36 * Math.abs(cb))) ** 2), m = c.clamp(0.5 + u * 0.9 + 0.25 * Math.sin(t * 0.4));
      const wall = 0.24 * wash + 0.4 * pool; put(i, Math.max(0.12, wall), [c.mix(A[0], B[0], m) + 24, c.mix(A[1], B[1], m) + 24, c.mix(A[2], B[2], m) + 30], c.clamp(wall / 0.12), 1);
      // Where this cell's line of sight meets the card's plane, for the front edge then the face behind it.
      const D = FAR, a1 = D * cb - u * sb * ca, b1 = u * sa, a2 = D * sb * sa - v * sb * ca, b2 = D * ca + v * sa, det = a1 * b2 - a2 * b1; if (Math.abs(det) < 1e-4) continue;
      const X = (u * D * b2 - v * D * b1) / det, Y = (a1 * v * D - a2 * u * D) / det, qx = Math.abs(X) - HW + ROUND, qy = Math.abs(Y) - HH + ROUND, edge = Math.hypot(Math.max(0, qx), Math.max(0, qy)) + Math.min(0, Math.max(qx, qy)) - ROUND;
      if (edge > 0) { const k = c.clamp((Math.max(0.006, one) - edge) / one + 0.45); if (k > 0.08 && !c.paper) put(i, 0.85, A.map((q) => c.mix(q, 255, 0.6)), k, 0.3); continue; }
      const sx = front ? X : -X, glare = Math.exp(-(((sx * 0.9 + Y * 0.55 - lean * 0.95) / 0.1) ** 2)), soft = Math.exp(-(((sx * 0.9 + Y * 0.55 - lean * 0.95 + 0.3) / 0.24) ** 2));
      // The engraving: two rosettes of fine lines crossing, like a banknote.
      const d1 = Math.hypot(sx - 0.3, Y + 0.02), a = Math.atan2(Y + 0.02, sx - 0.3), l1 = Math.sin(d1 * 120 + 5 * Math.sin(a * 7 + d1 * 9)), l2 = Math.sin((Y + 0.05 * Math.sin(sx * 9)) * 100 + 4 * Math.sin(sx * 14)), fine = c.smoothstep(0.55, 0.95, l1) * 0.8 * Math.exp(-d1 * 1.6) + c.smoothstep(0.7, 1, l2) * 0.22;
      const blend = c.clamp(0.5 + sx * 0.75 + Y * 0.9 + 0.12 * Math.sin(sx * 5 + 1)) ** 1.6, C = [0, 1, 2].map((q) => c.mix(A[q], B[q], blend)), hi = c.clamp(0.5 * glare + 0.16 * soft + fine * 0.5);
      put(i, (0.44 + 0.16 * blend + 0.22 * fine + 0.3 * glare + 0.12 * soft) * (c.paper ? 0.76 : 1), [c.mix(C[0], 255, hi * 0.8), c.mix(C[1], 255, hi * 0.8), c.mix(C[2], 255, hi * 0.8)], 1, 0.3);
      if (front) {
        const cx = X + 0.318, cy = Y + 0.062;
        if (Math.abs(cx) < 0.056 && Math.abs(cy) < 0.043) { const ln = Math.min(Math.abs(Math.abs(cy) - 0.016), Math.abs(cx) > 0.022 ? 9 : Math.abs(Math.abs(cx) - 0.021), Math.abs(cx) > 0.022 ? Math.abs(cy) : 9); put(i, ln < Math.max(0.0032, one * 0.5) ? 0.3 : 0.74 + 0.3 * glare - cy * 2.4, GOLD, 1, 0.2, 1); }
        const wx = X + 0.236, wy = Y + 0.062, wr = Math.hypot(wx + 0.02, wy); if (Math.abs(Math.atan2(wy, wx + 0.02)) < 0.72 && [0.018, 0.034, 0.05].some((q) => Math.abs(wr - q) < Math.max(0.0034, one * 0.5))) put(i, 0.92, [255, 255, 255], 1, 0.2);
        // The foil mark: an eight-petal flower whose colours run as the card turns.
        const fx = X - 0.35, fy = Y + 0.2, fr = Math.hypot(fx, fy), fa = Math.atan2(fy, fx), petal = 0.05 + 0.017 * Math.cos(fa * 8); if (fr < petal) { const h = fa + lean * 7 + fr * 40; put(i, fr < 0.013 ? 0.5 : 0.8 + 0.2 * Math.cos(fa * 8), [205 + 50 * Math.sin(h), 205 + 50 * Math.sin(h + 2.1), 215 + 40 * Math.sin(h + 4.2)], 1, 0.15, 1); }
      } else {
        if (Y > -0.215 && Y < -0.105) put(i, 0.13 + 0.3 * glare, [150, 152, 170], 1, 0.2);
        else if (Math.abs(Y + 0.01) < 0.042 && sx > -0.4 && sx < 0.3) { const box = sx > 0.14; put(i, box ? 0.98 : 0.8 - 0.14 * (Math.sin((sx + Y) * 170) > 0.3 ? 1 : 0), box ? [255, 255, 255] : [236, 232, 222], 1, 0.2); }
      }
    }
    if (c.paper) onPaper(c);
  };
}

export default function BankCard(props: BankCardProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), words = useRef<HTMLDivElement>(null);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    // The text lies on the card: the same turn and the same eye distance as the drawing, given to CSS.
    return (c: FieldContext) => draw(c, latest.current, (rx, ry, z, wide) => {
      const el = words.current, box = el?.parentElement; if (!el || !box) return;
      const h = box.clientHeight * z, up = CY * 100 + 0.8 * Math.sin(c.t * 1.3) * z;
      el.style.width = `${(200 * HW * z) / wide}%`; el.style.height = `${200 * HH * z}%`; el.style.top = `${up}%`;
      el.style.transform = `translate(-50%, -50%) perspective(${FAR * h}px) rotateX(${rx}rad) rotateY(${ry}rad)`;
      const front = Math.cos(ry) > 0; (el.children[0] as HTMLElement).style.visibility = front ? "visible" : "hidden"; (el.children[1] as HTMLElement).style.visibility = front ? "hidden" : "visible";
    });
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), shown = digits(p.number), last = shown.slice(-4);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div role="img" aria-label={`${p.issuer} payment card${/^\d{4}$/.test(last) ? ` ending ${last}` : ""}`} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size", overflow: "hidden" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} />
      <div ref={words} aria-hidden style={{ position: "absolute", left: "50%", top: "47%", width: "50%", height: "57%", pointerEvents: "none", containerType: "inline-size", color: "#fff", fontFamily: "ui-sans-serif, system-ui, sans-serif", textShadow: "0 0 2px rgb(10 8 24 / .9), 0 0 4px rgb(10 8 24 / .8), 0 1px 8px rgb(10 8 24 / .7)" }}>
        <div style={{ position: "absolute", inset: 0 }}>
          <span style={{ position: "absolute", left: "7%", top: "9%", fontSize: "7cqw", fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1 }}>{p.issuer}</span>
          <span style={{ position: "absolute", left: "7%", top: "57%", fontSize: "7.1cqw", fontWeight: 500, lineHeight: 1, letterSpacing: "0.035em", whiteSpace: "nowrap", fontFamily: "ui-monospace, Menlo, monospace" }}>{shown}</span>
          <span style={{ position: "absolute", left: "7%", bottom: "9%", maxWidth: "64%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "4.7cqw", fontWeight: 500, lineHeight: 1.2 }}>{p.holder || " "}</span>
          <span style={{ position: "absolute", right: "7%", bottom: "9%", fontSize: "4.7cqw", fontWeight: 500, lineHeight: 1.2, fontVariantNumeric: "tabular-nums" }}>{p.expiry || "MM/YY"}</span>
        </div>
        <div style={{ position: "absolute", inset: 0, transform: "rotateY(180deg)", visibility: "hidden" }}>
          <span style={{ position: "absolute", left: "65.5%", width: "17.5%", top: "44%", textAlign: "center", color: "#17171C", textShadow: "none", fontSize: "5.4cqw", fontWeight: 600, lineHeight: 1, fontFamily: "ui-monospace, Menlo, monospace" }}>{p.code || "•••"}</span>
          <span style={{ position: "absolute", left: "7%", bottom: "9%", fontSize: "4.2cqw", lineHeight: 1.2, opacity: 0.85 }}>{p.issuer}</span>
        </div>
      </div>
    </div>
  );
}
