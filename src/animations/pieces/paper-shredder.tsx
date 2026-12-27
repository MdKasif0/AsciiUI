"use client";
// AsciiUI · Paper shredder · https://asciiui.site/animations/paper-shredder
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "paper-shredder",
  name: "Paper shredder",
  job: "Interaction and states",
  use: "Deleting something, with an undo that runs the shredder backwards",
  description: "The file your visitor wants gone, going into a shredder. While it runs the button says Undo, and pressing it puts the motor in reverse: the strips climb back up and the page comes out whole. Only when the last of it is through does your page hear that it is really gone. For deleting files, accounts, drafts and messages, clearing data, and unsubscribing.",
  tags: ["delete", "undo", "remove", "confirm", "privacy", "file", "trash", "account", "clear", "unsubscribe"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2.2,
  loopSeconds: null,
  fps: 60,
  layers: ["Machine", "Paper"],
} as const;

export type PaperShredderProps = PieceProps & {
  /** What is being deleted. The letters after its last dot are printed on the page. */
  name?: string;
  title?: string;
  /** While it runs, and once it is gone. */
  running?: string;
  done?: string;
  /** The two buttons. */
  action?: string;
  undo?: string;
  /** How long there is to change your mind, in seconds. */
  seconds?: number;
  /** Called once, when it is too late to undo: delete it for real here. */
  onDelete?: () => void;
  onUndo?: () => void;
  machine?: string;
  stamp?: string;
  /** Shreds by itself, over and over, until someone presses the button. For a picture, not for a page. */
  demo?: boolean;
  ariaLabel?: string;
};

export const defaults = { name: "old-contract.pdf", title: "Delete this file?", running: "Shredding…", done: "Gone for good", action: "Shred it", undo: "Undo", seconds: 5, machine: "#E8963A", stamp: "#D8402F", demo: false };

type Live = PaperShredderProps & typeof defaults;

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
/** Cells 5px wide, so whole-pixel dots fill the stage edge to edge. */
const CELLS = { fontSize: 25 / 3, minCols: 60, maxCols: 240 };
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** Beside the picture on a wide stage, under it on a tall one. */
const WIDE = { left: "60%", right: "4%", top: "50%", bottom: "auto", transform: "translateY(-50%)", textAlign: "left", alignItems: "flex-start" }, TALL = { left: "6%", right: "6%", top: "auto", bottom: "5%", transform: "none", textAlign: "center", alignItems: "center" };
/** In stage heights: the slot, the foot of the machine, the floor, and the page. */
const SLOT = 0.485, FOOT = 0.62, FLOOR = 0.93, HALF = 0.165, TALLNESS = 0.4, STRIPS = 9, AFTER = 0.75;
const WHITE = [250, 247, 238], INK = [92, 98, 116];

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

/** Up to four letters as coverage, 0 to 1, for the stamp on the page. */
const FW = 96, FH = 36;
function letters(text: string) {
  const cv = document.createElement("canvas"); cv.width = FW; cv.height = FH; const x = cv.getContext("2d", { willReadFrequently: true })!; x.font = "800 32px ui-sans-serif, system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#fff"; x.fillText(text, FW / 2, FH / 2 + 2, FW - 8);
  const d = x.getImageData(0, 0, FW, FH).data, out = new Float32Array(FW * FH); for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] / 255; return out;
}

