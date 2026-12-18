import { Suspense } from "react";
import { CATEGORIES, META } from "@/ascii/meta";
import { FEATURED_COMPONENTS, FeaturedComponents } from "@/components/library/FeaturedComponents";
import { HeroActions, LibraryHero } from "@/components/library/Shell";
import { SunArt } from "@/components/library/SunArt";
import { buildPrompt } from "@/lib/build-prompt";
import { CHANNELS } from "@/lib/install";
import { pageMeta } from "@/lib/site";
import { Library, LibraryView } from "./Library";

export const metadata = pageMeta({
  title: "Components",
  description: `All ${META.length} AsciiUI components, live: loaders, text effects, buttons, cards, live data, diagrams, lettering and interface parts. Copy a prompt for any of them.`,
  path: "/components/",
});

export default function ComponentsPage() {
  // Built at build time from each src/ascii/<slug>.tsx: the same files the previews render.
  const prompts = Object.fromEntries(META.map((m) => [m.slug, buildPrompt(m)]));
  const ways = Object.values(CHANNELS).filter(Boolean).length;

  return (
    <section className="mx-auto max-w-content px-2 pt-4 pb-10 sm:px-3 sm:pt-6 sm:pb-14">
      <LibraryHero
        crumb="Components"
        title={<>Original<br /><span className="text-accent">ASCII</span><br />components<span className="text-accent">.</span></>}
        art={<SunArt className="pointer-events-none absolute top-[clamp(80px,6.6vw,104px)] -right-[12px] hidden xl:block" />}
        lede={<>{META.length} components drawn in text characters, every one running live: loaders, live data, diagrams, lettering and interface parts. Copy a prompt for your AI coding tool, or install one in a single command.</>}
        actions={<HeroActions href="#library" count={META.length} />}
        stats={[[String(META.length), "components"], [String(Object.keys(CATEGORIES).length), "categories"], [String(ways), "ways to install"], ["MIT", "licence"]]}
        install={{ kind: "component", first: FEATURED_COMPONENTS[0] }}
        feature={<FeaturedComponents />}
      />
      {/* Search and category live in the URL. useSearchParams needs a Suspense boundary for static export;
          the fallback is the unfiltered library, so the exported HTML is never empty. */}
      <Suspense fallback={<LibraryView prompts={prompts} initialQuery="" initialCategory="all" />}>
        <Library prompts={prompts} />
      </Suspense>
    </section>
  );
}
