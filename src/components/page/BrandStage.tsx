"use client";

import { useDeferredValue, useState } from "react";
import { LiveAnimation } from "@/components/home/LiveAnimation";
import { STYLE_LABELS } from "@/animations/catalog";
import { cn } from "@/lib/cn";

// The Custom work page's stage: type a brand name and the free 3D logo piece draws it. What is typed stays in this
// component: it is never sent, stored or counted.

const LOOKS = ["detailed", "blocks", "braille", "dots", "tiles"] as const;
const FIRST = "Yours";

export function BrandStage({ name, use }: { name: string; use: string }) {
  const [text, setText] = useState(FIRST), [look, setLook] = useState<(typeof LOOKS)[number]>("detailed");
  const shown = useDeferredValue(text.trim() || FIRST);
  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <LiveAnimation
        slug="logo-3d" name={name} use={use}
        settings={{ text: shown, ariaLabel: shown, asciiStyle: look, reflection: false }}
        poster={false} stage="h-full" controls="right-2 bottom-1 sm:right-3"
        className="relative h-[300px] sm:h-[460px] lg:h-[560px]"
      />
      <div className="flex flex-col gap-2 border-t border-line p-2 sm:p-3 lg:flex-row lg:items-end lg:justify-between lg:gap-4">
        <div className="min-w-0 flex-1 lg:max-w-[420px]">
          <label htmlFor="brand" className="text-[15px] text-ink">Try it with your name</label>
          <input
            id="brand" type="text" value={text} maxLength={14} autoComplete="off" spellCheck={false} aria-describedby="brand-note"
            onChange={(e) => setText(e.target.value)}
            className="mt-1 h-6 w-full rounded-sm border border-line bg-panel px-2 font-mono text-[16px] text-ink transition-colors duration-150 outline-none hover:border-ink-2 focus-visible:border-accent"
          />
        </div>
        <div role="group" aria-label="Glyph style" className="flex flex-wrap gap-1">
          {LOOKS.map((l) => (
            <button key={l} type="button" aria-pressed={l === look} onClick={() => setLook(l)}
              className={cn("h-5 rounded-sm border px-2 text-[14px] transition-colors duration-150", l === look ? "border-accent bg-accent text-stage" : "border-line text-ink-2 hover:border-ink-2 hover:text-ink")}>
              {STYLE_LABELS[l]}
            </button>
          ))}
        </div>
      </div>
      <p id="brand-note" className="px-2 pb-2 text-[14px] leading-[1.6] text-ink-2 sm:px-3 sm:pb-3">What you type stays in this page and is never sent.</p>
    </div>
  );
}
