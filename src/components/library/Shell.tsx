import Link from "next/link";
import type { ReactNode } from "react";
import { ActionLink } from "@/components/ui/ActionLink";
import { cn } from "@/lib/cn";

/** The opening of a library page: its name, very large and centred, a sentence and one button, then something real on show. */
export function LibraryTop({ title, lede, browse, children }: { title: ReactNode; lede: string; browse: { href: string; label: string }; children: ReactNode }) {
  return (
    <section aria-labelledby="page-title" className="pt-6 sm:pt-8 lg:pt-9">
      <div className="flex flex-col items-center text-center">
        <h1 id="page-title" className="heading text-[clamp(54px,7.6vw,112px)] leading-[0.88]">{title}</h1>
        <p className="mt-3 max-w-[56ch] font-mono text-[15px] leading-[1.75] text-balance sm:text-[16px]">{lede}</p>
        <ActionLink href={browse.href} arrow className="mt-3">{browse.label}</ActionLink>
      </div>
      <div className="mt-6 sm:mt-7">{children}</div>
    </section>
  );
}

/** A section of a library page: its name, very large, with how many it holds, and a one-line note. */
export function SectionHead({ id, title, href, note, count, action }: {
  id: string;
  title: string;
  /** The section's own page, if it has one: its name leads there. */
  href?: string;
  note?: string;
  /** "12 pieces": the number stands beside the title, the words are for screen readers. */
  count: string;
  action?: ReactNode;
}) {
  const [n, ...unit] = count.split(" ");
  return (
    <div className="mb-3 flex flex-col gap-x-4 gap-y-1 sm:mb-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex items-start gap-[12px]">
        <h2 id={id} className="heading text-[clamp(42px,5vw,72px)] leading-[0.95]">{href ? <Link href={href} className="transition-colors duration-150 hover:text-accent">{title}</Link> : title}</h2>
        <p className="nums font-mono text-[15px] text-accent sm:mt-[4px] sm:text-[17px]">{n}<span className="sr-only"> {unit.join(" ")}</span></p>
      </div>
      <div className="flex items-center gap-2 text-[15px] text-ink-2 sm:text-[16px] lg:pb-[6px]">
        {note && <p className="text-balance">{note}</p>}
        {action}
      </div>
    </div>
  );
}

/**
 * A card: the picture or the live component in a rounded frame, its name and a note plainly under it. The name's link covers
 * the whole card. A lead card (LEAD on its grid cell) stretches its frame, so its stage should fill it from lg up.
 */
export function CardFrame({ stage, name, href, note, aside, className }: {
  stage: ReactNode;
  name: string;
  href: string;
  note: string;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <article className={cn("group relative flex min-w-0 flex-col", className)}>
      <div className="relative flex-1 overflow-hidden rounded-lg border border-line bg-stage transition-colors duration-150 group-hover:border-ink-2 group-has-[a:focus-visible]:border-ink">{stage}</div>
      <div className="flex items-start justify-between gap-2 pt-[12px]">
        <div className="min-w-0">
          <h3 className="truncate text-[16px] leading-snug font-medium text-ink transition-colors duration-150 group-hover:text-accent">
            <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">{name}</Link>
          </h3>
          <p className="truncate text-[14px] leading-[1.6] text-ink-2">{note}</p>
        </div>
        {aside && <div className="relative z-10 flex shrink-0 items-center gap-1">{aside}</div>}
      </div>
    </article>
  );
}

/** Small outlined tag on a card: New, Popular, Live. */
export function Tag({ children, strong }: { children: ReactNode; strong?: boolean }) {
  return <span className={cn("rounded-full border border-line px-[8px] text-[11px] leading-[18px]", strong ? "text-ink" : "text-ink-2")}>{children}</span>;
}

/** The card grid: three across on wide screens, two on tablets, one on phones. */
export const cardGrid = "grid gap-x-2 gap-y-4 sm:grid-cols-2 lg:grid-cols-3";
/** The grid cell of a section's first card, twice the size of the rest, where there are enough to stand beside it. */
export const LEAD = "sm:col-span-2 lg:row-span-2";
export const leads = (n: number) => n >= 3;
/** A list with the one to lead it moved to the front. */
export const withLead = <T,>(list: T[], isLead: (item: T) => boolean) => [...list.filter(isLead), ...list.filter((x) => !isLead(x))];