function createField() {
  let gone = 0, kind = "", mark = new Float32Array(0), told = false, was: boolean | null = null;
  /** gone: how far the page is through, 0 to 1, and on to 1 + AFTER while the last strips fall. */
  return (c: FieldContext, o: Live, way: 1 | -1 | 0, own: boolean, finish: (deleted: boolean) => void, place: (tall: boolean) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth } = c, dt = Math.min(0.05, c.dt || 0), wide = aspect * (cols / rows), tall = wide < 1.25, z = tall ? Math.min(0.72, wide / 0.8) : 1, ox = tall ? 0 : -0.38, oy = tall ? 0.37 : 0.5;
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    if (was !== tall) { was = tall; place(tall); }
    const demo = !own && (o.demo || (o.paused && o.seek !== undefined)); let motor: number = way;
    if (demo) { const k = t % 9; gone = c.clamp((k - 1) / 4.4) * (1 + AFTER); motor = gone > 0 && gone < 1 ? 1 : 0; }
    else if (way) {
      gone = c.dt ? c.clamp(gone + (way * dt) / Math.max(0.5, o.seconds) * (way < 0 ? 2.4 : 1), 0, 1 + AFTER) : way > 0 ? 1 + AFTER : 0;
      if (way > 0 && gone >= 1 && !told) { told = true; finish(true); } if (way < 0 && gone <= 0) { told = false; finish(false); }
    } else if (!told) gone = 0; else gone = c.dt ? Math.min(1 + AFTER, gone + dt / 4) : 1 + AFTER;
    if (gone < 1 && told && way >= 0) told = false;
    const ext = (/\.([a-z0-9]{1,4})$/i.exec(o.name.trim())?.[1] ?? o.name.trim().slice(0, 3)).toUpperCase(); if (ext !== kind) { kind = ext; mark = letters(ext); }
    const M = rgb(o.machine), Q = rgb(o.stamp), busy = motor !== 0 && gone < 1, jolt = busy ? 0.0016 * Math.sin(t * 71) : 0, fed = Math.min(1, gone) * TALLNESS, out = gone * TALLNESS, heap = c.smoothstep(0.35, 1 + AFTER, gone);
    /** The page itself, at a place on it (0 to 1 each way). */
    const page = (i: number, a: number, e: number, dim: number, ly: number) => {
      const line = Math.floor(e * 17), body = e > 0.4 && e < 0.86 && line % 2 === 0 && a > 0.12 && a < (line % 6 === 4 ? 0.58 : 0.88) && c.hash(Math.floor(a * 26), line, 3) > 0.16, head = e > 0.12 && e < 0.26, sx = (a - 0.1) / 0.5, sy = (e - 0.08) / 0.24, badge = sx > 0 && sx < 1 && sy > 0 && sy < 1, sign = e > 0.88 && e < 0.93 && a > 0.56 && a < 0.88 && Math.abs(e - 0.905 - 0.012 * Math.sin(a * 46)) < 0.011;
      if (badge) { const on = mark[Math.min(FH - 1, Math.floor(sy * FH)) * FW + Math.min(FW - 1, Math.floor(sx * FW))] > 0.5; put(i, (on ? 1 : 0.72) * dim, on ? WHITE : Q, 1, 0.2, ly); }
      else if (head && a > 0.68 && a < 0.9 && Math.floor(e * 34) % 2 === 0) put(i, 0.62 * dim, INK, 1, 0.2, ly);
      else if (body || sign) put(i, 0.55 * dim, sign ? [70, 100, 190] : INK, 1, 0.2, ly);
      else { const rim = ly && c.paper && (a < 0.035 || a > 0.965 || e < 0.02); put(i, rim ? 0.6 : (0.9 - 0.05 * e) * dim, rim ? [150, 156, 170] : WHITE, 1, 0.2, ly); }
    };

    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = (((x + 0.5) / cols - 0.5) * wide - ox) / z, v = ((y + 0.5) / rows - oy) / z + 0.5 + jolt, U = Math.abs(u);
      const pool = Math.exp(-((u / 0.62) ** 2) - ((v - 0.42) / 0.5) ** 2); put(i, v > FLOOR ? 0.06 + 0.3 * pool : 0.05 + 0.24 * pool, v > FLOOR ? [96, 92, 120] : [64, 104, 120], 1, 1);
      if (Math.hypot(u / 0.34, (v - FLOOR - 0.005) / 0.022) < 1) lum[i] *= 0.3;
      // The page above the slot, bowed a little as it is pulled in.
      const top = SLOT - TALLNESS + fed, bow = 0.006 * Math.sin(v * 9 + t * 0.8) * (busy ? 1.6 : 1), a = (u - bow) / (HALF * 2) + 0.5;
      if (v < SLOT && v > top && a > 0 && a < 1) { const e = (v - top) / TALLNESS, fold = a + e < 0.13 ? 1 : 0; if (!fold) page(i, a, e, 1 - 0.18 * c.smoothstep(SLOT - 0.07, SLOT, v) - (busy ? 0.05 * Math.sin(v * 160 - t * 40) * c.smoothstep(SLOT - 0.1, SLOT, v) : 0), 1); }

      // The bin, clear enough to see what falls into it.
      const bw = 0.215 - (v - FOOT) * 0.09, wall = v > FOOT && v < FLOOR && U < bw;
      if (wall) {
        const e = bw - U; put(i, 0.1 + 0.1 * (e < 0.05 ? 1 - e / 0.05 : 0), [150, 190, 206], 1, 0.6);
        // Strips: the same page, cut and swaying, moved on by how much has gone in.
        const s = Math.floor(a * STRIPS), hang = out - (v - FOOT); if (hang > 0) {
          const loose = (v - FOOT) * 0.22, wave = loose * Math.sin(v * 13 + s * 1.7 + t * (busy ? 5 : 1.4)) * 0.5, aa = a + wave, q = Math.floor(aa * STRIPS), cut = (((aa * STRIPS) % 1) + 1) % 1, e2 = 1 - hang / TALLNESS + 0.03 * (c.hash(q, 8) - 0.5);
          if (aa > 0 && aa < 1 && cut > 0.3 && e2 > 0 && e2 < 1) page(i, (q + 0.5 + (cut - 0.65)) / STRIPS, e2, 0.62 + 0.38 * Math.abs(Math.sin(v * 13 + q * 1.7 + 0.6)), 1);
        }
        // The heap of curls at the bottom.
        const level = FLOOR - 0.012 - heap * (0.13 + 0.03 * Math.sin(u * 21 + 1) + 0.02 * Math.sin(u * 47)) * (1 - 0.35 * (U / bw) ** 2);
        if (v > level && heap > 0.01 && e > 0.012) { const n = c.noise2(u * 34 + 3 * c.noise2(u * 9, v * 11), v * 42), curl = Math.abs(Math.sin(n * 7 + u * 60 - v * 38)); put(i, 0.34 + 0.6 * curl, n > 0.3 && n < 0.44 ? Q : curl < 0.25 ? INK : WHITE, 1, 0.25, 1); }
        const glare = Math.abs(u + bw * 0.72 + (v - FOOT) * 0.1) < 0.009 && v < FLOOR - 0.05; if (glare) put(i, c.clamp(lum[i] + 0.35), [214, 240, 250], 1, 0.12); if (e < 0.008 || v > FLOOR - 0.014) put(i, 0.6, [170, 206, 222], 1, 0.15);
      }
      // The head: rounded, a dark slot, a lamp, a stripe of vents.
      const hw = 0.27, mv = v - (SLOT + FOOT) / 2, mh = (FOOT - SLOT) / 2 + 0.016, rx = Math.max(0, U - hw + 0.03), ry = Math.max(0, Math.abs(mv) - mh + 0.03);
      if (Math.hypot(rx, ry) < 0.03) {
        const k = (mv + mh) / (mh * 2), slot = k < 0.22 && U < HALF + 0.022, lamp = Math.hypot(u - 0.215, v - SLOT - 0.05), vent = k > 0.62 && k < 0.84 && U < 0.12 && Math.floor((u + 1) / 0.0165) % 2 === 0;
        put(i, 0.86 - 0.42 * k + 0.12 * Math.exp(-(((k - 0.08) / 0.07) ** 2)), M, 1, 0.1);
        if (slot && !(v < SLOT + 0.004 && a > 0 && a < 1 && gone < 1)) put(i, 0.07, [60, 40, 40], 1, 0.09); if (vent) put(i, 0.14, [80, 50, 40], 1, 0.09);
        const lc = busy ? (motor > 0 ? [255, 92, 70] : [120, 236, 150]) : gone >= 1 ? [120, 236, 150] : [255, 236, 200]; if (lamp < 0.0125) put(i, busy ? 0.75 + 0.25 * Math.sin(t * 14) : 0.9, lc, 1, 0.05, 1); else if (lamp < 0.032) { const f = Math.exp(-((lamp / 0.016) ** 2)) * 0.7; lum[i] = c.clamp(lum[i] + f * 0.4); r[i] = c.mix(r[i], lc[0], f); g[i] = c.mix(g[i], lc[1], f); b[i] = c.mix(b[i], lc[2], f); }
      } else if (busy && v < SLOT - 0.02 && v > SLOT - 0.1 && U < HALF + 0.09 && U > HALF && c.hash(x, Math.floor(y - t * 24 * motor * -1), Math.floor(t * 3)) > 0.985) put(i, 0.8, WHITE, 1, 0.05, 1);
      if (Math.abs(U - 0.18) < 0.022 && v > FLOOR - 0.004 && v < FLOOR + 0.014) put(i, 0.3, [90, 90, 104], 1, 0.3);
    }
    if (c.paper) onPaper(c); else trim(c);
  };
}

