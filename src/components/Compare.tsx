"use client";

import { useEffect, useImperativeHandle, useRef, useState, type PointerEvent, type ReactNode, type Ref } from "react";
import { STYLE_LABELS, STYLE_NAMES } from "@/animations/catalog";
import type { StyleName } from "@/animations/runtime/ascii-stage";
import { cn } from "@/lib/cn";

// A picture before and after: the home page's hero and the Tools page share this slider.

const tag = "pointer-events-none absolute bottom-1 z-20 inline-flex h-[28px] items-center rounded-sm border border-line bg-stage px-[10px] text-[13px] text-ink sm:bottom-2 xl:h-[36px] xl:text-[14px]";

/**
 * The picture on the left of a line, `after` (the same picture in ASCII) on the right, loaded only when it is near.
 * Drag anywhere, tap, or use the arrow keys on the handle to move the line. `children` lie over both halves.
 */
export function Compare({ src, alt, name, width, height, after, before, noun = "picture", children, className, ref }: {
  src: string;
  alt: string;
  name: string;
  width: number;
  height: number;
  after: ReactNode;
  /** Something else to show on the left, such as a video; `src` is then its picture until it is near. */
  before?: ReactNode;
  noun?: string;
  children?: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}) {
  const [at, setAt] = useState(50), [near, setNear] = useState(false);
  const box = useRef<HTMLDivElement>(null), drag = useRef<{ x: number; on: boolean } | null>(null);
  useImperativeHandle(ref, () => box.current!);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "400px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setAt(Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)) * 10) / 10);
  };
  const keys: Record<string, number> = { ArrowLeft: at - 5, ArrowDown: at - 5, ArrowRight: at + 5, ArrowUp: at + 5, PageDown: at - 20, PageUp: at + 20, Home: 0, End: 100 };

  return (
    <div
      ref={box}
      className={cn("own-controls relative cursor-ew-resize touch-pan-y overflow-hidden rounded-xl border border-line select-none", className)}
      style={{ containerType: "inline-size", aspectRatio: `${width} / ${height}` }}
      // A finger may be about to scroll the page, so it moves the line only once it goes sideways, or on a tap.
      onPointerDown={(e) => { if (e.button) return; drag.current = { x: e.clientX, on: e.pointerType !== "touch" }; e.currentTarget.setPointerCapture(e.pointerId); if (drag.current.on) move(e); }}
      onPointerMove={(e) => { const d = drag.current; if (!d) return; d.on ||= Math.abs(e.clientX - d.x) > 8; if (d.on) move(e); }}
      onPointerUp={(e) => { if (drag.current) move(e); drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static export: next/image has no optimiser here */}
      <img src={src} alt={alt} width={width} height={height} loading="lazy" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
      {near && before}
      <div className="absolute inset-0 bg-[var(--after,var(--color-stage))]" style={{ clipPath: `inset(0 0 0 ${at}%)` }}>{near && after}</div>
      {children}
      <span className={cn(tag, "left-1 transition-opacity duration-150 sm:left-2", at < 12 && "opacity-0")}>Before</span>
      <span className={cn(tag, "right-1 transition-opacity duration-150 sm:right-2", at > 88 && "opacity-0")}>After</span>
      <div className="pointer-events-none absolute inset-y-0 z-10 w-px -translate-x-1/2 bg-ink" style={{ left: `${at}%` }}>
        <div
          role="slider"
          tabIndex={0}
          aria-label={`${name}: ${noun} before, ASCII after`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(at)}
          aria-valuetext={`${Math.round(at)}% ${noun}, ${Math.round(100 - at)}% ASCII`}
          onKeyDown={(e) => { if (e.key in keys) { e.preventDefault(); setAt(Math.min(100, Math.max(0, keys[e.key]))); } }}
          className="pointer-events-auto absolute top-[48%] left-1/2 grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-ink bg-stage text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:size-6"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[60%]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 7.5 4.5 12 9 16.5M15 7.5l4.5 4.5-4.5 4.5" /></svg>
        </div>
      </div>
    </div>
  );
}

/** The look of a chip in a row of choices under a stage. */
export const chip = (on: boolean) => cn(
  "h-[36px] shrink-0 rounded-sm border px-[11px] text-[13px] whitespace-nowrap transition-colors duration-150",
  on ? "border-accent bg-accent text-stage" : "border-line bg-stage text-ink-2 hover:border-ink-2 hover:text-ink",
);

/** The engine's ten styles as chips. */
export function StylePicker({ look, onChange, className }: { look: StyleName; onChange: (s: StyleName) => void; className?: string }) {
  return (
    <div role="group" aria-label="ASCII style" className={className}>
      {STYLE_NAMES.map((s) => <button key={s} type="button" aria-pressed={s === look} onClick={() => onChange(s)} className={chip(s === look)}>{STYLE_LABELS[s]}</button>)}
    </div>
  );
}
