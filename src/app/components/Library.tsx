"use client";

import { useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { CATEGORIES, META, type AsciiCategory, type AsciiMeta } from "@/ascii/meta";
import EmptyInbox from "@/ascii/empty-inbox";
import { CopyButton } from "@/components/CopyButton";
import { ArtPreview } from "@/components/library/ArtPreview";
import { ChipRow, FilterBar, FilterChip, SearchBox, scrollToResults, useSlashFocus } from "@/components/library/Filters";
import { CardFrame, SectionHead, Tag, cardGrid } from "@/components/library/Shell";
import { buttonClasses } from "@/components/ui/Button";
import { CATEGORY_NOTES } from "@/lib/library-notes";
import { isNew } from "@/lib/new";
import { POPULARITY_READY, byCopies, isPopular } from "@/lib/popularity";
import { readSearch, writeParams } from "@/lib/search-url";

type Category = AsciiCategory | "all";
type LibraryProps = { prompts: Record<string, string> };

const ORDER = Object.keys(CATEGORIES) as AsciiCategory[];
const isCategory = (c: string | null): c is AsciiCategory => !!c && c in CATEGORIES;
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

/** A component live on a black stage, its name and description underneath, and "Copy prompt" beside them. */
function LibraryCard({ meta, prompt }: { meta: AsciiMeta; prompt: string }) {
  return (
    <CardFrame
      name={meta.name}
      href={`/components/${meta.slug}/`}
      note={meta.description}
      stage={<ArtPreview slug={meta.slug} maxFont={16} className="aspect-[4/3] p-3" inert />}
      aside={<>
        {isNew("component", meta.slug) ? <Tag strong>New</Tag> : isPopular("component", meta.slug) && <Tag>Popular</Tag>}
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
    ? [{ id: "copied", index: 1, title: "Most copied", note: "Ranked by how often their prompt is copied.", items: byCopies(inCategory, "component", (m) => m.slug) }]
    : ORDER.filter((c) => category === "all" || c === category)
      .map((c) => ({ id: c as string, index: ORDER.indexOf(c) + 1, title: CATEGORIES[c] as string, note: CATEGORY_NOTES[c], items: inCategory.filter((m) => m.category === c) }))
      .filter((g) => g.items.length);
  const showAll = category !== "all" && <button type="button" onClick={() => changeCategory("all")} className={buttonClasses({ size: "sm" })}>Show all</button>;

  return (
    <div id="library" className="mt-8 scroll-mt-8 sm:mt-10">
      <FilterBar>
        <div className="flex items-center justify-between gap-2">
          <SearchBox inputRef={search} value={query} onChange={changeQuery} label="Search components" placeholder={`Search ${META.length} components`} className="w-full sm:w-[264px]" />
          {POPULARITY_READY && <FilterChip on={copied} onClick={toggleCopied}>Most copied</FilterChip>}
        </div>
        <ChipRow label="Category">
          <FilterChip on={category === "all"} count={found.length} onClick={() => changeCategory("all")}>All</FilterChip>
          {ORDER.map((c) => <FilterChip key={c} on={category === c} count={count(c)} onClick={() => changeCategory(c)}>{CATEGORIES[c]}</FilterChip>)}
        </ChipRow>
      </FilterBar>
      <p role="status" aria-live="polite" className="sr-only">
        {plural(inCategory.length)}{category !== "all" && ` in ${CATEGORIES[category]}`}{words.length > 0 && ` matching “${query.trim()}”`}
      </p>

      {groups.length ? groups.map((g) => (
        <section key={g.id} aria-labelledby={`c-${g.id}`} className="mt-6 sm:mt-8">
          <SectionHead index={g.index} id={`c-${g.id}`} title={g.title} note={words.length ? `Matching “${query.trim()}”` : g.note} count={plural(g.items.length)} action={showAll} />
          <ul className={cardGrid}>
            {g.items.map((m) => <li key={m.slug} className="flex min-w-0 [&>*]:flex-1"><LibraryCard meta={m} prompt={prompts[m.slug]} /></li>)}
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
