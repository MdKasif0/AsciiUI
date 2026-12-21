"use client";
// AsciiUI · Web weaver · https://asciiui.site/animations/web-weaver
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "web-weaver",
  name: "Web weaver",
  job: "Interaction and states",
  use: "A spider spinning a web where there's nothing yet",
  description: "A spider lays a web thread by thread, spokes first, then the spiral, over your own message and button. Move the pointer onto the web and it runs to you, shaking the threads. Pass progress to have it spin as your work gets done. For empty lists, first runs, quiet inboxes and Halloween.",
  tags: ["spider", "web", "empty state", "nothing here", "first run", "progress", "halloween", "404"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  style: "braille",
  posterT: 5.9,
  loopSeconds: 34,
  fps: 60,
  layers: ["Web and spider"],
} as const;

export type WebWeaverProps = PieceProps & {
  /** The line under the web. Real text. */
  title?: string;
  /** A quieter line under it. */
  message?: string;
  /** Your link or button. */
  children?: ReactNode;
  /** 0 to 1: how much of the web is spun. Leave out to spin, rest and start again. */
  progress?: number;
  /** Seconds to spin a whole web. */
  duration?: number;
  /** The threads. */
  silk?: string;
  /** The spider. */
  spider?: string;
  ariaLabel?: string;
};

export const defaults = { title: "Nothing here yet", message: "Add your first project and it will show up here.", duration: 26, silk: "#A9BCCB", spider: "#FFB24A" };

type Live = WebWeaverProps & typeof defaults;
type Step = { x: number; y: number; at: number; thread: boolean };

const LAYER_STYLES: StyleSpec[] = ["braille"], TAU = Math.PI * 2, REST = 6.4, FADE = 1.6, SPOKES = 15, TURNS = 11;
/** Cells 6px wide, so whole-pixel braille dots fill the stage edge to edge. */
const CELLS = { fontSize: 10, minCols: 75, maxCols: 200 };
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };

