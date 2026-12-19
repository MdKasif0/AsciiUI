"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { Art } from "@/tools/art";
import { CELL, paint, type Paper } from "@/tools/export";
import { resolveFamily } from "@/tools/typeface";

/**
 * A drawing on a canvas as wide as its container, drawn by the same painter as the PNG: cells are whole device pixels, so
 * blocks and lines meet. Below `min` (font size in px) it keeps its size and its parent scrolls.
 */
export function ArtCanvas({ art, paper, min = 5, max = 24, label, className }: { art: Art; paper: Paper; min?: number; max?: number; label: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), [width, setWidth] = useState(0), [font, setFont] = useState("");

  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    watch.observe(box.current!);
    const family = resolveFamily("var(--font-jetbrains-mono)");
    void document.fonts.load(`20px ${family}`).catch(() => {}).then(() => setFont(family));
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !width || !font) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const fit = Math.min((width * dpr) / art.w, max * CELL * dpr);
    let cell = Math.max(1, Math.floor(Math.max(fit, min * CELL * dpr)));
    while (cell > 1 && art.w * cell * ((art.h * cell * art.lh) / CELL) > 30e6) cell--; // what every browser can still draw
    paint(c, art, paper, cell / CELL, 0, font);
    c.style.width = `${c.width / dpr}px`;
  }, [art, paper, width, font, min, max]);

  return <div ref={box} className={cn("w-full min-w-0", className)}><canvas ref={canvas} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} className="mx-auto block max-w-none" /></div>;
}
