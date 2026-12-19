"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PAUSE_ASK, PAUSE_MESSAGE } from "@/lib/preview-message";
import { HeroCompare } from "./HeroCompare";

// "Templates" on the home page: the first hero large, as a before and after (its picture, then the picture in ASCII);
// then two whole heroes, each its real preview page in a frame, still until it is pointed at or focused.

export type ShowcaseItem = { slug: string; name: string; note: string };

/** The desktop size a template is laid out at before it is scaled to its tile. */
const PAGE = { w: 1440, h: 900 };

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const mq = matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

function Tile({ item }: { item: ShowcaseItem }) {
  const still = useSyncExternalStore(subscribe, () => matchMedia(REDUCE).matches, () => false);
  const [over, setOver] = useState(false);
  const [inView, setInView] = useState(false);
  const [near, setNear] = useState(false); // the frame loads only when the tile is close: loading="lazy" starts far too early
  const [scale, setScale] = useState(0);
  const box = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null);
  const paused = still || !over || !inView;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / PAGE.w));
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
    const close = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); close.disconnect(); } }, { rootMargin: "400px 0px" });
    ro.observe(el);
    io.observe(el);
    close.observe(el);
    return () => { ro.disconnect(); io.disconnect(); close.disconnect(); };
  }, []);

  const tell = useCallback(() => {
    frame.current?.contentWindow?.postMessage({ type: PAUSE_MESSAGE, paused }, window.location.origin);
  }, [paused]);
  // Tell the frame now, and again when it says it is ready.
  useEffect(() => {
    tell();
    const onMessage = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && e.data?.type === PAUSE_ASK) tell();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [tell]);

  return (
    <li className="min-w-0">
      <div className="relative" onPointerEnter={() => setOver(true)} onPointerLeave={() => setOver(false)} onFocus={() => setOver(true)} onBlur={() => setOver(false)}>
        <div ref={box} inert aria-hidden="true" className="relative aspect-[16/10] overflow-hidden rounded-lg border border-line bg-panel">
          {near && scale > 0 && (
            <iframe
              ref={frame}
              src={`/templates/${item.slug}/preview/?still=1&embed=1`}
              title=""
              tabIndex={-1}
              className="pointer-events-none block origin-top-left border-0"
              style={{ width: PAGE.w, height: PAGE.h, transform: `scale(${scale})` }}
            />
          )}
        </div>
        <h3 className="mt-[12px] text-[15px] text-ink sm:text-[16px]">
          <Link
            href={`/templates/${item.slug}/`}
            className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-1 focus-visible:after:outline-ink"
          >
            {item.name}
          </Link>
        </h3>
        <p className="mt-[2px] text-[14px] text-balance text-ink-2">{item.note}</p>
      </div>
    </li>
  );
}

export function TemplateShowcase({ compare, items, total }: { compare: ShowcaseItem & { src: string; alt: string }; items: ShowcaseItem[]; total: number }) {
  return (
    <section aria-labelledby="templates-title" className="mx-auto max-w-content px-2 pt-10 font-mono sm:px-3 lg:pt-[128px]">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <h2 id="templates-title" className="heading text-[clamp(40px,4.6vw,66px)] leading-[1.05]">
            Take the whole <span className="text-accent">hero</span>.
          </h2>
          <p className="mt-2 text-[15px] leading-[1.75] text-balance text-ink-2 sm:text-[16px]">
            {total} templates with the navigation, headline and scene in place. Change the words to yours.
          </p>
        </div>
        <Link href="/templates/" className="hero-btn justify-self-start border border-ink text-ink hover:bg-panel">
          <span aria-hidden="true">[</span> Browse Templates <span aria-hidden="true">→ ]</span>
        </Link>
      </div>
      <div className="mt-5 lg:mt-6">
        <HeroCompare src={compare.src} alt={compare.alt} name={compare.name} />
        <h3 className="mt-[12px] text-[15px] text-ink sm:text-[16px]"><Link href={`/templates/${compare.slug}/`} className="transition-colors duration-150 hover:text-accent">{compare.name}</Link></h3>
        <p className="mt-[2px] pr-9 text-[14px] text-balance text-ink-2">{compare.note}</p>
      </div>
      <ul className="mt-4 grid gap-x-2 gap-y-4 sm:grid-cols-2 lg:gap-x-3">
        {items.map((t) => <Tile key={t.slug} item={t} />)}
      </ul>
    </section>
  );
}
