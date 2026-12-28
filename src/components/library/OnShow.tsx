"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Something a library page's opening can show. */
export type Pick = { slug: string; name: string; use: string };

/** Small pictures over the window at the top of a library page: each switches what the window shows. Sideways on phones. */
export function PickStrip({ label, picks, value, onPick, picture }: { label: string; picks: Pick[]; value: string; onPick: (slug: string) => void; picture: (slug: string) => ReactNode }) {
  return (
    <ul aria-label={label} className="-mx-2 mb-2 flex snap-x gap-1 overflow-x-auto px-2 py-[4px] [scrollbar-width:none] sm:mx-0 sm:gap-[12px] sm:px-[4px]">
      {picks.map((p) => (
        // The button lies over the picture, not around it: a live component may hold buttons of its own.
        <li key={p.slug} className="relative w-[116px] shrink-0 snap-center sm:w-auto sm:min-w-0 sm:flex-1">
          <button type="button" aria-label={p.name} aria-pressed={p.slug === value} onClick={() => onPick(p.slug)}
            className={cn("peer absolute inset-0 z-10 rounded-sm outline-2 outline-offset-2 focus-visible:outline-ink", p.slug === value ? "outline-accent" : "outline-transparent")} />
          <div aria-hidden="true" className={cn("aspect-[16/10] overflow-hidden rounded-sm bg-stage transition-opacity duration-150", p.slug !== value && "opacity-60 peer-hover:opacity-100")}>{picture(p.slug)}</div>
        </li>
      ))}
    </ul>
  );
}

/** The window's own row: the name, what it is for, and the way to its page. */
export function OnShowBar({ pick, href, children }: { pick: Pick; href: string; children?: ReactNode }) {
  return (
    <div className="flex h-6 items-center gap-2 border-b border-line px-2">
      <p className="flex min-w-0 flex-1 items-baseline gap-[12px] text-[14px]">
        <Link href={href} className="shrink-0 font-medium transition-colors duration-150 hover:text-accent">{pick.name}</Link>
        <span className="truncate text-ink-2 max-sm:hidden">{pick.use}</span>
        <Link href={href} className="ml-auto shrink-0 text-ink-2 transition-colors duration-150 hover:text-ink">Get this one</Link>
      </p>
      {children}
    </div>
  );
}
