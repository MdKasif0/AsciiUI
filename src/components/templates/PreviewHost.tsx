"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { TEMPLATE_COMPONENTS } from "@/animations/templates";
import { PAUSE_ASK, PAUSE_MESSAGE } from "@/lib/preview-message";

const has = (key: string) => new URLSearchParams(window.location.search).has(key);
const noop = () => () => {};

/**
 * A template on its preview page. Cards load it with ?still=1: the scene holds one frame, so a grid of them stays light.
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

  const paused = told ?? still;
  const template = <Template scene={paused ? { paused: true } : undefined} />;
  return embed ? <div className="own-controls">{template}</div> : template;
}
