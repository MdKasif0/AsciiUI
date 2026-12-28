"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { CATEGORIES, META, type AsciiCategory } from "@/ascii/meta";
import { cn } from "@/lib/cn";
import { BLUEPRINT_MS, SearchBlueprint, type Box } from "@/components/SearchBlueprint";

/** Fetched only once the panel is open: it brings the code of every component. */
const ArtPreview = dynamic(() => import("@/components/library/ArtPreview").then((m) => m.ArtPreview), { ssr: false });

export type Kind = "Templates" | "Animations" | "Components" | "Tools" | "Pages";
/** `art` is a picture's address; `show` is a component, drawn live. */
export type Item = { id: string; kind: Kind; label: string; hint: string; note: string; href: string; keywords: string; art?: string; show?: string };

const KINDS: Kind[] = ["Templates", "Animations", "Components", "Tools", "Pages"];
/** What the panel opens with, before anything is typed: a few of each kind, by id. */
const OPENING = ["t-coast-hero", "t-park-hero", "t-shield-hero", "a-koi-pond", "a-record-player", "a-little-town", "treemap", "seat-map", "tool-image-to-ascii", "tool-text-to-ascii", "p-/install/", "p-/changelog/"];

const COMPONENTS: Item[] = [
  ...META.map((m): Item => ({ id: m.slug, kind: "Components", label: m.name, hint: CATEGORIES[m.category], note: m.description, href: `/components/${m.slug}/`, keywords: m.tags.join(" "), show: m.slug })),
  ...(Object.entries(CATEGORIES) as [AsciiCategory, string][]).map(([id, label]): Item => {
    const all = META.filter((m) => m.category === id);
    return { id: `c-${id}`, kind: "Pages", label, hint: "Category", note: `All ${all.length} of them, on one page.`, href: `/components/?c=${id}`, keywords: "", show: all[0]?.slug };
  }),
];

/** Names first, then words found anywhere. Every word must match. */
function search(query: string, all: Item[]): Item[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return all;
  return all.map((item) => {
    const name = item.label.toLowerCase();
    const hay = `${name} ${item.kind} ${item.hint} ${item.note} ${item.keywords}`.toLowerCase();
    if (!words.every((w) => hay.includes(w))) return null;
    return { item, score: (name.startsWith(words[0]) ? 0 : name.includes(words[0]) ? 1 : 2) };
  })
    .filter((r): r is { item: Item; score: number } => r !== null)
    .sort((a, b) => a.score - b.score)
    .map((r) => r.item);
}

const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/**
 * Header button plus a Cmd+K / Ctrl+K command search (combobox with a listbox), with the highlighted result shown beside the list.
 * `items` (everything but the components) is read on the server. Never import the pieces' registry here: this menu is on every
 * page, and that would send the code of every animation with it. The components' code is fetched when the panel opens.
 */
