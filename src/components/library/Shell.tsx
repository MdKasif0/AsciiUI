import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";
import { InstallChip } from "./InstallChip";

/**
 * The frame shared by /components and /animations: a split hero (words, numbers and the install line on the
 * left, a live featured piece filling the right), then the sticky filter bar and one numbered section per category.
 */
export function LibraryHero({ crumb, title, lede, actions, stats, install, feature }: {
  /** The page's short name, for the breadcrumb. */
  crumb: string;
  title: string;
  lede: ReactNode;
  actions: ReactNode;
  stats: [value: string, label: string][];
  /** Which kind the install command is for, and the item it shows before the featured frame says otherwise. */
  install: { kind: "component" | "animation"; first: string };
  feature: ReactNode;
}) {
  const chip = "inline-flex h-5 shrink-0 items-center gap-1 border border-line px-2 text-[14px] text-ink transition-colors duration-150 hover:border-ink-2 active:bg-panel";
  return (
    <div className="grid gap-5 lg:grid-cols-12 lg:gap-4">
      <div className="flex min-w-0 flex-col lg:col-span-5">
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-1 text-small text-ink-2">
            <li><Link href="/" className="transition-colors duration-150 hover:text-ink">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-ink">{crumb}</li>
          </ol>
        </nav>
        <h1 className="mt-3 text-[clamp(44px,5.6vw,80px)] leading-[0.98] font-medium tracking-[-0.03em] text-balance">{title}</h1>
        <p className="mt-3 max-w-[46ch] text-lede text-ink-2">{lede}</p>
        <div className="mt-4 flex flex-wrap gap-1">{actions}</div>
        <dl className="mt-5 mb-4 grid max-w-[460px] grid-cols-4 gap-x-2">
          {stats.map(([value, label]) => (
            <div key={label} className="flex flex-col-reverse justify-end gap-[4px]">
              <dt className="text-small text-ink-2">{label}</dt>
              <dd className="nums text-[26px] leading-none tracking-[-0.02em] sm:text-[30px]">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-1 border-t border-line pt-3 sm:flex-row sm:items-center lg:mt-auto">
          <div className="flex gap-1">
            <a href={site.github} target="_blank" rel="noopener noreferrer" className={chip}>GitHub <span aria-hidden="true" className="text-ink-2">↗</span></a>
            <Link href="/install/" className={chip}>Docs</Link>
          </div>
          <InstallChip kind={install.kind} fallback={install.first} />
        </div>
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
