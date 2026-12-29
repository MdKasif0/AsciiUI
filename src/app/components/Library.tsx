"use client";

import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, META, type AsciiCategory, type AsciiMeta } from "@/ascii/meta";
import EmptyInbox from "@/ascii/empty-inbox";
import { ChipRow, FilterBar, FilterChip, SearchBox, scrollToResults, useSlashFocus } from "@/components/library/Filters";
import { LibraryCard } from "@/components/library/LibraryCard";
import { LEAD, SectionHead, cardGrid, leads, withLead } from "@/components/library/Shell";
import { buttonClasses } from "@/components/ui/Button";
import { componentCategoryPath } from "@/lib/categories";
import { CATEGORY_NOTES, COMPONENT_LEADS } from "@/lib/library-notes";
import { cn } from "@/lib/cn";
import { latest } from "@/lib/new";
import { POPULARITY_READY, byCopies } from "@/lib/popularity";
import { readParams, writeParams } from "@/lib/search-url";

type Category = AsciiCategory | "all";

const ORDER = Object.keys(CATEGORIES) as AsciiCategory[];
const NEWS = latest("component", META.map((m) => m.slug));
/** The component that leads the latest release, large, while it is in it. */
const NEW_LEAD = "event-calendar";
const isCategory = (c: string | null): c is AsciiCategory => !!c && c in CATEGORIES;
const cell = "flex min-w-0 [&>*]:flex-1";
const plural = (n: number) => `${n} ${n === 1 ? "component" : "components"}`;

/** Every word must appear in the name, description, category or tags. */
function matches(meta: AsciiMeta, words: string[]) {
  const hay = [meta.name, meta.description, CATEGORIES[meta.category], ...meta.tags].join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

/** The whole library. It reads the search (#q=), ?c= and ?sort= once, when it opens; after that it owns them and writes them back. */
export function Library() {
  const [query, setQuery] = useState(""), [category, setCategory] = useState<Category>("all"), [copied, setCopied] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  useSlashFocus(search);
  useEffect(() => {
    const { params, q } = readParams(), c = params.get("c"), sorted = POPULARITY_READY && params.get("sort") === "copied";
    if (q || isCategory(c) || sorted) startTransition(() => { setQuery(q); setCategory(isCategory(c) ? c : "all"); setCopied(sorted); });
  }, []);

  const sync = (q: string, c: Category, s: boolean) => writeParams({ q: q.trim() ? q : "", c: c === "all" ? "" : c, sort: s ? "copied" : "" });
  const changeQuery = (q: string) => (setQuery(q), sync(q, category, copied));
  const changeCategory = (c: Category) => (setCategory(c), sync(query, c, copied), scrollToResults("library"));
  const toggleCopied = () => (setCopied(!copied), sync(query, category, !copied));
  const clear = () => (setQuery(""), setCategory("all"), sync("", "all", copied), search.current?.focus());

  const words = useMemo(() => query.toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const found = useMemo(() => META.filter((m) => matches(m, words)), [words]);
  const inCategory = category === "all" ? found : found.filter((m) => m.category === category);
  const count = (c: AsciiCategory) => found.filter((m) => m.category === c).length;
  // One section per category, in library order; "Most copied" is a single ranked list instead.
  const groups = copied
    ? [{ id: "copied", title: "Most copied", note: "Ranked by how often their prompt is copied.", items: byCopies(inCategory, "component", (m) => m.slug), href: undefined }]
    : ORDER.filter((c) => category === "all" || c === category)
      .map((c) => ({ id: c as string, title: CATEGORIES[c] as string, note: CATEGORY_NOTES[c], items: withLead(inCategory.filter((m) => m.category === c), (m) => COMPONENT_LEADS.includes(m.slug)), href: componentCategoryPath(c) }))
      .filter((g) => g.items.length);
  // The latest release, before the categories, while nothing is searched or filtered. Its items stay in their categories too.
  const fresh = category === "all" && !words.length && !copied ? withLead(META.filter((m) => NEWS.has(m.slug)), (m) => m.slug === NEW_LEAD) : [];
  const showAll = category !== "all" && <button type="button" onClick={() => changeCategory("all")} className={buttonClasses({ size: "sm" })}>Show all</button>;

  return (
    <div id="library" className="scroll-mt-8">
      <FilterBar>
          <SearchBox inputRef={search} value={query} onChange={changeQuery} label="Search components" placeholder="Search" className="w-full lg:w-[144px]" />
        <ChipRow label="Category">
          <FilterChip on={category === "all"} count={found.length} onClick={() => changeCategory("all")}>All</FilterChip>
          {ORDER.map((c) => <FilterChip key={c} on={category === c} count={count(c)} onClick={() => changeCategory(c)}>{CATEGORIES[c]}</FilterChip>)}
          {POPULARITY_READY && <FilterChip on={copied} onClick={toggleCopied}>Most copied</FilterChip>}
        </ChipRow>
      </FilterBar>
      <p role="status" aria-live="polite" className="sr-only">
        {plural(inCategory.length)}{category !== "all" && ` in ${CATEGORIES[category]}`}{words.length > 0 && ` matching “${query.trim()}”`}
      </p>

      {fresh.length > 0 && (
        <section aria-labelledby="new" className="mt-7 sm:mt-10">
          <SectionHead id="new" title="New" note="The latest components." count={plural(fresh.length)} />
          <ul className={cardGrid}>
            {fresh.map((m, i) => <li key={m.slug} className={cn(cell, !i && leads(fresh.length) && LEAD)}><LibraryCard meta={m} tag={false} lead={!i && leads(fresh.length)} /></li>)}
          </ul>
        </section>
      )}
      {groups.length ? groups.map((g) => (
        <section key={g.id} aria-labelledby={`c-${g.id}`} className="mt-7 sm:mt-10">
          <SectionHead id={`c-${g.id}`} title={g.title} href={g.href} note={words.length ? `Matching “${query.trim()}”` : g.note} count={plural(g.items.length)} action={showAll} />
          <ul className={cardGrid}>
            {g.items.map((m, i) => <li key={m.slug} className={cn(cell, !i && leads(g.items.length) && LEAD)}><LibraryCard meta={m} lead={!i && leads(g.items.length)} /></li>)}
          </ul>
        </section>
      )) : (
        <div className="mt-6 flex justify-center rounded-lg border border-line bg-panel px-2 py-8">
          <EmptyInbox title="No components found" message={words.length ? `Nothing matches “${query.trim()}”.` : "Nothing in this category yet."} actionLabel="Clear filters" onAction={clear} />
        </div>
      )}
    </div>
  );
}
