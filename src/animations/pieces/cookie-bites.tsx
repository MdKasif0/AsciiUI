"use client";
// AsciiUI · Cookie bites · https://asciiui.site/animations/cookie-bites
// MIT licence. Free for personal and commercial use. No credit needed.

import { useMemo, useRef, useState, useEffect, type CSSProperties, type RefObject } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "cookie-bites",
  name: "Cookie bites",
  job: "Interaction and states",
  use: "A cookie notice where every yes takes a bite",
  description: "A cookie notice people read, because the cookie is right there. Every kind they allow takes a bite; every one they refuse puts it back, so they can see what they are giving away. Refusing is one press, the same size as allowing. It hands you the choice and sets nothing itself. Fits a panel, a phone sheet or a wide strip along the bottom of the page.",
  tags: ["cookies", "consent", "privacy", "gdpr", "banner", "notice", "preferences", "form", "checkbox", "legal"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 5.4,
  loopSeconds: null,
  fps: 60,
  layers: ["Cookie and plate", "Crumbs"],
} as const;

export type CookieBitesProps = PieceProps & {
  /** The heading, and a line under it. */
  title?: string;
  note?: string;
  /** The kinds of cookie, as "Name: what it does | …", up to five. A star after a name means the site can't work without it: always on. */
  kinds?: string;
  /** Names already allowed, for someone changing their mind: "Statistics, Marketing". */
  allowed?: string;
  /** The three buttons. The first two always look alike. */
  only?: string;
  all?: string;
  save?: string;
  /** What it says once they have chosen, and the button to choose again. */
  saved?: string;
  change?: string;
  /** Your policy page. An empty address hides the link. */
  policy?: string;
  policyHref?: string;
  /** Called with the names allowed. Keep the choice, and load only what it covers. */
  onChoose?: (allowed: string[]) => void;
  /** The cookie, its chocolate, the plate and the cloth under it. */
  dough?: string;
  chips?: string;
  plate?: string;
  cloth?: string;
  /** Allows them one by one, by itself, until somebody reaches for a box. */
  demo?: boolean;
  ariaLabel?: string;
};

export const defaults = {
  title: "Which cookies may we keep?", note: "Each one you allow takes a bite. Nothing is set until you choose.",
  kinds: "Needed*: signing in, your basket | Preferences: language and region | Statistics: which pages help | Marketing: ads on other sites", allowed: "",
  only: "Only what's needed", all: "Allow all", save: "Save my choice", saved: "Saved. You can change it any time.", change: "Change", policy: "Cookie policy", policyHref: "",
  dough: "#DB9C58", chips: "#4A2618", plate: "#8FB3C4", cloth: "#B5483F", demo: false,
};

type Live = CookieBitesProps & typeof defaults;

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** As many cells as divide the stage evenly, so the picture reaches both edges at any width: about 5px each, smaller on a phone. */
function useCells(box: RefObject<HTMLElement | null>) {
  const [cols, setCols] = useState(0);
  useEffect(() => {
    const look = new ResizeObserver(() => {
      const css = box.current?.clientWidth ?? 0, w = Math.round(css * Math.min(2, devicePixelRatio || 1)); if (!w) return;
      const small = Math.max(1, Math.floor(w / Math.min(240, Math.max(120, css / 5))));
      setCols(Math.floor(w / (w % small <= w % (small + 1) ? small : small + 1)));
    });
    if (box.current) look.observe(box.current);
    return () => look.disconnect();
  }, [box]);
  return cols || ("auto" as const);
}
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
type Kind = { name: string; more: string; must: boolean };
const kindsOf = (s: string): Kind[] => s.split("|").map((q) => { const [name, ...more] = q.split(":"); return { name: name.replace("*", "").trim(), more: more.join(":").trim(), must: name.includes("*") }; }).filter((q) => q.name).slice(0, 5);
const blend = (a: readonly number[], b: readonly number[], k: number) => a.map((q, j) => q + (b[j] - q) * Math.min(1, Math.max(0, k)));

