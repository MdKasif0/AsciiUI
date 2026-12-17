"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DOM_PIECES, posterSrc, type Piece } from "@/animations/catalog";
import type { StyleName } from "@/animations/runtime/ascii-stage";
import { useLive } from "./live";
import { isNew } from "@/lib/new";
import { isPopular } from "@/lib/popularity";


/**
 * A contact-sheet card: the still poster, and the live piece only while hovered or focused, or on touch while
 * centred in view, and only if one of the two live slots is free. Under reduced motion it stays a poster.
 * The piece's code loads only when the card first goes live.
 */
export function PieceCard({ piece, style, priority }: { piece: Piece; style: string; priority?: boolean }) {
  const { meta } = piece, dom = DOM_PIECES.has(meta.slug);
  const box = useRef<HTMLDivElement>(null), router = useRouter();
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
  const aspect = meta.aspect === "auto" ? "16 / 9" : meta.aspect;
  const Live = piece.Component;

  return (
    <article
      className="group mb-3 break-inside-avoid"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocus(false); }}
    >
      <div
        ref={box}
        onClick={() => router.push(href)}
        className="relative cursor-pointer overflow-hidden border border-line bg-stage transition-colors duration-150 group-hover:border-ink-2"
        style={{ aspectRatio: aspect }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- static export: posters are plain WebP files */}
        <img src={posterSrc(meta.slug, style)} alt="" width={800} height={450} loading={priority ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        {live && (
          <div inert className="piece-card-live absolute inset-0 transition-opacity duration-150" style={{ opacity: ready || dom ? 1 : 0, display: dom ? "grid" : undefined, alignContent: "center" }}>
            <Live {...piece.defaults} {...piece.preview} asciiStyle={(style || undefined) as StyleName | undefined}
              className={dom ? undefined : "h-full w-full"} onStats={() => setReady(true)} />
          </div>
        )}
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-2 font-ui">
        <h3 className="text-[15px] leading-snug text-ink">
          <Link href={href} className="outline-offset-4 hover:underline focus-visible:underline">{meta.name}</Link>
        </h3>
        {live && (ready || dom) ? <span className="shrink-0 border border-line px-[6px] text-[11px] leading-[18px] text-ink-2">Live</span>
          : isNew("animation", meta.slug) ? <span className="shrink-0 border border-line px-[6px] text-[11px] leading-[18px] text-ink">New</span>
          : isPopular("animation", meta.slug) && <span className="shrink-0 border border-line px-[6px] text-[11px] leading-[18px] text-ink-2">Popular</span>}
      </div>
      <p className="font-ui text-[13px] leading-snug text-ink-2">{meta.use}</p>
    </article>
  );
}
