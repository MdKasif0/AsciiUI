"use client";

import { useRef, type ReactNode } from "react";
import { LiveAnimation } from "@/components/home/LiveAnimation";
import { cn } from "@/lib/cn";
import { FILL, useWholeCells } from "@/lib/use-whole-cells";

/** One piece running edge to edge in a rounded frame, with its name and Pause in the corner, and any words over it (the pointer goes through them, except on a link). */
export function Scene({ slug, name, use, settings, className, children }: { slug: string; name: string; use: string; settings?: Record<string, unknown>; className?: string; children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), size = useWholeCells(box, 0, 190);
  return (
    <div ref={box} style={size.vars} className={cn("relative overflow-hidden rounded-xl border border-line bg-stage", className)}>
      {size.cols > 0 && (
        <LiveAnimation slug={slug} name={name} use={use} settings={{ ...settings, cols: size.cols }} poster={false} className="absolute inset-0" stage={cn("h-full", FILL)}
          controls="right-1 bottom-1 z-10 gap-[12px]! rounded-full bg-stage/80 px-[12px] text-ink! [&>button]:w-auto" />
      )}
      {children && <div className="pointer-events-none relative flex h-full flex-col items-center px-2 text-center [&_a]:pointer-events-auto">{children}</div>}
    </div>
  );
}
