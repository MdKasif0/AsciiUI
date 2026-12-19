"use client";

import Link from "next/link";
import { useState } from "react";
import { ArtPreview } from "@/components/library/ArtPreview";
import { cn } from "@/lib/cn";

// "Index" on the home page: every category as a line of type with its real count. On wide screens the line under the
// pointer (or in focus) shows one of its components running beside the list; phones get the list alone.

export type IndexEntry = { href: string; name: string; count: number; show: string; showName: string };

export function IndexSection({ entries }: { entries: IndexEntry[] }) {
  const [on, setOn] = useState(0);
  const shown = entries[on];
  return (
    <section aria-labelledby="index-title" className="mx-auto max-w-content px-2 pt-10 font-mono sm:px-3 lg:pt-[144px]">
      <h2 id="index-title" className="heading text-[clamp(40px,4.6vw,66px)] leading-[1.05]">
        Find it by <span className="text-accent">category</span>.
      </h2>
      <div className="mt-5 grid lg:mt-6 lg:grid-cols-2 lg:gap-6">
        <ul className="border-t border-line">
          {entries.map((e, i) => (
            <li key={e.href} className="border-b border-line">
              <Link
                href={e.href}
                onPointerEnter={() => setOn(i)}
                onFocus={() => setOn(i)}
                className={cn("flex items-center justify-between gap-2 py-[12px] transition-colors duration-150 hover:text-accent", i === on ? "text-ink lg:text-accent" : "text-ink")}
              >
                <span className="heading text-[26px] leading-none sm:text-[30px]">{e.name}</span>
                <span className="nums text-[14px] text-ink-2 sm:text-[15px]">{e.count}<span className="sr-only"> components</span></span>
              </Link>
            </li>
          ))}
        </ul>
        <div aria-hidden="true" inert className="relative hidden rounded-xl border border-line lg:block">
          <ArtPreview key={shown.show} slug={shown.show} maxFont={20} className="fade-in absolute inset-0 p-4" />
          <p className="absolute bottom-2 left-3 text-[14px] text-ink-2">{shown.showName}</p>
        </div>
      </div>
    </section>
  );
}
