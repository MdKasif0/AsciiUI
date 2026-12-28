import Link from "next/link";
import type { ReactNode } from "react";
import { ActionLink } from "@/components/ui/ActionLink";
import { cn } from "@/lib/cn";

// The frame the site's supporting pages share (Install, Changelog, Showcase, About, Custom work, Pro, Licence, Privacy):
// one very large centred Geist Pixel line, a sentence and one button, then sections whose content sits in one frame of joined cells.

/** "Home / Licence", at the top of a tool's page; with a parent, "Home / Tools / Text to ASCII". */
export function Breadcrumb({ page, parent }: { page: string; parent?: readonly [string, string] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex items-center gap-1 font-mono text-[14px] text-ink-2 sm:text-[15px]">
        <li><Link href="/" className="transition-colors duration-150 hover:text-ink">Home</Link></li>
        <li aria-hidden="true">/</li>
        {parent && <><li><Link href={parent[1]} className="transition-colors duration-150 hover:text-ink">{parent[0]}</Link></li><li aria-hidden="true">/</li></>}
        <li aria-current="page" className="font-medium text-ink">{page}</li>
      </ol>
    </nav>
  );
}

/** The column every supporting page sits in. */
export function PageBody({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-content px-2 pt-4 pb-10 font-ui text-ink sm:px-3 sm:pt-5 lg:pt-6 lg:pb-[144px]">{children}</div>;
}

/** The page's opening, centred like the library pages': one very large line with a yellow word in it, a sentence, and a button (children). */
export function PageHead({ title, lede, children }: { title: ReactNode; lede: ReactNode; children?: ReactNode }) {
  return (
    <header className="flex flex-col items-center pt-2 text-center sm:pt-3">
      <h1 className="heading text-[clamp(54px,7.6vw,112px)] leading-[0.88] text-balance">{title}</h1>
      <p className="mt-3 max-w-[58ch] font-mono text-[15px] leading-[1.75] text-balance sm:text-[16px]">{lede}</p>
      {children && <div className="mt-3 flex flex-wrap items-center justify-center gap-2">{children}</div>}
    </header>
  );
}

/** A section: its heading and a line of context, then its content below (`wide`), or beside it, where the heading stays in view. */
export function PageSection({ id, title, lede, wide, children, className }: { id: string; title: ReactNode; lede?: ReactNode; wide?: boolean; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={cn("mt-10 lg:mt-[144px]", !wide && "grid gap-3 lg:grid-cols-12 lg:gap-4", className)}>
      <div className={wide ? "flex flex-col gap-x-6 gap-y-2 lg:flex-row lg:items-end lg:justify-between" : "lg:sticky lg:top-12 lg:col-span-4 lg:self-start"}>
        <h2 id={id} className={cn("heading scroll-mt-12 leading-[0.95] text-balance", wide ? "text-[clamp(42px,5vw,72px)]" : "text-[clamp(42px,4.2vw,58px)]")}>{title}</h2>
        {lede && <p className={cn("max-w-[46ch] text-[16px] leading-[1.65] text-pretty text-ink-2", wide ? "lg:pb-[6px]" : "mt-2")}>{lede}</p>}
      </div>
      <div className={wide ? "mt-3 sm:mt-4" : "min-w-0 lg:col-span-8"}>{children}</div>
    </section>
  );
}

/** Cells joined by hairlines in one rounded frame. Give the grid its columns; every child is a cell. */
export const wall = "grid gap-px overflow-hidden rounded-xl border border-line bg-line [&>*]:bg-stage";

/** Rows in one frame: a name and what it means. */
export function Rows({ rows, mono }: { rows: readonly (readonly [string, ReactNode])[]; mono?: boolean }) {
  return (
    <dl className={wall}>
      {rows.map(([name, text]) => (
        <div key={name} className="grid gap-[4px] p-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] sm:gap-3 sm:px-3 sm:py-[20px]">
          <dt className={mono ? "font-mono text-[15px] leading-[1.7] text-accent" : "text-[17px] leading-[1.5] font-medium text-ink"}>{name}</dt>
          <dd className="max-w-[62ch] text-[15px] leading-[1.65] text-pretty text-ink-2 sm:text-[16px]">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Three or four steps or points as one wall of cells, each with a large Geist Pixel name, and its number over it when they go in order. */
export function Columns({ items, ordered, className }: { items: readonly (readonly [string, ReactNode])[]; ordered?: boolean; className?: string }) {
  const List = ordered ? "ol" : "ul";
  return (
    <List className={cn(wall, "sm:grid-cols-2", items.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3 sm:max-lg:[&>*:last-child]:col-span-2", className)}>
      {items.map(([name, text], i) => (
        <li key={name} className="flex flex-col p-3 lg:min-h-[288px] lg:p-4">
          {ordered && <span aria-hidden="true" className="heading mb-3 text-[clamp(56px,5.4vw,80px)] leading-[0.8] text-accent">{i + 1}</span>}
          <h3 className={cn("heading text-[clamp(30px,2.6vw,38px)] leading-[1]", ordered && "lg:mt-auto")}>{name}</h3>
          <p className={cn("max-w-[46ch] pt-1 text-[16px] leading-[1.65] text-pretty text-ink-2", ordered ? "lg:min-h-[116px]" : "lg:mt-auto")}>{text}</p>
        </li>
      ))}
    </List>
  );
}

/** Pictures that lead somewhere, side by side: each with a large name over a line about it. */
export function PictureCards({ items }: { items: { href: string; name: string; note: string; picture: ReactNode }[] }) {
  return (
    <ul className={cn("grid gap-x-2 gap-y-4", items.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3")}>
      {items.map((c) => (
        <li key={c.href} className="group relative min-w-0">
          <div className="aspect-[16/10] overflow-hidden rounded-lg border border-line bg-stage transition-colors duration-150 group-hover:border-ink-2 [&>img]:h-full [&>img]:w-full [&>img]:object-cover">{c.picture}</div>
          <h3 className="heading mt-2 text-[clamp(28px,2.6vw,36px)] leading-[1] transition-colors duration-150 group-hover:text-accent"><Link href={c.href} className="after:absolute after:inset-0">{c.name}</Link></h3>
          <p className="mt-[6px] text-[15px] leading-[1.6] text-ink-2">{c.note}</p>
        </li>
      ))}
    </ul>
  );
}

const inlineLink = "text-ink underline decoration-ink-2 underline-offset-[3px] transition-colors duration-150 hover:decoration-ink";

/** A link inside a sentence. Files and other sites use a plain anchor. */
export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  if (href.startsWith("http")) return <a href={href} target="_blank" rel="noopener noreferrer" className={inlineLink}>{children}</a>;
  if (/\.\w+$/.test(href)) return <a href={href} className={inlineLink}>{children}</a>;
  return <Link href={href} className={inlineLink}>{children}</Link>;
}

/** The home page's button. `quiet` is the second of a pair. */
export function PageButton({ href, quiet, children }: { href: string; quiet?: boolean; children: ReactNode }) {
  return <ActionLink href={href} look={quiet ? "quiet" : "primary"}>{children}</ActionLink>;
}
