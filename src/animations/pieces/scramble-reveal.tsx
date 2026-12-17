"use client";
// AsciiUI · Scramble reveal · https://asciiui.site/animations/scramble-reveal
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState } from "react";
import { AsciiStage, ease, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { mediaField, type MediaField } from "../runtime/media-field";

export const meta = {
  slug: "scramble-reveal",
  name: "Scramble reveal",
  job: "Transitions and loaders",
  use: "A wipe for route changes and images",
  description: "A wipe of scrambling glyphs that resolves into your image or a solid colour. Drive it with progress, or give it a duration. For route changes and image loading.",
  tags: ["transition", "image", "loading", "wipe", "overlay"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 1.1,
  layers: ["Scramble band", "Image or colour (real HTML underneath)"],
} as const;

export type ScrambleRevealProps = PieceProps & {
  /** The image to reveal: a URL, or a File or Blob. Without it the wipe fills with the fill colour. */
  src?: string | Blob;
  /** Describes the image for screen readers. */
  alt?: string;
  /** The fill when there is no image, and the glyphs' colour. */
  fill?: string;
  /** 0 to 1, controlled: you drive the wipe (for a route change, or real loading progress). Leave out to play over duration. */
  progress?: number;
  /** Seconds, when progress is left out. */
  duration?: number;
  /** Play from covered to clear instead. */
  reverse?: boolean;
  /** Reveal, hold, hide and repeat (for previews). */
  loop?: boolean;
  direction?: "right" | "left" | "down" | "up" | "centre";
  /** Width of the scrambling band, as a share of the stage (0.05 to 0.5). */
  band?: number;
  /** Called when a played wipe finishes. */
  onDone?: () => void;
};

export const defaults = { src: "/media/scramble-demo.jpg", alt: "A twisted ivory ring under studio light", fill: "#E8E5DE", duration: 1.8, reverse: false, loop: false, direction: "right", band: 0.2 } as const;

type Live = Omit<ScrambleRevealProps, keyof typeof defaults> & { [K in keyof typeof defaults]: (typeof defaults)[K] extends string ? string : (typeof defaults)[K] extends number ? number : boolean } & { src?: string | Blob };

/** Where a cell sits along the wipe, 0 to 1. */
function along(dir: string, x: number, y: number, cols: number, rows: number, aspect: number) {
  if (dir === "left") return 1 - (x + 0.5) / cols;
  if (dir === "down") return (y + 0.5) / rows;
  if (dir === "up") return 1 - (y + 0.5) / rows;
  if (dir === "centre") { const dx = (x + 0.5 - cols / 2) * aspect, dy = y + 0.5 - rows / 2; return Math.sqrt(dx * dx + dy * dy) / Math.sqrt((cols * aspect / 2) ** 2 + (rows / 2) ** 2); }
  return (x + 0.5) / cols;
}

/** The clip that shows the real image (or fill) up to the front. */
function clip(dir: string, F: number) {
  const k = `${Math.max(0, Math.min(100, (1 - F) * 100)).toFixed(2)}%`;
  if (dir === "left") return `inset(0 0 0 ${k})`;
  if (dir === "down") return `inset(0 0 ${k} 0)`;
  if (dir === "up") return `inset(${k} 0 0 0)`;
  if (dir === "centre") return `circle(${(Math.max(0, F) * 70.72).toFixed(2)}% at 50% 50%)`;
  return `inset(0 ${k} 0 0)`;
}

function createField() {
  let last = -1, done = false, cut = "";
  const fill = [232, 229, 222];
  return (c: FieldContext, o: Live, media: MediaField | null, under: HTMLElement | null, still: boolean) => {
    const { cols, rows, aspect, t, lum, r, g, b } = c;
    // The wipe runs on the stage's own clock, which starts at 0, so a paused stage sought to a time shows that moment.
    if (t < last) done = false;
    last = t;
    let e: number;
    if (still) e = o.reverse ? 0 : 1;
    else if (o.progress !== undefined) e = c.clamp(o.progress);
    else if (o.loop) {
      // Reveal, hold 1.6 s, hide, hold 1.0 s.
      const d = o.duration, cycle = 2 * d + 2.6, k = t % cycle;
      e = k < d ? ease(k / d) : k < d + 1.6 ? 1 : k < 2 * d + 1.6 ? 1 - ease((k - d - 1.6) / d) : 0;
    } else {
      const P = c.clamp(t / o.duration);
      e = ease(o.reverse ? 1 - P : P);
      if (P >= 1 && !done) { done = true; o.onDone?.(); }
    }
    const bw = c.clamp(o.band, 0.05, 0.5), F = -bw + e * (1 + 1.35 * bw);
    const css = clip(o.direction, F);
    if (under && css !== cut) { under.style.clipPath = css; cut = css; }

    const hex = /^#?([0-9a-f]{6})$/i.exec(o.fill)?.[1] ?? "E8E5DE";
    for (let k = 0; k < 3; k++) fill[k] = parseInt(hex.slice(k * 2, k * 2 + 2), 16);
    if (media && o.src && !media.error) media.field(c);
    else { r.fill(fill[0]); g.fill(fill[1]); b.fill(fill[2]); }
    // Only the band is drawn: ahead of the front glyphs thin out; just behind it they fade onto the real image.
    const tick = Math.floor(t * 18);
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const q = along(o.direction, x, y, cols, rows, aspect), ahead = (q - F) / bw, behind = (F - q) / (0.35 * bw);
      let l = 0;
      if (ahead >= 0 && ahead < 1) { const keep = (1 - ahead) ** 1.6; l = c.hash(i, tick) < keep ? 0.3 + 0.7 * c.hash(i, tick, 7) : 0; }
      else if (behind >= 0 && behind < 1) l = c.hash(i, tick) > behind ? 0.55 + 0.45 * c.hash(i, tick, 9) : 0;
      lum[i] = l; c.alpha[i] = 1; c.layer[i] = 0;
      // Glyphs over dark parts of the image still need to show: lift their colour a little.
      if (l > 0 && media && o.src) { const f = 0.62 * l; r[i] = Math.max(r[i], fill[0] * f); g[i] = Math.max(g[i], fill[1] * f); b[i] = Math.max(b[i], fill[2] * f); }
    }
  };
}

export default function ScrambleReveal(props: ScrambleRevealProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const under = useRef<HTMLDivElement>(null), media = useRef<MediaField | null>(null), still = useRef(false);
  useEffect(() => { still.current = matchMedia("(prefers-reduced-motion: reduce)").matches; }, []);

  // A File or Blob gets an object URL for the <img>; mediaField reads the same source for the glyphs' colours.
  const { src } = p;
  const [url, setUrl] = useState(typeof src === "string" ? src : "");
  useEffect(() => {
    if (!src) return;
    const u = typeof src === "string" ? src : URL.createObjectURL(src);
    setUrl(u); // eslint-disable-line react-hooks/set-state-in-effect -- a Blob's URL exists only in the browser
    const m = mediaField(src, { crop: "cover" });
    media.current = m;
    return () => { m.dispose(); if (media.current === m) media.current = null; if (u !== src) URL.revokeObjectURL(u); };
  }, [src]);

  const field = useMemo(() => {
    const draw = createField();
    return (c: FieldContext) => draw(c, latest.current, media.current, under.current, still.current);
  }, []);

  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, overflow: "hidden" }}>
      <div ref={under} style={{ position: "absolute", inset: 0, clipPath: "inset(0 100% 0 0)", background: p.src ? undefined : p.fill }}>
        {p.src && url && (
          // eslint-disable-next-line @next/next/no-img-element -- a plain img keeps the piece free of Next.js
          <img src={url} alt={p.alt} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        )}
      </div>
      <div style={{ position: "absolute", inset: 0 }}>
        {/* Always transparent, as it sits over your page. A wipe is shorter than 5 s, so it needs no pause button unless it loops. */}
        <AsciiStage {...stage} background={undefined} field={field} posterT={meta.posterT} controls={p.loop} />
      </div>
    </div>
  );
}
