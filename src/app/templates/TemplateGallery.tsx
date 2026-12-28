"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ChipRow, FilterBar, FilterChip } from "@/components/library/Filters";
import { SectionHead } from "@/components/library/Shell";
import { LiveStill } from "@/components/templates/LiveStill";

export type Theme = { id: string; name: string };
export type GalleryTemplate = { slug: string; name: string; use: string; themes: string[]; fresh: boolean };

/** One small card: a picture of the whole hero, which runs while it is pointed at. */
function Card({ t }: { t: GalleryTemplate }) {
  const [over, setOver] = useState(false);
  return (
    <article className="group relative min-w-0" onPointerEnter={(e) => e.pointerType === "mouse" && setOver(true)} onPointerLeave={() => setOver(false)} onFocus={() => setOver(true)} onBlur={() => setOver(false)}>
      <LiveStill slug={t.slug} over={over} sizes="(min-width: 1280px) 296px, (min-width: 1024px) 24vw, (min-width: 640px) 32vw, 50vw"
        className="rounded-md transition-colors duration-150 group-hover:border-ink-2 group-has-[a:focus-visible]:border-ink" />
      <h3 className="mt-[10px] truncate text-[14px] leading-snug font-medium transition-colors duration-150 group-hover:text-accent sm:text-[15px]">
        <Link href={`/templates/${t.slug}/`} className="after:absolute after:inset-0 focus-visible:outline-none">{t.name}</Link>
      </h3>
      <p className="mt-[2px] line-clamp-2 text-[13px] leading-[1.5] text-ink-2 max-sm:hidden">{t.use}</p>
    </article>
  );
}

const grid = "grid grid-cols-2 gap-x-[12px] gap-y-3 sm:grid-cols-3 sm:gap-x-2 sm:gap-y-4 lg:grid-cols-4";

/** Every template, by theme (`?t=`): the latest release first, then the rest. A theme shows one list. */
export function TemplateGalleryView({ templates, themes, initial }: { templates: GalleryTemplate[]; themes: Theme[]; initial: string }) {
  const [theme, setTheme] = useState(themes.some((t) => t.id === initial) ? initial : "");
  const pick = (id: string) => {
    setTheme(id);
    window.history.replaceState(null, "", `${window.location.pathname}${id ? `?t=${id}` : ""}`);
  };
  const on = themes.find((t) => t.id === theme), of = (id: string) => templates.filter((t) => t.themes.includes(id));
  const fresh = templates.filter((t) => t.fresh), rest = templates.filter((t) => !t.fresh);
  const groups = on ? [{ id: "theme", title: on.name, items: of(on.id) }]
    : [{ id: "new", title: "New", items: fresh }, { id: "heroes", title: fresh.length ? "More heroes" : "Heroes", items: rest }];

  return (
    <div id="all" className="scroll-mt-8">
      <FilterBar>
        <ChipRow label="Theme">
          <FilterChip on={!on} onClick={() => pick("")} count={templates.length}>All</FilterChip>
          {themes.map((t) => <FilterChip key={t.id} on={t.id === theme} onClick={() => pick(t.id)} count={of(t.id).length}>{t.name}</FilterChip>)}
        </ChipRow>
      </FilterBar>
      {groups.filter((g) => g.items.length).map((g) => (
        <section key={g.id} aria-labelledby={g.id} className="mt-5 sm:mt-7">
          <SectionHead id={g.id} title={g.title} count={`${g.items.length} heroes`} />
          <div className={grid}>{g.items.map((t) => <Card key={t.slug} t={t} />)}</div>
        </section>
      ))}
    </div>
  );
}

export function TemplateGallery(props: { templates: GalleryTemplate[]; themes: Theme[] }) {
  return <TemplateGalleryView {...props} initial={useSearchParams().get("t") ?? ""} />;
}
