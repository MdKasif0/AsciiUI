"use client";
// AsciiUI · ASCII image · https://asciiui.site/animations/ascii-image
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiStage, ease, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { mediaField, type MediaField } from "../runtime/media-field";

export const meta = {
  slug: "ascii-image",
  name: "ASCII image",
  job: "Brand and content",
  use: "Image cards that open to the photo",
  description: "Any image on your site drawn in coloured glyphs: portfolio thumbnails, team photos, product shots. Hover and the real photo opens out from the cursor through a ring of scrambling glyphs; or carry a lens that shows the photo under it.",
  tags: ["image", "card", "hover", "portfolio", "reveal"],
  aspect: "4 / 5",
  defaultPreset: "trueColour",
  posterT: 0,
  layers: ["Glyphs", "Photo (real HTML underneath)"],
} as const;

export type AsciiImageProps = PieceProps & {
  /** The image: a URL on your own site (or one that allows CORS), or a File or Blob. */
  src?: string | Blob;
  /** Describes the image for screen readers (it is a real img). */
  alt?: string;
  /** hover: the photo opens out from the cursor, and on keyboard focus. lens: a circle that follows the cursor. none: glyphs only. */
  reveal?: "hover" | "lens" | "none";
  /** Lens radius, as a share of the image's height. */
  lensSize?: number;
  /** Seconds the hover reveal takes to open fully. */
  duration?: number;
  /** Swap the roles: the photo shows, and the glyphs come through on hover. */
  inverse?: boolean;
  /** cover fills the box; contain shows all of the image. */
  crop?: "cover" | "contain";
  /** Glyph contrast: raise it until the backdrop thins to dots and the subject stays dense (1 leaves the image as it is). */
  contrast?: number;
  /** Below 1 darkens the mid-tones. */
  gamma?: number;
};

export const defaults = { src: "/media/studio-ring.jpg", alt: "A twisted ivory ring on a warm studio backdrop", reveal: "hover", lensSize: 0.28, duration: 0.7, inverse: false, crop: "cover", contrast: 1.8, gamma: 0.62 } as const;

type Live = { reveal: string; lensSize: number; duration: number; inverse: boolean; crop: string; contrast: number; gamma: number };
type Hover = { x: number; y: number; on: boolean; focus: boolean };

function createField() {
  // A still image reads back the same pixels every frame: keep one copy per grid size and tone, and reuse it.
  let keep: { key: string; m: MediaField; lum: Float32Array; alpha: Float32Array; r: Uint8ClampedArray; g: Uint8ClampedArray; b: Uint8ClampedArray } | null = null;
  let P = 0, from = 0, to = 0, t0 = 0, ox = 0.5, oy = 0.5, lx = 0.5, ly = 0.5, cut = "", last = -1;
  return (c: FieldContext, o: Live, hover: Hover, media: MediaField | null, photo: HTMLElement | null, still: boolean, tone: string) => {
    const { cols, rows, aspect, t, lum, alpha, r, g, b } = c;
    const dt = last < 0 || t < last ? 0 : Math.min(0.1, t - last);
    last = t;
    const key = `${cols}x${rows}|${tone}`;
    if (media && keep?.m === media && keep.key === key) { lum.set(keep.lum); alpha.set(keep.alpha); r.set(keep.r); g.set(keep.g); b.set(keep.b); }
    else if (media && !media.error) {
      c.pending = false;
      media.field(c);
      if (!c.pending && !media.error && !(media.element instanceof HTMLVideoElement)) keep = { key, m: media, lum: lum.slice(), alpha: alpha.slice(), r: r.slice(), g: g.slice(), b: b.slice() };
    } else { c.pending = !media?.error; lum.fill(0); }

    const lens = o.reveal === "lens", want = o.reveal !== "none" && (hover.on || hover.focus) ? 1 : 0;
    // Keyboard focus opens from the middle; the pointer opens (and closes) where it crosses the edge.
    if (hover.focus && !hover.on) { ox = 0.5; oy = 0.5; } else if (hover.on || P < 0.02) { ox = hover.x; oy = hover.y; }
    // An eased tween over duration (a quarter of it for the lens), restarted from wherever it is when the target flips.
    if (want !== to) { from = P; to = want; t0 = t; }
    const span = Math.max(0.05, o.duration * (lens ? 0.4 : 1) * Math.abs(to - from));
    P = still ? want : from + (to - from) * ease(Math.min(1, (t - t0) / span));
    if (lens) { lx += (hover.x - lx) * (1 - Math.exp(-dt * 14)); ly += (hover.y - ly) * (1 - Math.exp(-dt * 14)); if (still || P < 0.01) { lx = hover.x; ly = hover.y; } }

    // Radius in rows. Hover reaches the farthest corner; the band of scrambling glyphs rides its edge.
    const W = cols * aspect, cx = (lens ? lx : ox) * W, cy = (lens ? ly : oy) * rows;
    const far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, rows - cy)), band = lens ? rows * 0.06 : rows * 0.16;
    const R = lens ? P * o.lensSize * rows : P * (far + band);
    // The photo shows inside the band's inner half; inverse shows it everywhere outside instead.
    // A mask in container units (cqh: hundredths of the box's height, and a row is 100 / rows of them).
    const hole = ((o.inverse ? R : Math.max(0, R - band * 0.5)) / rows) * 100, at = `circle at ${((cx / W) * 100).toFixed(2)}% ${((cy / rows) * 100).toFixed(2)}%`;
    const mask = o.inverse ? `radial-gradient(${at}, transparent ${hole.toFixed(2)}cqh, #000 ${(hole + 0.01).toFixed(2)}cqh)` : `radial-gradient(${at}, #000 ${hole.toFixed(2)}cqh, transparent ${(hole + 0.01).toFixed(2)}cqh)`;
    if (photo && mask !== cut) { photo.style.maskImage = mask; cut = mask; }

    // At rest nothing moves (a grid of cards stays calm, and needs no pause button); the motion is the visitor's.
    const tick = Math.floor(t * 16);
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const d = Math.hypot((x + 0.5) * aspect - cx, y + 0.5 - cy), inBand = d > R - band && d < R && R > 0.5;
      const inside = d <= R - band || (inBand && d < R - band * 0.5 && c.hash(i, tick) < 0.5);
      if (inBand) {
        // The front: random bright glyphs, thinning toward the open side.
        const keep = (d - (R - band)) / band;
        // Lit from the image's own colour, lifted toward white so the edge reads over dark parts too.
        if (c.hash(i, tick, 3) < 0.35 + 0.65 * keep) { lum[i] = 0.5 + 0.5 * c.hash(i, tick, 5); alpha[i] = 1; r[i] += (255 - r[i]) * 0.55; g[i] += (255 - g[i]) * 0.55; b[i] += (255 - b[i]) * 0.55; continue; }
      }
      if (o.inverse ? !inside && !inBand : inside) alpha[i] = 0;
    }
  };
}