function createField() {
  let key = "", path: Step[] = [], total = 1, when = new Float32Array(0), turn = new Float32Array(0), dew: { x: number; y: number; at: number }[] = [];
  let sx = 0, sy = 0, face = 0, walked = 0, lastT = -1, chase = 0, shake = -9, kx = 0, ky = 0, was = false;

  // fine: braille lights whole dots, so a thread is on or off and its colour carries the shade; glyphs carry it in their weight.
  return (c: FieldContext, o: Live, fine: boolean) => {
    const { cols, rows, t, aspect, lum, r, g, b, depth, pointer } = c;
    const wide = aspect * (cols / rows), words = !!(o.title || o.message || o.children), hubX = wide * 0.5, hubY = words ? 0.365 : 0.48, R = Math.min(words ? 0.31 : 0.41, wide * 0.36);
    const k = `${cols}x${rows}|${c.seed}|${words}`, coarse = rows < 135, turns = coarse ? 7 : TURNS;
    if (k !== key) {
      key = k; path = []; total = 0; dew = []; lastT = -1;
      when = new Float32Array(cols * rows).fill(9); turn = new Float32Array(cols * rows);
      const ang = Array.from({ length: SPOKES }, (_, q) => ((q + 0.5 * (c.hash(q, 1, c.seed) - 0.5)) / SPOKES) * TAU - 1.2);
      const far = ang.map((a, q) => R * (0.97 + 0.08 * c.hash(q, 2, c.seed)) * (1 + 0.24 * Math.abs(Math.cos(a)) ** 2));
      const at = (q: number, f: number) => { const j = ((q % SPOKES) + SPOKES) % SPOKES; return [hubX + Math.cos(ang[j]) * far[j] * f, hubY + Math.sin(ang[j]) * far[j] * f]; };
      let lx = hubX, ly = hubY;
      const go = (x: number, y: number, thread: boolean) => { total += Math.hypot(x - lx, y - ly) * (thread ? 1 : 0.4); path.push({ x, y, at: total, thread }); lx = x; ly = y; };
      go(hubX, hubY, false);
      // Spokes, opposite ones in turn, some running on as guy lines to the edge of the stage; then the spiral, outside in.
      for (let q = 0; q < SPOKES; q++) { const j = (q * 7) % SPOKES, [x, y] = at(j, j % 2 ? 1.12 : 2.6); go(x, y, true); go(hubX, hubY, false); }
      for (let q = 0; q < 3; q++) for (let j = 0; j <= SPOKES; j++) { const [x, y] = at(j, 0.05 + 0.035 * q); go(x, y, true); }
      go(...(at(0, 1) as [number, number]), false);
      for (let q = 0; q <= SPOKES * turns; q++) {
        const f = 1 - 0.8 * (q / (SPOKES * turns)), [x, y] = at(q, f), [mx, my] = [(lx + x) / 2, (ly + y) / 2];
        if (q) go(c.mix(mx, hubX, 0.055), c.mix(my, hubY, 0.055), true); // each thread sags a little towards the middle
        go(x, y, true);
        if (c.hash(q, 4, c.seed) > 0.62) dew.push({ x, y, at: total });
      }
      go(hubX, hubY, false);
      // Draw every thread once, each sample holding the moment it is laid.
      let px = hubX, py = hubY, from = 0;
      for (const s of path) {
        if (s.thread) { const n = Math.ceil(Math.hypot(s.x - px, s.y - py) * rows * 1.5) + 1; for (let q = 0; q <= n; q++) { const x = c.mix(px, s.x, q / n), y = c.mix(py, s.y, q / n), cx = Math.floor((x / wide) * cols), cy = Math.floor(y * rows); if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) continue; const i = cy * cols + cx, m = c.mix(from, s.at, q / n) / total; if (m < when[i]) { when[i] = m; turn[i] = Math.atan2(y - hubY, x - hubX); } } }
        px = s.x; py = s.y; from = s.at;
      }
      for (const d of dew) d.at /= total;
    }

    // How much is spun. On its own clock it starts part way in, so there is a web to see at once.
    const D = Math.max(4, o.duration), cycle = D + REST + FADE, s = (t + D * 0.6) % cycle;
    const P = o.progress !== undefined ? c.clamp(o.progress) : c.clamp(s / D), gone = o.progress === undefined ? c.clamp((s - D - REST) / FADE) : 0;
    let lo = 0, hi = path.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (path[m].at < P * total) lo = m + 1; else hi = m; }
    const A = path[Math.max(0, lo - 1)], Z = path[lo], f = Z.at > A.at ? c.clamp((P * total - A.at) / (Z.at - A.at)) : 1, hx = c.mix(A.x, Z.x, f), hy = c.mix(A.y, Z.y, f);

    // The spider keeps to its thread; with the pointer on the web it runs there instead, then goes back to work.
    const dt = lastT < 0 || t < lastT ? 0 : Math.min(0.05, t - lastT), mx = (pointer.x / cols) * wide, my = pointer.y / rows, on = pointer.inside && Math.hypot(mx - hubX, my - hubY) < R * 1.3;
    if (pointer.down && !was && on) { shake = t; kx = mx; ky = my; }
    was = pointer.down; if (t < shake) shake = -9;
    chase = dt ? c.clamp(chase + (on ? 2.5 : -1.2) * dt) : 0;
    if (!dt || (!on && chase <= 0)) {
      const back = Math.max(0, P * total - 0.02), n = lo; let q = n; while (q > 0 && path[q].at > back) q--;
      const E = path[q], N = path[Math.min(path.length - 1, q + 1)], e = N.at > E.at ? (back - E.at) / (N.at - E.at) : 1, ox = c.mix(E.x, N.x, e), oy = c.mix(E.y, N.y, e);
      if (Math.hypot(hx - ox, hy - oy) > 1e-3) { const to = Math.atan2(hy - oy, hx - ox); face = dt ? face + Math.atan2(Math.sin(to - face), Math.cos(to - face)) * (1 - Math.exp(-14 * dt)) : to; }
      sx = hx; sy = hy; walked = P * total;
    } else {
      const gx = on ? mx : hx, gy = on ? my : hy, d = Math.hypot(gx - sx, gy - sy), step = Math.min(d, (0.25 + d * 3.2) * dt);
      if (d > 0.012) { const to = Math.atan2(gy - sy, gx - sx); face += Math.atan2(Math.sin(to - face), Math.cos(to - face)) * (1 - Math.exp(-12 * dt)); sx += ((gx - sx) / d) * step; sy += ((gy - sy) / d) * step; walked += step; }
    }
    lastT = t;

    const S = rgb(o.silk), C = rgb(o.spider), ring = t - shake, bob = P >= 1 && !chase ? 0.004 * Math.sin(t * 2.4) : 0;
    for (let y = 0, i = 0; y < rows; y++) {
      const v = (y + 0.5) / rows, foot = words ? 1 - 0.9 * c.smoothstep(0.66, 0.73, v) : 1;
      for (let x = 0; x < cols; x++, i++) {
        const u = ((x + 0.5) / cols) * wide;
        // The web breathes in the air, and a touch sends a ripple out through it.
        const d0 = Math.hypot(u - kx, v - ky), rip = ring < 1.6 ? 2.6 * Math.sin(d0 * 60 - ring * 30) * Math.exp(-ring * 2.6 - ((d0 - ring * 0.55) ** 2) * 60) : 0, hold = c.clamp(1.2 - Math.hypot(u - hubX, v - hubY) / (R * 1.5));
        const yy = Math.round(y + (0.9 * Math.sin(t * 1.5 + u * 5) * hold + rip) * Math.min(1, rows / 160)), j = Math.min(rows - 1, Math.max(0, yy)) * cols + x, w = when[j];
        depth[i] = 0.7;
        r[i] = S[0] * 0.7 * foot; g[i] = S[1] * 0.7 * foot; b[i] = S[2] * 0.7 * foot;
        if (w > P || (gone > 0 && c.hash(x >> 1, y >> 2, 3) < gone)) continue;
        const fresh = Math.exp(-(P - w) * 26) * (P < 1 ? 1 : 0), sheen = Math.max(0, Math.cos(turn[j] - t * 0.7)) ** 14 + 0.7 * Math.max(0, Math.cos(turn[j] + 2.4 - t * 0.7)) ** 20;
        const l = c.clamp(0.42 + 0.5 * sheen + 0.7 * fresh) * foot * (1 - gone), m = c.clamp(0.8 * fresh + 0.55 * sheen);
        const k = fine ? l : 0.7 + 0.3 * l; lum[i] = l > 0.08 ? (fine ? 1 : 0.2 + l * 0.6) : 0; r[i] = c.mix(S[0], 255, m) * k; g[i] = c.mix(S[1], 255, m) * k; b[i] = c.mix(S[2], 255, m) * k;
      }
    }
    const dot = (u: number, v: number, rad: number, C2: readonly number[], l: number) => {
      for (let y = Math.max(0, Math.floor((v - rad) * rows)); y <= Math.min(rows - 1, (v + rad) * rows); y++) for (let x = Math.max(0, Math.floor(((u - rad) / wide) * cols)); x <= Math.min(cols - 1, ((u + rad) / wide) * cols); x++) {
        if (Math.hypot(((x + 0.5) / cols) * wide - u, (y + 0.5) / rows - v) > rad) continue;
        const i = y * cols + x; lum[i] = l ? 1 : 0; const k2 = l || 0.8; r[i] = C2[0] * k2; g[i] = C2[1] * k2; b[i] = C2[2] * k2; depth[i] = 0.1;
      }
    };
    if (!gone) dew.forEach((d, q) => { if (d.at < P) dot(d.x, d.y, 0.0042, [226, 240, 255], 0.55 + 0.45 * Math.sin(t * 2.2 + q * 1.7) ** 2); });

    // The spider: eight jointed legs that step in two sets of four, a striped abdomen and a small head with bright eyes.
    const z = Math.min(1, wide / 1.1) * (words ? 1.25 : 1.5) * (coarse ? 1.25 : 1), ca = Math.cos(face), sa = Math.sin(face), put = (a: number, q: number): [number, number] => [sx + (a * ca - q * sa) * z, sy + bob + (a * sa + q * ca) * z];
    const line = (a: [number, number], e: [number, number], rad: number, C2: readonly number[], l: number) => { const n = Math.ceil(Math.hypot(e[0] - a[0], e[1] - a[1]) * rows) + 1; for (let q = 0; q <= n; q++) dot(c.mix(a[0], e[0], q / n), c.mix(a[1], e[1], q / n), rad, C2, l); };
    const legs: [number, number][][] = [];
    for (let q = 0; q < 8; q++) {
      const side = q < 4 ? -1 : 1, n = q % 4, a0 = [0.07, 0.035, -0.02, -0.07][n], reach = [0.082, 0.1, 0.1, 0.085][n], ph = walked * 17 + ((n + (side > 0 ? 1 : 0)) % 2) * Math.PI, tap = P >= 1 && !chase ? 0.005 * Math.max(0, Math.sin(t * 3 + q * 2)) : 0;
      const fa = a0 * 1.35 + 0.02 * Math.sin(ph) + tap, fq = side * (reach - 0.008 * Math.max(0, Math.cos(ph)));
      legs.push([put(0.012 - n * 0.006, side * 0.012), put(a0 * 0.75, side * reach * 0.62), put(fa, fq)]);
    }
    for (const L of legs) { line(L[0], L[1], 0.0125, C, 0); line(L[1], L[2], 0.0105, C, 0); }
    dot(...put(-0.042, 0), 0.05 * z, C, 0); dot(...put(0.016, 0), 0.034 * z, C, 0);
    for (const L of legs) { line(L[0], L[1], 0.0056, C, 0.86); line(L[1], L[2], 0.0036, C, 0.72); }
    for (let q = 0; q < 9; q++) { const a = -0.078 + q * 0.008, w = 0.034 * Math.sqrt(Math.max(0.05, 1 - ((a + 0.044) / 0.04) ** 2)); line(put(a, -w), put(a, w), 0.0045 * z, C, q % 3 === 1 ? 0.42 : 1); }
    dot(...put(0.014, 0), 0.021 * z, C, 0.82);
    for (const e of [-1, 1]) dot(...put(0.027, e * 0.0085), 0.0045 * z, [255, 255, 255], 1);
  };
}

