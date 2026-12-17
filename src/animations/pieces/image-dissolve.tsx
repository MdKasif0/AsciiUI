"use client";
// AsciiUI · Image dissolve · https://asciiui.site/animations/image-dissolve
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { mediaField, type MediaField } from "../runtime/media-field";

export const meta = {
  slug: "image-dissolve",
  name: "Image dissolve",
  job: "Transitions and loaders",
  use: "Your images, dissolving dot by dot",
  description: "A gallery or portfolio hero from your own images. Each one holds in glyphs, then the next grows in dot by dot through an ordered-dither sweep that runs left, up or out from the pointer. Captions fade with the change; arrow keys and swipes move between images. Images are read in the browser and never uploaded.",
  tags: ["image", "gallery", "portfolio", "transition", "dither", "carousel", "media"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4.9,
  loopSeconds: 16.2,
  fps: 60,
  layers: ["Images"],
} as const;

/** An image and an optional caption. */
export type DissolveImage = { src: string; caption?: string };

export type ImageDissolveProps = PieceProps & {
  /** The images, in order: same-site URLs, or other sites that send CORS headers. */
  images?: DissolveImage[];
  /** Seconds each image holds before the next one dissolves in. */
  holdSeconds?: number;
  /** Which way the sweep runs: towards the left, upward, or out from the pointer (from the centre with no pointer). */
  direction?: "left" | "up" | "radial";
  /** cover fills the stage and crops; contain shows all of each image. */
  crop?: "cover" | "contain";
  ariaLabel?: string;
};

export const defaults = {
  images: [
    { src: "/media/studio-ring.jpg", caption: "Ring, in ivory resin" },
    { src: "/media/studio-column.jpg", caption: "Twisted column, celadon glaze" },
    { src: "/media/studio-stones.jpg", caption: "Cairn, five river stones" },
  ],
  holdSeconds: 4,
  direction: "radial" as "left" | "up" | "radial",
  crop: "cover" as "cover" | "contain",
};

type Live = ImageDissolveProps & typeof defaults;

/** Seconds a dissolve takes, and how far the dither spreads the sweep's edge. */
const TR = 1.4, SPREAD = 0.35;
/** Bayer 8 × 8 thresholds, 0 to 63. */
const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

/** The schedule: which image is up, and which comes next. A key press or swipe starts a dissolve to its target now. */
type Nav = { origin: number; base: number; to: number | null; now: number };
/** What the overlay shows: the caption in front, its opacity, and an error. */
type Shown = { index: number; fade: number };

function createGallery() {
  const media: { current: MediaField[] } = { current: [] }, nav: Nav = { origin: 0, base: 0, to: null, now: 0 }, shown: Shown = { index: 0, fade: 1 };
  let A = { lum: new Float32Array(0), r: new Uint8ClampedArray(0), g: new Uint8ClampedArray(0), b: new Uint8ClampedArray(0), alpha: new Float32Array(0) };
  let ox = -1, oy = -1, seg = -1;
  const keep = (c: FieldContext) => {
    if (A.lum.length !== c.lum.length) A = { lum: new Float32Array(c.lum.length), r: new Uint8ClampedArray(c.lum.length), g: new Uint8ClampedArray(c.lum.length), b: new Uint8ClampedArray(c.lum.length), alpha: new Float32Array(c.lum.length) };
    A.lum.set(c.lum); A.r.set(c.r); A.g.set(c.g); A.b.set(c.b); A.alpha.set(c.alpha);
  };

  const field = (c: FieldContext, o: Live) => {
    const list = media.current, n = list.length;
    nav.now = c.t;
    if (!n) { c.lum.fill(0); return; }
    const P = Math.max(0.5, o.holdSeconds) + TR, k = Math.floor((c.t - nav.origin) / P), local = c.t - nav.origin - k * P;
    const at = (j: number) => ((j % n) + n) % n;
    const from = at(k <= 0 ? nav.base : nav.to !== null ? nav.to + k - 1 : nav.base + k), next = at(k < 0 ? nav.base : k === 0 && nav.to !== null ? nav.to : from + 1);
    const q = ease(Math.min(1, Math.max(0, (local - Math.max(0.5, o.holdSeconds)) / TR)));
    // The caption follows whichever image fills most of the frame, faded out across the middle of the dissolve.
    shown.index = q < 0.5 ? from : next; shown.fade = q <= 0 ? 1 : Math.abs(q - 0.5) * 2;
    list[from].field(c);
    if (q <= 0) return;
    const pend = c.pending;
    keep(c);
    list[next].field(c);
    c.pending = c.pending || pend;
    // The sweep: each cell's place along it, mixed with its Bayer threshold, decides when the next image shows there.
    const { cols, rows, aspect, lum, r, g, b, alpha, pointer } = c;
    if (seg !== k) { seg = k; ox = pointer.inside ? pointer.x : cols / 2; oy = pointer.inside ? pointer.y : rows / 2; }
    const far = Math.hypot(Math.max(ox, cols - ox) * aspect, Math.max(oy, rows - oy));
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const s = o.direction === "left" ? 1 - x / cols : o.direction === "up" ? 1 - y / rows : Math.hypot((x - ox) * aspect, y - oy) / far;
      const v = s * (1 - SPREAD) + (BAYER[(y & 7) * 8 + (x & 7)] / 64) * SPREAD;
      if (v >= q) { lum[i] = A.lum[i]; r[i] = A.r[i]; g[i] = A.g[i]; b[i] = A.b[i]; alpha[i] = A.alpha[i]; }
    }
  };
  return {
    field, shown,
    /** Swap in the media fields for a new list of images, disposing the old ones. */
    setMedia(list: MediaField[]) { media.current.forEach((m) => m.dispose()); media.current = list; },
    /** Dissolve to the next (1) or previous (-1) image now, then carry on from there. */
    go(step: number, o: Live) {
      const n = media.current.length;
      if (n < 2) return;
      nav.base = shown.index; nav.to = (((shown.index + step) % n) + n) % n; nav.origin = nav.now - Math.max(0.5, o.holdSeconds);
    },
  };
}

