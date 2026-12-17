"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CropMarks } from "@/components/editorial/Editorial";
import { buttonClasses } from "@/components/ui/Button";

const control =
  "grid size-4 place-items-center border border-line text-ink-2 transition-colors duration-150 hover:border-ink hover:text-ink active:bg-stage";

export type FeatureItem = { key: string; name: string; note: string; href: string };

/**
 * The hero's featured piece: one live item on a framed stage, a caption with its name and job, and buttons to
 * step through a short list. It never advances by itself: the page around the pieces stays still.
 */
export function FeatureFrame({ items, label, stage }: {
  items: FeatureItem[];
  /** What the list is, for screen readers: "Featured animations". */
  label: string;
  /** Draws the stage for the item at this index. */
  stage: (item: FeatureItem) => ReactNode;
}) {
  const [i, setI] = useState(0);
  const item = items[i];
  const go = (d: number) => setI((n) => (n + d + items.length) % items.length);
  return (
    <section aria-roledescription="carousel" aria-label={label} className="relative flex h-full flex-col border border-line bg-panel">
      <CropMarks />
      <div className="flex h-5 items-center justify-between gap-2 px-2 text-small text-ink-2">
        <span>Featured</span>
        <span className="nums" aria-live="polite">{String(i + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span>
      </div>
      <div key={item.key} role="group" aria-roledescription="slide" aria-label={`${item.name}, ${i + 1} of ${items.length}`}
        className="fade-in relative flex-1 border-y border-line bg-stage">
        {stage(item)}
      </div>
      <div className="flex items-center justify-between gap-2 p-2">
        <div className="min-w-0">
          <Link href={item.href} className="block truncate text-[20px] leading-tight tracking-[-0.01em] hover:underline">{item.name}</Link>
          <p className="mt-[2px] truncate text-small text-ink-2">{item.note}</p>
        </div>
        <div className="flex shrink-0 items-center gap-[6px]">
          <button type="button" onClick={() => go(-1)} aria-label="Previous featured piece" className={control}>←</button>
          <button type="button" onClick={() => go(1)} aria-label="Next featured piece" className={control}>→</button>
          <Link href={item.href} className={buttonClasses({ size: "sm", className: "max-sm:hidden" })}>Open</Link>
        </div>
      </div>
    </section>
  );
}
