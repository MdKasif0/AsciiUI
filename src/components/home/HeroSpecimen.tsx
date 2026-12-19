"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { PREVIEWS } from "@/animations/catalog";
import { ArtPreview } from "@/components/library/ArtPreview";
import { LazyPiece } from "@/components/animations/LazyPiece";
import { cn } from "@/lib/cn";

/** One entry on the hero's stage: a template, an animation or a component, with its own line and page. */
export type SpecimenItem = { kind: "template" | "animation" | "component"; slug: string; name: string; note: string; href: string };

const KIND = { template: "Template", animation: "Animation", component: "Component" } as const;
const EVERY_MS = 6000;
/** Templates are laid out at a desktop width, then scaled to cover the stage. */
const PAGE = { w: 1280, h: 800 };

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

/** A template's own preview page in a frame, scaled to cover the stage. Inert: it is a picture here, not a page. */
function TemplateStage({ slug, still }: { slug: string; still: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.max(e.contentRect.width / PAGE.w, e.contentRect.height / PAGE.h)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} inert className="relative min-h-[220px] flex-1 overflow-hidden bg-stage sm:min-h-[260px] lg:min-h-[min(29vw,372px)]">
      {scale > 0 && (
        <iframe
          src={`/templates/${slug}/preview/${still ? "?still=1" : ""}`}
          title=""
          aria-hidden="true"
          tabIndex={-1}
          className="pointer-events-none absolute top-1/2 left-1/2 border-0"
          style={{ width: PAGE.w, height: PAGE.h, transform: `translate(-50%, -50%) scale(${scale})` }}
        />
      )}
    </div>
  );
}

/**
 * The hero's live preview: a terminal window running real templates, animations and components, with a menu of them.
 * It moves to the next one every 6s and stops for its pause button, hover, keyboard focus or reduced motion; the
 * pause button and reduced motion also hold the scene on stage still.
 */
export function HeroSpecimen({ items, className }: { items: SpecimenItem[]; className?: string }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false); // pointer over it or focus inside it
  const still = useSyncExternalStore(subscribe, () => matchMedia(REDUCE).matches, () => false);
  const auto = !paused && !held && !still;

  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => setI((n) => (n + 1) % items.length), EVERY_MS);
    return () => clearInterval(t);
  }, [auto, items.length]);

  const item = items[i];
  const stage = "min-h-[220px] flex-1 sm:min-h-[260px] lg:min-h-[min(29vw,372px)]";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Live preview"
      className={cn("flex flex-col overflow-hidden rounded-lg border border-ink/60 bg-stage font-mono", className)}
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
            {String(i + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
          </Br>
        </span>
      </div>

      {/* Stage */}
      <div key={item.slug} className="fade-in flex flex-1 flex-col" aria-roledescription="slide" role="group" aria-label={`${item.name}, ${KIND[item.kind].toLowerCase()}, ${i + 1} of ${items.length}`}>
        {item.kind === "template" ? (
          <TemplateStage slug={item.slug} still={paused || still} />
        ) : item.kind === "animation" ? (
          <LazyPiece slug={item.slug} {...(PREVIEWS[item.slug] ?? {})} paused={paused || still} interactive={false} ariaLabel={`${item.name}: ${item.note}`} className={cn("own-controls", stage)} />
        ) : (
          <ArtPreview slug={item.slug} maxFont={22} className={cn(stage, "p-3")} />
        )}
      </div>

      {/* Menu: the lit row is the one on stage. */}
      <div className="mx-2 mb-2 grid rounded-md border border-dashed border-ink-2 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ul aria-label="On stage" className="flex flex-col gap-[2px] p-1 text-[15px] sm:text-[16px]">
          {items.map((it, n) => {
            const on = n === i;
            return (
              <li key={it.slug}>
                <button
                  type="button"
                  onClick={() => setI(n)}
                  aria-current={on || undefined}
                  className={cn(
                    "flex h-[28px] w-full items-center gap-1 rounded-xs px-1 text-left transition-colors duration-150",
                    on ? "bg-accent text-stage" : "text-ink hover:bg-panel",
                  )}
                >
                  <span aria-hidden="true" className={cn("w-[1ch] shrink-0", !on && "invisible")}>&gt;</span>
                  <span aria-hidden="true" className={cn("nums shrink-0", on ? "text-stage" : "text-ink-2")}>[{String(n + 1).padStart(2, "0")}]</span>
                  <span className="truncate">{it.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-col justify-between gap-2 border-t border-dashed border-ink-2 p-2 text-[14px] leading-[1.6] sm:border-t-0 sm:border-l sm:text-[15px]">
          <p className="text-ink">{item.note}</p>
          <Link href={item.href} className="text-ink-2 underline-offset-4 transition-colors duration-150 hover:text-ink hover:underline">
            {KIND[item.kind]} · {item.name}
          </Link>
        </div>
      </div>
    </section>
  );
}
