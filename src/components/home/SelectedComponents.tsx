"use client";

import Link from "next/link";
import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { ArtPreview } from "@/components/library/ArtPreview";
import { RIDGE } from "@/components/home/HowItWorks";
import { cn } from "@/lib/cn";

// "Selected components" on the home page: the strongest pieces of the library, six at a time, with a filter for a few
// categories. Every card runs the real component; numbers, categories and counts come from src/ascii/meta.ts.

export type SelectedCard = { slug: string; name: string; no: string; category: string };
export type SelectedGroup = { id: string; label: string; count: number; slugs: string[] };

/** Corner marks around a card's preview. */
const CORNERS = ["top-[10px] left-0 border-t border-l", "top-[10px] right-0 border-t border-r", "bottom-0 left-0 border-b border-l", "bottom-0 right-0 border-b border-r"];

function Card({ card, prompt }: { card: SelectedCard; prompt: string }) {
  return (
    <li className="min-w-0">
      <article className="group relative flex h-full flex-col rounded-[8px] border border-ink/60 bg-stage px-2 pt-[14px] pb-2 transition-colors duration-150 hover:bg-panel has-[a:active]:bg-panel">
        <div className="flex items-center justify-between gap-2 text-[13px] text-ink sm:text-[14px]">
          <span className="nums whitespace-nowrap"><span aria-hidden="true">[ </span>No. {card.no}<span aria-hidden="true"> ]</span></span>
          <span className="truncate"><span aria-hidden="true">[ </span>{card.category}<span aria-hidden="true"> ]</span></span>
        </div>
        <div className="relative mt-[12px] border-t border-ink/50">
          {CORNERS.map((c) => <span key={c} aria-hidden="true" className={`absolute size-[12px] border-ink/80 ${c}`} />)}
          <ArtPreview slug={card.slug} maxFont={18} className="aspect-[16/10] px-3 pt-4 pb-2" inert />
        </div>
        <div className="mt-[12px] flex items-center justify-between gap-2 border-t border-ink/30 pt-[12px]">
          <h3 className="min-w-0 truncate text-[16px] font-medium text-ink sm:text-[17px]">
            <Link
              href={`/components/${card.slug}/`}
              className="after:absolute after:inset-0 after:rounded-[8px] focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-1 focus-visible:after:outline-ink"
            >
              {card.name}
            </Link>
          </h3>
          <div className="relative z-10 shrink-0">
            <CopyButton
              size="sm"
              text={prompt}
              label="[ Copy prompt ]"
              announce={`Prompt for ${card.name} copied`}
              dialogTitle={`Prompt for ${card.name}`}
              event={{ name: "copy_prompt", slug: card.slug }}
              className="h-[28px]! rounded-[4px] border-ink/60! bg-stage! px-[10px]! font-mono! text-[12px]! text-ink! hover:bg-panel! sm:text-[13px]!"
            />
          </div>
        </div>
      </article>
    </li>
  );
}

export function SelectedComponents({ total, groups, cards, prompts }: { total: number; groups: SelectedGroup[]; cards: Record<string, SelectedCard>; prompts: Record<string, string> }) {
  const [active, setActive] = useState(groups[0].id);
  const group = groups.find((g) => g.id === active) ?? groups[0];
  return (
    <section aria-labelledby="featured-title" className="font-mono">
      <div className="flex items-center gap-2 text-[14px] font-medium tracking-[0.04em] text-ink sm:text-[15px]">
        <span className="inline-flex shrink-0 items-center gap-[12px]">
          <span aria-hidden="true">[</span>
          <span><span className="nums text-accent">03.</span> SELECTED<span className="hidden sm:inline"> COMPONENTS</span></span>
          <span aria-hidden="true">]</span>
        </span>
        <span aria-hidden="true" className="h-px flex-1 bg-ink/60" />
        <Link href="/components/" className="shrink-0 transition-colors duration-150 hover:text-ink-2">
          <span aria-hidden="true">[ </span>ALL {total}<span aria-hidden="true"> ]</span>
        </Link>
      </div>

      <div className="relative mt-4">
        <pre aria-hidden="true" className="ascii pointer-events-none absolute right-0 bottom-0 hidden text-[12px] text-ink xl:block">{RIDGE}</pre>
        <h2 id="featured-title" className="heading relative text-[clamp(32px,3.4vw,50px)] leading-[1.1]">
          <span className="text-accent">Selected</span> <span className="whitespace-nowrap">Components.<span aria-hidden="true" className="cursor-blink ml-[0.12em]" /></span>
        </h2>
        <p className="relative mt-2 max-w-[56ch] text-[15px] leading-[1.7] text-ink sm:text-[16px]">
          The strongest pieces of the library, picked by hand. Filter by category.
        </p>
      </div>

      <div role="group" aria-label="Show components from" className="mt-4 flex gap-[12px] overflow-x-auto pb-[4px] [scrollbar-width:none] sm:flex-wrap sm:gap-2 sm:overflow-visible">
        {groups.map((g) => {
          const on = g.id === active;
          return (
            <button
              key={g.id}
              type="button"
              aria-pressed={on}
              onClick={() => setActive(g.id)}
              className={cn(
                "h-[36px] shrink-0 rounded-[4px] border px-2 text-[13px] whitespace-nowrap transition-colors duration-150 sm:text-[14px]",
                on ? "border-accent bg-accent text-stage" : "border-ink/60 text-ink hover:bg-panel",
              )}
            >
              <span aria-hidden="true">[ </span>
              {g.label} (<span className="nums">{g.count}</span>)
              <span aria-hidden="true"> ]</span>
            </button>
          );
        })}
      </div>

      <ul aria-live="polite" className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-3">
        {group.slugs.map((slug) => <Card key={slug} card={cards[slug]} prompt={prompts[slug]} />)}
      </ul>

      <div className="mt-5 flex items-center gap-2">
        <span aria-hidden="true" className="hidden h-px flex-1 bg-ink/60 sm:block" />
        <span aria-hidden="true" className="hidden text-ink-2 sm:inline">········</span>
        <Link href="/components/" className="mx-auto inline-flex h-[48px] items-center gap-[12px] rounded-[6px] border border-ink/70 px-3 text-[15px] font-medium whitespace-nowrap text-ink transition-colors duration-150 hover:bg-panel sm:mx-0 sm:text-[16px]">
          <span aria-hidden="true">[</span> View all {total} components
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
          <span aria-hidden="true">]</span>
        </Link>
        <span aria-hidden="true" className="hidden text-ink-2 sm:inline">········</span>
        <span aria-hidden="true" className="hidden h-px flex-1 bg-ink/60 sm:block" />
      </div>
    </section>
  );
}
