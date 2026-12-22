"use client";
// AsciiUI · Castle strength · https://asciiui.site/animations/castle-strength
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "castle-strength",
  name: "Castle strength",
  job: "Interaction and states",
  use: "A camp that grows into a castle as the password gets stronger",
  description: "A tent on a hill becomes a wooden fort, then stone walls, then a castle with towers, flags and lit windows as your score goes from 0 to 1. Each part rises out of the ground with a puff of dust, and sinks again if the score drops, so the picture says how safe it is before anyone reads a word. The level is a real meter for screen readers. For password fields, security checks, account set-up and profile completeness.",
  tags: ["password", "strength", "security", "meter", "sign up", "score", "profile", "castle", "progress"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 9.6,
  loopSeconds: 14,
  fps: 60,
  layers: ["Castle", "Lights"],
} as const;

export type CastleStrengthProps = PieceProps & {
  /** How strong it is, 0 to 1, from your own check. Leave it out and a demo builds the castle. */
  strength?: number;
  /** The words for each level, weakest first, split by | or new lines. */
  words?: string;
  /** What is being measured, for screen readers. */
  label?: string;
  flags?: string;
  stone?: string;
  dusk?: string;
};

export const defaults = { words: "Too weak | Fair | Good | Strong", label: "Password strength", flags: "#F2543D", stone: "#B9B4C6", dusk: "#FF9A62" };

type Live = CastleStrengthProps & typeof defaults;

