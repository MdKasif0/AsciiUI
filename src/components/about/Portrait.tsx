"use client";

import { useState } from "react";
import { PictureAscii } from "@/components/PictureAscii";

/**
 * A profile picture that dissolves into characters toward the bottom. Pointing at it, or pressing it, draws all of it in
 * characters. The photo lies over the drawing under a mask three times its height, and only the mask moves.
 * `light` brightens the drawing of a dark picture, whose characters ink only part of their cell.
 */
export function Portrait({ src, alt, name, size, contrast, gamma, light = 1 }: { src: string; alt: string; name: string; size: number; contrast: number; gamma: number; light?: number }) {
  const [on, setOn] = useState(false);
  return (
    <div className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-stage transition-colors duration-150 hover:border-ink-2">
      <div aria-hidden="true" inert style={light === 1 ? undefined : { filter: `brightness(${light})` }} className="absolute inset-0"><PictureAscii src={src} cell={4} contrast={contrast} gamma={gamma} glow={0.4} /></div>
      {/* eslint-disable-next-line @next/next/no-img-element -- a static export: images aren't optimised at request time */}
      <img src={src} alt={alt} width={size} height={size} data-on={on || undefined} className="portrait-mask absolute inset-0 h-full w-full object-cover group-hover:[mask-position:0_100%] data-on:[mask-position:0_100%]" />
      <button type="button" aria-pressed={on} aria-label={`Draw ${name}'s picture in characters`} onClick={() => setOn(!on)} className="absolute inset-0 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent" />
    </div>
  );
}
