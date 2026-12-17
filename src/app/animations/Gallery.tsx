"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { JOBS, lazyPiece, STYLE_LABELS, STYLE_NAMES, type Job, type Piece, type PieceMeta } from "@/animations/catalog";
import type { StyleName } from "@/animations/runtime/ascii-stage";
import { PieceCard } from "@/components/animations/PieceCard";
import { cn } from "@/lib/cn";
import { POPULARITY_READY, byCopies } from "@/lib/popularity";

/** Short ids for the URL: ?j=hero. */
export const JOB_IDS: Record<Job, string> = { "Hero backgrounds": "hero", "Brand and content": "brand", "Transitions and loaders": "transitions", "Interaction and states": "interaction" };
const jobFromId = (id: string | null) => (Object.keys(JOB_IDS) as Job[]).find((j) => JOB_IDS[j] === id);

/** What the server read from each piece's file: no piece code reaches the grid until a card plays. */
export type CatalogEntry = { meta: PieceMeta; defaults: Record<string, unknown> };

export function Gallery({ catalog }: { catalog: CatalogEntry[] }) {
  const params = useSearchParams(), s = params.get("s") ?? "";
  return <GalleryView catalog={catalog} initialQuery={params.get("q") ?? ""} initialJob={jobFromId(params.get("j")) ?? "all"} initialStyle={STYLE_NAMES.includes(s as StyleName) ? s : ""} initialSort={POPULARITY_READY && params.get("sort") === "copied"} />;
}

function matches(p: Piece, words: string[]) {
  const hay = [p.meta.name, p.meta.use, p.meta.job, p.meta.description, ...p.meta.tags].join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

/** A filter button: light on dark when it is on. */
function Chip({ on, onClick, children, count }: { on: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cn("inline-flex h-[32px] shrink-0 items-center gap-1 border px-[12px] text-[14px] transition-colors duration-150",
        on ? "border-ink bg-ink text-stage" : "border-line bg-panel text-ink hover:border-ink-2")}>
      {children}
      {count !== undefined && <span className={cn("tabular-nums text-[12px]", on ? "text-stage/70" : "text-ink-2")}>{count}</span>}
    </button>
  );
}

export function GalleryView({ catalog, initialQuery, initialJob, initialStyle, initialSort = false }: { catalog: CatalogEntry[]; initialQuery: string; initialJob: Job | "all"; initialStyle: string; initialSort?: boolean }) {
  const [copied, setCopied] = useState(initialSort);
  const pieces = useMemo(() => catalog.map(lazyPiece), [catalog]);
  const [query, setQuery] = useState(initialQuery), [job, setJob] = useState<Job | "all">(initialJob), [style, setStyle] = useState(initialStyle);
  const search = useRef<HTMLInputElement>(null);

  // All three in the URL, replaced in place: no history entry per keystroke.
  const sync = (q: string, j: Job | "all", s: string, c = copied) => {
    const url = new URL(window.location.href);
    for (const [k, v] of [["q", q.trim() ? q : ""], ["j", j === "all" ? "" : JOB_IDS[j]], ["s", s], ["sort", c ? "copied" : ""]] as const) {
      if (v) url.searchParams.set(k, v);
      else url.searchParams.delete(k);
    }
    window.history.replaceState(null, "", url.pathname + url.search);
  };

  // "/" focuses search unless the visitor is already typing somewhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable='true']")) return;
      e.preventDefault();
      search.current?.focus();
      search.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const words = useMemo(() => query.toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const found = useMemo(() => pieces.filter((p) => matches(p, words)), [pieces, words]);
  const inJob = job === "all" ? found : found.filter((p) => p.meta.job === job);
  const shown = copied ? byCopies(inJob, "animation", (p) => p.meta.slug) : inJob;
  const count = (j: Job) => found.filter((p) => p.meta.job === j).length;

  return (
    <div className="mt-5">
      <div className="flex flex-col gap-1 border-y border-line py-2">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <div role="group" aria-label="Job" className="-mx-2 flex gap-1 overflow-x-auto px-2 sm:mx-0 sm:flex-wrap sm:px-0">
            <Chip on={job === "all"} count={found.length} onClick={() => (setJob("all"), sync(query, "all", style))}>All</Chip>
            {JOBS.map((j) => <Chip key={j} on={job === j} count={count(j)} onClick={() => (setJob(j), sync(query, j, style))}>{j}</Chip>)}
          </div>
          <label className="flex h-[32px] w-full items-center gap-1 border border-line bg-panel px-[12px] text-[14px] sm:w-[260px]">
            <span className="sr-only">Search animations</span>
            <input ref={search} type="search" value={query} placeholder="Search" autoComplete="off" spellCheck={false}
              onChange={(e) => (setQuery(e.target.value), sync(e.target.value, job, style))}
              className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-2" />
            <kbd aria-hidden className="border border-line px-[5px] font-mono text-[11px] leading-[16px] text-ink-2">/</kbd>
          </label>
        </div>
        <div role="group" aria-label="Show every piece in a style" className="-mx-2 flex gap-1 overflow-x-auto px-2 sm:mx-0 sm:flex-wrap sm:px-0">
          {POPULARITY_READY && <Chip on={copied} onClick={() => (setCopied(!copied), sync(query, job, style, !copied))}>Most copied</Chip>}
          <Chip on={!style} onClick={() => (setStyle(""), sync(query, job, ""))}>Each piece&apos;s own look</Chip>
          {STYLE_NAMES.map((s) => <Chip key={s} on={style === s} onClick={() => (setStyle(s), sync(query, job, s))}>{STYLE_LABELS[s]}</Chip>)}
        </div>
      </div>
      <p aria-live="polite" className="sr-only">{shown.length} {shown.length === 1 ? "animation" : "animations"}</p>
      {shown.length ? (
        <div className="mt-3 columns-1 gap-3 sm:columns-2 lg:columns-3">
          {shown.map((p, i) => <PieceCard key={p.meta.slug} piece={p} style={style} priority={i < 3} />)}
        </div>
      ) : (
        <p className="mt-6 text-[15px] text-ink-2">Nothing matches &ldquo;{query}&rdquo;. Try fewer words, or clear the search.</p>
      )}
    </div>
  );
}