/** The demo: a whole cookie, one more bite every so often, then a fresh one. */
const EVERY = 1.5, FRESH = 9.2, LOOP = 10.4;
/** The cookie's radius, a bite's, and the plate's, in stage heights. */
const R = 0.355, BITE = 0.12, PLATE = 0.5;
/** Where the chips are: angle, distance from the middle, size. Placed by hand so no two touch. */
const CHIPS = [[0.2, 0.05, 1], [1.5, 0.13, 0.8], [2.7, 0.14, 1.1], [3.9, 0.12, 0.85], [5.1, 0.15, 1], [0.55, 0.2, 0.9], [1.05, 0.26, 1.05], [1.85, 0.25, 1], [2.35, 0.285, 0.75], [3.1, 0.27, 0.95], [3.65, 0.235, 0.7], [4.2, 0.27, 1.1], [4.85, 0.265, 0.8], [5.5, 0.26, 1.05], [6.05, 0.215, 0.75], [6.2, 0.31, 0.7]];

function createField() {
  let key = "", n = 0, under = new Float32Array(0), over = new Float32Array(0), solid = new Uint8Array(0), chew = new Uint8Array(0); const grow: number[] = [], since: number[] = [], was: boolean[] = []; let told = "";
  return (c: FieldContext, o: Live, pick: { on: boolean[]; must: boolean[]; over: number; alone: boolean; small: boolean }, tell: (on: boolean[]) => void, place: (left: number, tall: boolean) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c, dt = Math.min(0.05, c.dt || 0), wide = aspect * (cols / rows), tall = wide < 1.2, z = tall ? Math.min(0.62, wide / 0.98) : 1, one = 1 / rows, count = pick.on.length;
    const cx = tall ? 0 : pick.small ? -wide / 2 + 0.24 : -wide / 2 + 0.46, cy = tall ? PLATE * z * 0.76 : 0.5, D = rgb(o.dough), H = rgb(o.chips), P = rgb(o.plate), K = rgb(o.cloth);
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    const each = (u0: number, u1: number, v0: number, v1: number, draw: (i: number, u: number, v: number) => void) => {
      const x0 = Math.max(0, Math.floor((u0 / wide + 0.5) * cols)), x1 = Math.min(cols - 1, Math.ceil((u1 / wide + 0.5) * cols)), y0 = Math.max(0, Math.floor(v0 * rows)), y1 = Math.min(rows - 1, Math.ceil(v1 * rows));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) draw(y * cols + x, ((x + 0.5) / cols - 0.5) * wide, (y + 0.5) / rows);
    };

    // What doesn't move is worked out once: the cloth and the plate in one picture, the whole cookie in another.
    const now = [cols, rows, aspect.toFixed(4), pick.small, o.dough, o.chips, o.plate, o.cloth].join();
    if (now !== key) {
      key = now; n = cols * rows; under = new Float32Array(n * 4); over = new Float32Array(n * 4); solid = new Uint8Array(n); chew = new Uint8Array(n); place((cx + PLATE + 0.05) / wide + 0.5, tall);
      const bump = (x: number, y: number) => c.noise2(x * 11 + 3, y * 11) * 0.5 + c.noise2(x * 23, y * 23 + 7) * 0.2;
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
        const u = (((x + 0.5) / cols - 0.5) * wide - cx) / z, v = ((y + 0.5) / rows - cy) / z, d = Math.hypot(u, v), a = Math.atan2(v, u), keep = (l: number, C: readonly number[], to: Float32Array) => { to[i * 4] = Math.max(0, l); to[i * 4 + 1] = C[0]; to[i * 4 + 2] = C[1]; to[i * 4 + 3] = C[2]; };
        if (d < PLATE) { // Glaze: a rim, a step down to the well, speckles, and the window in it.
          const lit = -(u * 0.62 + v * 0.78) / PLATE, rim = d > PLATE * 0.76, edge = c.smoothstep(PLATE * 0.955, PLATE, d), step = Math.exp(-(((d - PLATE * 0.76) / 0.011) ** 2)), speck = c.hash(x, y, 7) > 0.975, shine = Math.exp(-(((d - PLATE * 0.88) / 0.02) ** 2)) * c.smoothstep(0.55, 1, lit / (d / PLATE)); keep((rim ? 0.6 + 0.22 * lit : 0.5 - 0.1 * lit) - 0.28 * step * lit - 0.14 * edge + 0.55 * shine - (speck ? 0.2 : 0), blend(P, [255, 255, 255], shine + (rim ? 0.12 : 0)), under);
        } else { // A checked cloth, laid at an angle, gone before the words begin.
          const p = u * 0.94 + v * 0.34, q = v * 0.94 - u * 0.34, s = 0.13, e = Math.floor(p / s) & 1, f = Math.floor(q / s) & 1, fade = c.clamp(1.15 - 1.3 * c.smoothstep(PLATE - 0.26, PLATE + 0.05, tall ? v : u) - 0.15 * c.hash(x, y, 3)), shade = 1 - 0.55 * Math.exp(-(((Math.hypot(u - 0.025, v - 0.04) - PLATE) / 0.045) ** 2)); keep((e && f ? 0.36 : e || f ? 0.25 : 0.5) * fade * shade * (0.94 + 0.12 * c.hash(x, y)), e || f ? K : [240, 226, 208], under);
        }
        const edge = R * (1 + 0.022 * c.noise2(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2) + 0.012 * c.noise2(Math.cos(a) * 9, Math.sin(a) * 9 + 3)), e = d / edge; if (e > 1) { over[i * 4] = -1; continue; }
        const relief = (bump(u + 0.012, v + 0.015) - bump(u, v)) * 0.85, dome = (-u * 0.5 - v * 0.62) * 0.6 * e, crack = c.smoothstep(0.07, 0.015, Math.abs(c.noise2(u * 6.5 + 2, v * 6.5 + 5) + 0.35 * c.noise2(u * 17, v * 17))) * c.smoothstep(-0.05, 0.3, c.noise2(u * 3 + 20, v * 3)) * 0.34, toast = c.smoothstep(0.62, 1, e);
        keep(0.84 + relief + dome - crack - 0.2 * toast - (e > 0.965 ? 0.12 : 0) + 0.05 * (c.hash(x, y, 9) - 0.5), blend(blend(D, [255, 226, 160], 0.22 * (1 - e) + 0.5 * relief), [150, 82, 34], 0.62 * toast + 1.2 * crack), over);
        for (const [q, w, k] of CHIPS) { const X = u - Math.cos(q) * w, Y = v - Math.sin(q) * w, s = 0.036 * k, m = Math.hypot(X, Y) / (s * (1 + 0.16 * Math.sin(Math.atan2(Y, X) * 3 + q * 5))); if (m < 1) keep(0.6 - 0.34 * ((X + Y) / s) * 0.5 - 0.2 * m * m + 0.7 * Math.exp(-(((X + s * 0.34) ** 2 + (Y + s * 0.38) ** 2) / (s * s * 0.045))), blend(H, [255, 236, 214], 0.75 * Math.exp(-(((X + s * 0.34) ** 2 + (Y + s * 0.38) ** 2) / (s * s * 0.05)))), over); else if (m < 1.28 && X + Y > 0) over[i * 4] *= 0.72; }
      }
    }

    // Which bites are taken: from the boxes, or from the clock. Three quick nibbles each; putting one back is smoother.
    const q = t % LOOP, on = pick.on.map((e, k) => (pick.alone ? pick.must[k] || (q > EVERY * (k + 0.2 - pick.must.filter((m, j) => m && j < k).length + 1) && q < FRESH + 0.2) : e)), state = on.map(Number).join(""); if (state !== told) { told = state; tell(on); }
    let jolt = 0; const bites = on.map((yes, k) => {
      const start = EVERY * (k + 0.2 - pick.must.filter((m, j) => m && j < k).length + 1); if (was[k] === undefined || !dt) { was[k] = yes; since[k] = -9; grow[k] = yes ? 1 : 0; } else if (was[k] !== yes) { was[k] = yes; since[k] = t; }
      const age = pick.alone && !pick.must[k] ? (yes ? q - start : 9) : t - since[k], nib = (c.clamp(age / 0.08) + c.clamp((age - 0.17) / 0.08) + c.clamp((age - 0.34) / 0.08)) / 3; if (pick.alone) grow[k] = yes ? (pick.must[k] ? 1 : q > FRESH ? 1 - c.smoothstep(FRESH - 0.5, FRESH, q) : nib) : 0; else if (dt) grow[k] = yes ? Math.max(nib, age > 1 ? 1 : 0) : Math.max(0, grow[k] - dt / 0.35);
      if (yes && age >= 0 && age < 0.42 && age % 0.17 < 0.045) jolt = 1; const a = count < 2 ? -0.5 : -1.36 + (2.72 * k) / (count - 1), w = tall ? Math.PI / 2 - a : a, size = BITE * Math.min(1, 4.3 / count) * (pick.must[k] ? 0.72 : 1); return { x: Math.cos(w) * R * 1.02, y: Math.sin(w) * R * 1.02, w, size, g: grow[k], age: yes ? age : 9, k };
    });
    const scallop = (w: number) => 1 + 0.13 * Math.abs(Math.sin(w * 3.5)), sway = 0.3 * Math.sin(t * 0.32);

    // Is the cookie there or eaten? Then its light: leaves move across the window.
    for (let i = 0; i < n; i++) solid[i] = over[i * 4] >= 0 ? 1 : 0; chew.fill(0);
    for (const e of bites) if (e.g > 0) each(cx + (e.x - 0.2) * z, cx + (e.x + 0.2) * z, cy + (e.y - 0.2) * z, cy + (e.y + 0.2) * z, (i, u, v) => { const X = (u - cx) / z - e.x, Y = (v - cy) / z - e.y, d = Math.hypot(X, Y) / (e.size * scallop(Math.atan2(Y, X) - e.w) * (0.25 + 0.75 * e.g)); if (d < 1) solid[i] = 0; else if (d < 1.13) chew[i] = 1; });
    const sx = Math.max(1, Math.round((0.022 * z * rows) / aspect)), sy = Math.max(1, Math.round(0.03 * z * rows));
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const j = jolt && x > 0 ? i - 1 : i, u = ((x + 0.5) / cols - 0.5) * wide, v = (y + 0.5) / rows, sun = 0.8 + 0.3 * c.smoothstep(-0.3, 0.3, c.noise2(u * 1.9 + sway, v * 1.9 - u * 0.7 + t * 0.05)), top = solid[j] === 1, from = (top ? over : under), at = (top ? j : i) * 4, shade = !top && x >= sx && y >= sy && solid[i - sy * cols - sx] ? 0.42 : 1;
      let l = from[at] * sun * shade; lum[i] = 0; r[i] = from[at + 1]; g[i] = from[at + 2]; b[i] = from[at + 3]; const d = Math.hypot(u - cx, v - cy) / z;
      if (top && chew[j]) { l = l * 0.55 + 0.42 + 0.16 * (c.hash(x, y, 3) - 0.5); r[i] = c.mix(r[i], 255, 0.42); g[i] = c.mix(g[i], 214, 0.5); b[i] = c.mix(b[i], 140, 0.5); }
      lum[i] = c.clamp(l); depth[i] = top ? 0.2 : d < PLATE ? 0.5 : 1; layer[i] = 0;
    }
    // Where the one under the pointer would bite.
    const next = bites[pick.over]; if (next && next.g < 0.02) each(cx + (next.x - 0.2) * z, cx + (next.x + 0.2) * z, cy + (next.y - 0.2) * z, cy + (next.y + 0.2) * z, (i, u, v) => { const X = (u - cx) / z - next.x, Y = (v - cy) / z - next.y, w = Math.atan2(Y, X) - next.w, d = Math.hypot(X, Y) - next.size * scallop(w); if (Math.abs(d) < Math.max(0.005, one * 0.6) && solid[i] && Math.sin(w * 26 + t * 4) > -0.2) put(i, 1, [255, 246, 226], 1, 0.05, 1); });
    // Crumbs jump out with every nibble and stay on the plate.
    for (const e of bites) if (e.g > 0) for (let k = 0; k < 13; k++) {
      const h = (j: number) => c.hash(e.k * 31 + k, j), born = (k % 3) * 0.17, f = Math.min(1, Math.max(0, e.age - born) / 0.42), w = e.w + (h(1) - 0.5) * 2.6, far = 0.03 + 0.17 * h(2) ** 0.7, x = cx + (e.x * 0.9 + Math.cos(w) * far * f) * z, y = cy + (e.y * 0.9 + Math.sin(w) * far * f - 0.09 * Math.sin(f * Math.PI)) * z, s = Math.max(one * 0.6, (0.005 + 0.0085 * h(3) ** 2) * z) * Math.min(1, e.g * 1.4), dark = h(4) > 0.72; if (f <= 0) continue;
      each(x - s, x + s * 1.9, y - s, y + s * 1.9, (i, u, v) => { if (Math.hypot(u - x, v - y) < s) put(i, 0.86 - 7 * (u - x + v - y), dark ? H : blend(D, [255, 220, 150], 0.3 * h(5)), dark ? 1.5 : 1, 0.1, 1); else if (Math.hypot(u - x - s * 0.8, v - y - s * 0.8) < s && depth[i] > 0.15) lum[i] *= 0.6; });
    }
    if (c.paper) onPaper(c); else trim(c);
  };
}

