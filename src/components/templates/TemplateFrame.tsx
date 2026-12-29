"use client";

import { useEffect, useRef, useState } from "react";
import { OnShowBar, PickStrip, type Pick } from "@/components/library/OnShow";
import { cn } from "@/lib/cn";
import { DRAWN_MESSAGE } from "@/lib/preview-message";
import { TemplateStill } from "./TemplateStill";

/** The width the template is laid out at in each device, and the frame's shape. */
const DEVICES = {
  desktop: { label: "Desktop", width: 1440, height: 900 },
  phone: { label: "Phone", width: 390, height: 844 },
} as const;
type Device = keyof typeof DEVICES;

/**
 * A template running in its own page (an iframe of /templates/<slug>/preview/), drawn at a real device width and
 * scaled to fit, in a window with a Desktop / Phone switch. Its picture stands there until the scene has drawn. Cards use
 * TemplateStill: a page per card is far too much to load.
 */
export function TemplateFrame({ slug: first, title, alt, picks }: { slug: string; title: string; /** What the picture shows, on the template's own page. */ alt?: string; /** Templates to switch between, as pictures over the window. */ picks?: Pick[] }) {
  const [slug, setSlug] = useState(first), pick = picks?.find((p) => p.slug === slug), name = pick?.name ?? title;
  const [device, setDevice] = useState<Device>("desktop");
  const [width, setWidth] = useState(0);
  const [drawn, setDrawn] = useState(""); // the page whose scene is on screen
  const box = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null);
  const d = DEVICES[device], page = `${slug} ${device}`;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && e.data?.type === DRAWN_MESSAGE) setDrawn(page);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [page]);

  // Desktop fills the width; a phone is drawn at most 640px tall, centred.
  const scale = width ? (device === "desktop" ? width / d.width : Math.min(1, 640 / d.height, width / d.width)) : 0;
  const src = `/templates/${slug}/preview/`;

  const sizes = (
    <div role="group" aria-label="Preview size" className={cn("flex shrink-0", picks && "max-sm:hidden")}>
      {(Object.keys(DEVICES) as Device[]).map((k, i) => (
        <button key={k} type="button" aria-pressed={k === device} onClick={() => setDevice(k)}
          className={cn("h-3 border px-1 text-[13px] transition-colors duration-150 first:rounded-l-sm last:rounded-r-sm", k === device ? "border-accent bg-accent text-stage" : "border-line text-ink-2 hover:text-ink", i > 0 && "-ml-px")}>
          {DEVICES[k].label}
        </button>
      ))}
    </div>
  );

  return (
    <div>
      {picks && (
        <PickStrip label="Template on show" picks={picks} value={slug} onPick={setSlug}
          picture={(p) => <TemplateStill slug={p} sizes="thumb" className="h-full w-full object-cover" />} />
      )}
      <div className="overflow-hidden rounded-lg border border-line bg-panel">
        {pick ? <OnShowBar pick={pick} href={`/templates/${slug}/`}>{sizes}</OnShowBar> : (
          <div className="flex h-5 items-center gap-2 border-b border-line px-2">
            <span aria-hidden="true" className="flex gap-[6px]">
              <i className="size-[9px] rounded-full bg-accent" />
              <i className="size-[9px] rounded-full bg-line" />
              <i className="size-[9px] rounded-full bg-line" />
            </span>
            <span className="min-w-0 flex-1 truncate text-center font-mono text-[12px] text-ink-2">{slug}.tsx · {d.width} px</span>
            {sizes}
          </div>
        )}
        <div ref={box} className="relative w-full overflow-hidden bg-stage" style={{ height: scale ? d.height * scale + (device === "phone" ? 32 : 0) : undefined, aspectRatio: scale ? undefined : `${d.width} / ${d.height}` }}>
          {device === "desktop" && <TemplateStill slug={slug} alt={alt} sizes="(min-width: 1280px) 1216px, 100vw" eager className="absolute inset-0 h-full w-full object-cover" />}
          {scale > 0 && (
            <div className={cn("relative", device === "phone" && "absolute top-2 left-1/2 overflow-hidden rounded-xl border border-line")} style={device === "phone" ? { width: d.width * scale, height: d.height * scale, transform: "translateX(-50%)" } : undefined}>
              <iframe
                key={page}
                ref={frame}
                src={src}
                title={`${name}, live preview`}
                className={cn("block origin-top-left border-0 transition-opacity duration-150", device === "desktop" && drawn !== page && "opacity-0")}
                style={{ width: d.width, height: d.height, transform: `scale(${scale})` }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
