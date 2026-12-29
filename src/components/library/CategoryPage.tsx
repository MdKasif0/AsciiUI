import Link from "next/link";
import type { ReactNode } from "react";
import { ListJsonLd, type Crumb } from "@/components/JsonLd";
import { Breadcrumb, PageBody, PageHead, PageSection, Rows, TextLink, wall } from "@/components/page/Page";
import type { CategoryPage as Page } from "@/lib/categories";
import { cn } from "@/lib/cn";

/** Another category, for the wall at the foot of the page: where it is, its name and how many it holds. */
export type Neighbour = { href: string; name: string; count: number };

/**
 * One category on a page of its own (/components/loaders/, /animations/hero-backgrounds/): its name very large, its cards
 * running (children: the grid), the questions people ask about it, and the way to the others. Words: src/lib/categories.ts.
 */
export function CategoryPage({ page, name, parent, items, others, children }: {
  page: Page;
  /** Its name in the library. */
  name: string;
  parent: Crumb;
  /** What it holds, in the order of the cards. */
  items: readonly Crumb[];
  others: readonly Neighbour[];
  children: ReactNode;
}) {
  const [before, after] = page.heading.split("ASCII"), path = `${parent[1]}${page.slug}/`;
  return (
    <PageBody>
      <ListJsonLd trail={[parent, [name, path]]} name={page.title} description={page.description} items={items} faq={page.questions.map(({ q, a }) => [q, a] as const)} />
      <Breadcrumb parent={parent} page={name} />
      <PageHead title={<>{before}<span className="text-accent">ASCII</span>{after}</>} lede={page.lede.replace("{n}", String(items.length))} />
      <section aria-labelledby="all" className="mt-6 sm:mt-8">
        <h2 id="all" className="sr-only">All {items.length}</h2>
        {children}
      </section>
      <PageSection id="questions" title="Questions">
        <Rows rows={page.questions.map(({ q, a, more }) => [q, <>{a}{more && <> <TextLink href={more[1]}>{more[0]}</TextLink></>}</>] as const)} />
      </PageSection>
      <PageSection id="others" title={<>The <span className="text-accent">rest</span>.</>} wide>
        <ul className={cn(wall, "grid-cols-2", others.length > 4 ? "sm:grid-cols-3 lg:grid-cols-4" : "lg:grid-cols-4")}>
          {others.map((o) => (
            <li key={o.href}>
              <Link href={o.href} className="group flex h-full min-h-[112px] flex-col justify-between gap-2 p-2 transition-colors duration-150 hover:bg-accent hover:text-stage focus-visible:outline-offset-[-3px] sm:min-h-[144px] sm:p-3">
                <span className="nums font-mono text-[15px] text-ink-2 group-hover:text-stage">{o.count}</span>
                <span className="heading text-[clamp(23px,2.4vw,32px)] leading-[1] text-balance">{o.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </PageSection>
    </PageBody>
  );
}
