"use client";
// AsciiUI · Scroll morph · https://asciiui.site/animations/scroll-morph
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { mediaField, type MediaField } from "../runtime/media-field";

export const meta = {
  slug: "scroll-morph",
  name: "Scroll morph",
  job: "Brand and content",
  use: "A story that changes under your thumb as you scroll",
  description: "A storytelling section of two to four stages, each a word or an image of your own. The stage stays put while the page scrolls past it; between stages its glyphs scramble, then resolve cell by cell from the centre out, tied to the scroll position, so scrolling back runs it in reverse. Captions and a progress row follow along, and keyboard scrolling works as well as a wheel or a thumb.",
  tags: ["scroll", "story", "sticky", "morph", "scramble", "brand", "sections"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 2,
  loopSeconds: 16,
  fps: 60,
  layers: ["Stages"],
} as const;

/** One stage: an image (src) or a word (text), and its caption. */
export type MorphStage = { src?: string; text?: string; caption: string };

export type ScrollMorphProps = PieceProps & {
  /** Two to four stages, in order. */
  stages?: MorphStage[];
  /** "scroll": a tall section the stage sticks in while the page scrolls. "time": it plays through the stages and back on its own. */
  progressSource?: "scroll" | "time";
  /** How tall the scroll section is, in screen heights per stage. */
  scrollLength?: number;
  /** Colour of word stages, shown by presets that keep the piece's own colours. */
  ink?: string;
  /** Called with the stage's index whenever a different stage takes over. */
  onStageChange?: (index: number) => void;
  ariaLabel?: string;
};

export const defaults = {
  stages: [
    { text: "Sketch", caption: "It starts as a word on a page." },
    { src: "/media/studio-stones.jpg", caption: "Then it takes shape, one stone at a time." },
    { text: "Ship it", caption: "Then it goes out into the world." },
  ],
  progressSource: "scroll" as "scroll" | "time",
  scrollLength: 1,
  ink: "#E8E5DE",
};

type Live = ScrollMorphProps & typeof defaults;
type Buf = { lum: Float32Array; r: Uint8ClampedArray; g: Uint8ClampedArray; b: Uint8ClampedArray; alpha: Float32Array };

/** Seconds per stage change in time mode; the width of the scramble band; the share of a change spent holding. */
const SEG = 4, BAND = 0.16;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
const buf = (n: number): Buf => ({ lum: new Float32Array(n), r: new Uint8ClampedArray(n), g: new Uint8ClampedArray(n), b: new Uint8ClampedArray(n), alpha: new Float32Array(n) });

/** A word cut from the page's font at the grid's shape, as coverage per cell. */
function cutText(text: string, font: string, cols: number, rows: number, aspect: number) {
  const S = 3, W = cols * S, H = Math.max(1, Math.round((rows * S) / aspect)), cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d", { willReadFrequently: true }), cover = new Float32Array(cols * rows);
  if (!x || !text.trim()) return cover;
  x.font = `700 100px ${font}`;
  const m = x.measureText(text), capH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 72;
  const size = Math.min((W * 0.8) / Math.max(1, m.width), (H * 0.5) / capH) * 100;
  x.font = `700 ${size}px ${font}`; x.fillStyle = "#fff"; x.textAlign = "center";
  x.fillText(text, W / 2, (H - (capH * size) / 100) / 2 + (m.actualBoundingBoxAscent * size) / 100);
  const px = x.getImageData(0, 0, W, H).data;
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    const y0 = Math.floor((cy * H) / rows), y1 = Math.max(y0 + 1, Math.floor(((cy + 1) * H) / rows));
    let sum = 0;
    for (let yy = y0; yy < y1; yy++) for (let xx = cx * S; xx < cx * S + S; xx++) sum += px[(yy * W + xx) * 4 + 3];
    cover[cy * cols + cx] = sum / (255 * S * (y1 - y0));
  }
  return cover;
}

