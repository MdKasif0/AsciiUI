"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { TEMPLATE_COMPONENTS } from "@/animations/templates";
import { DRAWN_MESSAGE, PAUSE_ASK, PAUSE_MESSAGE } from "@/lib/preview-message";

const has = (key: string) => new URLSearchParams(window.location.search).has(key);
const noop = () => () => {};

/**
 * A template on its preview page. With ?still=1 the scene holds one frame (reduced motion on the home page, and the pictures
 * `pnpm stills` makes). In a frame it tells the page around it when the scene has drawn (DRAWN_MESSAGE).
 * With ?embed=1 the page around it owns the controls: the scene's Pause button is hidden and PAUSE_MESSAGE drives it.
 */
export function PreviewHost({ slug }: { slug: string }) {
  const Template = TEMPLATE_COMPONENTS[slug];
  const still = useSyncExternalStore(noop, () => has("still"), () => false);
  const embed = useSyncExternalStore(noop, () => has("embed"), () => false);
  const [told, setTold] = useState<boolean | null>(null);

  useEffect(() => {
    if (!embed) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.type === PAUSE_MESSAGE) setTold(!!e.data.paused);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: PAUSE_ASK }, window.location.origin); // ready: ask for the state now
    return () => window.removeEventListener("message", onMessage);
  }, [embed]);

  const [drawn, setDrawn] = useState(false);
  const onStats = useCallback(() => setDrawn(true), []); // the stage reports its frames, at most twice a second
  useEffect(() => {
    if (drawn) {
      if (window.parent !== window) window.parent.postMessage({ type: DRAWN_MESSAGE }, window.location.origin);
      return;
    }
    // A scene held still draws once, and may do so too early to report it: a second after its canvas is there, it has.
    let ticks = 0;
    const timer = setInterval(() => { if (document.querySelector("[data-template-preview] canvas") && ++ticks > 4) setDrawn(true); }, 250);
    return () => clearInterval(timer);
  }, [drawn]);

  const paused = told ?? still;
  return <div className={embed ? "own-controls" : undefined} data-drawn={drawn ? "" : undefined}><Template scene={paused ? { paused: true, onStats } : { onStats }} /></div>;
}
