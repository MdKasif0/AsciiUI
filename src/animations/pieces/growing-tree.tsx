"use client";
// AsciiUI · Growing tree · https://asciiui.site/animations/growing-tree
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "growing-tree",
  name: "Growing tree",
  job: "Interaction and states",
  use: "A tree that grows from a seed as you scroll",
  description: "A tree grows from a seed to a full canopy: its branches reach for the light, thicken as they carry more, and leaf out in the last stretch. Spring brings blossom; autumn turns the leaves and lets some fall on the wind. Growth follows the page's scroll or runs on its own, and every seed grows a different tree. For about pages, sustainability and how-we-grew stories.",
  tags: ["tree", "growth", "nature", "scroll", "story", "seasons", "generative"],
  aspect: "4 / 5",
  defaultPreset: "trueColour",
  posterT: 12.5,
  loopSeconds: 16,
  fps: 60,
  layers: ["Ground and hill", "Trunk and branches", "Leaves"],
} as const;

/** A rectangle in % of the stage (0 to 100). */
export type SafeArea = { x: number; y: number; w: number; h: number };

export type GrowingTreeProps = PieceProps & {
  /** "scroll": the tree grows as the stage moves up the page. "time": it grows, holds, sheds and starts again, on a loop. */
  progressSource?: "scroll" | "time";
  /** "spring": blossom. "autumn": leaves turn, and some fall and drift on the wind. */
  season?: "spring" | "autumn";
  /** Each seed grows a different tree. */
  seed?: number;
  /** Where your text sits, in % of the stage: glyphs there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { progressSource: "time" as "scroll" | "time", season: "spring" as "spring" | "autumn", seed: 3 };

type Live = GrowingTreeProps & typeof defaults;
type RGB = readonly [number, number, number];

const LOOP = 16, GROUND = 0.88, STEP = 0.016, REACH = 0.2, KILL = 0.03;
/** Under the default look: ground in Round dots, bark in Classic, leaves in Round dots. */
const LAYER_STYLES: StyleSpec[] = ["dots", "classic", "dots"];
const BARK: RGB = [86, 64, 48], BARK_LIT: RGB = [176, 140, 104], HILL: RGB = [46, 60, 58], EARTH: RGB = [70, 58, 42];
const LEAVES: Record<string, readonly RGB[]> = {
  spring: [[244, 182, 200], [255, 228, 236], [236, 150, 178]],
  autumn: [[217, 98, 43], [240, 177, 60], [168, 50, 30]],
};

type Tree = { x: Float32Array; y: Float32Array; parent: Int32Array; born: Float32Array; rad: Float32Array; n: number; leaves: Float32Array; leafCount: number };

/** Space colonisation: attractors fill a canopy; branches grow one step at a time towards the ones near them, which they then use up. */
function growTree(seed: number, hash: (a: number, b: number, c?: number) => number): Tree {
  const A = 360, MAX = 1100, ax: number[] = [], ay: number[] = [];
  for (let tries = 0; ax.length < A && tries < 5000; tries++) {
    const px = (hash(tries, 1, seed) * 2 - 1) * 0.34, py = 0.36 + hash(tries, 2, seed) * 0.42;
    if ((px / 0.34) ** 2 + ((py - 0.57) / 0.21) ** 2 <= 1 + 0.15 * (hash(tries, 3, seed) - 0.5)) { ax.push(px); ay.push(py); }
  }
  const x = new Float32Array(MAX), y = new Float32Array(MAX), parent = new Int32Array(MAX).fill(-1), iter = new Float32Array(MAX);
  let n = 1, it = 0;
  // The trunk climbs straight until it reaches the canopy, leaning a little by seed.
  const lean = (hash(9, 9, seed) - 0.5) * 0.25;
  while (y[n - 1] < 0.3 && n < MAX) { x[n] = x[n - 1] + lean * STEP; y[n] = y[n - 1] + STEP; parent[n] = n - 1; iter[n] = it++; n++; }
  const alive = new Uint8Array(ax.length).fill(1), near = new Int32Array(ax.length).fill(-1), nd = new Float32Array(ax.length).fill(1e9);
  let from = 0;
  for (let round = 0; round < 160 && n < MAX; round++) {
    // Each attractor tracks its nearest node, checking only the nodes added since last round.
    for (let a = 0; a < ax.length; a++) if (alive[a]) for (let k = from; k < n; k++) {
      const d = Math.hypot(ax[a] - x[k], ay[a] - y[k]);
      if (d < nd[a]) { nd[a] = d; near[a] = k; }
    }
    from = n;
    const dx = new Float32Array(n), dy = new Float32Array(n), cnt = new Uint16Array(n);
    let any = false;
    for (let a = 0; a < ax.length; a++) {
      if (!alive[a]) continue;
      if (nd[a] < KILL) { alive[a] = 0; continue; }
      if (nd[a] > REACH) continue;
      const k = near[a], l = nd[a];
      dx[k] += (ax[a] - x[k]) / l; dy[k] += (ay[a] - y[k]) / l; cnt[k]++; any = true;
    }
    if (!any) break;
    for (let k = 0; k < from && n < MAX; k++) {
      if (!cnt[k]) continue;
      // A small pull upwards: branches reach for the light.
      const gx = dx[k] / cnt[k], gy = dy[k] / cnt[k] + 0.25, gl = Math.hypot(gx, gy) || 1;
      x[n] = x[k] + (gx / gl) * STEP; y[n] = y[k] + (gy / gl) * STEP; parent[n] = k; iter[n] = it; n++;
    }
    it++;
  }
  // Pipe model: a branch is as thick as the twigs it carries; growth order sets when each node appears.
  const carry = new Float32Array(n).fill(1), rad = new Float32Array(n), born = new Float32Array(n);
  for (let k = n - 1; k > 0; k--) carry[parent[k]] += carry[k];
  for (let k = 0; k < n; k++) { rad[k] = Math.min(0.022, 0.0012 + 0.00075 * Math.sqrt(carry[k])); born[k] = (0.68 * iter[k]) / Math.max(1, it); }
  // Leaves: a cluster of seven around every twig tip and thin twig, each with its own moment in the last 30% and its own colour.
  const leaves: number[] = [];
  for (let k = 0; k < n; k++) if (carry[k] <= 4 && y[k] > 0.3) for (let q = 0; q < 7; q++) {
    const h = hash(k, q, seed + 40);
    leaves.push(x[k] + (hash(k, q, seed + 41) - 0.5) * 0.075, y[k] + (hash(k, q, seed + 42) - 0.5) * 0.06, 0.7 + 0.28 * h, Math.floor(hash(q, k, seed + 43) * 3));
  }
  return { x, y, parent, born, rad, n, leaves: Float32Array.from(leaves), leafCount: leaves.length / 4 };
}

function veilOf(sa: SafeArea | undefined, cols: number, rows: number, out: Float32Array) {
  out.fill(0);
  if (!sa) return;
  const x0 = sa.x / 100, x1 = (sa.x + sa.w) / 100, y0 = sa.y / 100, y1 = (sa.y + sa.h) / 100, e = 0.06;
  for (let y = 0, i = 0; y < rows; y++) {
    const ny = (y + 0.5) / rows, vy = Math.min(Math.max(0, (ny - y0 + e) / e), Math.max(0, (y1 + e - ny) / e), 1);
    for (let x = 0; x < cols; x++, i++) {
      const nx = (x + 0.5) / cols;
      out[i] = vy * Math.min(Math.max(0, (nx - x0 + e) / e), Math.max(0, (x1 + e - nx) / e), 1);
    }
  }
}

function createField() {
  let treeKey = "", tree: Tree | null = null, key = "", birth = new Float32Array(0), lit = new Float32Array(0), hill = new Float32Array(0), veil = new Float32Array(0);

  return (c: FieldContext, o: Live) => {
    const { cols, rows, t, aspect, lum, r, g, b, alpha, layer, depth, scrollProgress } = c;
    const wide = aspect * (cols / rows);
    if (`${c.seed}` !== treeKey || !tree) { treeKey = `${c.seed}`; tree = growTree(c.seed, c.hash); key = ""; }
    const T = tree;
    const k = `${cols}x${rows}|${JSON.stringify(o.safeArea ?? null)}`;
    if (k !== key) {
      key = k;
      // Per cell: the progress at which bark first covers it (a branch reaches it, then thickens out to it), and its light.
      birth = new Float32Array(cols * rows).fill(9); lit = new Float32Array(cols * rows); hill = new Float32Array(cols); veil = new Float32Array(cols * rows);
      for (let q = 1; q < T.n; q++) {
        const p = T.parent[q], x0 = T.x[p], y0 = T.y[p], x1 = T.x[q], y1 = T.y[q], R = T.rad[q] * 1.15 + 0.004;
        const gx0 = Math.max(0, Math.floor((0.5 + (Math.min(x0, x1) - R) / wide) * cols)), gx1 = Math.min(cols - 1, Math.ceil((0.5 + (Math.max(x0, x1) + R) / wide) * cols));
        const gy0 = Math.max(0, Math.floor((GROUND - Math.max(y0, y1) - R) * rows)), gy1 = Math.min(rows - 1, Math.ceil((GROUND - Math.min(y0, y1) + R) * rows));
        for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
          const wx = ((gx + 0.5) / cols - 0.5) * wide, wy = GROUND - (gy + 0.5) / rows, ex = x1 - x0, ey = y1 - y0;
          const f = Math.min(1, Math.max(0, ((wx - x0) * ex + (wy - y0) * ey) / (ex * ex + ey * ey))), px = wx - x0 - ex * f, py = wy - y0 - ey * f, d = Math.hypot(px, py);
          if (d > R) continue;
          // The branch tip arrives at its node's moment; then the bark spreads outwards to its full width by the end.
          const tip = T.born[p] + (T.born[q] - T.born[p]) * f, at = tip + (1 - tip) * Math.pow(d / R, 1.6) * 0.9, i = gy * cols + gx;
          if (at < birth[i]) { birth[i] = at; lit[i] = c.clamp(0.5 - (px / R) * 0.5 + (py / R) * 0.15); }
        }
      }
      for (let x = 0; x < cols; x++) hill[x] = GROUND - 0.05 - 0.05 * (0.5 + 0.5 * c.fbm(((x + 0.5) / cols) * 2.5, 0.3, 7, 3));
      veilOf(o.safeArea, cols, rows, veil);
    }

    // Progress: from scroll, or on a loop (grow 11 s, hold 3 s, shed and sink back into the seed over 2 s).
    const tt = ((t % LOOP) + LOOP) % LOOP;
    const p = o.progressSource === "scroll" ? c.smoothstep(0.1, 0.7, scrollProgress) : c.smoothstep(0, 11, tt) * 0.98 + (tt >= 11 ? 0.02 : 0);
    const fade = o.progressSource === "scroll" ? 1 : 1 - c.smoothstep(14, 16, tt), autumn = o.season === "autumn";
    const sway = 0.006 * Math.sin((Math.PI * 2 * t) / (LOOP / 2)) + 0.003 * Math.sin((Math.PI * 2 * t) / (LOOP / 5));

    for (let y = 0, i = 0; y < rows; y++) {
      const ny = (y + 0.5) / rows;
      for (let x = 0; x < cols; x++, i++) {
        if (birth[i] <= p && fade > 0.02) {
          const l = lit[i];
          lum[i] = c.clamp((0.35 + 0.45 * l) * fade); r[i] = BARK[0] + (BARK_LIT[0] - BARK[0]) * l; g[i] = BARK[1] + (BARK_LIT[1] - BARK[1]) * l; b[i] = BARK[2] + (BARK_LIT[2] - BARK[2]) * l;
          layer[i] = 1; depth[i] = 0.3;
          continue;
        }
        if (ny > GROUND) {
          // Ground: lit from the upper left, darker towards the viewer, with the seed's little mound at the foot.
          const nx = (x + 0.5) / cols, mound = Math.exp(-((((nx - 0.5) * wide) / 0.03) ** 2) - ((ny - GROUND) / 0.012) ** 2);
          lum[i] = c.clamp(0.3 + 0.12 * c.hash(x, y, 5) - 0.12 * (ny - GROUND) / (1 - GROUND) + mound * 0.3);
          r[i] = EARTH[0]; g[i] = EARTH[1]; b[i] = EARTH[2]; layer[i] = 0; depth[i] = 0.5;
          continue;
        }
        if (ny > hill[x]) { lum[i] = 0.2; r[i] = HILL[0]; g[i] = HILL[1]; b[i] = HILL[2]; layer[i] = 0; depth[i] = 0.9; continue; }
        lum[i] = 0; layer[i] = 0; depth[i] = 1;
      }
    }

    // Leaves (or blossom): each appears at its own moment in the last 30%, and the canopy sways a little more near the top.
    const pal = LEAVES[autumn ? "autumn" : "spring"], L = T.leaves;
    const put = (wx: number, wy: number, l: number, col: RGB) => {
      const gx = Math.round((0.5 + wx / wide) * cols - 0.5), gy = Math.round((GROUND - wy) * rows - 0.5);
      if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) return;
      const i = gy * cols + gx;
      lum[i] = c.clamp(l); r[i] = col[0]; g[i] = col[1]; b[i] = col[2]; layer[i] = 2; depth[i] = 0.2;
    };
    for (let q = 0; q < T.leafCount; q++) {
      const at = L[q * 4 + 2];
      if (p < at || fade <= 0.02) continue;
      const grow = c.clamp((p - at) / 0.06), wy = L[q * 4 + 1];
      put(L[q * 4] + sway * wy * 2, wy, (0.5 + 0.45 * grow) * fade, pal[L[q * 4 + 3]]);
    }
    // Autumn: some leaves let go and drift down on the wind, a few at a time, once the tree is full.
    if (autumn && p > 0.97) for (let q = 0; q < T.leafCount; q += 9) {
      const per = LOOP / 2, a = (t / per + c.hash(q, 1, c.seed)) % 1, sx = L[q * 4], sy = L[q * 4 + 1];
      const wy = sy - a * (sy + 0.02), wx = sx + a * 0.12 + 0.025 * Math.sin(a * 12 + q);
      if (wy > 0) put(wx, wy, 0.75 * fade * (1 - a * 0.3), pal[L[q * 4 + 3]]);
    }

    if (o.safeArea) for (let i = 0; i < cols * rows; i++) { const v = veil[i]; if (v) { lum[i] *= 1 - 0.6 * v; alpha[i] = 1 - 0.72 * v; } }
  };
}

export default function GrowingTree(props: GrowingTreeProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} style={style} seed={p.seed} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "A tree growing from a seed into a full canopy"} />
    </div>
  );
}
