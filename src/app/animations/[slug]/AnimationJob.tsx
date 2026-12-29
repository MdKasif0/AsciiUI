import { PieceGrid } from "@/components/animations/PieceGrid";
import { CategoryPage } from "@/components/library/CategoryPage";
import { withLead } from "@/components/library/Shell";
import type { Job } from "@/animations/catalog";
import { readCatalog } from "@/lib/animation-meta";
import { ANIMATION_PAGES, animationJobPath } from "@/lib/categories";
import { PIECE_LEADS } from "@/lib/library-notes";

/** /animations/hero-backgrounds/ and the other jobs: every piece that does one, the finest one large. */
export function AnimationJob({ job }: { job: Job }) {
  const catalog = readCatalog(), entries = withLead(catalog.filter((e) => e.meta.job === job), (e) => PIECE_LEADS.includes(e.meta.slug));
  return (
    <CategoryPage
      page={ANIMATION_PAGES[job]}
      name={job}
      parent={["Animations", "/animations/"]}
      items={entries.map((e) => [e.meta.name, `/animations/${e.meta.slug}/`])}
      others={[
        ...(Object.keys(ANIMATION_PAGES) as Job[]).filter((j) => j !== job).map((j) => ({ href: animationJobPath(j), name: j, count: catalog.filter((e) => e.meta.job === j).length })),
        { href: "/animations/", name: "All animations", count: catalog.length },
      ]}
    >
      <PieceGrid entries={entries} />
    </CategoryPage>
  );
}
