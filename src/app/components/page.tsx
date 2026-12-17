import Link from "next/link";
import { Suspense } from "react";
import { CATEGORIES, META } from "@/ascii/meta";
import { FEATURED_COMPONENTS, FeaturedComponents } from "@/components/library/FeaturedComponents";
import { LibraryHero } from "@/components/library/Shell";
import { buttonClasses } from "@/components/ui/Button";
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
        title="Original ASCII components"
        lede={<>{META.length} components drawn in text characters, every one running live: loaders, live data, diagrams, lettering and interface parts. Copy a prompt for your AI coding tool, or install one in a single command.</>}
        actions={<>
          <a href="#library" className={buttonClasses({ variant: "primary", size: "md" })}>Browse all {META.length}</a>
          <Link href="/changelog/" className={buttonClasses({ size: "md" })}>What&apos;s new</Link>
        </>}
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