export default function AsciiImage(props: AsciiImageProps) {
  const p = { ...defaults, ...props };
  const latest = useRef<Live>(p), hover = useRef<Hover>({ x: 0.5, y: 0.5, on: false, focus: false }), still = useRef(false);
  const media = useRef<MediaField | null>(null), photo = useRef<HTMLDivElement>(null);
  useEffect(() => { latest.current = p; });
  useEffect(() => { still.current = matchMedia("(prefers-reduced-motion: reduce)").matches; }, []);

  const { src, crop, contrast, gamma } = p;
  const [url, setUrl] = useState(typeof src === "string" ? src : "");
  useEffect(() => {
    if (!src) return;
    const u = typeof src === "string" ? src : URL.createObjectURL(src);
    setUrl(u); // eslint-disable-line react-hooks/set-state-in-effect -- a Blob's URL exists only in the browser
    const m = mediaField(src, { crop, contrast, gamma });
    media.current = m;
    return () => { m.dispose(); if (media.current === m) media.current = null; if (u !== src) URL.revokeObjectURL(u); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tone is applied by set() below without reloading
  }, [src]);
  useEffect(() => { media.current?.set({ crop, contrast, gamma }); }, [crop, contrast, gamma]);

  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => { const o = latest.current; draw(c, o, hover.current, media.current, photo.current, still.current, `${o.crop}|${o.contrast}|${o.gamma}`); };
  }, []);

  const at = (e: React.PointerEvent<HTMLDivElement>, on: boolean) => {
    if (p.interactive === false) return;
    const b = e.currentTarget.getBoundingClientRect();
    hover.current = { ...hover.current, x: Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), y: Math.min(1, Math.max(0, (e.clientY - b.top) / b.height)), on };
  };
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div
      className={p.className}
      style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, overflow: "hidden", background: stage.background ?? "#000", containerType: "size" }}
      onPointerEnter={(e) => at(e, true)} onPointerMove={(e) => at(e, true)} onPointerLeave={(e) => at(e, false)}
      // Inside a link or button, focus opens the photo too.
      onFocusCapture={() => { hover.current.focus = true; }} onBlurCapture={() => { hover.current.focus = false; }}
    >
      <div ref={photo} style={{ position: "absolute", inset: 0, maskImage: p.inverse ? undefined : "linear-gradient(transparent, transparent)" }}>
        {url && (
          // eslint-disable-next-line @next/next/no-img-element -- a plain img keeps the piece free of Next.js
          <img src={url} alt={p.alt} style={{ width: "100%", height: "100%", objectFit: crop, display: "block" }} />
        )}
      </div>
      <div style={{ position: "absolute", inset: 0 }}>
        <AsciiStage {...stage} background={undefined} interactive={false} fontSize={11} minCols={40} maxCols={120} field={field} posterT={meta.posterT} controls={false} />
      </div>
    </div>
  );
}
