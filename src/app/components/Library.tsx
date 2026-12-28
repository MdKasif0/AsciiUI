"use client";

import { useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { CATEGORIES, META, type AsciiCategory, type AsciiMeta } from "@/ascii/meta";
import EmptyInbox from "@/ascii/empty-inbox";
import { CopyButton } from "@/components/CopyButton";
import { ArtPreview } from "@/components/library/ArtPreview";
import { ChipRow, FilterBar, FilterChip, SearchBox, scrollToResults, useSlashFocus } from "@/components/library/Filters";
import { CardFrame, LEAD, SectionHead, Tag, cardGrid, leads, withLead } from "@/components/library/Shell";
import { buttonClasses } from "@/components/ui/Button";
import { CATEGORY_NOTES } from "@/lib/library-notes";
import { cn } from "@/lib/cn";
import { isNew, latest } from "@/lib/new";
import { POPULARITY_READY, byCopies, isPopular } from "@/lib/popularity";
import { readSearch, writeParams } from "@/lib/search-url";

type Category = AsciiCategory | "all";
type LibraryProps = { prompts: Record<string, string> };

const ORDER = Object.keys(CATEGORIES) as AsciiCategory[];
const NEWS = latest("component", META.map((m) => m.slug));
/** The component that leads each category, large, and the one that leads the latest release while it is in it. */
const NEW_LEAD = "event-calendar";
const LEADS = ["orbiting-box", "block-banner", "slide-button", "weather-card", "treemap", "process-monitor", "org-chart", "display-title", "event-calendar", "seat-map"];
const isCategory = (c: string | null): c is AsciiCategory => !!c && c in CATEGORIES;
const cell = "flex min-w-0 [&>*]:flex-1";
const plural = (n: number) => `${n} ${n === 1 ? "component" : "components"}`;

/** Reads the search (#q=), ?c= and ?sort= once; after that the view owns them and writes them back. */
export function Library({ prompts }: LibraryProps) {
  const params = useSearchParams(), path = usePathname();
  const c = params.get("c");
  return <LibraryView prompts={prompts} initialQuery={readSearch(path, params.get("q"))} initialCategory={isCategory(c) ? c : "all"} initialCopied={POPULARITY_READY && params.get("sort") === "copied"} />;
}

/** Every word must appear in the name, description, category or tags. */
function matches(meta: AsciiMeta, words: string[]) {
  const hay = [meta.name, meta.description, CATEGORIES[meta.category], ...meta.tags].join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

/** A component live on a black stage, its name and description underneath, and "Copy prompt" beside them. `tag` is off in the New section; `lead` is the large first card. */
function LibraryCard({ meta, prompt, tag = true, lead = false }: { meta: AsciiMeta; prompt: string; tag?: boolean; lead?: boolean }) {
  return (
    <CardFrame
      name={meta.name}
      href={`/components/${meta.slug}/`}
      note={meta.description}
      stage={<ArtPreview slug={meta.slug} maxFont={lead ? 34 : 19} className={cn("aspect-[4/3] p-3", lead && "lg:absolute lg:inset-0 lg:aspect-auto lg:p-6")} inert />}
      aside={<>
        {tag && isNew("component", meta.slug) ? <Tag strong>New</Tag> : isPopular("component", meta.slug) && <Tag>Popular</Tag>}
        <CopyButton size="sm" text={prompt} label="Copy prompt" announce={`Prompt for ${meta.name} copied`} dialogTitle={`Prompt for ${meta.name}`} event={{ name: "copy_prompt", slug: meta.slug }} />
      </>}
    />
  );
}

export function LibraryView({ prompts, initialQuery, initialCategory, initialCopied = false }: LibraryProps & { initialQuery: string; initialCategory: Category; initialCopied?: boolean }) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<Category>(initialCategory);
  const [copied, setCopied] = useState(initialCopied);
  const search = useRef<HTMLInputElement>(null);
  useSlashFocus(search);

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
    ? [{ id: "copied", title: "Most copied", note: "Ranked by how often their prompt is copied.", items: byCopies(inCategory, "component", (m) => m.slug) }]
    : ORDER.filter((c) => category === "all" || c === category)
      .map((c) => ({ id: c as string, title: CATEGORIES[c] as string, note: CATEGORY_NOTES[c], items: withLead(inCategory.filter((m) => m.category === c), (m) => LEADS.includes(m.slug)) }))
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
            {fresh.map((m, i) => <li key={m.slug} className={cn(cell, !i && leads(fresh.length) && LEAD)}><LibraryCard meta={m} prompt={prompts[m.slug]} tag={false} lead={!i && leads(fresh.length)} /></li>)}
          </ul>
        </section>
      )}
      {groups.length ? groups.map((g) => (
        <section key={g.id} aria-labelledby={`c-${g.id}`} className="mt-7 sm:mt-10">
          <SectionHead id={`c-${g.id}`} title={g.title} note={words.length ? `Matching “${query.trim()}”` : g.note} count={plural(g.items.length)} action={showAll} />
          <ul className={cardGrid}>
            {g.items.map((m, i) => <li key={m.slug} className={cn(cell, !i && leads(g.items.length) && LEAD)}><LibraryCard meta={m} prompt={prompts[m.slug]} lead={!i && leads(g.items.length)} /></li>)}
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
