"use client";

import { useState } from "react";
import type { StyleName } from "@/animations/runtime/ascii-stage";
import { Compare, StylePicker } from "@/components/Compare";
import { PictureAscii } from "@/components/PictureAscii";

// Image to ASCII on the Tools page: a picture before and after. The right half is the converter's own piece with
// settings its panel offers, so a visitor's picture comes out the same way.

/** Width of a cell in CSS px. Small, so the headline in the picture still reads: 3 px on a plain screen, 3.5 on a sharp one. */
const CELL: Partial<Record<StyleName, number>> = { braille: 5, dots: 5, dither: 4, tiles: 6, bricks: 8, blocks: 4, sparse: 4 };

export function ImageShow({ src, alt, width, height }: { src: string; alt: string; width: number; height: number }) {
  const [look, setLook] = useState<StyleName>("detailed");
  return (
    <>
      <Compare src={src} alt={alt} name="Image to ASCII" width={width} height={height} after={<PictureAscii src={src} look={look} cell={CELL[look] ?? 3.4} contrast={1.55} gamma={1.2} />} />
      <StylePicker look={look} onChange={setLook} className="mt-2 flex gap-[6px] max-sm:overflow-x-auto max-sm:[scrollbar-width:none] sm:grid sm:grid-cols-5" />
    </>
  );
}
