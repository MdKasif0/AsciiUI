import Link from "next/link";
import { Suspense } from "react";
import { FeaturedPieces } from "@/components/animations/FeaturedPieces";
import { LibraryHero } from "@/components/library/Shell";
import { buttonClasses } from "@/components/ui/Button";
import { pieceSlugs, readCatalog } from "@/lib/animation-meta";
import { STYLE_SWATCHES } from "@/lib/library-notes";
import { pageMeta } from "@/lib/site";
import { Gallery, GalleryView } from "./Gallery";

export const metadata = pageMeta({
  title: "Animations",
  description: `${pieceSlugs().length} animated ASCII pieces for real websites: hero backgrounds, logos, image cards, loaders, 404 pages and more. Change the look, then copy a prompt with your settings.`,
  path: "/animations/",
});

// The catalog is a client module: on the server its lists are references, so counts come from the data here.
/** Scenes that hold a hero on their own, at 16 / 9. */
const PICKS = ["medusa", "globe", "aurora-ribbon", "horizon-grid", "solar-eclipse", "terrain-wave", "torus-knot"];

export default function AnimationsPage() {
  const catalog = readCatalog();
  const features = PICKS.map((slug) => catalog.find((e) => e.meta.slug === slug)?.meta).filter((m) => !!m)
    .map((m) => ({ key: m.slug, name: m.name, note: m.use, href: `/animations/${m.slug}/` }));

  return (
    <section className="mx-auto max-w-content px-2 pt-4 pb-10 font-ui text-ink sm:px-3 sm:pt-6 sm:pb-14">
      <LibraryHero
        crumb="Animations"
        title="Animated ASCII pieces"
        lede={<>{catalog.length} pieces made for real jobs on a website: hero backgrounds, logos, loaders and error pages. Change the look, then copy a prompt that carries your settings, or install one in a single command.</>}
        actions={<>
          <a href="#gallery" className={buttonClasses({ variant: "primary", size: "md" })}>Browse all {catalog.length}</a>
          <Link href="/changelog/" className={buttonClasses({ size: "md" })}>What&apos;s new</Link>
        </>}
        stats={[[String(catalog.length), "pieces"], [String(new Set(catalog.map((e) => e.meta.job)).size), "jobs"], [String(Object.keys(STYLE_SWATCHES).length), "looks"], ["MIT", "licence"]]}
        install={{ kind: "animation", first: features[0].key }}
        feature={<FeaturedPieces items={features} />}
      />
      {/* Filters live in the URL; useSearchParams needs a Suspense boundary in a static export. */}
      <Suspense fallback={<GalleryView catalog={catalog} initialQuery="" initialJob="all" initialStyle="" />}>
        <Gallery catalog={catalog} />
      </Suspense>
    </section>
  );
}
