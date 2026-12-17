"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CATEGORIES, META, type AsciiCategory, type AsciiMeta } from "@/ascii/meta";
import EmptyInbox from "@/ascii/empty-inbox";
import { ComponentCard, hairlineGrid } from "@/components/library/ComponentCard";
import { cn } from "@/lib/cn";
import { POPULARITY_READY, byCopies } from "@/lib/popularity";

type Category = AsciiCategory | "all";
type LibraryProps = { prompts: Record<string, string> };

const isCategory = (c: string | null): c is AsciiCategory => !!c && c in CATEGORIES;

/** Reads ?q= and ?c= once; after that the view owns them and writes them back. */
export function Library({ prompts }: LibraryProps) {
  const params = useSearchParams();
  const c = params.get("c");
  return <LibraryView prompts={prompts} initialQuery={params.get("q") ?? ""} initialCategory={isCategory(c) ? c : "all"} initialSort={POPULARITY_READY && params.get("sort") === "copied" ? "copied" : "library"} />;
}

/** Every word must appear in the name, description, category or tags. */
function matches(meta: AsciiMeta, words: string[]) {
  const hay = [meta.name, meta.description, CATEGORIES[meta.category], ...meta.tags].join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

export function LibraryView({ prompts, initialQuery, initialCategory, initialSort = "library" }: LibraryProps & { initialQuery: string; initialCategory: Category; initialSort?: "library" | "copied" }) {
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState(initialSort);
  const [category, setCategory] = useState<Category>(initialCategory);
  const search = useRef<HTMLInputElement>(null);

  // Keep both in the URL without a navigation (no history entry per keystroke).
  const sync = (q: string, c: Category) => {
    const url = new URL(window.location.href);
    if (q.trim()) url.searchParams.set("q", q);
    else url.searchParams.delete("q");
    if (c !== "all") url.searchParams.set("c", c);
    else url.searchParams.delete("c");
    if (sort === "copied") url.searchParams.set("sort", "copied");
    else url.searchParams.delete("sort");
    window.history.replaceState(null, "", url.pathname + url.search);
  };
  const changeQuery = (q: string) => (setQuery(q), sync(q, category));
  const changeCategory = (c: Category) => (setCategory(c), sync(query, c));
  const changeSort = (s: "library" | "copied") => {
    setSort(s);
    const url = new URL(window.location.href);
    if (s === "copied") url.searchParams.set("sort", "copied");
    else url.searchParams.delete("sort");
    window.history.replaceState(null, "", url.pathname + url.search);
  };

  // "/" focuses search unless the visitor is already typing somewhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t instanceof Element && t.closest("input, textarea, select, [contenteditable='true']")) return;
      e.preventDefault();
      search.current?.focus();
      search.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const words = useMemo(() => query.toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const found = useMemo(() => META.filter((m) => matches(m, words)), [words]);
  const filtered = category === "all" ? found : found.filter((m) => m.category === category);
  const shown = sort === "copied" ? byCopies(filtered, "component", (m) => m.slug) : filtered;
  const counts = useMemo(() => {
    const n: Record<string, number> = { all: found.length };
    for (const m of found) n[m.category] = (n[m.category] ?? 0) + 1;
    return n;
  }, [found]);

  const filters: [Category, string][] = [["all", "All"], ...(Object.entries(CATEGORIES) as [AsciiCategory, string][])];

  return (
    <div className="mt-6 grid gap-3 md:grid-cols-[200px_minmax(0,1fr)] md:gap-4 sm:mt-8">
      <nav aria-label="Categories" className="min-w-0 md:sticky md:top-10 md:self-start">
        <p className="label mb-1 hidden text-ink-2 md:block">Categories</p>
        <ul className="-mx-2 flex gap-1 overflow-x-auto px-2 pb-1 md:mx-0 md:flex-col md:gap-0 md:overflow-visible md:px-0 md:pb-0">
          {filters.map(([id, label], n) => {
            const on = category === id;
            return (
              <li key={id} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => changeCategory(id)}
                  className={cn(
                    "flex h-4 w-full items-center justify-between gap-2 whitespace-nowrap border px-1 text-left text-[13px] transition-colors duration-150",
                    "md:h-auto md:border-0 md:border-l md:py-[6px] md:pl-2",
                    on ? "border-ink bg-ink text-stage" : "border-line text-ink-2 hover:border-ink hover:text-ink active:bg-panel",
                  )}
                >
                  <span className="flex items-baseline gap-1">
                    <span aria-hidden="true" className={cn("label nums hidden w-3 md:inline", on ? "text-stage" : "text-ink-2")}>
                      {n === 0 ? "∗" : String(n).padStart(2, "0")}
                    </span>
                    {label}
                  </span>
                  <span className={cn("tabular-nums", on ? "text-stage" : "text-ink-2")}>{counts[id] ?? 0}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="min-w-0">
        <div className="flex h-6 items-center border border-line bg-panel transition-colors duration-150 focus-within:border-ink hover:border-ink-2">
          <label htmlFor="library-search" className="label pl-2 pr-1 text-ink-2">
            Search
          </label>
          <input
            ref={search}
            id="library-search"
            type="search"
            value={query}
            onChange={(e) => changeQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && query && (e.preventDefault(), changeQuery(""))}
            placeholder="name, tag, effect…"
            autoComplete="off"
            spellCheck={false}
            aria-describedby="library-count"
            className="h-full min-w-0 flex-1 bg-transparent px-1 text-ink outline-none placeholder:text-ink-2 focus-visible:outline-none"
          />
          <kbd aria-hidden="true" className="mr-1 hidden h-3 items-center border border-line px-[6px] text-[12px] text-ink-2 sm:inline-flex">
            /
          </kbd>
        </div>
        <div className="mt-1 mb-2 flex items-center justify-between gap-2">
          <p id="library-count" role="status" aria-live="polite" className="label text-ink-2">
            {shown.length} {shown.length === 1 ? "component" : "components"}
            {category !== "all" && ` in ${CATEGORIES[category]}`}
            {words.length > 0 && ` matching “${query.trim()}”`}
          </p>
          {POPULARITY_READY && (
            <button type="button" aria-pressed={sort === "copied"} onClick={() => changeSort(sort === "copied" ? "library" : "copied")}
              className={cn("h-3 border px-1 text-[13px] transition-colors duration-150", sort === "copied" ? "border-ink bg-ink text-stage" : "border-line text-ink-2 hover:border-ink hover:text-ink")}>
              Most copied
            </button>
          )}
        </div>

        {shown.length > 0 ? (
          <ul className={hairlineGrid("grid-cols-1 sm:grid-cols-2 lg:grid-cols-3")}>
            {shown.map((m) => (
              <li key={m.slug} className="min-w-0">
                <ComponentCard meta={m} prompt={prompts[m.slug]} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex justify-center border border-line bg-panel px-2 py-8">
            <EmptyInbox
              title="No components found"
              message={words.length ? `Nothing matches “${query.trim()}”.` : "Nothing in this category yet."}
              actionLabel="Clear filters"
              onAction={() => (setQuery(""), setCategory("all"), sync("", "all"), search.current?.focus())}
            />
          </div>
        )}
      </div>
    </div>
  );
}
