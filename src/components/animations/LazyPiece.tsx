"use client";

import { useEffect, useRef, useState } from "react";
import { LOADERS, posterSrc } from "@/animations/catalog";

/**
 * A piece that loads its code only when it comes within a screen of the viewport. Until then, and while the
 * code loads, its poster holds the place.
 */
export function LazyPiece({ slug, className, ...props }: { slug: string; className?: string } & Record<string, unknown>) {
  const box = useRef<HTMLDivElement>(null), [near, setNear] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "100% 0px" });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);
  const Piece = LOADERS[slug];
  return (
    <div ref={box} className={`relative bg-cover bg-center ${className ?? ""}`} style={{ backgroundImage: `url(${posterSrc(slug)})` }}>
      {near && <Piece {...props} className="absolute inset-0 h-full w-full" />}
    </div>
  );
}
