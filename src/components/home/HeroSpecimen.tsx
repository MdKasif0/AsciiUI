"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { CATEGORIES, META } from "@/ascii/meta";
import { ArtPreview } from "@/components/library/ArtPreview";
import { CropMarks, catalogueNo } from "@/components/editorial/Editorial";
import { cn } from "@/lib/cn";

/** A spread of shapes: loader, text, card, background, button-ish, frame. */
const PICKS = ["orbiting-box", "scramble-reveal", "wave-bars", "ticket-stub", "starfield", "glitch-text", "terminal-window", "bouncing-ball"];
const EVERY_MS = 5000;

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const mq = matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

const control =
  "grid size-4 place-items-center border border-border text-muted transition-colors duration-150 hover:border-text hover:text-text active:bg-bg";

/**
 * The hero's live specimen: real components on a framed stage, one at a time.
 * It advances every 5s and stops for a pause, hover, keyboard focus or reduced motion.
 */
export function HeroSpecimen({ className }: { className?: string }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false); // pointer over it or focus inside it
  const still = useSyncExternalStore(subscribe, () => matchMedia(REDUCE).matches, () => false);
  const auto = !paused && !held && !still;

  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => setI((n) => (n + 1) % PICKS.length), EVERY_MS);
    return () => clearInterval(t);
  }, [auto]);

  const slug = PICKS[i];
  const index = META.findIndex((m) => m.slug === slug);
  const meta = META[index];
  const go = (d: number) => setI((n) => (n + d + PICKS.length) % PICKS.length);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Live specimens"
      className={cn("relative flex flex-col border border-border bg-surface", className)}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
    >
      <CropMarks />
      <div className="label flex h-5 items-center justify-between gap-2 px-2 text-muted">
        <span className="flex items-center gap-1">
          <span aria-hidden="true" className={cn("inline-block size-[6px]", auto ? "bg-accent" : "bg-muted")} />
          Live specimen
        </span>
        <span className="nums">
          No. {catalogueNo(index)} / {META.length}
        </span>
      </div>

      {/* The stage grows to fill the column, so the frame always matches the headline beside it. */}
      <div key={slug} className="fade-in flex flex-1 flex-col" aria-roledescription="slide" role="group" aria-label={`${meta.name}, ${i + 1} of ${PICKS.length}`}>
        <ArtPreview slug={slug} maxFont={24} className="min-h-[260px] flex-1 border-y border-border bg-bg p-3 sm:min-h-[340px]" />
      </div>

      <div className="flex items-end justify-between gap-2 p-2">
        <div className="min-w-0">
          <p className="label text-muted">{CATEGORIES[meta.category]}</p>
          <Link href={`/components/${slug}/`} className="group/link mt-[4px] inline-flex items-baseline gap-1 text-[22px] leading-tight font-light tracking-tight">
            <span className="truncate">{meta.name}</span>
            <span aria-hidden="true" className="text-muted transition-transform duration-150 group-hover/link:translate-x-[4px]">
              →
            </span>
          </Link>
        </div>
        <div className="flex shrink-0 gap-[6px]">
          <button type="button" onClick={() => go(-1)} aria-label="Previous specimen" className={control}>
            ←
          </button>
          <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play specimens" : "Pause specimens"} className={control}>
            {paused ? "▶" : "❚❚"}
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Next specimen" className={control}>
            →
          </button>
        </div>
      </div>

      <div className="flex gap-[4px] px-2 pb-2" role="group" aria-label="Choose a specimen">
        {PICKS.map((s, n) => {
          const m = META.find((x) => x.slug === s)!;
          return (
            <button
              key={s}
              type="button"
              onClick={() => setI(n)}
              aria-label={`Show ${m.name}`}
              aria-current={n === i || undefined}
              className="group/seg flex h-2 flex-1 items-center"
            >
              <span className={cn("block h-px w-full transition-colors duration-150", n === i ? "bg-text" : "bg-border-strong group-hover/seg:bg-muted")} />
            </button>
          );
        })}
      </div>
    </section>
  );
}
