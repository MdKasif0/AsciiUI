"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { CopyButton } from "@/components/CopyButton";
import type { EventName } from "@/lib/analytics";
import { cn } from "@/lib/cn";

/** A tab's text, or several (one per package manager) with a switch between them. */
export type Tab = { id: string; label: string; text: string; hint: string; variants?: { id: string; text: string }[]; event?: { name: EventName; slug: string }; /** Show only the first lines until asked. */ long?: boolean };

/** What a long tab shows at first. A template's prompt carries the whole engine, the same thousand lines on every page, which search engines read as copies of one page. Copy always takes all of it. */
const LINES = 80;

/** Install / Prompt / Code / Usage. Arrow keys, Home and End move between tabs (WAI-ARIA tabs pattern). */
export function CodeTabs({ tabs, name, className }: { tabs: Tab[]; name: string; className?: string }) {
  const [active, setActive] = useState(0);
  const [variant, setVariant] = useState(0);
  const [opened, setOpened] = useState<string[]>([]);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();
  const tab = tabs[active];
  const textOf = (t: Tab) => t.variants?.[variant]?.text ?? t.text;

  const onKeyDown = (e: KeyboardEvent) => {
    const last = tabs.length - 1;
    const to = { ArrowRight: active === last ? 0 : active + 1, ArrowLeft: active === 0 ? last : active - 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setActive(to);
    buttons.current[to]?.focus();
  };

  return (
    <section aria-label={`${name} prompt and code`} className={cn("overflow-hidden rounded-lg border border-line bg-panel", className)}>
      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-line pr-1">
        <div role="tablist" aria-label={tabs.map((t) => t.label.toLowerCase()).join(", ")} className="flex" onKeyDown={onKeyDown}>
          {tabs.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                buttons.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${t.id}`}
              aria-selected={i === active}
              aria-controls={`${base}-panel-${t.id}`}
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              className={cn(
                "label -mb-px h-5 border-b px-2 transition-colors duration-150 focus-visible:outline-offset-[-2px]",
                i === active ? "border-accent bg-accent text-stage" : "border-transparent text-ink-2 hover:text-ink active:bg-stage",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <CopyButton key={`${tab.id}-${variant}`} size="sm" variant={tab.id === "prompt" ? "primary" : "secondary"} text={textOf(tab)} label={`Copy ${tab.label.toLowerCase()}`} announce={`${tab.label} copied`} dialogTitle={`${name}: ${tab.label}`} event={tab.event} />
      </div>
      {tabs.map((t, i) => {
        const lines = textOf(t).split("\n"), cut = t.long && lines.length > LINES * 1.5 && !opened.includes(t.id);
        return (
        <div key={t.id} role="tabpanel" id={`${base}-panel-${t.id}`} aria-labelledby={`${base}-tab-${t.id}`} hidden={i !== active}>
          <div className="flex flex-wrap items-center justify-between gap-1 border-b border-line px-2 py-1">
            <p className="text-[13px] text-ink-2">{t.hint}</p>
            {t.variants && (
              <div role="group" aria-label="Package manager" className="flex">
                {t.variants.map((v, k) => (
                  <button key={v.id} type="button" aria-pressed={k === variant} onClick={() => setVariant(k)}
                    className={cn("h-3 border px-1 text-[13px] transition-colors duration-150 first:rounded-l-sm last:rounded-r-sm", k === variant ? "border-accent bg-accent text-stage" : "border-line text-ink-2 hover:text-ink", k > 0 && "-ml-px")}>
                    {v.id}
                  </button>
                ))}
              </div>
            )}
          </div>
          {/* tabIndex lets keyboard users scroll long code. */}
          <pre tabIndex={0} className="max-h-[480px] overflow-auto p-2 text-[13px] leading-[1.55] text-ink focus-visible:outline-offset-[-2px]">
            <code>{cut ? lines.slice(0, LINES).join("\n") : textOf(t)}</code>
          </pre>
          {cut && (
            <button type="button" onClick={(e) => { (e.currentTarget.previousElementSibling as HTMLElement).focus({ preventScroll: true }); setOpened([...opened, t.id]); }}
              className="h-5 w-full border-t border-line text-[13px] text-ink-2 transition-colors duration-150 hover:text-ink focus-visible:outline-offset-[-2px]">
              Show all <span className="nums">{lines.length.toLocaleString("en-US")}</span> lines
            </button>
          )}
        </div>
        );
      })}
    </section>
  );
}