/** Under the default look: everything in Round dots, the accents on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const HILL = [104, 128, 92], WOOD = [176, 124, 78], WARM = [255, 206, 112], SKY = [84, 84, 158], GROUND = 0.75;
/** Towers, from the back: centre, half width, height, when they start to rise, and whether they get a pointed roof. */
const TOWERS: [number, number, number, number, boolean][] = [[0.02, 0.085, 0.47, 0.72, true], [-0.115, 0.045, 0.37, 0.8, true], [0.15, 0.045, 0.4, 0.84, true], [-0.32, 0.056, 0.29, 0.52, false], [0.34, 0.056, 0.29, 0.56, false]];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
const listOf = (s: string) => s.split(/[|\n]/).map((w) => w.trim()).filter(Boolean);
/** The demo: up in four steps, a rest, and back down. */
const demoAt = (t: number) => { const k = t % 14, step = (at: number) => { const e = Math.min(1, Math.max(0, (k - at) / 1.6)); return e * e * (3 - 2 * e); }; return 0.1 + 0.27 * step(1.2) + 0.27 * step(3.8) + 0.36 * step(6.4) - 0.9 * step(12); };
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
  let shown = -1;
  return (c: FieldContext, o: Live, tell: (s: number) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c, wide = aspect * (cols / rows), z = Math.min(1, wide / 1.02), one = 1 / (rows * z);
    const goal = o.strength === undefined ? demoAt(t) : c.clamp(o.strength); shown = shown < 0 || !c.dt || o.strength === undefined ? goal : shown + (goal - shown) * (1 - Math.exp(-c.dt * 2.4)); tell(goal);
    const S = shown, rise = (at: number, over = 0.16) => c.smoothstep(at, at + over, S), F = rgb(o.flags), ST = rgb(o.stone), DU = rgb(o.dusk);
    const fence = rise(0.2) * (1 - rise(0.5, 0.1)), wall = rise(0.44, 0.18), tent = 1 - rise(0.62, 0.1), gate = rise(0.56, 0.12), moat = rise(0.86, 0.1), lit = rise(0.8, 0.15), fire = 0.75 + 0.25 * Math.sin(t * 9) * Math.sin(t * 13.7);
    const hill = (u: number) => GROUND + 0.16 * (u * u) / 0.5 + 0.008 * Math.sin(u * 13), tops = TOWERS.map((T) => rise(T[3], 0.14));
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    /** Stone: courses of blocks, lit from the left, worn here and there. */
    const stone = (i: number, u: number, v: number, shade: number, near: number) => { const row = Math.floor(v / 0.026), col = Math.floor(u / 0.05 + (row & 1) * 0.5), fx = (u / 0.05 + (row & 1) * 0.5) - col, joint = v / 0.026 - row < 0.2 || fx < 0.11; put(i, (joint ? 0.62 : 0.9 + 0.2 * (c.hash(col, row, 3) - 0.5)) * shade, ST, 1, near); };

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const U = ((x + 0.5) / cols - 0.5) * wide, u = U / z, v = ((y + 0.5) / rows - 0.75) / z + 0.75, gv = hill(u);
      // Dusk: the last light low behind the hill, long clouds, a few stars, far mountains.
      const low = c.clamp((v - 0.05) / 0.7), sun = Math.exp(-((u / 0.62) ** 2) - ((v - 0.72) / 0.3) ** 2), band = c.smoothstep(0.12, 0.5, c.noise2(u * 1.7 + t * 0.012, v * 9)) * low * (1 - low * 0.35), k = c.clamp(low ** 1.8 * 0.75 + sun * 0.4), star = v < 0.42 && c.hash(x, y, 5) > 0.9955 ? (0.42 - v) * 2.2 * (0.6 + 0.4 * Math.sin(t * 2 + x)) : 0;
      if (star > 0.1) put(i, star, [235, 236, 255], 1, 0.95); else put(i, 0.17 + 0.3 * k + 0.2 * sun + 0.2 * band, [c.mix(SKY[0], DU[0], k), c.mix(SKY[1], DU[1], k), c.mix(SKY[2], DU[2], k)], 1, 0.95);
      const far = 0.66 - 0.1 * Math.abs(Math.sin(u * 2.3 + 0.7)) - 0.045 * Math.abs(Math.sin(u * 5.1 + 2)) - 0.012 * c.noise2(u * 14, 3); if (v > far && v < gv) put(i, 0.24 + 0.1 * (v - far) / 0.2, [112, 92, 142], 1, 0.9);

      // Towers behind the wall: crenellations, slits of light, and a pointed roof with a pennant once they stand.
      for (let n = 0; n < TOWERS.length; n++) {
        const [tx, hw, full, , cone] = TOWERS[n], up = tops[n]; if (up < 0.02) continue;
        const X = u - tx, base = hill(tx) + 0.01, top = base - full * up, lip = Math.abs(X) < hw + 0.012 && v < top + 0.045, notch = v < top + 0.018 && ((X + hw + 0.012) / 0.034) % 1 > 0.56, round = X / (hw + 0.012);
        if (v > top && v < base && Math.abs(X) < hw + (lip ? 0.012 : 0) && !notch) { const slit = Math.abs(X) < 0.0095 && [0.1, 0.2, 0.32].some((q) => Math.abs(v - top - q) < 0.02 && q < full * up - 0.05); if (slit) put(i, 0.5 + 0.5 * lit * (0.85 + 0.15 * fire), lit > 0.3 ? WARM : [70, 66, 92], 1, 0.4, 1); else stone(i, u - tx + 0.7, v - top + 2, (lip ? 0.72 : 0.6) - 0.3 * round * (round > 0 ? 1 : 0.35), 0.45); }
        const roof = cone ? c.smoothstep(0.75, 1, up) : 0, rh = hw * 2.3 * roof, ry = top + 0.006 - v;
        if (roof > 0.05 && ry > 0 && ry < rh && Math.abs(X) < (hw + 0.022) * (1 - ry / rh)) put(i, 0.66 - 0.34 * (X / hw) - ((ry / 0.022) % 1 < 0.25 ? 0.16 : 0), F, 0.86, 0.4);
        const tip = top - rh, pole = 0.075 * c.smoothstep(0.9, 1, up); if (pole > 0.01) { if (Math.abs(X) < Math.max(0.003, one * 0.5) && v < tip + 0.01 && v > tip - pole) put(i, 0.75, ST, 1, 0.35); const fx = X / 0.085, fy = (v - (tip - pole + 0.02 + 0.009 * Math.sin(fx * 7 - t * 6) * fx)) / 0.02; if (fx > 0.03 && fx < 1 && Math.abs(fy) < 1 - fx * 0.75) put(i, 0.82 + 0.16 * Math.sin(fx * 7 - t * 6 + 1), F, 1, 0.3, 1); }
      }
      // The curtain wall, its walk, torches, and a gate with a portcullis.
      const wt = GROUND + 0.015 - 0.165 * wall;
      if (wall > 0.02 && Math.abs(u) < 0.34 && v > wt && v < gv + 0.006 && !(v < wt + 0.02 && ((u + 1) / 0.044) % 1 > 0.55)) stone(i, u + 1, v + 1, 0.76 - 0.26 * c.clamp((v - wt) / 0.18) - 0.12 * c.clamp(u / 0.34), 0.3);
      if (gate > 0.05 && v < gv + 0.004) { const gx = Math.abs(u), arch = v > GROUND - 0.06 ? 0.05 : Math.sqrt(Math.max(0, 0.0025 - (v - GROUND + 0.06) ** 2)); if (gx < arch + 0.014 && v > GROUND - 0.125) { if (gx < arch) { const bar = (gx / 0.02) % 1 < 0.3 || (v / 0.022) % 1 < 0.24; put(i, bar ? 0.4 : 0.16 + 0.75 * lit * fire * c.clamp((v - GROUND + 0.12) / 0.1), bar ? [150, 120, 96] : WARM, 1, 0.25, 1); } else if (v > GROUND - 0.12) put(i, 0.86 * gate, ST, 1, 0.25); } }
      if (wall > 0.9) for (const tx of [-0.2, -0.1, 0.1, 0.2]) { const e = Math.hypot(u - tx, (v - wt - 0.055) * 0.7), f = Math.exp(-((e / 0.014) ** 2)), h = 0.4 * Math.exp(-e * 26) * fire; if (f > 0.35) put(i, 0.7 + 0.3 * fire, [255, 226, 140], 1, 0.2, 1); else if (h > 0.05 && v > wt) { lum[i] = c.clamp(lum[i] + h); r[i] = c.mix(r[i], 255, h); g[i] = c.mix(g[i], 190, h); } }
      // A fence of sharpened stakes, before there is stone, with a lookout.
      if (fence > 0.02 && v < gv + 0.01) {
        const sx = (u + 2) / 0.036, id = Math.floor(sx), fx = Math.abs(sx - id - 0.5), top = hill(u) - (0.115 + 0.014 * c.hash(id, 9)) * fence, open = Math.abs(u) < 0.045; if (Math.abs(u) < 0.33 && !open && fx < 0.43 && v > top + fx * 0.035) put(i, 0.74 - 0.55 * fx + 0.1 * (c.hash(id, 2) - 0.5) - (Math.abs(v - top - 0.055) < 0.007 ? 0.25 : 0), WOOD, 1, 0.3);
        const lx = u - 0.25, lt = GROUND - 0.3 * fence; if (Math.abs(lx) < 0.052 && v > lt && v < gv) { const roof = v < lt + 0.045 && Math.abs(lx) < (v - lt) * 1.15, floor = Math.abs(v - lt - 0.105) < 0.009, rail = Math.abs(v - lt - 0.08) < 0.005, leg = Math.abs(Math.abs(lx) - 0.036) < 0.0055, brace = v > lt + 0.11 && Math.abs(((v - lt) * 0.62) % 0.072 - 0.036 - lx) < 0.0055; if (roof || floor || rail || leg || brace) put(i, roof ? 0.8 : 0.64, WOOD, 1, 0.28); }
      }
      // The tent and its fire: where everyone starts.
      if (tent > 0.03 && wall < 0.75) { const h = 0.13 * tent, X = u + 0.04, q = (gv - v) / h; if (q > 0 && q < 1 && Math.abs(X) < 0.115 * (1 - q)) { const flap = Math.abs(X + 0.01) < 0.03 * (1 - q); put(i, flap ? 0.24 + 0.4 * fire : 0.86 - 0.3 * c.clamp(X / 0.1) - (Math.abs((X / 0.045) % 1) < 0.14 ? 0.14 : 0), flap ? WARM : [236, 214, 178], 1, 0.28); }
        const fx = u - 0.13, fy = gv - v, fl = Math.exp(-((fx / (0.016 * (1.2 - fy * 9))) ** 2)) * (fy > 0 && fy < 0.062 * (0.8 + 0.3 * Math.sin(t * 11 + fx * 90)) ? 1 : 0), hh = 0.5 * Math.exp(-Math.hypot(fx, fy - 0.02) * 9) * fire * tent; if (fl > 0.3) put(i, 0.75 + 0.25 * fire, fy < 0.028 ? [255, 236, 160] : [255, 150, 62], 1, 0.2, 1); else if (hh > 0.05) { lum[i] = c.clamp(lum[i] + hh * 0.7); r[i] = c.mix(r[i], 255, hh); g[i] = c.mix(g[i], 170, hh); b[i] = c.mix(b[i], 80, hh * 0.6); } }
      // The hill, with a path; a moat fills at its foot once the castle is whole.
      if (v > gv) { const d = v - gv, path = Math.abs(u - 0.09 * Math.sin(d * 14)) < 0.03 + d * 0.32, tuftd = c.noise2(u * 40, v * 60), warm = Math.exp(-(u * u) / 0.12) * 0.2; put(i, (path ? 0.52 : 0.33 + 0.13 * tuftd) + warm * (0.5 + 0.5 * lit) + (d < one * 1.5 ? 0.16 : 0) - d * 0.5, path ? [206, 176, 138] : HILL, 1, 0.5);
        const mv = v - 0.885; if (moat > 0.03 && mv > -0.012 * moat && !(path && mv < 0.075)) { const wave = Math.sin(u * 26 + 60 * mv + t * 1.6) * Math.sin(v * 190 - t * 2.2); put(i, (0.3 + 0.24 * c.smoothstep(0.35, 0.9, wave) + 0.18 * sun) * moat + (1 - moat) * lum[i], [c.mix(96, DU[0], 0.3 + 0.3 * sun), c.mix(130, DU[1], 0.3), 190], 1, 0.5); } else if (moat > 0.03 && path && mv > 0) put(i, (v / 0.02) % 1 < 0.24 ? 0.34 : 0.66, WOOD, 1, 0.3); }
      // Dust where something is rising.
      const busy = [fence * (1 - fence) * (S < 0.4 ? 4 : 0), wall * (1 - wall) * 4, ...tops.map((q) => q * (1 - q) * 3)].reduce((a, q) => Math.max(a, q), 0); if (busy > 0.05) { const dv = (gv - v + 0.02) / 0.07, dust = busy * Math.exp(-dv * dv) * Math.exp(-((u / 0.4) ** 4)) * c.clamp(0.2 + 1.2 * c.noise2(u * 13 + t, v * 16 - t * 2)); if (dust > 0.12) { lum[i] = c.mix(lum[i], 0.7, dust); r[i] = c.mix(r[i], 232, dust); g[i] = c.mix(g[i], 212, dust); b[i] = c.mix(b[i], 190, dust); } }
    }
    if (c.paper) onPaper(c);
  };
}

