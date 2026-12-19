"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { CopyButton } from "@/components/CopyButton";
import { LiveAnimation } from "@/components/home/LiveAnimation";
import type { EventName } from "@/lib/analytics";
import { cn } from "@/lib/cn";

// The top of the Install page: one animation and the three ways to get it. The code on the left is the real thing for
// that way (its Copy button copies all of it), the animation on the right is what any of them gives you.

export type Way = { id: string; name: string; who: string; hint: string; copy: string; event: EventName; text: string; variants?: { id: string; text: string }[]; after?: string };

export function InstallWays({ ways, piece, settings }: { ways: Way[]; piece: { slug: string; name: string; use: string }; settings: Record<string, unknown> }) {
  const [active, setActive] = useState(0), [variant, setVariant] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]), base = useId();

  const onKeyDown = (e: KeyboardEvent) => {
    const last = ways.length - 1;
    const to = { ArrowRight: active === last ? 0 : active + 1, ArrowLeft: active === 0 ? last : active - 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setActive(to);
    buttons.current[to]?.focus();
  };

  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <div role="tablist" aria-label="Ways to install" onKeyDown={onKeyDown} className="grid grid-cols-[1fr_1fr_1.25fr] divide-x sm:grid-cols-3 divide-line border-b border-line">
        {ways.map((w, i) => (
          <button
            key={w.id}
            ref={(el) => { buttons.current[i] = el; }}
            type="button"
            role="tab"
            id={`${base}-tab-${w.id}`}
            aria-selected={i === active}
            aria-controls={`${base}-panel-${w.id}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            className={cn("px-1 py-2 text-left transition-colors duration-150 focus-visible:outline-offset-[-4px] sm:px-3 sm:py-3", i === active ? "bg-accent text-stage" : "text-ink hover:bg-panel", i === 0 && "rounded-tl-xl", i === ways.length - 1 && "rounded-tr-xl")}
          >
            <span className="heading block text-[clamp(22px,2.9vw,40px)] leading-[1]">{w.name}</span>
            <span className={cn("mt-1 hidden text-[14px] sm:block sm:text-[15px]", i === active ? "text-stage" : "text-ink-2")}>{w.who}</span>
          </button>
        ))}
      </div>
      <div className="grid lg:grid-cols-2 lg:divide-x lg:divide-line">
        {ways.map((w, i) => {
          const text = w.variants?.[variant].text ?? w.text;
          return (
            <div key={w.id} role="tabpanel" id={`${base}-panel-${w.id}`} aria-labelledby={`${base}-tab-${w.id}`} hidden={i !== active} className={cn("h-[400px] min-w-0 flex-col lg:h-[520px]", i === active && "flex")}>
              <div className="flex items-start justify-between gap-2 px-2 pt-2 max-sm:flex-col sm:px-3 sm:pt-3">
                <p className="max-w-[40ch] text-[15px] leading-[1.6] text-ink">{w.hint}</p>
                <CopyButton key={text.length} variant="primary" text={text} label={w.copy} announce={`${w.name} copied`} dialogTitle={w.name} event={{ name: w.event, slug: piece.slug }} />
              </div>
              {w.variants && (
                <div role="group" aria-label="Package manager" className="mt-2 flex px-2 sm:px-3">
                  {w.variants.map((v, k) => (
                    <button key={v.id} type="button" aria-pressed={k === variant} onClick={() => setVariant(k)}
                      className={cn("h-4 border px-2 text-[14px] transition-colors duration-150 first:rounded-l-sm last:rounded-r-sm", k === variant ? "border-accent bg-accent text-stage" : "border-line text-ink-2 hover:text-ink", k > 0 && "-ml-px")}>
                      {v.id}
                    </button>
                  ))}
                </div>
              )}
              {/* tabIndex lets keyboard users scroll long code. */}
              <pre tabIndex={0} className={cn("mt-2 overflow-auto px-2 pb-2 font-mono text-[13px] leading-[1.7] break-words whitespace-pre-wrap text-ink focus-visible:outline-offset-[-2px] sm:px-3", !w.after && "flex-1")}><code>{text}</code></pre>
              {w.after && (
                <div className="mt-1 px-2 sm:px-3">
                  <p className="text-[15px] text-ink-2">Then place it on your page:</p>
                  <pre tabIndex={0} className="mt-1 overflow-auto font-mono text-[13px] leading-[1.7] break-words whitespace-pre-wrap text-ink"><code>{w.after}</code></pre>
                </div>
              )}
            </div>
          );
        })}
        <LiveAnimation {...piece} focus={0.5} settings={settings} controls="right-2 bottom-1 sm:right-3" className="relative h-[280px] max-lg:border-t max-lg:border-line sm:h-[400px] lg:h-[520px]" />
      </div>
    </div>
  );
}
