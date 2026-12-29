"use client";

import { useEffect, useRef, useState } from "react";
import type { StyleName } from "@/animations/runtime/ascii-stage";
import { LazyPiece } from "@/components/animations/LazyPiece";
import { wholeCells } from "@/lib/whole-cells";

/**
 * A picture drawn in characters, still, filling its positioned parent: the Image to ASCII converter's own piece, with
 * settings its panel offers. `cell` is a character's width in CSS px.
 */
export function PictureAscii({ src, look = "detailed", cell, contrast = 1, gamma = 1, glow = 0.3 }: { src: string; look?: StyleName; cell: number; contrast?: number; gamma?: number; glow?: number }) {
  const box = useRef<HTMLDivElement>(null), [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);
  const fit = w > 0 ? wholeCells(look, w, h, cell * (w < 520 ? 0.7 : 1)) : null;
  return (
    <div ref={box} className="own-controls absolute inset-0 overflow-hidden">
      {fit && (
        <div className="absolute" style={fit.box}>
          <LazyPiece slug="ascii-video" poster={false} src={src} alt="" labels={[]} timer={false} interactive={false} paused asciiStyle={look} cols={fit.cols} contrast={contrast} gamma={gamma} glow={glow} className="h-full w-full" />
        </div>
      )}
    </div>
  );
}
