import Link from "next/link";
import type { ReactNode } from "react";
import { CATEGORIES, META, type AsciiCategory } from "@/ascii/meta";
import { RIDGE } from "@/components/home/HowItWorks";

// "Index" on the home page: every category as a row, with a small sign for it, its first components and its count.
// The signs are original and decorative; the names and counts come from src/ascii/meta.ts.

const svg = (children: ReactNode, fill = false) => (
  <svg viewBox="0 0 48 32" className="h-[36px] w-[54px]" fill={fill ? "currentColor" : "none"} stroke={fill ? "none" : "currentColor"} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);

const SIGNS: Record<AsciiCategory | "all", ReactNode> = {
  loaders: svg(<circle cx="24" cy="16" r="11" strokeWidth="3" strokeDasharray="0.1 5.6" />),
  text: (
    <span className="relative inline-block h-[36px] w-[54px] font-mono leading-none">
      <span className="absolute bottom-0 left-[6px] text-[34px]">A</span>
      <span className="absolute top-0 left-[30px] text-[18px] text-ink-2">A</span>
      <span className="absolute bottom-[2px] left-[30px] text-[18px]">A</span>
    </span>
  ),
  buttons: <span className="rounded-[4px] border border-current px-[8px] py-[2px] font-mono text-[15px] leading-none whitespace-nowrap">[ OK ]</span>,
  cards: svg(<><rect x="8" y="5" width="26" height="17" rx="2" /><rect x="14" y="11" width="28" height="17" rx="2" fill="var(--stage)" /></>),
  dividers: svg(<><path d="M1 16h13M34 16h13" strokeDasharray="3 2.5" /><circle cx="18.5" cy="10.5" r="3" /><circle cx="18.5" cy="21.5" r="3" /><path d="M21 12.3 31 21M21 19.7 31 11" /></>),
  empty: <span className="rounded-[4px] border border-dashed border-current px-[12px] py-[4px] font-mono text-[14px] leading-none">…</span>,
  data: svg(<><rect x="9" y="20" width="6" height="8" /><rect x="17" y="15" width="6" height="13" /><rect x="25" y="9" width="6" height="19" /><rect x="33" y="3" width="6" height="25" /></>, true),
  live: svg(<path d="M4 16h.01M9 13v6M14 10v12M19 5v22M24 9v14M29 3v26M34 8v16M39 12v8M44 16h.01" />),
  explain: svg(<><rect x="18" y="3" width="12" height="8" rx="1.5" /><rect x="5" y="21" width="12" height="8" rx="1.5" /><rect x="31" y="21" width="12" height="8" rx="1.5" /><path d="M24 11v5M11 21v-5h26v5" /></>),
  lettering: <span className="rounded-[4px] border border-dashed border-current px-[10px] py-[3px] font-mono text-[18px] leading-none">Aa</span>,
  interface: svg(<path d="M7 9a2 2 0 0 1 2-2h9l4 4h17a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z" />),
  all: svg(<><path d="M24 4 41 11l-17 7-17-7z" /><path d="M7 16.5l17 7 17-7" /><path d="M7 22l17 7 17-7" /></>),
};

/** As many names as fit one line of the row (about 36 characters), whole names only. */
function fit(names: string[], max = 36) {
  let out = names[0] ?? "";
  for (const n of names.slice(1)) {
    if ((out + " · " + n).length > max) break;
    out += " · " + n;
  }
  return out;
}

function Row({ href, no, sign, title, note, count }: { href: string; no: string; sign: ReactNode; title: string; note: string; count: number }) {
  return (
    <li className="min-w-0">
      <Link
        href={href}
        className="group grid h-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 rounded-[8px] border border-ink/60 px-2 py-[14px] transition-colors duration-150 hover:bg-panel active:bg-panel sm:grid-cols-[4ch_72px_1px_minmax(0,1fr)_auto] sm:gap-x-3 sm:px-3"
      >
        <span className="nums text-[15px] text-accent sm:text-[17px]">[{no}]</span>
        <span aria-hidden="true" className="hidden place-items-center text-ink sm:grid">{sign}</span>
        <span aria-hidden="true" className="hidden h-[36px] w-px bg-ink/40 sm:block" />
        <span className="min-w-0">
          <span className="block truncate text-[16px] font-medium text-ink sm:text-[18px]">{title}</span>
          <span className="mt-[2px] block text-[13px] text-ink-2 sm:truncate sm:text-[14px]">{note}</span>
        </span>
        <span className="nums text-[14px] whitespace-nowrap text-ink sm:text-[15px]">
          <span aria-hidden="true">[ </span>
          {String(count).padStart(2, "0")}
          <span className="sr-only"> components</span>
          <span aria-hidden="true"> ]</span>
        </span>
      </Link>
    </li>
  );
}

export function IndexSection() {
  const groups = (Object.keys(CATEGORIES) as AsciiCategory[]).map((id) => ({ id, items: META.filter((m) => m.category === id) }));
  return (
    <section aria-labelledby="index-title" className="hero-dots border-b border-line">
      <div className="mx-auto max-w-content bg-stage px-2 pt-8 pb-8 font-mono sm:px-3 lg:pt-10 lg:pb-10">
        <div className="flex items-center gap-2 text-[14px] font-medium tracking-[0.04em] text-ink sm:text-[15px]">
          <span className="inline-flex shrink-0 items-center gap-[12px]">
            <span aria-hidden="true">[</span>
            <span><span className="nums text-accent">04.</span> <span>INDEX</span></span>
            <span aria-hidden="true">]</span>
          </span>
          <span aria-hidden="true" className="h-px flex-1 bg-ink/60" />
          <span className="inline-flex shrink-0 items-center gap-[12px]">
            <span aria-hidden="true">[</span> {groups.length} CATEGORIES <span aria-hidden="true">]</span>
          </span>
        </div>

        <div className="relative mt-4">
          <pre aria-hidden="true" className="ascii pointer-events-none absolute right-0 bottom-0 hidden text-[13px] text-ink xl:block">{RIDGE}</pre>
          <div className="relative min-w-0">
            <h2 id="index-title" className="heading text-[clamp(32px,3.4vw,50px)] leading-[1.1]">
              Component Library <span className="text-accent">Index</span>.<span aria-hidden="true" className="cursor-blink ml-[0.12em]" />
            </h2>
            <p className="mt-2 max-w-[56ch] text-[15px] leading-[1.7] text-ink sm:text-[16px]">
              A collection of ASCII UI components, organized by category. Copy, customize, and ship.
            </p>
          </div>
        </div>

        <ul className="mt-6 grid gap-[16px] md:grid-cols-2 md:gap-x-3">
          {groups.map(({ id, items }, i) => (
            <Row
              key={id}
              href={`/components/?c=${id}`}
              no={String(i + 1).padStart(2, "0")}
              sign={SIGNS[id]}
              title={CATEGORIES[id]}
              note={fit(items.map((m) => m.name))}
              count={items.length}
            />
          ))}
          <Row href="/components/" no="*" sign={SIGNS.all} title="Everything" note="The whole library, live." count={META.length} />
        </ul>
      </div>
    </section>
  );
}
