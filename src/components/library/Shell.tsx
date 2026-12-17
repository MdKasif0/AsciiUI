import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * The frame shared by /components and /animations: a split hero (words and numbers on the left, a live
 * featured piece on the right), then the sticky filter bar and one numbered section per category.
 */
export function LibraryHero({ title, lede, actions, stats, feature }: {
  title: string;
  lede: ReactNode;
  actions: ReactNode;
  stats: [value: string, label: string][];
  feature: ReactNode;
}) {
  return (
    <div className="grid gap-5 lg:grid-cols-12 lg:gap-4">
      <div className="flex flex-col lg:col-span-5 lg:py-1">
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-1 text-small text-ink-2">
            <li><Link href="/" className="transition-colors duration-150 hover:text-ink">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-ink">{title}</li>
          </ol>
        </nav>
        <h1 className="mt-3 text-display font-medium">{title}</h1>
        <p className="mt-2 max-w-[44ch] text-lede text-ink-2">{lede}</p>
        <div className="mt-3 flex flex-wrap gap-1">{actions}</div>
        <dl className="mt-5 grid grid-cols-2 gap-y-2 border-t border-line pt-2 sm:grid-cols-4 lg:mt-auto">
          {stats.map(([value, label]) => (
            <div key={label} className="flex flex-col-reverse gap-[2px]">
              <dt className="text-small text-ink-2">{label}</dt>
              <dd className="nums text-[28px] leading-none tracking-[-0.02em] sm:text-[32px]">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="min-w-0 lg:col-span-7">{feature}</div>
    </div>
  );
}

/** "01  Hero backgrounds" over a one-line note, with the count and an optional action on the right. */
export function SectionHead({ index, id, title, note, count, action }: {
  index: number;
  id: string;
  title: string;
  note?: string;
  count: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between sm:gap-2">
      <div className="min-w-0">
        <h2 id={id} className="flex items-baseline gap-2 text-title font-medium">
          <span aria-hidden="true" className="nums text-[15px] font-normal tracking-normal text-ink-2">{String(index).padStart(2, "0")}</span>
          {title}
        </h2>
        {note && <p className="mt-1 text-[15px] text-ink-2 sm:pl-[calc(2ch+16px)]">{note}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className="nums text-small text-ink-2">{count}</span>
        {action}
      </div>
    </div>
  );
}

/** Uniform card: a stage on black, then a caption bar. The name link covers the whole card. */
export function CardFrame({ stage, name, href, note, aside, className }: {
  stage: ReactNode;
  name: string;
  href: string;
  note: string;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <article className={cn("group relative flex min-w-0 flex-col border border-line bg-stage transition-colors duration-150 hover:border-ink-2 has-[a:focus-visible]:border-ink", className)}>
      {stage}
      <div className="flex min-h-[64px] items-center justify-between gap-2 border-t border-line px-2 py-[12px] transition-colors duration-150 group-hover:bg-panel">
        <div className="min-w-0">
          <h3 className="truncate text-[15px] leading-snug text-ink">
            <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">{name}</Link>
          </h3>
          <p className="truncate text-small text-ink-2">{note}</p>
        </div>
        {aside && <div className="relative z-10 flex shrink-0 items-center gap-1">{aside}</div>}
      </div>
    </article>
  );
}

/** Small outlined tag on a card: New, Popular, Live. */
export function Tag({ children, strong }: { children: ReactNode; strong?: boolean }) {
  return <span className={cn("border border-line px-[6px] text-[11px] leading-[18px]", strong ? "text-ink" : "text-ink-2")}>{children}</span>;
}

/** The card grid: three across on wide screens, two on tablets, one on phones. */
export const cardGrid = "grid gap-2 sm:grid-cols-2 lg:grid-cols-3";
