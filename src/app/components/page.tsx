import { CATEGORIES, META } from "@/ascii/meta";
import { ComponentsOnShow } from "@/components/library/ComponentsOnShow";
import { ListJsonLd } from "@/components/JsonLd";
import { LibraryTop } from "@/components/library/Shell";
import { pageMeta } from "@/lib/site";
import { Library } from "./Library";

const TITLE = `${META.length} ASCII UI components for React`;
const DESCRIPTION = "Free ASCII loaders, buttons, cards, charts, tables, diagrams, tabs, dialogs and form controls, all running live. Copy a prompt or install one with shadcn.";

export const metadata = pageMeta({ title: TITLE, description: DESCRIPTION, path: "/components/" });

/** The components to switch between at the top of the page. */
const SHOW = ["line-chart", "meeting-planner", "signature-pad", "candles", "range-slider", "kanban-board", "code-block", "qr-code"];

export default function ComponentsPage() {
  const picks = SHOW.map((slug) => META.find((m) => m.slug === slug)!).map((m) => ({ slug: m.slug, name: m.name, use: m.description.split(/(?<=\.) /)[0] }));

  return (
    <div className="mx-auto max-w-content px-2 pb-10 sm:px-3 sm:pb-14">
      <ListJsonLd trail={[["Components", "/components/"]]} name={TITLE} description={DESCRIPTION} items={META.map((m) => [m.name, `/components/${m.slug}/`])} />
      <LibraryTop title={<><span className="text-accent">ASCII</span> components.</>} browse={{ href: "#library", label: `Browse all ${META.length}` }}
        lede={`${META.length} of them in ${Object.keys(CATEGORIES).length} categories, all running live. Copy one prompt and it is on your site.`}>
        <ComponentsOnShow picks={picks} />
      </LibraryTop>
      <div className="mt-7 sm:mt-10">
        <Library />
      </div>
    </div>
  );
}
