"use client";

import { useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { JOBS, lazyPiece, STYLE_LABELS, STYLE_NAMES, type Job, type Piece, type PieceMeta } from "@/animations/catalog";
import type { StyleName } from "@/animations/runtime/ascii-stage";
import { PieceCard } from "@/components/animations/PieceCard";
import { ChipRow, FilterBar, FilterChip, SearchBox, scrollToResults, useSlashFocus } from "@/components/library/Filters";
import { SectionHead, cardGrid } from "@/components/library/Shell";
import { buttonClasses } from "@/components/ui/Button";
import { JOB_NOTES, STYLE_SWATCHES } from "@/lib/library-notes";
import { POPULARITY_READY, byCopies } from "@/lib/popularity";
import { readSearch, writeParams } from "@/lib/search-url";

/** Short ids for the URL: ?j=hero. */
export const JOB_IDS: Record<Job, string> = { "Hero backgrounds": "hero", "Brand and content": "brand", "Transitions and loaders": "transitions", "Interaction and states": "interaction" };
const jobFromId = (id: string | null) => (Object.keys(JOB_IDS) as Job[]).find((j) => JOB_IDS[j] === id);
const plural = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;

/** What the server read from each piece's file: no piece code reaches the grid until a card plays. */
export type CatalogEntry = { meta: PieceMeta; defaults: Record<string, unknown> };

export function Gallery({ catalog }: { catalog: CatalogEntry[] }) {
  const params = useSearchParams(), path = usePathname(), s = params.get("s") ?? "";
  return <GalleryView catalog={catalog} initialQuery={readSearch(path, params.get("q"))} initialJob={jobFromId(params.get("j")) ?? "all"} initialStyle={STYLE_NAMES.includes(s as StyleName) ? s : ""} initialSort={POPULARITY_READY && params.get("sort") === "copied"} />;
}

function matches(p: Piece, words: string[]) {
  const hay = [p.meta.name, p.meta.use, p.meta.job, p.meta.description, ...p.meta.tags].join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

export function GalleryView({ catalog, initialQuery, initialJob, initialStyle, initialSort = false }: { catalog: CatalogEntry[]; initialQuery: string; initialJob: Job | "all"; initialStyle: string; initialSort?: boolean }) {
  const pieces = useMemo(() => catalog.map(lazyPiece), [catalog]);
  const [query, setQuery] = useState(initialQuery), [job, setJob] = useState<Job | "all">(initialJob), [style, setStyle] = useState(initialStyle);
  const [copied, setCopied] = useState(initialSort);
  const search = useRef<HTMLInputElement>(null);
  useSlashFocus(search);

  // All four in the URL, replaced in place: no history entry per keystroke.
  const sync = (q: string, j: Job | "all", s: string, c: boolean) => writeParams({ q: q.trim() ? q : "", j: j === "all" ? "" : JOB_IDS[j], s, sort: c ? "copied" : "" });
  const changeJob = (j: Job | "all") => (setJob(j), sync(query, j, style, copied), scrollToResults("gallery"));

  const words = useMemo(() => query.toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const found = useMemo(() => pieces.filter((p) => matches(p, words)), [pieces, words]);
  const inJob = job === "all" ? found : found.filter((p) => p.meta.job === job);
  const count = (j: Job) => found.filter((p) => p.meta.job === j).length;
  // One section per job; "Most copied" is a single ranked list instead.
  const groups = copied
    ? [{ id: "copied", index: 1, title: "Most copied", note: "Ranked by how often their prompt is copied.", items: byCopies(inJob, "animation", (p) => p.meta.slug) }]
    : JOBS.filter((j) => job === "all" || j === job)
      .map((j) => ({ id: JOB_IDS[j], index: JOBS.indexOf(j) + 1, title: j as string, note: JOB_NOTES[j], items: inJob.filter((p) => p.meta.job === j) }))
      .filter((g) => g.items.length);
  const showAll = job !== "all" && <button type="button" onClick={() => changeJob("all")} className={buttonClasses({ size: "sm" })}>Show all</button>;
  let n = 0; // the first row of cards loads its posters eagerly

  return (
    <div id="gallery" className="mt-8 scroll-mt-8 sm:mt-10">
      <FilterBar>
        <div className="flex flex-col gap-1 lg:flex-row lg:items-center">
          <SearchBox inputRef={search} value={query} onChange={(q) => (setQuery(q), sync(q, job, style, copied))} label="Search animations" placeholder={`Search ${pieces.length} pieces`} className="w-full lg:w-[224px]" />
          <ChipRow label="Job" className="flex-1">
            <FilterChip on={job === "all"} count={found.length} onClick={() => changeJob("all")}>All</FilterChip>
            {JOBS.map((j) => <FilterChip key={j} on={job === j} count={count(j)} onClick={() => changeJob(j)}>{j}</FilterChip>)}
            {POPULARITY_READY && <FilterChip on={copied} onClick={() => (setCopied(!copied), sync(query, job, style, !copied))}>Most copied</FilterChip>}
          </ChipRow>
        </div>
        <div className="flex items-center gap-1">
          <span className="hidden shrink-0 pr-[2px] text-small text-ink-2 sm:block">Look</span>
          <ChipRow label="Show every piece in one look" className="flex-1">
            <FilterChip on={!style} onClick={() => (setStyle(""), sync(query, job, "", copied))}>Own look</FilterChip>
            {STYLE_NAMES.map((s) => <FilterChip key={s} on={style === s} swatch={STYLE_SWATCHES[s]} onClick={() => (setStyle(s), sync(query, job, s, copied))}>{STYLE_LABELS[s]}</FilterChip>)}
          </ChipRow>
        </div>
      </FilterBar>
      <p aria-live="polite" className="sr-only">{plural(inJob.length)}</p>

      {groups.length ? groups.map((g) => (
        <section key={g.id} aria-labelledby={`j-${g.id}`} className="mt-6 sm:mt-8">
          <SectionHead index={g.index} id={`j-${g.id}`} title={g.title} note={words.length ? `Matching “${query.trim()}”` : g.note} count={plural(g.items.length)} action={showAll} />
          <div className={cardGrid}>
            {g.items.map((p) => <PieceCard key={p.meta.slug} piece={p} style={style} priority={n++ < 3} />)}
          </div>
        </section>
      )) : (
        <p className="mt-6 rounded-lg border border-line bg-panel px-3 py-8 text-center text-[15px] text-ink-2">
          Nothing matches &ldquo;{query}&rdquo;. Try fewer words, or{" "}
          <button type="button" onClick={() => (setQuery(""), setJob("all"), sync("", "all", style, copied), search.current?.focus())} className="text-ink underline underline-offset-4">clear the search</button>.
        </p>
      )}
    </div>
  );
}
