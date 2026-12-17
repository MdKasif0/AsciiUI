"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { CropMarks } from "@/components/editorial/Editorial";
import { setFeatured } from "./InstallChip";

const control =
  "grid size-4 place-items-center border border-line text-ink-2 transition-colors duration-150 hover:border-ink hover:text-ink active:bg-stage";

export type FeatureItem = { key: string; name: string; note: string; href: string };

/**
 * The hero's featured piece: one live item filling a framed stage, and one caption line under it with its name,
 * its job, where it sits in the list and buttons to step through. It never advances by itself: the page around
 * the pieces stays still. The install command in the hero follows it.
 */
export function FeatureFrame({ items, label, stage }: {
  items: FeatureItem[];
  /** What the list is, for screen readers: "Featured animations". */
  label: string;
  /** Draws the item on the stage, filling it. */
  stage: (item: FeatureItem) => ReactNode;
}) {
  const [i, setI] = useState(0);
  const item = items[i];
  const go = (d: number) => setI((n) => (n + d + items.length) % items.length);
  useEffect(() => setFeatured(item.key), [item.key]);

  return (
    <section aria-roledescription="carousel" aria-label={label} className="relative flex h-full flex-col border border-line bg-stage">
      <CropMarks />
      <div key={item.key} role="group" aria-roledescription="slide" aria-label={`${item.name}, ${i + 1} of ${items.length}`}
        className="fade-in relative aspect-video overflow-hidden lg:aspect-auto lg:min-h-[400px] lg:flex-1">
        {stage(item)}
      </div>
      <div className="flex min-h-[64px] items-center justify-between gap-2 border-t border-line bg-panel px-2 py-[12px]">
        <p className="flex min-w-0 items-baseline gap-2">
          <Link href={item.href} className="shrink-0 text-[17px] leading-tight tracking-[-0.01em] hover:underline">{item.name}</Link>
          <span className="truncate text-small text-ink-2 max-sm:hidden">{item.note}</span>
        </p>
        <div className="flex shrink-0 items-center gap-[6px]">
          <span aria-live="polite" className="nums mr-1 text-small text-ink-2">{String(i + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span>
          <button type="button" onClick={() => go(-1)} aria-label="Previous featured piece" className={control}>←</button>
          <button type="button" onClick={() => go(1)} aria-label="Next featured piece" className={control}>→</button>
        </div>
      </div>
    </section>
  );
}
