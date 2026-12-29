import { CATEGORIES, META, type AsciiCategory } from "@/ascii/meta";
import { CategoryPage } from "@/components/library/CategoryPage";
import { LibraryCard } from "@/components/library/LibraryCard";
import { LEAD, cardGrid, leads, withLead } from "@/components/library/Shell";
import { COMPONENT_PAGES, componentCategoryPath } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { COMPONENT_LEADS } from "@/lib/library-notes";

const inCategory = (c: AsciiCategory) => META.filter((m) => m.category === c);

/** /components/loaders/ and the other categories: every component in one, running live, the finest one large. */
export function ComponentCategory({ category }: { category: AsciiCategory }) {
  const cards = withLead(inCategory(category), (m) => COMPONENT_LEADS.includes(m.slug)), large = leads(cards.length);
  return (
    <CategoryPage
      page={COMPONENT_PAGES[category]}
      name={CATEGORIES[category]}
      parent={["Components", "/components/"]}
      items={cards.map((m) => [m.name, `/components/${m.slug}/`])}
      others={[
        ...(Object.keys(CATEGORIES) as AsciiCategory[]).filter((c) => c !== category).map((c) => ({ href: componentCategoryPath(c), name: CATEGORIES[c], count: inCategory(c).length })),
        { href: "/components/", name: "All components", count: META.length },
      ]}
    >
      <ul className={cardGrid}>
        {cards.map((m, i) => <li key={m.slug} className={cn("flex min-w-0 [&>*]:flex-1", !i && large && LEAD)}><LibraryCard meta={m} lead={!i && large} /></li>)}
      </ul>
    </CategoryPage>
  );
}
