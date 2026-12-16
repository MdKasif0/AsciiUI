"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * At most this many ASCII animations run at once. The header cursor's CSS
 * blink is the 8th. On-screen previews get a slot in document order (top of
 * the page first); the rest are passed paused={true} until a slot frees up.
 */
export const ANIMATION_LIMIT = 7;

const visible = new Set<Element>();
let granted = new Set<Element>();
const listeners = new Set<() => void>();
let observer: IntersectionObserver | null = null;

function recompute() {
  const order = [...visible]
    .filter((el) => el.isConnected)
    .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  granted = new Set(order.slice(0, ANIMATION_LIMIT));
  listeners.forEach((l) => l());
}

function watch(el: Element) {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      recompute();
    },
    { rootMargin: "64px" },
  );
  observer.observe(el);
  return () => {
    observer?.unobserve(el);
    visible.delete(el);
    recompute();
  };
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/**
 * Attach the returned ref to an animated preview's box; `running` says whether
 * it may animate now. Off for non-animated previews (pass wants = false).
 */
export function useAnimationSlot<T extends Element>(wants: boolean) {
  const [el, setEl] = useState<T | null>(null);
  useEffect(() => (wants && el ? watch(el) : undefined), [wants, el]);
  // Server render and hydration use "running": the first frame is the same either way.
  const running = useSyncExternalStore(
    subscribe,
    () => !!el && granted.has(el),
    () => true,
  );
  return [setEl, wants && running] as const;
}