export function CommandMenu({ items }: { items: Item[] }) {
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
        className="flex size-5 items-center justify-center gap-1 rounded-sm text-[14px] text-ink-2 transition-colors duration-150 hover:bg-panel hover:text-ink sm:w-auto sm:justify-start sm:border sm:border-line sm:bg-panel sm:pr-[6px] sm:pl-[12px] sm:hover:border-ink-2 lg:w-[224px]"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-[20px] shrink-0 sm:size-[16px]"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" /></svg>
        <span className="sr-only sm:not-sr-only">Search</span>
        <kbd className="ml-auto hidden rounded-xs border border-line bg-stage px-[6px] py-[2px] font-sans text-[12px] sm:inline">{mac ? "⌘ K" : "Ctrl K"}</kbd>
      </button>
      {/* In the body, not the header: over a bright scene on the home page the header changes its colours. */}
      {open && createPortal(<Palette items={items} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function Palette({ items, onClose }: { items: Item[]; onClose: () => void }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [kind, setKind] = useState<Kind | null>(null);
  const all = useMemo(() => { const every = [...items, ...COMPONENTS]; return KINDS.flatMap((k) => every.filter((i) => i.kind === k)); }, [items]);
  const found = useMemo(() => search(query, all), [query, all]);
  const results = useMemo(() => {
    if (kind) return found.filter((i) => i.kind === kind);
    return query.trim() ? found : OPENING.flatMap((id) => found.find((i) => i.id === id) ?? []);
  }, [found, kind, query]);
  const shown = results[active];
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
      aria-label="Search AsciiUI"
      className="mx-auto mt-1 w-[min(1040px,calc(100vw-16px))] max-w-none overflow-visible bg-transparent p-0 font-ui text-ink backdrop:bg-stage/80 backdrop:backdrop-blur-md sm:mt-[10vh] sm:w-[min(1040px,calc(100vw-48px))]"
    >
      <div className={cn("overflow-hidden rounded-xl border border-line bg-panel", plan && "bp-body")}>
        <div className="flex h-8 items-center gap-2 px-2 sm:h-10 sm:px-3">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-[22px] shrink-0 text-accent"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" /></svg>
          <input
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls={`${base}-list`}
            aria-activedescendant={results.length ? optionId(active) : undefined}
            aria-autocomplete="list"
            aria-label="Search templates, animations, components and pages"
            value={query}
            onChange={(e) => (setQuery(e.target.value), setActive(0))}
            onKeyDown={onKeyDown}
            placeholder="Search everything"
            spellCheck={false}
            autoComplete="off"
            data-bp
            className="heading h-full min-w-0 flex-1 bg-transparent text-[25px] leading-none text-ink caret-accent outline-none placeholder:text-ink-2 sm:text-[38px]"
          />
          <button type="button" onClick={onClose} aria-label="Close search" className="inline-flex h-4 shrink-0 items-center rounded-xs border border-line px-1 text-[13px] text-ink-2 transition-colors duration-150 hover:border-ink-2 hover:text-ink max-sm:h-5">
            <span className="max-sm:hidden">Esc</span><span className="sm:hidden">Close</span>
          </button>
        </div>
        <div role="group" aria-label="Show" className="flex gap-[4px] overflow-x-auto border-y border-line bg-stage px-1 py-1 [scrollbar-width:none] sm:px-2">
          {[null, ...KINDS].map((k) => (
            <button
              key={k ?? "all"} type="button" aria-pressed={kind === k} onClick={() => (setKind(k), setActive(0))}
              className={cn("flex h-4 shrink-0 items-baseline gap-[6px] rounded-sm px-[12px] text-[14px] leading-[32px] font-medium transition-colors duration-150 focus-visible:outline-offset-[-2px] max-sm:h-5 max-sm:leading-[40px]", kind === k ? "bg-accent text-stage" : "text-ink-2 hover:text-ink")}
            >
              {k ?? "All"} <span className={cn("nums text-[12px]", kind === k ? "text-stage" : "text-ink-2")}>{k ? found.filter((i) => i.kind === k).length : found.length}</span>
            </button>
          ))}
        </div>

        <div className="grid h-[min(480px,calc(100dvh-216px))] bg-stage md:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
          {results.length > 0 ? (
            <ul ref={list} id={`${base}-list`} role="listbox" aria-label="Results" className="overflow-y-auto overscroll-contain p-1">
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
                  className={cn("flex h-6 cursor-pointer scroll-my-1 items-center justify-between gap-2 rounded-sm px-2", i === active ? "bg-accent text-stage" : "text-ink")}
                >
                  <span className="truncate text-[16px] font-medium">{item.label}</span>
                  <span className={cn("max-w-[55%] shrink-0 truncate text-[13px]", i === active ? "text-stage" : "text-ink-2")}>{kind ? item.hint : item.kind.slice(0, -1)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div id={`${base}-list`} role="status" className="flex flex-col items-center justify-center p-3 text-center md:col-span-2">
              <p className="heading max-w-full text-[clamp(32px,4vw,48px)] leading-[1] break-words">Nothing for “{query.trim()}”</p>
              <p className="mt-2 text-[15px] text-ink-2">Try one shorter word: moon, button, chart.</p>
            </div>
          )}
          {shown && (
            // The same result, larger. A mouse can press it; the list above already says it to a screen reader.
            <div aria-hidden="true" onClick={() => go(shown)} className="flex min-w-0 cursor-pointer flex-col border-l border-line p-3 max-md:hidden">
              <div className="grid aspect-[16/10] shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-stage" inert>
                {shown.show ? <ArtPreview key={shown.show} slug={shown.show} maxFont={15} className="h-full w-full p-2" />
                  // eslint-disable-next-line @next/next/no-img-element -- a static export: the pictures are plain WebP files
                  : shown.art && <img key={shown.art} src={shown.art} alt="" className="h-full w-full object-cover" />}
              </div>
              <p className="heading mt-3 text-[36px] leading-[0.95] text-balance">{shown.label}</p>
              <p className="mt-1 line-clamp-3 text-[15px] leading-[1.6] text-ink-2">{shown.note}</p>
              <p className="mt-auto flex items-center justify-between border-t border-line pt-2 text-[14px] text-ink-2"><span>{shown.hint}</span><span className="font-medium text-ink">Open <kbd className="ml-[4px] rounded-xs border border-line px-[6px] py-[2px] font-ui text-[12px] text-ink-2">Enter</kbd></span></p>
            </div>
          )}
        </div>
        <p className="flex justify-between gap-2 border-t border-line px-3 py-[12px] text-[13px] text-ink-2 max-sm:hidden">
          <span>Up and Down to move, Enter to open</span>
          <span className="nums" role="status">{found.length} {query.trim() ? (found.length === 1 ? "result" : "results") : "things to find"}</span>
        </p>
      </div>
      {plan && <SearchBlueprint {...plan} />}
    </dialog>
  );
}
