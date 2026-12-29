"use client";

import { useEffect, useRef, useState } from "react";
import { LOADERS, posterSet, posterSrc } from "@/animations/catalog";
import { cn } from "@/lib/cn";

/**
 * A piece that loads its code only when it comes within a screen of the viewport. Until then, and while the
 * code loads, its poster holds the place: a real picture, which the browser fetches as it gets near (`poster={false}`
 * where the piece is drawn at a size of its own, so its poster would not line up). `eager` for one at the top of a page.
 */
export function LazyPiece({ slug, poster = true, eager = false, className, ...props }: { slug: string; poster?: boolean; eager?: boolean; className?: string } & Record<string, unknown>) {
  const box = useRef<HTMLDivElement>(null), [near, setNear] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "100% 0px" });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);
  const Piece = LOADERS[slug];
  return (
    <div ref={box} className={cn("relative", className)}>
      {poster && (
        // Its words are the piece's own until the piece is there to say them.
        // eslint-disable-next-line @next/next/no-img-element -- static export: posters are plain WebP files
        <img src={posterSrc(slug)} srcSet={posterSet(slug)} sizes="100vw" alt={near ? "" : String(props.ariaLabel ?? "")} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async"
          className="absolute inset-0 h-full w-full object-cover" />
      )}
      {near && <Piece {...props} className="absolute inset-0 h-full w-full" />}
    </div>
  );
}
