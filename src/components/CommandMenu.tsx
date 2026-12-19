"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIES, META, type AsciiCategory } from "@/ascii/meta";
import { PIECES } from "@/animations/registry";
import { cn } from "@/lib/cn";
import { TOOLS } from "@/lib/tools";
import { BLUEPRINT_MS, SearchBlueprint, type Box } from "@/components/SearchBlueprint";

export type Item = { id: string; label: string; hint: string; href: string; keywords: string };

const ITEMS: Item[] = [
  ...PIECES.map((p) => ({ id: `a-${p.meta.slug}`, label: p.meta.name, hint: `Animation · ${p.meta.job}`, href: `/animations/${p.meta.slug}/`, keywords: [p.meta.use, p.meta.description, ...p.meta.tags].join(" ") })),
  ...META.map((m) => ({ id: m.slug, label: m.name, hint: CATEGORIES[m.category], href: `/components/${m.slug}/`, keywords: [m.description, ...m.tags].join(" ") })),
  ...(Object.entries(CATEGORIES) as [AsciiCategory, string][]).map(([id, label]) => ({ id: `c-${id}`, label, hint: "Category", href: `/components/?c=${id}`, keywords: "" })),
  ...TOOLS.map((t) => ({ id: `tool-${t.slug}`, label: t.name, hint: "Tool", href: `/tools/${t.slug}/`, keywords: [t.use, t.description, ...t.tags].join(" ") })),
  { id: "p-components", label: "All components", hint: "Page", href: "/components/", keywords: "library browse" },
  { id: "p-animations", label: "All animations", hint: "Page", href: "/animations/", keywords: "animated pieces studio backgrounds" },
  { id: "p-templates", label: "All templates", hint: "Page", href: "/templates/", keywords: "hero sections landing page zip" },
  { id: "p-tools", label: "All tools", hint: "Page", href: "/tools/", keywords: "free generator converter text image video" },
  { id: "p-about", label: "About", hint: "Page", href: "/about/", keywords: "people team founder contributor kasif sarthak contact" },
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
        className="flex h-5 items-center gap-1 rounded-sm border border-ink-2 px-[10px] font-mono text-[12px] sm:px-[12px] text-ink transition-colors duration-150 hover:border-ink hover:bg-panel active:bg-panel sm:text-[14px]"
      >
        <span aria-hidden="true" className="hidden text-ink-2 sm:inline">[</span>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="sm:hidden"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" /></svg>
        <span className="sr-only sm:not-sr-only">Search</span>
        <kbd className="hidden font-mono text-[13px] sm:inline">{mac ? "⌘K" : "Ctrl K"}</kbd>
        <span aria-hidden="true" className="hidden text-ink-2 sm:inline">]</span>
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
  // The server's list repeats the animations this menu already has: each page once, the first entry wins.
  const all = useMemo(() => [...ITEMS, ...pieces].filter((item, i, list) => list.findIndex((x) => x.href === item.href) === i), [pieces]);
  const results = useMemo(() => search(query, all), [query, all]);
  const base = useId();
  const optionId = (i: number) => `${base}-opt-${i}`;

  // The blueprint: measured once the panel is open, then drawn over it and cleared (never under reduced motion).
  const [plan, setPlan] = useState<{ frame: { w: number; h: number }; boxes: Box[]; margin: number } | null>(null);
  useLayoutEffect(() => {
    const d = dialog.current;
    d?.showModal();
    const body = d?.firstElementChild as HTMLElement | null;
    let timer = 0;
    if (body && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const r = body.getBoundingClientRect();
      const boxes = [...body.querySelectorAll<HTMLElement>("[data-bp]")].slice(0, 4).map((el) => {
        const b = el.getBoundingClientRect();
        return { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height };
      }).filter((b) => b.y + b.h <= r.height + 1);
      setPlan({ frame: { w: r.width, h: r.height }, boxes, margin: window.innerWidth - r.right }); // sizes are only known once the dialog is open
      timer = window.setTimeout(() => setPlan(null), BLUEPRINT_MS);
    }
    return () => { clearTimeout(timer); d?.close(); };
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
      // A close event that arrives after the dialog was opened again (React's development double mount) is stale.
      onClose={() => { if (!dialog.current?.open) onClose(); }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label="Search components"
      className="mx-auto mt-[14vh] w-[min(680px,calc(100vw-32px))] overflow-visible bg-transparent p-0 text-ink backdrop:bg-stage/70 backdrop:backdrop-blur-sm"
    >
      <div className={cn("overflow-hidden rounded-lg border border-ink-2 bg-panel", plan && "bp-body")}>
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
          data-bp
          className="h-full min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-2"
        />
        <kbd className="label rounded-xs border border-line px-[6px] py-[2px] text-ink-2">Esc</kbd>
      </div>
      <ul ref={list} id={`${base}-list`} role="listbox" aria-label="Results" className="max-h-[min(420px,60vh)] overflow-y-auto py-1">
        {results.map((item, i) => (
          <li
            key={item.id}
            id={optionId(i)}
            data-index={i}
            data-bp={i < 3 ? "" : undefined}
            role="option"
            aria-selected={i === active}
            onMouseMove={() => setActive(i)}
            onClick={() => go(item)}
            className={cn("mx-1 flex cursor-pointer items-center justify-between gap-2 rounded-sm border-l px-1 py-1", i === active ? "border-accent bg-accent text-stage" : "border-transparent text-ink-2")}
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
      </div>
      {plan && <SearchBlueprint {...plan} />}
    </dialog>
  );
}
