"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/** The header's links on phones: a Menu button and a sheet under the bar with one large row per page. */
export function HeaderMenu({ items }: { items: readonly { href: string; label: string; count?: number }[] }) {
  const path = usePathname(), [openOn, setOpenOn] = useState<string | null>(null), open = openOn === path; // a new page closes it
  const button = useRef<HTMLButtonElement>(null), sheet = useRef<HTMLDivElement>(null), close = () => setOpenOn(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpenOn(null); button.current?.focus(); } };
    const onDown = (e: PointerEvent) => { const t = e.target as Node; if (!sheet.current?.contains(t) && !button.current?.contains(t)) setOpenOn(null); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown); };
  }, [open]);

  return (
    <div className="md:hidden">
      <button ref={button} type="button" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpenOn(open ? null : path)} aria-label={open ? "Close menu" : "Menu"} className="inline-flex size-5 items-center justify-center rounded-sm text-ink transition-colors duration-150 hover:bg-panel">
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}</svg>
      </button>
      <div ref={sheet} id="site-menu" hidden={!open} className="absolute inset-x-0 top-full max-h-[calc(100svh-65px)] overflow-y-auto border-b border-line bg-stage px-2 sm:px-3">
        <ul className="divide-y divide-line">
          {items.map(({ href, label, count }) => {
            const inner = <><span className="heading text-[28px] leading-[1]">{label}</span>{count !== undefined && <span className="text-[15px] text-ink-2 tabular-nums">{count}</span>}</>;
            const cls = cn("flex min-h-[60px] items-center justify-between gap-2", path.startsWith(href) ? "text-accent" : "text-ink");
            return <li key={href}><Link href={href} aria-current={path === href ? "page" : undefined} className={cls} onClick={close}>{inner}</Link></li>;
          })}
        </ul>
      </div>
    </div>
  );
}
