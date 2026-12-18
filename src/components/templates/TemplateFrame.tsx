"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/** The width the template is laid out at in each device, and the frame's shape. */
const DEVICES = {
  desktop: { label: "Desktop", width: 1440, height: 900 },
  phone: { label: "Phone", width: 390, height: 844 },
} as const;
type Device = keyof typeof DEVICES;

/**
 * A template running in its own page (an iframe of /templates/<slug>/preview/), drawn at a real device width and
 * scaled to fit, in a window with a Desktop / Phone switch. `still` is for cards: no switch, no input, no address bar.
 */
export function TemplateFrame({ slug, title, still = false, className }: { slug: string; title: string; still?: boolean; className?: string }) {
  const [device, setDevice] = useState<Device>("desktop");
  const [width, setWidth] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const d = DEVICES[device];

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Desktop fills the width; a phone is drawn at most 640px tall, centred.
  const scale = width ? (device === "desktop" ? width / d.width : Math.min(1, 640 / d.height, width / d.width)) : 0;
  const src = `/templates/${slug}/preview/${still ? "?still=1" : ""}`;

  return (
    <div className={cn("overflow-hidden rounded-lg border border-line bg-panel", className)}>
      {!still && (
        <div className="flex h-5 items-center gap-2 border-b border-line px-2">
          <span aria-hidden="true" className="flex gap-[6px]">
            <i className="size-[9px] rounded-full bg-accent" />
            <i className="size-[9px] rounded-full bg-line" />
            <i className="size-[9px] rounded-full bg-line" />
          </span>
          <span className="min-w-0 flex-1 truncate text-center font-mono text-[12px] text-ink-2">{slug}.tsx · {d.width} px</span>
          <div role="group" aria-label="Preview size" className="flex">
            {(Object.keys(DEVICES) as Device[]).map((k, i) => (
              <button key={k} type="button" aria-pressed={k === device} onClick={() => setDevice(k)}
                className={cn("h-3 border px-1 text-[13px] transition-colors duration-150 first:rounded-l-sm last:rounded-r-sm", k === device ? "border-accent bg-accent text-stage" : "border-line text-ink-2 hover:text-ink", i > 0 && "-ml-px")}>
                {DEVICES[k].label}
              </button>
            ))}
          </div>
        </div>
      )}
      <div ref={box} className="relative w-full overflow-hidden bg-stage" style={{ height: scale ? d.height * scale + (device === "phone" ? 32 : 0) : undefined, aspectRatio: scale ? undefined : `${d.width} / ${d.height}` }}>
        {scale > 0 && (
          <div className={cn(device === "phone" && "absolute top-2 left-1/2 overflow-hidden rounded-xl border border-line")} style={device === "phone" ? { width: d.width * scale, height: d.height * scale, transform: "translateX(-50%)" } : undefined}>
            <iframe
              key={device}
              src={src}
              title={`${title}, live preview`}
              loading="lazy"
              tabIndex={still ? -1 : undefined}
              className={cn("block origin-top-left border-0", still && "pointer-events-none")}
              style={{ width: d.width, height: d.height, transform: `scale(${scale})` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
