"use client";

import { useEffect, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/cn";

/** The bar under the hero. It sticks under the site header while the grid scrolls. */
export function FilterBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky top-8 z-30 flex flex-col gap-1 py-2">
      {/* The bar's ground and rule run edge to edge, like the header's, while its content keeps the page's width. */}
      <div aria-hidden="true" className="absolute inset-y-0 left-1/2 -z-10 w-[100vw] -translate-x-1/2 border-b border-line bg-stage" />
      {children}
    </div>
  );
}

/** One row of chips: scrolls sideways on phones, wraps from tablets up. */
export function ChipRow({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn("-mx-2 flex min-w-0 gap-[6px] overflow-x-auto px-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0", className)}>
      {children}
    </div>
  );
}

/** A filter toggle: ink on stage when on. `swatch` is a few characters of the look, drawn in the mono face. */
export function FilterChip({ on, onClick, children, count, swatch }: { on: boolean; onClick: () => void; children: ReactNode; count?: number; swatch?: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cn("inline-flex h-[40px] shrink-0 items-center gap-[6px] rounded-[4px] border px-[10px] font-mono text-[13px] whitespace-nowrap transition-colors duration-150",
        on ? "border-accent bg-accent font-semibold text-stage" : "border-ink/50 bg-stage text-ink hover:border-ink")}>
      {!swatch && <span aria-hidden="true" className={on ? "text-stage/70" : "text-ink-2"}>[</span>}
      {swatch && <span aria-hidden="true" className={cn("ascii text-[12px]", on ? "text-stage/60" : "text-ink-2")}>{swatch}</span>}
      {children}
      {count !== undefined && <span className={cn("nums", on ? "text-stage" : "text-ink-2")}>{count}</span>}
      {!swatch && <span aria-hidden="true" className={on ? "text-stage/70" : "text-ink-2"}>]</span>}
    </button>
  );
}

/** The search field, with "/" to focus it and Escape to clear it. */
export function SearchBox({ inputRef, value, onChange, label, placeholder, className }: {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (v: string) => void;
  label: string;
  placeholder: string;
  className?: string;
}) {
  return (
    <label className={cn("flex h-[40px] shrink-0 items-center gap-1 rounded-[4px] border border-ink/50 bg-stage px-[12px] text-[14px] transition-colors duration-150 focus-within:border-accent hover:border-ink sm:text-[15px]", className)}>
      <span className="sr-only">{label}</span>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px] shrink-0 text-ink" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 20 20" /></svg>
      <input ref={inputRef} type="search" value={value} placeholder={placeholder} autoComplete="off" spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && value && (e.preventDefault(), onChange(""))}
        className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-2 focus-visible:outline-none" />
      <kbd aria-hidden="true" className="rounded-[3px] border border-ink/40 px-[6px] font-mono text-[12px] leading-[18px] text-ink-2">/</kbd>
    </label>
  );
}

/** "/" focuses the search unless the visitor is already typing somewhere. */
export function useSlashFocus(ref: RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable='true']")) return;
      e.preventDefault();
      ref.current?.focus();
      ref.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ref]);
}

/** Replace the query string in place: no history entry per keystroke. Empty values are dropped. */
export function writeParams(values: Record<string, string>) {
  const url = new URL(window.location.href);
  for (const [k, v] of Object.entries(values)) {
    if (v) url.searchParams.set(k, v);
    else url.searchParams.delete(k);
  }
  window.history.replaceState(null, "", url.pathname + url.search);
}

/** After choosing a category from a section, bring the top of the results back under the bar. */
export function scrollToResults(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 64;
  if (window.scrollY > top) window.scrollTo({ top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
