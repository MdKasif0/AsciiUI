"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIES, META, type AsciiCategory } from "@/ascii/meta";
import { PIECES } from "@/animations/registry";
import { cn } from "@/lib/cn";

export type Item = { id: string; label: string; hint: string; href: string; keywords: string };

const ITEMS: Item[] = [
  ...PIECES.map((p) => ({ id: `a-${p.meta.slug}`, label: p.meta.name, hint: `Animation · ${p.meta.job}`, href: `/animations/${p.meta.slug}/`, keywords: [p.meta.use, p.meta.description, ...p.meta.tags].join(" ") })),
  ...META.map((m) => ({ id: m.slug, label: m.name, hint: CATEGORIES[m.category], href: `/components/${m.slug}/`, keywords: [m.description, ...m.tags].join(" ") })),
  ...(Object.entries(CATEGORIES) as [AsciiCategory, string][]).map(([id, label]) => ({ id: `c-${id}`, label, hint: "Category", href: `/components/?c=${id}`, keywords: "" })),
  { id: "p-animations", label: "All animations", hint: "Page", href: "/animations/", keywords: "animated pieces studio" },
  { id: "p-components", label: "All components", hint: "Page", href: "/components/", keywords: "library browse" },
  { id: "p-animations", label: "All animations", hint: "Page", href: "/animations/", keywords: "pieces animated backgrounds" },
  { id: "p-home", label: "Home", hint: "Page", href: "/", keywords: "start" },
];

/** Names first, then words found anywhere. Every word must match. */
function search(query: string, all: Item[]): Item[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return ITEMS;
  return all.map((item) => {
    const name = item.label.toLowerCase();
    const hay = `${name} ${item.hint} ${item.keywords}`.toLowerCase();
    if (!words.every((w) => hay.includes(w))) return null;
    return { item, score: (name.startsWith(words[0]) ? 0 : name.includes(words[0]) ? 1 : 2) };
  })
    .filter((r): r is { item: Item; score: number } => r !== null)
    .sort((a, b) => a.score - b.score)
    .map((r) => r.item);
}

const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** Header button plus a Cmd+K / Ctrl+K command search (combobox with a listbox). */
/** `pieces`: the animations, read on the server (their meta is not client code). They are found by searching, not listed up front. */
export function CommandMenu({ pieces = [] }: { pieces?: Item[] }) {
  const [open, setOpen] = useState(false);
  const mac = useSyncExternalStore(() => () => {}, isMac, () => true);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-keyshortcuts={mac ? "Meta+K" : "Control+K"}
        className="flex h-4 items-center gap-1 border border-line px-1 text-ink-2 transition-colors duration-150 hover:border-ink hover:text-ink active:bg-panel"
      >
        <span className="label">Search</span>
        <kbd className="hidden text-[12px] sm:inline">{mac ? "⌘K" : "Ctrl K"}</kbd>
      </button>
      {open && <Palette pieces={pieces} onClose={() => setOpen(false)} />}
    </>
  );
}

function Palette({ pieces, onClose }: { pieces: Item[]; onClose: () => void }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const results = useMemo(() => search(query, [...ITEMS, ...pieces]), [query, pieces]);
  const base = useId();
  const optionId = (i: number) => `${base}-opt-${i}`;

  useEffect(() => {
    const d = dialog.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  // Keep the highlighted row in view as the arrow keys move it.
  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (item: Item | undefined) => {
    if (!item) return;
    onClose();
    router.push(item.href);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const last = results.length - 1;
    if (e.key === "ArrowDown") setActive((a) => (a >= last ? 0 : a + 1));
    else if (e.key === "ArrowUp") setActive((a) => (a <= 0 ? last : a - 1));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(last);
    else if (e.key === "Enter") go(results[active]);
    else return;
    e.preventDefault();
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label="Search components"
      className="mx-auto mt-[14vh] w-[min(680px,calc(100vw-32px))] border border-ink-2 bg-panel p-0 text-ink backdrop:bg-stage/70 backdrop:backdrop-blur-sm"
    >
      <div className="flex h-7 items-center gap-1 border-b border-line px-2 text-[18px]">
        <span aria-hidden="true" className="text-ink-2">
          &gt;
        </span>
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls={`${base}-list`}
          aria-activedescendant={results.length ? optionId(active) : undefined}
          aria-autocomplete="list"
          aria-label="Search components, categories and pages"
          value={query}
          onChange={(e) => (setQuery(e.target.value), setActive(0))}
          onKeyDown={onKeyDown}
          placeholder="Search components…"
          spellCheck={false}
          autoComplete="off"
          className="h-full min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-2"
        />
        <kbd className="label border border-line px-[6px] py-[2px] text-ink-2">Esc</kbd>
      </div>
      <ul ref={list} id={`${base}-list`} role="listbox" aria-label="Results" className="max-h-[min(420px,60vh)] overflow-y-auto py-1">
        {results.map((item, i) => (
          <li
            key={item.id}
            id={optionId(i)}
            data-index={i}
            role="option"
            aria-selected={i === active}
            onMouseMove={() => setActive(i)}
            onClick={() => go(item)}
            className={cn("mx-1 flex cursor-pointer items-center justify-between gap-2 border-l px-1 py-1", i === active ? "border-ink bg-ink text-stage" : "border-transparent text-ink-2")}
          >
            <span className="flex min-w-0 items-baseline gap-2">
              <span aria-hidden="true" className={cn("label nums w-3 shrink-0", i === active ? "text-stage" : "text-ink-2")}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="truncate">{item.label}</span>
            </span>
            <span className={cn("label shrink-0", i === active ? "text-stage" : "text-ink-2")}>{item.hint}</span>
          </li>
        ))}
        {results.length === 0 && <li className="px-2 py-2 text-ink-2">No results for “{query}”.</li>}
      </ul>
      <p className="label flex justify-between gap-2 border-t border-line px-2 py-1 text-ink-2">
        <span>↑↓ move · Enter open · Esc close</span>
        <span className="nums hidden sm:inline">{results.length} results</span>
      </p>
    </dialog>
  );
}
