"use client";

import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { PREVIEWS } from "@/animations/catalog";
import { FeatureFrame, type FeatureItem } from "@/components/library/FeatureFrame";
import { useStagePlay } from "@/lib/use-stage-play";
import { LazyPiece } from "./LazyPiece";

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

/** The scrubber covers the first 30 seconds, like the Studio's. */
const SCRUB_MAX = 30;

/**
 * One piece with its own play bar: a running clock, a scrubber over the first 30 seconds (dragging it pauses and seeks),
 * and Pause / Play. The stage's own button and clock are hidden by `.own-controls`. Under reduced motion it starts
 * paused on the poster frame until Play.
 */
function PlayingPiece({ item }: { item: FeatureItem }) {
  const still = useSyncExternalStore(subscribe, () => matchMedia(REDUCE).matches, () => false);
  const [choice, setChoice] = useState<boolean | null>(null);
  const [seek, setSeek] = useState<number | undefined>(undefined);
  const paused = choice ?? still;
  const box = useRef<HTMLDivElement>(null);
  useStagePlay(box, choice === false);
  const time = useRef<HTMLSpanElement>(null), scrub = useRef<HTMLInputElement>(null), dragging = useRef(false);
  // Written straight to the DOM: a state update every frame would re-render the piece.
  const onTime = useCallback((t: number) => {
    if (time.current) time.current.textContent = clock(t);
    if (scrub.current && !dragging.current) {
      scrub.current.value = String(Math.min(SCRUB_MAX, t));
      scrub.current.style.setProperty("--fill", `${(Math.min(SCRUB_MAX, t) / SCRUB_MAX) * 100}%`);
    }
  }, []);

  return (
    <div ref={box} className="absolute inset-0 flex flex-col">
      <LazyPiece slug={item.key} {...(PREVIEWS[item.key] ?? {})} paused={paused} seek={seek} onTime={onTime} className="own-controls min-h-0 w-full flex-1" />
      <div className="px-2 pt-[10px] pb-2 sm:px-3">
        <div className="flex items-center gap-[10px] text-[13px] sm:text-[15px]">
          <span aria-hidden="true" className="text-[12px] text-accent">{paused ? "❚❚" : "▶"}</span>
          <span ref={time} aria-hidden="true" className="nums text-ink">0:00.00</span>
          <button
            type="button"
            onClick={() => { setChoice(!paused); setSeek(undefined); }}
            className="ml-auto inline-flex h-[36px] items-center rounded-sm border border-ink/70 px-2 text-[13px] text-ink transition-colors duration-150 hover:border-accent hover:text-accent sm:text-[14px]"
          >
            {paused ? "Play" : "Pause"}
          </button>
        </div>
        <input
          ref={scrub} type="range" aria-label={`Time in ${item.name}`} min={0} max={SCRUB_MAX} step={0.05} defaultValue={0}
          className="scrub mt-[10px] w-full"
          onPointerDown={() => (dragging.current = true)} onPointerUp={() => (dragging.current = false)}
          onChange={(e) => { setChoice(true); setSeek(Number(e.target.value)); e.target.style.setProperty("--fill", `${(Number(e.target.value) / SCRUB_MAX) * 100}%`); }}
        />
      </div>
    </div>
  );
}

/** The /animations hero: one piece live at hero size with its own play bar, stepped through by hand. */
export function FeaturedPieces({ items }: { items: FeatureItem[] }) {
  return (
    <FeatureFrame label="Featured animations" items={items} footer={false} dots="first" stage={(item) => <PlayingPiece item={item} />} />
  );
}
