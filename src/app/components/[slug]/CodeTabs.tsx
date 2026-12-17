"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { CopyButton } from "@/components/CopyButton";
import { cn } from "@/lib/cn";

type Tab = { id: string; label: string; text: string; hint: string };

/** Prompt / Code / Usage. Arrow keys, Home and End move between tabs (WAI-ARIA tabs pattern). */
export function CodeTabs({ tabs, name, className }: { tabs: Tab[]; name: string; className?: string }) {
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();
  const tab = tabs[active];

  const onKeyDown = (e: KeyboardEvent) => {
    const last = tabs.length - 1;
    const to = { ArrowRight: active === last ? 0 : active + 1, ArrowLeft: active === 0 ? last : active - 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setActive(to);
    buttons.current[to]?.focus();
  };

  return (
    <section aria-label={`${name} prompt and code`} className={cn("border border-line bg-panel", className)}>
      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-line pr-1">
        <div role="tablist" aria-label="Prompt, code and usage" className="flex" onKeyDown={onKeyDown}>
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
                i === active ? "border-ink bg-ink text-stage" : "border-transparent text-ink-2 hover:text-ink active:bg-stage",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <CopyButton key={tab.id} size="sm" text={tab.text} label={`Copy ${tab.label.toLowerCase()}`} announce={`${tab.label} copied`} dialogTitle={`${name}: ${tab.label}`} />
      </div>
      {tabs.map((t, i) => (
        <div key={t.id} role="tabpanel" id={`${base}-panel-${t.id}`} aria-labelledby={`${base}-tab-${t.id}`} hidden={i !== active}>
          <p className="border-b border-line px-2 py-1 text-[13px] text-ink-2">{t.hint}</p>
          {/* tabIndex lets keyboard users scroll long code. */}
          <pre tabIndex={0} className="max-h-[480px] overflow-auto p-2 text-[13px] leading-[1.55] text-ink focus-visible:outline-offset-[-2px]">
            <code>{t.text}</code>
          </pre>
        </div>
      ))}
    </section>
  );
}
