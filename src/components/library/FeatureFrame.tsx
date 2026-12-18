"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { setFeatured } from "./InstallChip";

const control =
  "grid size-[36px] place-items-center rounded-[5px] border border-ink/70 text-[17px] text-ink transition-colors duration-150 hover:border-accent hover:text-accent active:bg-panel";

export type FeatureItem = { key: string; name: string; note: string; href: string };

/**
 * The hero's featured piece: one live item filling a framed stage, and one caption line under it with its name,
 * its job, where it sits in the list and buttons to step through. It never advances by itself: the page around
 * the pieces stays still. The install command in the hero follows it.
 */
export function FeatureFrame({ items, label, caption, stage, footer = true, dots = "accent" }: {
  items: FeatureItem[];
  /** What the list is, for screen readers: "Featured animations". */
  label: string;
  /** What each item is, after its name: "Live component". Without it, the item's own note. */
  caption?: string;
  /** The caption line under the stage (off when the stage draws its own play bar). */
  footer?: boolean;
  /** Title-bar dots: all three in the accent, or only the first. */
  dots?: "accent" | "first";
  /** Draws the item on the stage, filling it. */
  stage: (item: FeatureItem) => ReactNode;
}) {
  const [i, setI] = useState(0);
  const item = items[i];
  const go = (d: number) => setI((n) => (n + d + items.length) % items.length);
  useEffect(() => setFeatured(item.key), [item.key]);

  return (
    <section aria-roledescription="carousel" aria-label={label} className="relative flex h-full flex-col overflow-hidden rounded-[10px] border border-ink/60 bg-stage font-mono">
      <div className="flex min-h-[56px] items-center gap-2 border-b border-ink/40 px-2 sm:px-3">
        <span aria-hidden="true" className="flex shrink-0 gap-[7px]">{[0, 1, 2].map((d) => <span key={d} className={cn("size-[9px] rounded-full", dots === "accent" || d === 0 ? "bg-accent" : "bg-ink-2/60")} />)}</span>
        <p className="flex min-w-0 items-baseline gap-[10px] text-[13px] sm:text-[15px]">
          <span className="shrink-0 font-medium text-ink">{item.name}</span>
          <span aria-hidden="true" className="text-ink-2 max-sm:hidden">—</span>
          <span className="truncate text-ink-2 max-sm:hidden">{caption ?? item.note}</span>
        </p>
        <div className="ml-auto flex shrink-0 items-center gap-[8px]">
          <span aria-live="polite" className="nums mr-1 text-[13px] text-ink-2 max-sm:hidden">{String(i + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span>
          <button type="button" onClick={() => go(-1)} aria-label="Previous featured piece" className={control}>←</button>
          <button type="button" onClick={() => go(1)} aria-label="Next featured piece" className={control}>→</button>
        </div>
      </div>
      <div key={item.key} role="group" aria-roledescription="slide" aria-label={`${item.name}, ${i + 1} of ${items.length}`}
        className="fade-in relative aspect-[4/3] overflow-hidden sm:aspect-video lg:aspect-auto lg:min-h-[440px] lg:flex-1">
        {stage(item)}
      </div>
      {footer && <div className="flex min-h-[56px] items-center justify-between gap-2 border-t border-ink/40 px-2 sm:px-3">
        <p className="flex min-w-0 items-center gap-2 text-[13px] sm:text-[15px]">
          <span aria-hidden="true" className="size-[9px] shrink-0 rounded-full bg-accent" />
          <Link href={item.href} className="shrink-0 font-medium text-ink hover:underline">{item.name}</Link>
          <span aria-hidden="true" className="h-[20px] w-px bg-ink/40" />
          <span className="truncate text-ink-2">{item.note}</span>
        </p>
        <Link href={item.href} className="shrink-0 text-[13px] text-ink-2 transition-colors duration-150 hover:text-accent sm:text-[14px]">
          <span aria-hidden="true">[ </span>Open<span aria-hidden="true"> ↗ ]</span>
        </Link>
      </div>}
    </section>
  );
}
