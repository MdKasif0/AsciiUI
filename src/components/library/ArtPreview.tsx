"use client";

import type { CSSProperties, Ref } from "react";
import { getEntry } from "@/ascii/registry";
import { useAnimationSlot } from "@/lib/animation-budget";
import { cn } from "@/lib/cn";

type ArtPreviewProps = {
  slug: string;
  /** Largest font size in px; the art shrinks below it to fit the box. */
  maxFont?: number;
  speed?: number;
  paused?: boolean;
  color?: string;
  className?: string;
  /** Take the preview out of focus order and clicks (e.g. inside a card link). */
  inert?: boolean;
  /** The element that holds the rendered art, e.g. for "Copy as text". */
  artRef?: Ref<HTMLDivElement>;
  /** On the box: a light stage's background. */
  style?: CSSProperties;
};

/**
 * Renders a component live, scaled to fit its box. The box is a size container,
 * so the font size comes from the art's cols and rows (cells are 0.6em wide):
 * min(max, 100cqw / (cols * 0.6), 100cqh / rows). The box needs a height.
 * Animated previews share a site-wide budget of running animations.
 */
export function ArtPreview({ slug, maxFont = 14, speed, paused = false, color, className, inert, artRef, style }: ArtPreviewProps) {
  const entry = getEntry(slug);
  const [slotRef, running] = useAnimationSlot<HTMLDivElement>(!!entry?.animated && !paused);
  if (!entry) return null;
  const { Component, cols, rows, animated, example } = entry;
  const fontSize = `min(${maxFont}px, calc(100cqw / ${+(cols * 0.6).toFixed(2)}), calc(100cqh / ${rows}))`;
  return (
    <div ref={slotRef} className={cn("overflow-hidden", className)} style={{ containerType: "size", ...style }} inert={inert}>
      <div ref={artRef} className="flex h-full w-full items-center justify-center text-ink" style={{ fontSize }}>
        <Component color={color} {...example} {...(animated ? { speed, paused: paused || !running } : {})} />
      </div>
    </div>
  );
}