function createMorph() {
  const media: { list: (MediaField | null)[] } = { list: [] };
  const state = { progress: 0, sectioned: false, font: "sans-serif", index: 0, fade: 1 };
  const masks = new Map<string, Float32Array>();
  let A = buf(0);

  /** Draws stage j into the context's arrays. */
  const paint = (c: FieldContext, o: Live, j: number) => {
    const st = o.stages[j], m = media.list[j];
    if (m) { m.field(c); return; }
    const key = `${c.cols}x${c.rows}|${c.aspect.toFixed(3)}|${state.font}|${st?.text ?? ""}`;
    let cover = masks.get(key);
    if (!cover) { if (masks.size > 8) masks.clear(); cover = cutText(st?.text ?? "", state.font, c.cols, c.rows, c.aspect); masks.set(key, cover); }
    // Words draw in true colour like the images beside them (the frame is darkened as a whole on a light page).
    const I = rgb(o.ink);
    c.trueColour = true;
    for (let i = 0; i < cover.length; i++) { c.lum[i] = cover[i] > 0.12 ? 0.35 + 0.65 * cover[i] : 0; c.r[i] = I[0]; c.g[i] = I[1]; c.b[i] = I[2]; c.alpha[i] = 1; }
  };

  const field = (c: FieldContext, o: Live) => {
    compose(c, o);
    // True colour isn't flipped by the engine: on a light page, darken every glyph (keeping its hue) for contrast.
    if (c.paper) for (let i = 0; i < c.r.length; i++) { c.r[i] *= 0.32; c.g[i] *= 0.32; c.b[i] *= 0.32; }
  };

  const compose = (c: FieldContext, o: Live) => {
    const n = Math.max(1, o.stages.length), { cols, rows, aspect, lum, r, g, b, alpha } = c;
    // Where we are: a stage pair k → k+1 and how far through the change (q, held still near both ends).
    let k = 0, f = 0;
    if (n > 1) {
      // With no scroll section of its own (a fixed box), it plays through in time.
      if (o.progressSource === "time" || !state.sectioned) {
        const L = 2 * (n - 1) * SEG, tt = ((c.t % L) + L) % L, j = Math.floor(tt / SEG), local = tt / SEG - j;
        if (j < n - 1) { k = j; f = local; } else { k = 2 * (n - 1) - 1 - j; f = 1 - local; }
      } else {
        const s = c.clamp(state.progress) * (n - 1);
        k = Math.min(n - 2, Math.floor(s)); f = s - k;
      }
    }
    const q = c.smoothstep(0.3, 0.7, f);
    state.index = q < 0.5 ? k : k + 1; state.fade = n > 1 && q > 0 && q < 1 ? Math.abs(q - 0.5) * 2 : 1;
    if (q <= 0 || n < 2) { paint(c, o, k); return; }
    if (q >= 1) { paint(c, o, k + 1); return; }
    if (A.lum.length !== lum.length) A = buf(lum.length);
    paint(c, o, k);
    A.lum.set(lum); A.r.set(r); A.g.set(g); A.b.set(b); A.alpha.set(alpha);
    const pend = c.pending;
    paint(c, o, k + 1);
    c.pending = c.pending || pend;
    // Each cell's turn comes by its distance from the centre (and a little noise); in its turn it scrambles, then resolves.
    const far = Math.hypot((cols / 2) * aspect, rows / 2), front = q * (1 + BAND), tick = Math.floor(q * 90);
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const d = (Math.hypot((x - cols / 2) * aspect, y - rows / 2) / far) * 0.85 + c.hash(x, y, 11) * 0.15, e = front - d;
      if (e < 0) { lum[i] = A.lum[i]; r[i] = A.r[i]; g[i] = A.g[i]; b[i] = A.b[i]; alpha[i] = A.alpha[i]; }
      else if (e < BAND) {
        const w = e / BAND, src = lum[i] > A.lum[i] ? i : -1;
        lum[i] = 0.25 + 0.6 * c.hash(x, y, tick);
        if (src < 0) { r[i] = A.r[i]; g[i] = A.g[i]; b[i] = A.b[i]; }
        alpha[i] = Math.max(alpha[i] * w, A.alpha[i] * (1 - w), 0.6);
      }
    }
  };

  return {
    field, state,
    /** Swap in the media fields for a new list of stages, disposing the old ones. */
    setMedia(list: (MediaField | null)[]) { media.list.forEach((m) => m?.dispose()); media.list = list; },
    /** The page font for word stages, and the scroll progress through the section, 0 to 1. */
    setFont(f: string) { state.font = f; },
    setProgress(v: number) { state.progress = v; },
    setSectioned(v: boolean) { state.sectioned = v; },
  };
}

const srOnly: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0,0,0,0)", whiteSpace: "nowrap", border: 0 };

