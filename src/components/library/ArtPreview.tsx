"use client";

import { startTransition, useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import { getEntry } from "@/ascii/registry";
import { useAnimationSlot } from "@/lib/animation-budget";
import { cn } from "@/lib/cn";
import { Later, loadComponent } from "@/lib/load-component";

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
  /** Its code comes with the page and it wakes up with it, as one that can be used does by default. Any other is a picture until it is near the screen. */
  early?: boolean;
  /** The element that holds the rendered art, e.g. for "Copy as text". */
  artRef?: RefObject<HTMLDivElement | null>;
  /** On the box: a light stage's background. */
  style?: CSSProperties;
};

/**
 * What a waiting preview holds, as far as React knows: nothing it has to look after, so it leaves the page's own HTML (the
 * component's first frame) as it is. The same object every time: a new one would empty the box.
 */
const KEPT = { __html: "" };
const onServer = typeof window === "undefined";

/** Components whose code is here already: they show at once. */
const loaded = new Set<string>();

/** Runs `then` each time an element comes near the screen. */
let near: IntersectionObserver | undefined;
const waiting = new WeakMap<Element, () => void>();
function whenNear(el: Element, then: () => void) {
  near ??= new IntersectionObserver((seen) => seen.forEach((e) => e.isIntersecting && waiting.get(e.target)?.()), { rootMargin: "800px 0px" });
  waiting.set(el, then);
  near.observe(el);
  return () => near!.unobserve(el);
}

const never = () => () => {};
/** True on the server and while the page wakes up around the HTML it came with. */
const useWakingUp = () => useSyncExternalStore(never, () => false, () => true);

/**
 * Renders a component live, scaled to fit its box. The box is a size container,
 * so the font size comes from the art's cols and rows (cells are 0.6em wide):
 * min(max, 100cqw / (cols * 0.6), 100cqh / rows). The box needs a height.
 * Animated previews share a site-wide budget of running animations.
 *
 * A page can show a hundred of these. So its HTML has every first frame, and the page answers at once: a preview that is
 * only looked at loads its code, which takes over from its picture, when it comes near the screen (see `early`).
 */
export function ArtPreview({ slug, maxFont = 14, speed, paused = false, color, className, inert = false, early = !inert, artRef, style }: ArtPreviewProps) {
  const entry = getEntry(slug), wakingUp = useWakingUp();
  const [slotRef, running] = useAnimationSlot<HTMLDivElement>(!!entry?.animated && !paused);
  // "fresh" comes into an empty box (the visitor came from another page, or switched to it), so it fades in.
  const [state, setState] = useState<"waiting" | "live" | "fresh">(() => ((early && wakingUp) || loaded.has(slug) ? "live" : "waiting"));
  const [later] = useState(() => !(early && wakingUp));
  const own = useRef<HTMLDivElement>(null);
  const setArt = useCallback((el: HTMLDivElement | null) => { own.current = el; if (artRef) artRef.current = el; }, [artRef]);
  useEffect(() => {
    if (state !== "waiting" || !own.current) return;
    const box = own.current;
    let gone = false;
    const stop = whenNear(box, () => {
      // Without its code (a lost connection, a new release of the site) it stays the picture it is.
      loadComponent(slug).then(() => { loaded.add(slug); if (!gone) startTransition(() => setState(box.hasChildNodes() ? "live" : "fresh")); }, () => {});
    });
    return () => { gone = true; stop(); };
  }, [slug, state]);

  if (!entry) return null;
  const { Component, cols, rows, animated, example } = entry;
  const box = { className: cn("flex h-full w-full items-center justify-center text-ink", state === "fresh" && "fade-in"), style: { fontSize: `min(${maxFont}px, calc(100cqw / ${+(cols * 0.6).toFixed(2)}), calc(100cqh / ${rows}))` } };
  return (
    <div ref={slotRef} className={cn("overflow-hidden", className)} style={{ containerType: "size", ...style }} inert={inert}>
      {state === "waiting" && !onServer ? (
        <div key="picture" ref={setArt} {...box} dangerouslySetInnerHTML={KEPT} suppressHydrationWarning />
      ) : (
        <div key="live" ref={setArt} {...box}>
          <Later value={later}>
            <Component color={color} {...example} {...(animated ? { speed, paused: paused || !running } : {})} />
          </Later>
        </div>
      )}
    </div>
  );
}
