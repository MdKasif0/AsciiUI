import { Suspense } from "react";
import { CATEGORIES, META } from "@/ascii/meta";
import { ComponentsOnShow } from "@/components/library/ComponentsOnShow";
import { LibraryTop } from "@/components/library/Shell";
import { buildPrompt } from "@/lib/build-prompt";
import { pageMeta } from "@/lib/site";
import { Library, LibraryView } from "./Library";

export const metadata = pageMeta({
  title: "Components",
  description: `All ${META.length} AsciiUI components, live: loaders, text effects, buttons, cards, live data, diagrams, lettering and interface parts. Copy a prompt for any of them.`,
  path: "/components/",
});

/** The components to switch between at the top of the page. */
const SHOW = ["line-chart", "meeting-planner", "signature-pad", "candles", "range-slider", "kanban-board", "code-block", "qr-code"];

export default function ComponentsPage() {
  // Built at build time from each src/ascii/<slug>.tsx: the same files the previews render.
  const prompts = Object.fromEntries(META.map((m) => [m.slug, buildPrompt(m)]));
  const picks = SHOW.map((slug) => META.find((m) => m.slug === slug)!).map((m) => ({ slug: m.slug, name: m.name, use: m.description.split(/(?<=\.) /)[0] }));

  return (
    <div className="mx-auto max-w-content px-2 pb-10 sm:px-3 sm:pb-14">
      <LibraryTop title={<><span className="text-accent">ASCII</span> components.</>} browse={{ href: "#library", label: `Browse all ${META.length}` }}
        lede={`${META.length} of them in ${Object.keys(CATEGORIES).length} categories, all running live. Copy one prompt and it is on your site.`}>
        <ComponentsOnShow picks={picks} />
      </LibraryTop>
      <div className="mt-7 sm:mt-10">
        {/* Search and category live in the URL. useSearchParams needs a Suspense boundary for static export;
            the fallback is the unfiltered library, so the exported HTML is never empty. */}
        <Suspense fallback={<LibraryView prompts={prompts} initialQuery="" initialCategory="all" />}>
          <Library prompts={prompts} />
        </Suspense>
      </div>
    </div>
  );
}
