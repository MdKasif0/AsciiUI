"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { LazyPiece } from "@/components/animations/LazyPiece";
import { cn } from "@/lib/cn";
import { useStagePlay } from "@/lib/use-stage-play";

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const mq = matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/**
 * One animation piece on the bare page, with no window around it: only its name (a link to its page) and a quiet
 * Pause / Play button in the corner. The stage's own button is hidden by `.own-controls`, since this one replaces it.
 * Under reduced motion it starts paused on the poster frame until Play. `poster` and `eager` are LazyPiece's.
 */
export function LiveAnimation({ slug, name, use, focus, settings, className, stage, controls, poster, eager }: { slug: string; name: string; use: string; focus?: number; settings?: Record<string, unknown>; className?: string; stage?: string; controls?: string; poster?: boolean; eager?: boolean }) {
  const still = useSyncExternalStore(subscribe, () => matchMedia(REDUCE).matches, () => false);
  const [choice, setChoice] = useState<boolean | null>(null); // null: the visitor has not pressed the button yet
  const paused = choice ?? still;
  const box = useRef<HTMLElement>(null);
  useStagePlay(box, choice === false);

  return (
    <section ref={box} aria-label={`Live animation: ${name}`} className={cn("font-mono", className)}>
      <LazyPiece slug={slug} poster={poster} eager={eager} paused={paused} labels={false} focus={focus} ariaLabel={`${name}: ${use}`} {...settings} className={cn("own-controls", stage ?? "h-full")} />
      <div className={cn("absolute flex items-center gap-2 text-[13px] text-ink-2", controls ?? "right-0 bottom-2")}>
        <Link href={`/animations/${slug}/`} className="inline-flex h-4 items-center transition-colors duration-150 hover:text-ink">{name}</Link>
        <button type="button" onClick={() => setChoice(!paused)} className="inline-flex h-4 w-[5ch] items-center transition-colors duration-150 hover:text-ink">
          {paused ? "Play" : "Pause"}
        </button>
      </div>
    </section>
  );
}