export default function CastleStrength(props: CastleStrengthProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), word = useRef<HTMLParagraphElement>(null);
  useEffect(() => { latest.current = p; });
  const words = listOf(p.words), wordAt = (s: number) => words[Math.min(words.length - 1, Math.max(0, Math.floor(s * words.length * 0.9999)))] ?? "", s = Math.min(1, Math.max(0, p.strength ?? 0));
  const field = useMemo(() => {
    const draw = createField();
    // In the demo the word follows the castle; with your own score React writes it.
    return (c: FieldContext) => draw(c, latest.current, (score) => {
      const el = word.current; if (!el || latest.current.strength !== undefined) return;
      const list = listOf(latest.current.words), say = list[Math.min(list.length - 1, Math.floor(score * list.length * 0.9999))] ?? ""; if (el.textContent !== say) el.textContent = say;
    });
  }, []);
  const stage = pieceStage(p, meta.defaultPreset), live = p.strength !== undefined;
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div {...(live ? { role: "meter", "aria-label": p.label, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(s * 100), "aria-valuetext": wordAt(s) } : {})} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} />
      <p ref={word} aria-hidden style={{ position: "absolute", left: "clamp(12px, 3cqw, 36px)", top: "clamp(10px, 2.6cqw, 32px)", margin: 0, padding: "0.2em 0.7em", borderRadius: 8, pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", fontSize: "clamp(14px, 2.5cqw, 26px)", fontWeight: 600, letterSpacing: "-0.01em", lineHeight: 1.3, background: p.transparent ? "rgb(255 255 255 / .86)" : "rgb(0 0 0 / .66)", color: p.transparent ? "#1C1B19" : "#FFF6E2" }}>{live ? wordAt(s) : words[0]}</p>
    </div>
  );
}
