"use client";

import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import { JOBS, lazyPiece, STYLE_LABELS, STYLE_NAMES, type Job, type Piece, type PieceMeta } from "@/animations/catalog";
import type { StyleName } from "@/animations/runtime/ascii-stage";
import { PieceCard } from "@/components/animations/PieceCard";
import { ChipRow, FilterBar, FilterChip, LookStrip, SearchBox, scrollToResults, useSlashFocus } from "@/components/library/Filters";
import { SectionHead, cardGrid, leads, withLead } from "@/components/library/Shell";
import { buttonClasses } from "@/components/ui/Button";
import { animationJobPath } from "@/lib/categories";
import { JOB_NOTES, PIECE_LEADS, STYLE_SWATCHES } from "@/lib/library-notes";
import { latest } from "@/lib/new";
import { POPULARITY_READY, byCopies } from "@/lib/popularity";
import { readParams, writeParams } from "@/lib/search-url";

/** Short ids for the URL: ?j=hero. */
export const JOB_IDS: Record<Job, string> = { "Hero backgrounds": "hero", "Brand and content": "brand", "Transitions and loaders": "transitions", "Interaction and states": "interaction" };
const jobFromId = (id: string | null) => (Object.keys(JOB_IDS) as Job[]).find((j) => JOB_IDS[j] === id);
/** The looks, the piece's own first. */
const LOOKS = [{ id: "", name: "Own look", swatch: "A" }, ...STYLE_NAMES.map((s) => ({ id: s as string, name: STYLE_LABELS[s], swatch: STYLE_SWATCHES[s] }))];
/** The New section shows this many pieces (whole rows, with the first one large) until asked for the rest. */
const NEW_SHOWN = 9;
const plural = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;

/** What the server read from each piece's file: no piece code reaches the grid until a card plays. */
export type CatalogEntry = { meta: PieceMeta; defaults: Record<string, unknown> };

function matches(p: Piece, words: string[]) {
  const hay = [p.meta.name, p.meta.use, p.meta.job, p.meta.description, ...p.meta.tags].join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

/** Every piece. It reads the search (#q=), ?j=, ?s= and ?sort= once, when it opens; after that it owns them and writes them back. */
export function Gallery({ catalog }: { catalog: CatalogEntry[] }) {
  const pieces = useMemo(() => catalog.map(lazyPiece), [catalog]);
  const [query, setQuery] = useState(""), [job, setJob] = useState<Job | "all">("all"), [style, setStyle] = useState("");
  const [copied, setCopied] = useState(false), [allNew, setAllNew] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  useSlashFocus(search);
  useEffect(() => {
    const { params, q } = readParams(), j = jobFromId(params.get("j")), s = params.get("s") ?? "", look = STYLE_NAMES.includes(s as StyleName) ? s : "", sorted = POPULARITY_READY && params.get("sort") === "copied";
    if (q || j || look || sorted) startTransition(() => { setQuery(q); setJob(j ?? "all"); setStyle(look); setCopied(sorted); });
  }, []);

  // All four in the URL, replaced in place: no history entry per keystroke.
  const sync = (q: string, j: Job | "all", s: string, c: boolean) => writeParams({ q: q.trim() ? q : "", j: j === "all" ? "" : JOB_IDS[j], s, sort: c ? "copied" : "" });
  const changeJob = (j: Job | "all") => (setJob(j), sync(query, j, style, copied), scrollToResults("gallery"));

  const words = useMemo(() => query.toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const found = useMemo(() => pieces.filter((p) => matches(p, words)), [pieces, words]);
  const inJob = job === "all" ? found : found.filter((p) => p.meta.job === job);
  const count = (j: Job) => found.filter((p) => p.meta.job === j).length;
  // One section per job; "Most copied" is a single ranked list instead.
  const groups = copied
    ? [{ id: "copied", title: "Most copied", note: "Ranked by how often their prompt is copied.", items: byCopies(inJob, "animation", (p) => p.meta.slug), href: undefined }]
    : JOBS.filter((j) => job === "all" || j === job)
      .map((j) => ({ id: JOB_IDS[j], title: j as string, note: JOB_NOTES[j], items: withLead(inJob.filter((p) => p.meta.job === j), (p) => PIECE_LEADS.includes(p.meta.slug)), href: animationJobPath(j) }))
      .filter((g) => g.items.length);
  // The latest release, before the jobs, while nothing is searched or filtered. Its pieces stay in their jobs too.
  const news = useMemo(() => latest("animation", pieces.map((p) => p.meta.slug)), [pieces]);
  const fresh = job === "all" && !words.length && !copied ? pieces.filter((p) => news.has(p.meta.slug)) : [];
  const showAll = job !== "all" && <button type="button" onClick={() => changeJob("all")} className={buttonClasses({ size: "sm" })}>Show all</button>;

  return (
    <div id="gallery" className="scroll-mt-8">
      <FilterBar>
          <SearchBox inputRef={search} value={query} onChange={(q) => (setQuery(q), sync(q, job, style, copied))} label="Search animations" placeholder={`Search ${pieces.length} pieces`} className="w-full lg:w-[240px]" />
          <ChipRow label="Job" className="flex-1">
            <FilterChip on={job === "all"} count={found.length} onClick={() => changeJob("all")}>All</FilterChip>
            {JOBS.map((j) => <FilterChip key={j} on={job === j} count={count(j)} onClick={() => changeJob(j)}>{j}</FilterChip>)}
            {POPULARITY_READY && <FilterChip on={copied} onClick={() => (setCopied(!copied), sync(query, job, style, !copied))}>Most copied</FilterChip>}
          </ChipRow>
      </FilterBar>
      <LookStrip label="Show every piece in one look" looks={LOOKS} value={style} onChange={(s) => (setStyle(s), sync(query, job, s, copied))} />
      <p aria-live="polite" className="sr-only">{plural(inJob.length)}</p>

      {fresh.length > 0 && (
        <section aria-labelledby="new" className="mt-7 sm:mt-10">
          <SectionHead id="new" title="New" note="The latest pieces." count={plural(fresh.length)} />
          <div className={cardGrid}>
            {(allNew ? fresh : fresh.slice(0, NEW_SHOWN)).map((p, i) => <PieceCard key={p.meta.slug} piece={p} style={style} tag={false} lead={!i && leads(fresh.length)} />)}
          </div>
          {fresh.length > NEW_SHOWN && (
            <button type="button" aria-expanded={allNew} onClick={() => (setAllNew(!allNew), allNew && scrollToResults("gallery"))} className={buttonClasses({ className: "mt-4 w-full" })}>
              {allNew ? "Show fewer" : `Show all ${fresh.length} new pieces`}
            </button>
          )}
        </section>
      )}
      {groups.length ? groups.map((g) => (
        <section key={g.id} aria-labelledby={`j-${g.id}`} className="mt-7 sm:mt-10">
          <SectionHead id={`j-${g.id}`} title={g.title} href={g.href} note={words.length ? `Matching “${query.trim()}”` : g.note} count={plural(g.items.length)} action={showAll} />
          <div className={cardGrid}>
            {g.items.map((p, i) => <PieceCard key={p.meta.slug} piece={p} style={style} lead={!i && leads(g.items.length)} />)}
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
