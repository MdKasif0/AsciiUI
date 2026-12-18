import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";
import { InstallChip } from "./InstallChip";

/**
 * The frame shared by /components and /animations: a split hero (words, numbers and the install line on the
 * left, a live featured piece filling the right), then the sticky filter bar and one numbered section per category.
 */
export function LibraryHero({ crumb, title, lede, actions, stats, install, feature, art, open = false, titleClassName }: {
  /** The page's short name, for the breadcrumb. */
  crumb: string;
  title: ReactNode;
  lede: ReactNode;
  actions: ReactNode;
  stats: [value: string, label: string][];
  /** Which kind the install command is for, and the item it shows before the featured frame says otherwise. */
  install: { kind: "component" | "animation"; first: string };
  feature: ReactNode;
  /** A drawing beside the title on wide screens (decoration). */
  art?: ReactNode;
  /** Facts in an open row with a rule under it, instead of a box. */
  open?: boolean;
  titleClassName?: string;
}) {
  const chip = "inline-flex h-[44px] shrink-0 items-center gap-1 rounded-sm border border-ink/60 px-2 font-mono text-[14px] font-medium text-ink transition-colors duration-150 hover:bg-panel sm:text-[15px]";
  return (
    <div className="grid gap-5 lg:grid-cols-12 lg:gap-5">
      <div className="relative flex min-w-0 flex-col lg:col-span-5">
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-1 font-mono text-[14px] text-ink-2 sm:text-[15px]">
            <li><Link href="/" className="transition-colors duration-150 hover:text-ink">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-ink">{crumb}</li>
          </ol>
        </nav>
        {art}
        <h1 className={cn("heading relative mt-3 leading-[0.98]", titleClassName ?? "text-[clamp(52px,6.2vw,92px)]")}>{title}</h1>
        <p className="mt-4 max-w-[48ch] text-[16px] leading-[1.65] text-ink-2 sm:text-[18px]">{lede}</p>
        <div className="mt-4 flex flex-wrap gap-2">{actions}</div>
        <dl className={cn("mt-4 grid grid-cols-4", open ? "border-b border-ink/40 pt-1 pb-3" : "rounded-md border border-ink/60 py-2")}>
          {stats.map(([value, label], n) => (
            <div key={label} className={cn("flex min-w-0 flex-col-reverse justify-end gap-[6px] px-[8px] sm:px-2", n > 0 && "border-l border-ink/30", open && "py-[6px]")}>
              <dt className="text-[12px] leading-tight text-ink sm:text-[14px]">{label}</dt>
              <dd className={cn("nums font-mono text-[24px] leading-none font-medium sm:text-[32px]", (n === 0 || n === stats.length - 1) ? "text-accent" : "text-ink")}>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2 lg:mt-auto lg:pt-3">
          <div className="flex gap-1 sm:gap-2">
            <a href={site.github} target="_blank" rel="noopener noreferrer" className={chip}>GitHub <span aria-hidden="true">↗</span></a>
            <Link href="/install/" className={chip}>Docs</Link>
          </div>
          <InstallChip kind={install.kind} fallback={install.first} />
        </div>
      </div>
      <div className="min-w-0 lg:col-span-7">{feature}</div>
    </div>
  );
}

/** The library heroes' two buttons, in the terminal frame: browse the list (the accent), then what's new. */
export function HeroActions({ href, count }: { href: string; count: number }) {
  const btn = "inline-flex h-[52px] items-center gap-[10px] rounded-sm px-3 font-mono text-[15px] font-semibold transition-colors duration-150 sm:text-[16px]";
  return (
    <>
      <a href={href} className={cn(btn, "bg-accent text-stage hover:bg-accent/85")}>
        <span aria-hidden="true">[</span> Browse all {count} <span aria-hidden="true">→ ]</span>
      </a>
      <Link href="/changelog/" className={cn(btn, "border border-ink/70 text-ink hover:bg-panel")}>
        <span aria-hidden="true">[</span> What&apos;s new <span aria-hidden="true">]</span>
      </Link>
    </>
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
        <h2 id={id} className="heading flex items-baseline gap-2 text-title">
          <span aria-hidden="true" className="nums font-sans text-[15px] font-normal tracking-normal text-ink-2">{String(index).padStart(2, "0")}</span>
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
    <article className={cn("group relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-stage transition-colors duration-150 hover:border-ink-2 has-[a:focus-visible]:border-ink", className)}>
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
  return <span className={cn("rounded-full border border-line px-[8px] text-[11px] leading-[18px]", strong ? "text-ink" : "text-ink-2")}>{children}</span>;
}

/** The card grid: three across on wide screens, two on tablets, one on phones. */
export const cardGrid = "grid gap-2 sm:grid-cols-2 lg:grid-cols-3";
