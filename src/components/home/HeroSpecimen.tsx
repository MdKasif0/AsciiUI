"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { CATEGORIES, META } from "@/ascii/meta";
import { ArtPreview } from "@/components/library/ArtPreview";
import { catalogueNo } from "@/components/editorial/Editorial";
import { CATEGORY_NOTES } from "@/lib/library-notes";
import { cn } from "@/lib/cn";

/** One real component per category, in menu order. */
const PICKS = ["loading-button", "terminal-window", "orbiting-box", "scramble-reveal", "bar-chart"];
const EVERY_MS = 5000;

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const mq = matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** Square brackets around a label, drawn quieter than it and hidden from screen readers. */
function Br({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-[8px]", className)}>
      <span aria-hidden="true" className="text-ink-2">[</span>
      {children}
      <span aria-hidden="true" className="text-ink-2">]</span>
    </span>
  );
}

/**
 * The hero's live preview: a terminal window running real components, with a menu of their categories.
 * It moves to the next category every 5s and stops for its pause button, hover, keyboard focus or reduced motion.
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

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Live preview"
      className={cn("flex flex-col rounded-[8px] border border-ink/60 bg-stage font-mono", className)}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
    >
      {/* Title bar */}
      <div className="flex h-6 items-center gap-2 border-b border-ink/60 px-2 text-[14px] sm:text-[15px]">
        <span aria-hidden="true" className="hidden shrink-0 gap-[6px] sm:flex">
          <span className="size-[11px] rounded-full bg-accent" />
          <span className="size-[11px] rounded-full bg-ink-2" />
          <span className="size-[11px] rounded-full border border-ink-2" />
        </span>
        <Br className="min-w-0 whitespace-nowrap text-ink">Live Preview</Br>
        <span className="ml-auto flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play preview" : "Pause preview"}
            className="grid size-4 place-items-center text-[11px] text-ink-2 transition-colors duration-150 hover:text-ink"
          >
            {paused ? "▶" : "❚❚"}
          </button>
          <Br className="nums text-ink">
            {catalogueNo(index)} / {META.length}
          </Br>
        </span>
      </div>

      {/* Stage */}
      <div key={slug} className="fade-in flex flex-1 flex-col" aria-roledescription="slide" role="group" aria-label={`${meta.name}, ${i + 1} of ${PICKS.length}`}>
        <ArtPreview slug={slug} maxFont={22} className="min-h-[220px] flex-1 p-3 sm:min-h-[260px]" />
      </div>

      {/* Category menu: the lit row is the component on stage. */}
      <div className="mx-2 mb-2 grid border border-dashed border-ink-2 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ul aria-label="Categories" className="flex flex-col gap-[2px] p-1 text-[15px] sm:text-[16px]">
          {PICKS.map((s, n) => {
            const m = META.find((x) => x.slug === s)!;
            const on = n === i;
            return (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => setI(n)}
                  aria-current={on || undefined}
                  className={cn(
                    "flex h-[28px] w-full items-center gap-1 px-1 text-left transition-colors duration-150",
                    on ? "bg-accent text-stage" : "text-ink hover:bg-panel",
                  )}
                >
                  <span aria-hidden="true" className={cn("w-[1ch] shrink-0", !on && "invisible")}>&gt;</span>
                  <span aria-hidden="true" className={cn("nums shrink-0", on ? "text-stage" : "text-ink-2")}>[{String(n + 1).padStart(2, "0")}]</span>
                  <span className="truncate">{CATEGORIES[m.category]}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-col justify-between gap-2 border-t border-dashed border-ink-2 p-2 text-[14px] leading-[1.6] sm:border-t-0 sm:border-l sm:text-[15px]">
          <p className="text-ink">{CATEGORY_NOTES[meta.category]}</p>
          <Link href={`/components/${slug}/`} className="text-ink-2 underline-offset-4 transition-colors duration-150 hover:text-ink hover:underline">
            {meta.name}
          </Link>
        </div>
      </div>
    </section>
  );
}