export default function WebWeaver(props: WebWeaverProps) {
  const p = { ...defaults, ...props } as Live;
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const latest = useRef({ p, fine: true });
  useEffect(() => { latest.current = { p, fine: style === LAYER_STYLES || style === "braille" }; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current.p, latest.current.fine);
  }, []);
  const font = "ui-sans-serif, system-ui, sans-serif";
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "inline-size" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A spider spinning a web"} />
      {/* The message and your button are real text, sharp at any size. Without a background they take the page's colour. */}
      <div style={{ position: "absolute", left: 0, right: 0, top: "74%", display: "flex", flexDirection: "column", alignItems: "center", gap: "clamp(2px, 0.8cqw, 8px)", padding: "0 16px", textAlign: "center", fontFamily: font, color: p.transparent ? "currentColor" : "#F4F1EA" }}>
        {p.title && <p style={{ margin: 0, fontSize: "clamp(14px, 2.9cqw, 30px)", fontWeight: 600, lineHeight: 1.15, letterSpacing: "-0.01em" }}>{p.title}</p>}
        {p.message && <p style={{ margin: 0, fontSize: "clamp(11px, 1.7cqw, 16px)", lineHeight: 1.35, opacity: 0.7 }}>{p.message}</p>}
        {p.children && <div style={{ marginTop: "clamp(2px, 0.8cqw, 8px)" }}>{p.children}</div>}
      </div>
    </div>
  );
}