export default function ScrollMorph(props: ScrollMorphProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const morph = useMemo(() => createMorph(), []);
  const [errors, setErrors] = useState<Record<number, string>>({});
  const srcs = p.stages.map((s) => s.src ?? "").join("\n");
  // One media field per image stage, made in the browser and disposed with the piece.
  useEffect(() => {
    morph.setMedia(srcs.split("\n").map((src, i) => (src ? mediaField(src, { crop: "cover", contrast: 1.3, gamma: 0.85, removeBackground: 0.45, onError: (m) => setErrors((e) => ({ ...e, [i]: m })) }) : null)));
    return () => { morph.setMedia([]); setErrors({}); };
  }, [morph, srcs]);
  const field = useMemo(() => (c: FieldContext) => morph.field(c, latest.current), [morph]);

  // Scroll progress through the tall section, read on scroll and resize (keyboard scrolling included).
  const section = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null);
  const scroll = p.progressSource === "scroll" && !p.className;
  useEffect(() => {
    morph.setFont((box.current ? getComputedStyle(box.current).fontFamily : "") || "sans-serif");
    morph.setSectioned(scroll);
    if (!scroll) return;
    const read = () => {
      const el = section.current;
      if (!el) return;
      const rect = el.getBoundingClientRect(), room = rect.height - window.innerHeight;
      morph.setProgress(room > 0 ? Math.min(1, Math.max(0, -rect.top / room)) : 0);
    };
    read();
    window.addEventListener("scroll", read, { passive: true }); window.addEventListener("resize", read);
    return () => { window.removeEventListener("scroll", read); window.removeEventListener("resize", read); };
  }, [morph, scroll]);

  // The caption, its fade and the progress row follow the frame; onStageChange fires when the stage in front changes.
  const cap = useRef<HTMLParagraphElement>(null), [index, setIndex] = useState(0);
  useEffect(() => {
    let raf = 0, last = -1;
    const tick = () => {
      const { index: i, fade } = morph.state, o = latest.current;
      if (cap.current) { const t = o.stages[i]?.caption ?? ""; if (cap.current.textContent !== t) cap.current.textContent = t; cap.current.style.opacity = String(fade); }
      if (i !== last) { last = i; setIndex(i); o.onStageChange?.(i); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [morph]);

  const stage = pieceStage(p, meta.defaultPreset), light = stage.background === "transparent";
  const n = p.stages.length, err = errors[index];
  const inner = (
    <div ref={box} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", color: light ? "inherit" : "#E8E5DE" }}>
      <AsciiStage {...stage} field={field} posterT={meta.posterT} />
      <div style={{ position: "absolute", left: 16, right: 16, bottom: 14, display: "flex", alignItems: "baseline", gap: 16, fontSize: 14, lineHeight: 1.4, pointerEvents: "none", textShadow: light ? undefined : "0 0 6px #000" }}>
        <p ref={cap} aria-hidden style={{ margin: 0, flex: 1, transition: "opacity 160ms" }} />
        <span aria-hidden style={{ letterSpacing: 4 }}>{p.stages.map((_, i) => (i === index ? "●" : "○")).join("")}</span>
      </div>
      <p aria-live="polite" style={srOnly}>{n ? `Stage ${index + 1} of ${n}: ${p.stages[index]?.text ? `${p.stages[index].text}. ` : ""}${p.stages[index]?.caption ?? ""}` : ""}</p>
      {err && <p role="alert" style={{ position: "absolute", inset: 0, margin: 0, display: "grid", placeItems: "center", padding: 24, textAlign: "center", fontSize: 14, background: "rgba(0,0,0,0.6)", color: "#E8E5DE" }}>{`Stage ${index + 1} (${p.stages[index]?.src}) can't be shown. ${err}`}</p>}
    </div>
  );
  if (!scroll) return inner;
  // The tall section: the stage sticks to the top of the screen while the page scrolls through it.
  return (
    <div ref={section} role="region" aria-label={p.ariaLabel ?? "Scroll story"} style={{ position: "relative", height: `${100 + Math.max(1, n - 1) * Math.max(0.3, p.scrollLength) * 100}vh` }}>
      <div style={{ position: "sticky", top: 0, height: "100vh", display: "grid", alignItems: "center" }}>{inner}</div>
    </div>
  );
}
