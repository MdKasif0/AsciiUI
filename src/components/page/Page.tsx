import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

// The frame the site's supporting pages share (Install, Changelog, Showcase, Custom work, Pro, Licence): a breadcrumb,
// one very large VT323 line, a sentence and at most two buttons, then sections divided by a hairline.

/** "Home / Licence", at the top of a supporting page; with a parent, "Home / Tools / Text to ASCII". */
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
  return <div className="mx-auto max-w-content px-2 pt-4 pb-10 sm:px-3 sm:pt-6 lg:pb-[144px]">{children}</div>;
}

/** The page's opening: its name, one large line with a yellow word in it, a sentence, and its buttons or facts (children). */
export function PageHead({ page, title, lede, children, className }: { page: string; title: ReactNode; lede: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <header className={className}>
      <Breadcrumb page={page} />
      <h1 className="heading mt-4 text-[clamp(52px,7.6vw,108px)] leading-[0.92] text-balance lg:mt-5">{title}</h1>
      <div className="mt-3 flex flex-col gap-3 lg:mt-4 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
        <p className="max-w-[54ch] text-[17px] leading-[1.65] text-pretty text-ink-2 sm:text-[19px]">{lede}</p>
        {children && <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>}
      </div>
    </header>
  );
}

/** A section under a hairline: its heading and a line of context on the left, its content on the right (or below, with `wide`). */
export function PageSection({ id, title, lede, wide, children, className }: { id: string; title: ReactNode; lede?: ReactNode; wide?: boolean; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={cn("mt-8 border-t border-line pt-4 lg:mt-[112px] lg:pt-5", !wide && "grid gap-4 lg:grid-cols-12 lg:gap-4", className)}>
      <div className={wide ? "flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between lg:gap-6" : "lg:col-span-4"}>
        <h2 id={id} className="heading scroll-mt-12 text-[clamp(34px,3.7vw,52px)] leading-[1] text-balance">{title}</h2>
        {lede && <p className={cn("max-w-[46ch] text-[15px] leading-[1.7] text-pretty text-ink-2 sm:text-[16px]", !wide && "mt-2")}>{lede}</p>}
      </div>
      <div className={wide ? "mt-4 lg:mt-5" : "min-w-0 lg:col-span-8"}>{children}</div>
    </section>
  );
}

/** Rows split by hairlines: a name and what it means. */
export function Rows({ rows, mono }: { rows: readonly (readonly [string, ReactNode])[]; mono?: boolean }) {
  return (
    <dl className="divide-y divide-line border-y border-line lg:-mt-1 lg:border-t-0">
      {rows.map(([name, text]) => (
        <div key={name} className="grid gap-[4px] py-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:gap-3 sm:py-3">
          <dt className={mono ? "font-mono text-[14px] leading-[1.75] text-ink" : "text-[17px] leading-[1.5] font-medium text-ink"}>{name}</dt>
          <dd className="max-w-[62ch] text-[15px] leading-[1.7] text-pretty text-ink-2 sm:text-[16px]">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Three or four short columns split by hairlines, each with a VT323 name; rows on tablets and phones. */
export function Columns({ items, ordered, className }: { items: readonly (readonly [string, ReactNode])[]; ordered?: boolean; className?: string }) {
  const List = ordered ? "ol" : "ul";
  return (
    <List className={cn("grid border-y border-line max-lg:divide-y max-lg:divide-line lg:divide-x lg:divide-line", items.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3", className)}>
      {items.map(([name, text], i) => (
        <li key={name} className="flex flex-col gap-1 py-3 sm:max-lg:grid sm:max-lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:max-lg:gap-3 lg:min-h-[208px] lg:gap-3 lg:px-3 lg:py-4 lg:first:pl-0">
          <h3 className="heading text-[clamp(30px,2.9vw,40px)] leading-[1]">
            {ordered && <span aria-hidden="true" className="mr-[0.4em] text-accent">{i + 1}</span>}
            {name}
          </h3>
          <p className="max-w-[62ch] text-[15px] leading-[1.7] text-pretty text-ink-2">{text}</p>
        </li>
      ))}
    </List>
  );
}

const inlineLink = "text-ink underline decoration-ink-2 underline-offset-[3px] transition-colors duration-150 hover:decoration-ink";

/** A link inside a sentence. Files and other sites use a plain anchor. */
export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  if (href.startsWith("http")) return <a href={href} target="_blank" rel="noopener noreferrer" className={inlineLink}>{children}</a>;
  if (/\.\w+$/.test(href)) return <a href={href} className={inlineLink}>{children}</a>;
  return <Link href={href} className={inlineLink}>{children}</Link>;
}

/** The bracketed button of the home page. `quiet` is the outlined one. */
export function PageButton({ href, quiet, children }: { href: string; quiet?: boolean; children: ReactNode }) {
  const out = href.startsWith("http"), cls = cn("hero-btn", quiet ? "border border-ink text-ink hover:bg-panel" : "bg-accent text-stage hover:bg-accent/85");
  const inner = <><span aria-hidden="true">[</span> {children} <span aria-hidden="true">{out ? "↗ ]" : "]"}</span></>;
  if (out) return <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>;
  return /\.\w+$/.test(href) ? <a href={href} className={cls}>{inner}</a> : <Link href={href} className={cls}>{inner}</Link>;
}