export default function CookieBites(props: CookieBitesProps) {
  const p = { ...defaults, ...props } as Live, root = useRef<HTMLDivElement>(null), [draw] = useState(createField), kinds = useMemo(() => kindsOf(p.kinds), [p.kinds]);
  const still = !!p.paused && p.seek !== undefined, start = () => { const names = p.allowed.split(",").map((q) => q.trim().toLowerCase()); return kinds.filter((k) => names.includes(k.name.toLowerCase())).map((k) => k.name); };
  const [yes, setYes] = useState<string[]>(start), [over, setOver] = useState(-1), [shown, setShown] = useState<boolean[]>([]), [done, setDone] = useState(false), [used, setUsed] = useState(false), alone = still || (!!p.demo && !used), on = kinds.map((k) => k.must || yes.includes(k.name));
  const field = (c: FieldContext) => draw(c, p, { on, must: kinds.map((k) => k.must), over, alone, small: (root.current?.clientWidth ?? 999) < 600 }, setShown, (left, tall) => { const box = root.current?.querySelector<HTMLElement>(".cookie-bites"); if (box) { box.style.setProperty("--left", `${left * 100}%`); box.dataset.tall = String(tall); } });
  // The demo stops as soon as somebody reaches for it, and leaves the boxes as they were.
  const take = () => { if (alone && !still) { setUsed(true); setYes(kinds.filter((_, j) => shown[j]).map((k) => k.name)); } };
  const choose = (names: string[]) => { setYes(names); setDone(true); p.onChoose?.(kinds.filter((k) => k.must || names.includes(k.name)).map((k) => k.name)); };
  const stage = pieceStage(p, meta.defaultPreset), cells = useCells(root);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const pale = p.transparent;
  return (
    <div ref={root} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} cols={p.cols === undefined || p.cols === "auto" ? cells : p.cols} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      <style>{`.cookie-bites{position:absolute;left:var(--left,58%);right:3.5%;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;gap:clamp(6px,1.5cqh,14px);font:400 clamp(11px,1.45cqw,16px)/1.3 ui-sans-serif,system-ui,sans-serif;pointer-events:none}
.cookie-bites[data-tall=true]{left:6%;top:auto;bottom:4.5%;font-size:14px}.cookie-bites p{margin:0}.cookie-bites h2{margin:0;font-size:clamp(15px,max(2.7cqw,3.2cqh),32px);font-weight:600;letter-spacing:-.02em;line-height:1.1;text-wrap:balance}
.cookie-bites ul{list-style:none;margin:0;padding:0;display:grid;gap:clamp(2px,.8cqh,7px)}.cookie-bites label{pointer-events:auto;display:flex;align-items:flex-start;gap:.6em;cursor:pointer;min-height:24px;padding:1px 0}.cookie-bites label:has(:disabled){cursor:default}
.cookie-bites input{flex:none;width:1.15em;height:1.15em;margin:.08em 0 0;accent-color:var(--dough)}.cookie-bites small{font-size:.86em;opacity:.82}.cookie-bites b{font-weight:600;margin-right:.45em}
.cookie-bites div{display:flex;flex-wrap:wrap;gap:.55em;align-items:center}.cookie-bites button,.cookie-bites a{pointer-events:auto;font:inherit;font-weight:600;color:inherit;cursor:pointer}.cookie-bites button{border:0;border-radius:8px;padding:.5em 1em;min-height:30px;background:var(--key);color:var(--name);text-shadow:none}
.cookie-bites .plain{background:none;color:inherit;padding:.5em .2em;text-decoration:underline;text-underline-offset:.2em;text-shadow:inherit}
@container (max-width:599px) and (max-height:330px){.cookie-bites{gap:5px;font-size:10.5px}.cookie-bites ul{grid-template-columns:auto auto;justify-content:start;column-gap:12px}.cookie-bites small,.cookie-bites h2+p{display:none}.cookie-bites button{padding:.4em .7em;min-height:26px}}
@container (min-width:600px) and (max-height:380px){.cookie-bites ul{grid-template-columns:auto auto;justify-content:start;column-gap:24px}}`}</style>
      <section className="cookie-bites" aria-label={p.title} onPointerEnter={take} onFocus={take} style={{ colorScheme: pale ? "light" : "dark", color: pale ? "#1C1B19" : "#FBF3E6", textShadow: pale ? "0 0 4px #fff" : "0 0 8px #000, 0 0 3px #000", "--dough": p.dough, "--key": pale ? "#2A1C14" : "#FBF1E0", "--name": pale ? "#fff" : "#1D120B" } as CSSProperties}>
        <span role="status"><h2>{done ? p.saved : p.title}</h2></span>
        {done ? <div><button type="button" onClick={() => setDone(false)}>{p.change}</button></div> : <>
          {p.note && <p>{p.note}</p>}
          <ul onPointerLeave={() => setOver(-1)}>{kinds.map((k, j) => <li key={k.name}><label onPointerEnter={() => setOver(j)}><input type="checkbox" checked={alone ? !!shown[j] : on[j]} disabled={k.must} onChange={() => setYes(yes.includes(k.name) ? yes.filter((q) => q !== k.name) : [...yes, k.name])} /><span><b>{k.name}</b>{k.more && <small>{k.more}</small>}</span></label></li>)}</ul>
          <div><button type="button" onClick={() => choose([])}>{p.only}</button><button type="button" onClick={() => choose(kinds.map((k) => k.name))}>{p.all}</button></div>
          <div>{p.save && <button type="button" className="plain" onClick={() => choose(yes)}>{p.save}</button>}{p.policyHref && <a className="plain" href={p.policyHref}>{p.policy}</a>}</div>
        </>}
      </section>
    </div>
  );
}