export default function PaperShredder(props: PaperShredderProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p), root = useRef<HTMLDivElement>(null), live = useRef<{ way: 1 | -1 | 0; own: boolean }>({ way: 0, own: false }), [state, setState] = useState<"ready" | "running" | "back" | "done">("ready");
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createField();
    const finish = (deleted: boolean) => { live.current.way = 0; setState(deleted ? "done" : "ready"); if (deleted) latest.current.onDelete?.(); else latest.current.onUndo?.(); };
    return (c: FieldContext) => draw(c, latest.current, live.current.way, live.current.own, finish, (tall) => { const el = root.current?.querySelector<HTMLElement>("[data-words]"); if (el) Object.assign(el.style, tall ? TALL : WIDE); });
  }, []);
  const press = () => { const run = state === "running"; live.current = { way: run ? -1 : 1, own: true }; setState(run ? "back" : "running"); };
  const stage = pieceStage(p, meta.defaultPreset);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  return (
    <div ref={root} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} {...CELLS} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      <div data-words style={{ position: "absolute", display: "flex", flexDirection: "column", gap: "clamp(4px, 1cqw, 12px)", pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", lineHeight: 1.2, color: p.transparent ? "currentColor" : "#F7F2E8", textShadow: p.transparent ? undefined : "0 0 8px #000, 0 0 3px #000", ...WIDE } as CSSProperties}>
        <p role="status" style={{ margin: 0, fontSize: "clamp(15px, 3.3cqw, 38px)", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.1, textWrap: "balance" }}>{state === "done" ? p.done : state === "running" ? p.running : p.title}</p>
        <p style={{ margin: 0, fontSize: "clamp(11px, 1.6cqw, 17px)", opacity: 0.82, lineHeight: 1.35 }}><span style={{ textDecoration: state === "done" ? "line-through" : undefined, overflowWrap: "anywhere" }}>{p.name}</span></p>
        {state !== "done" && <button type="button" onClick={press} style={{ pointerEvents: "auto", marginTop: "clamp(2px, 0.6cqw, 8px)", padding: "0.45em 1.1em", minHeight: 28, border: 0, borderRadius: 8, background: state === "running" ? "#F7F2E8" : p.machine, color: "#17120E", font: "inherit", fontSize: "clamp(11px, 1.5cqw, 16px)", fontWeight: 600, textShadow: "none", cursor: "pointer" }}>{state === "running" ? p.undo : p.action}</button>}
      </div>
    </div>
  );
}
