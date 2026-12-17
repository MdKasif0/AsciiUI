"use client";

import { useEffect, useRef, useState } from "react";
import { DOM_PIECES, posterSrc, type Piece } from "@/animations/catalog";
import type { StyleName } from "@/animations/runtime/ascii-stage";
import { CardFrame, Tag } from "@/components/library/Shell";
import { useLive } from "./live";
import { isNew } from "@/lib/new";
import { isPopular } from "@/lib/popularity";

/**
 * A contact-sheet card: the still poster, and the live piece only while hovered or focused, or on touch while
 * centred in view, and only if one of the two live slots is free. Under reduced motion it stays a poster.
 * The piece's code loads only when the card first goes live. Every card is 16 / 9; a portrait piece's poster
 * sits whole on the black stage instead of being cropped.
 */
export function PieceCard({ piece, style, priority }: { piece: Piece; style: string; priority?: boolean }) {
  const { meta } = piece, dom = DOM_PIECES.has(meta.slug), portrait = meta.aspect === "4 / 5";
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState(false), [focus, setFocus] = useState(false), [centred, setCentred] = useState(false);
  const [still, setStill] = useState(true), [ready, setReady] = useState(false);
  const href = `/animations/${meta.slug}/${style ? `?s=${style}` : ""}`;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- motion preference is only known in the browser
    setStill(matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (!matchMedia("(hover: none)").matches || !box.current) return;
    const io = new IntersectionObserver(([e]) => setCentred(e.isIntersecting), { rootMargin: "-42% 0px -42% 0px" });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);

  const live = useLive(meta.slug, !still && (hover || focus || centred));
  useEffect(() => { if (!live) setReady(false); }, [live]); // eslint-disable-line react-hooks/set-state-in-effect -- the poster shows again at once
  const Live = piece.Component;
  const showing = live && (ready || dom);

  return (
    <div
      className="flex min-w-0 [&>*]:flex-1"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocus(false); }}
    >
      <CardFrame
        name={meta.name}
        href={href}
        note={meta.use}
        aside={showing ? <Tag>Live</Tag> : isNew("animation", meta.slug) ? <Tag strong>New</Tag> : isPopular("animation", meta.slug) ? <Tag>Popular</Tag> : undefined}
        stage={
          <div ref={box} className="relative aspect-video overflow-hidden bg-stage">
            {/* eslint-disable-next-line @next/next/no-img-element -- static export: posters are plain WebP files */}
            <img src={posterSrc(meta.slug, style)} alt="" width={800} height={450} loading={priority ? "eager" : "lazy"} decoding="async"
              className={`absolute inset-0 h-full w-full ${portrait ? "object-contain" : "object-cover"}`} />
            {live && (
              <div inert className={`piece-card-live absolute transition-opacity duration-150 ${portrait ? "inset-y-0 left-1/2 aspect-[4/5] -translate-x-1/2" : "inset-0"}`} style={{ opacity: ready || dom ? 1 : 0, display: dom ? "grid" : undefined, alignContent: "center" }}>
                <Live {...piece.defaults} {...piece.preview} asciiStyle={(style || undefined) as StyleName | undefined}
                  className={dom ? undefined : "h-full w-full"} onStats={() => setReady(true)} />
              </div>
            )}
          </div>
        }
      />
    </div>
  );
}