const caption: CSSProperties = { position: "absolute", left: 16, bottom: 14, right: 96, margin: 0, fontSize: 14, lineHeight: 1.4, pointerEvents: "none", transition: "opacity 160ms" };

export default function ImageDissolve(props: ImageDissolveProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const gallery = useMemo(() => createGallery(), []);
  const [errors, setErrors] = useState<Record<number, string>>({});
  const srcs = p.images.map((m) => m.src).join("\n"), crop = p.crop;
  // One media field per image, made in the browser and disposed with the piece.
  useEffect(() => {
    const list = srcs ? srcs.split("\n") : [];
    gallery.setMedia(list.map((src, i) => mediaField(src, { crop, contrast: 1.3, gamma: 0.85, onError: (m) => setErrors((e) => ({ ...e, [i]: m })) })));
    return () => { gallery.setMedia([]); setErrors({}); };
  }, [gallery, srcs, crop]);
  const field = useMemo(() => (c: FieldContext) => gallery.field(c, latest.current), [gallery]);

  // The caption and the error follow the frame without re-rendering React every frame.
  const cap = useRef<HTMLParagraphElement>(null), [index, setIndex] = useState(0);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const el = cap.current, list = latest.current.images;
      if (el && list.length) {
        const text = list[gallery.shown.index % list.length]?.caption ?? "";
        if (el.textContent !== text) el.textContent = text;
        el.style.opacity = String(gallery.shown.fade);
      }
      setIndex((v) => (v === gallery.shown.index ? v : gallery.shown.index));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [gallery]);

  // Arrow keys and swipes: dissolve to the next or previous image now.
  const go = (step: number) => gallery.go(step, latest.current);
  const swipe = useRef<number | null>(null);
  const live = p.interactive !== false;
  const n = p.images.length, err = errors[index];
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} role="region" aria-roledescription="carousel" aria-label={p.ariaLabel ?? "Image gallery"} tabIndex={live ? 0 : undefined}
      onKeyDown={(e) => { if (!live) return; if (e.key === "ArrowRight") { e.preventDefault(); go(1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); } }}
      onPointerDown={(e) => { swipe.current = e.clientX; }}
      onPointerUp={(e) => { if (live && swipe.current !== null && Math.abs(e.clientX - swipe.current) > 40) go(e.clientX < swipe.current ? 1 : -1); swipe.current = null; }}
      style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", touchAction: "pan-y", color: "inherit" }}>
      <AsciiStage {...stage} field={field} posterT={meta.posterT} />
      <p ref={cap} style={{ ...caption, color: stage.background === "transparent" ? "inherit" : "#E8E5DE", textShadow: stage.background === "transparent" ? undefined : "0 0 6px #000" }} />
      <p aria-live="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)" }}>{n ? `Image ${index + 1} of ${n}${p.images[index]?.caption ? `: ${p.images[index].caption}` : ""}` : "No images"}</p>
      {(err || !n) && (
        <div role="alert" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", padding: 24, textAlign: "center", fontSize: 14, lineHeight: 1.5, color: "#E8E5DE", background: "rgba(0,0,0,0.6)" }}>
          <p style={{ margin: 0, maxWidth: "32rem" }}>{n ? `Image ${index + 1} (${p.images[index]?.src}) can't be shown. ${err}` : "Add some images: images={[{ src: \"/your-image.jpg\", caption: \"…\" }]}."}</p>
        </div>
      )}
    </div>
  );
}
