"use client";

import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { LazyPiece } from "@/components/animations/LazyPiece";
import { cn } from "@/lib/cn";

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const mq = matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

const clock = (t: number) => {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, "0")}`;
};

/**
 * A terminal window running one animation piece, with its own play bar: a running clock, the piece's name and caption,
 * and a Pause / Play button (the stage's own button is hidden by `.own-controls`, since this one replaces it). Under reduced motion it
 * starts paused on the poster frame until Play.
 */
export function LiveAnimation({ slug, name, use, note, className }: { slug: string; name: string; use: string; note: string; className?: string }) {
  const still = useSyncExternalStore(subscribe, () => matchMedia(REDUCE).matches, () => false);
  const [choice, setChoice] = useState<boolean | null>(null); // null: the visitor has not pressed the button yet
  const paused = choice ?? still;
  const time = useRef<HTMLSpanElement>(null);
  // The clock is written straight to the DOM: a state update every frame would re-render the piece.
  const onTime = useCallback((t: number) => {
    if (time.current) time.current.textContent = clock(t);
  }, []);

  return (
    <section aria-label={`Live animation: ${name}`} className={cn("flex flex-col rounded-[8px] border border-ink/60 bg-stage font-mono", className)}>
      <div className="flex h-6 items-center gap-2 border-b border-ink/60 px-2 text-[14px] sm:text-[15px]">
        <span aria-hidden="true" className="hidden shrink-0 gap-[6px] sm:flex">
          <span className="size-[11px] rounded-full bg-accent" />
          <span className="size-[11px] rounded-full bg-ink-2" />
          <span className="size-[11px] rounded-full border border-ink-2" />
        </span>
        <span className="flex items-center gap-1 whitespace-nowrap text-ink">
          <span aria-hidden="true" className={cn("size-[6px] rounded-full", paused ? "bg-ink-2" : "bg-accent")} />
          Live Animation
        </span>
        <span className="ml-auto inline-flex items-center gap-[8px] whitespace-nowrap text-ink">
          <span aria-hidden="true" className="text-ink-2">[</span>
          {name}
          <span aria-hidden="true" className="text-ink-2">]</span>
        </span>
      </div>

      <LazyPiece slug={slug} paused={paused} labels={false} onTime={onTime} ariaLabel={`${name}: ${use}`} className="own-controls min-h-[300px] flex-1 sm:min-h-[380px]" />

      <div className="mx-2 flex items-center gap-2 border-t border-ink/40 py-[12px] text-[13px] sm:text-[15px]">
        <span aria-hidden="true" className="text-[12px] text-accent">{paused ? "❚❚" : "▶"}</span>
        <span ref={time} aria-hidden="true" className="nums w-[8ch] shrink-0 text-ink">0:00.00</span>
        <span aria-hidden="true" className="text-ink-2">|</span>
        <span className="min-w-0 truncate text-ink">
          {name} <span className="text-ink-2">·</span> {note}
        </span>
        <button
          type="button"
          onClick={() => setChoice(!paused)}
          className="ml-auto inline-flex h-4 shrink-0 items-center gap-[8px] rounded-[4px] border border-ink/60 px-[12px] text-ink transition-colors duration-150 hover:bg-panel active:bg-panel"
        >
          <span aria-hidden="true" className="text-[11px]">{paused ? "▶" : "❚❚"}</span>
          {paused ? "Play" : "Pause"}
        </button>
      </div>
    </section>
  );
}
