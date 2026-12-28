"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { DRAWN_MESSAGE, PAUSE_ASK, PAUSE_MESSAGE } from "@/lib/preview-message";
import { TemplateStill } from "./TemplateStill";

/** The desktop size a template is laid out at before it is scaled to its box. */
const PAGE = { w: 1440, h: 900 };
/** How long a card must be pointed at before its page loads: crossing a grid loads nothing. */
const DWELL = 250;

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const mq = matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/**
 * A template's picture that becomes its real page, scaled to fit, while `over` (its card is pointed at or focused). It stays a
 * picture under reduced motion. `keep` holds the page, paused, once it has loaded; without it, it goes when the pointer does.
 */
export function LiveStill({ slug, sizes, over, keep = false, className }: { slug: string; sizes: string; over: boolean; keep?: boolean; className?: string }) {
  const still = useSyncExternalStore(subscribe, () => matchMedia(REDUCE).matches, () => false);
  const [inView, setInView] = useState(false), [scale, setScale] = useState(0);
  const [asked, setAsked] = useState(false), [drawn, setDrawn] = useState(false); // the frame shows once its scene has drawn
  const box = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null);
  const paused = still || !over || !inView;

  useEffect(() => {
    if (over ? still || asked : keep || !asked) return;
    const timer = setTimeout(() => (setAsked(over), setDrawn(false)), over ? DWELL : 0);
    return () => clearTimeout(timer);
  }, [over, still, asked, keep]);

  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / PAGE.w));
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
    ro.observe(el);
    io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);

  const tell = useCallback(() => {
    frame.current?.contentWindow?.postMessage({ type: PAUSE_MESSAGE, paused }, window.location.origin);
  }, [paused]);
  // Tell the frame now, and again when it says it is ready.
  useEffect(() => {
    tell();
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === PAUSE_ASK) tell();
      if (e.data?.type === DRAWN_MESSAGE) setDrawn(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [tell]);

  return (
    <div ref={box} inert aria-hidden="true" className={cn("relative aspect-[16/10] overflow-hidden border border-line bg-panel", className)}>
      <TemplateStill slug={slug} sizes={sizes} className="absolute inset-0 h-full w-full object-cover" />
      {asked && scale > 0 && (
        <iframe
          ref={frame}
          src={`/templates/${slug}/preview/?still=1&embed=1`}
          title=""
          tabIndex={-1}
          className={cn("pointer-events-none relative block origin-top-left border-0 transition-opacity duration-150", !drawn && "opacity-0")}
          style={{ width: PAGE.w, height: PAGE.h, transform: `scale(${scale})` }}
        />
      )}
    </div>
  );
}
