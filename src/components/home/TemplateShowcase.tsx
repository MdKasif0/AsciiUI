"use client";

import Link from "next/link";
import { useState } from "react";
import { LiveStill } from "@/components/templates/LiveStill";
import { ActionLink } from "@/components/ui/ActionLink";
import { HeroCompare } from "./HeroCompare";

// "Templates" on the home page: the first hero large, as a before and after (its picture, then the picture in ASCII);
// then two whole heroes: a picture of each, and its real preview page in a frame once it is pointed at or focused.

export type ShowcaseItem = { slug: string; name: string; note: string };

function Tile({ item }: { item: ShowcaseItem }) {
  const [over, setOver] = useState(false);
  return (
    <li className="min-w-0">
      <div className="relative" onPointerEnter={() => setOver(true)} onPointerLeave={() => setOver(false)} onFocus={() => setOver(true)} onBlur={() => setOver(false)}>
        <LiveStill slug={item.slug} over={over} keep sizes="(min-width: 1280px) 600px, (min-width: 640px) 50vw, 100vw" className="rounded-lg" />
        <h3 className="mt-[12px] text-[15px] text-ink sm:text-[16px]">
          <Link
            href={`/templates/${item.slug}/`}
            className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-1 focus-visible:after:outline-ink"
          >
            {item.name}
          </Link>
        </h3>
        <p className="mt-[2px] text-[14px] text-balance text-ink-2">{item.note}</p>
      </div>
    </li>
  );
}

export function TemplateShowcase({ compare, items, total }: { compare: ShowcaseItem & { src: string; alt: string }; items: ShowcaseItem[]; total: number }) {
  return (
    <section aria-labelledby="templates-title" className="mx-auto max-w-content px-2 pt-10 font-mono sm:px-3 lg:pt-[128px]">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <h2 id="templates-title" className="heading text-[clamp(40px,4.6vw,66px)] leading-[1.05]">
            Take the whole <span className="text-accent">hero</span>.
          </h2>
          <p className="mt-2 text-[15px] leading-[1.75] text-balance text-ink-2 sm:text-[16px]">
            {total} templates with the navigation, headline and scene in place. Change the words to yours.
          </p>
        </div>
        <ActionLink href="/templates/" look="quiet" arrow className="justify-self-start">Browse Templates</ActionLink>
      </div>
      <div className="mt-5 lg:mt-6">
        <HeroCompare src={compare.src} alt={compare.alt} name={compare.name} />
        <h3 className="mt-[12px] text-[15px] text-ink sm:text-[16px]"><Link href={`/templates/${compare.slug}/`} className="transition-colors duration-150 hover:text-accent">{compare.name}</Link></h3>
        <p className="mt-[2px] pr-9 text-[14px] text-balance text-ink-2">{compare.note}</p>
      </div>
      <ul className="mt-4 grid gap-x-2 gap-y-4 sm:grid-cols-2 lg:gap-x-3">
        {items.map((t) => <Tile key={t.slug} item={t} />)}
      </ul>
    </section>
  );
}
