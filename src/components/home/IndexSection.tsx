"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArtPreview } from "@/components/library/ArtPreview";
import { cn } from "@/lib/cn";

// "Find it by category" on the home page: one frame, a menu of every category with its real count, and a large stage where
// the finest component of the chosen one runs. On wide screens the row under the pointer (or in focus) chooses; on narrow
// ones the stage stays at the top while the menu scrolls under it, and the row passing the middle of the screen chooses.

export type IndexEntry = { href: string; name: string; count: number; show: string; showName: string; /** For a component drawn in the page's own colour. */ color?: string; maxFont?: number };

export function IndexSection({ entries }: { entries: IndexEntry[] }) {
  const [on, setOn] = useState(6); // opens on Data, the most colourful
  const list = useRef<HTMLUListElement>(null);
  const shown = entries[on];
  useEffect(() => {
    const rows = [...list.current!.children], narrow = matchMedia("(max-width: 1023px)");
    const seen = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && narrow.matches && setOn(rows.indexOf(e.target))), { rootMargin: "-62% 0px -37% 0px" });
    rows.forEach((r) => seen.observe(r));
    return () => seen.disconnect();
  }, []);
  return (
    <section aria-labelledby="index-title" className="mx-auto max-w-content px-2 pt-10 font-mono sm:px-3 lg:pt-[144px]">
      <h2 id="index-title" className="heading text-[clamp(48px,6.4vw,96px)] leading-[0.95]">
        Find it by <span className="text-accent">category</span>.
      </h2>
      <div className="mt-5 flex flex-col rounded-xl border border-line lg:mt-7 lg:grid lg:grid-cols-[336px_1fr]">
        <ul ref={list} className="p-1 max-lg:pb-2 lg:border-r lg:border-line lg:py-2 lg:pr-2 lg:pl-2">
          {entries.map((e, i) => (
            <li key={e.href}>
              <Link
                href={e.href}
                onPointerEnter={(p) => p.pointerType === "mouse" && setOn(i)}
                onFocus={() => setOn(i)}
                className={cn("flex h-6 items-center justify-between gap-2 rounded-sm px-2 focus-visible:outline-offset-[-3px]", i === on ? "bg-accent text-stage" : "text-ink")}
              >
                <span className="heading text-[27px] leading-none">{e.name}</span>
                <span className={cn("nums text-[14px]", i === on ? "text-stage" : "text-ink-2")}>{e.count}<span className="sr-only"> components</span></span>
              </Link>
            </li>
          ))}
        </ul>
        {/* A picture of what the row leads to, so its link is for the pointer only: the row is the one people tab to and hear. */}
        <div
          aria-hidden="true"
          className="relative overflow-hidden rounded-t-xl bg-stage max-lg:sticky max-lg:top-8 max-lg:order-first max-lg:h-[clamp(230px,62vw,440px)] max-lg:border-b max-lg:border-line lg:rounded-l-none lg:rounded-r-xl"
        >
          <ArtPreview key={shown.show} slug={shown.show} color={shown.color} maxFont={shown.maxFont ?? 30} inert className="fade-in absolute inset-x-0 top-0 bottom-5 px-2 pt-2 lg:bottom-6 lg:px-5 lg:pt-5" />
          <span className="absolute inset-x-2 bottom-1 flex justify-between gap-2 text-[14px] lg:inset-x-4 lg:bottom-3 lg:text-[15px]">
            <span>{shown.showName}</span>
            <span className="text-ink-2">{shown.name}</span>
          </span>
          <Link href={shown.href} tabIndex={-1} className="absolute inset-0" />
        </div>
      </div>
    </section>
  );
}
