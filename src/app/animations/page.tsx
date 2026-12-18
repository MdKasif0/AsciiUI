import { Suspense } from "react";
import { FeaturedPieces } from "@/components/animations/FeaturedPieces";
import { HeroActions, LibraryHero } from "@/components/library/Shell";
import { SunArt } from "@/components/library/SunArt";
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
        title={<>Animated<br /><span className="whitespace-nowrap"><span className="text-accent">ASCII</span> pieces<span className="text-accent">.</span></span></>}
        titleClassName="text-[clamp(44px,4.6vw,68px)]"
        art={<SunArt text="text-[8px] leading-[1.1]" className="pointer-events-none absolute top-[clamp(40px,3.4vw,56px)] -right-[8px] hidden xl:block" />}
        open
        lede={<>{catalog.length} pieces made for real jobs on a website: hero backgrounds, logos, loaders and error pages. Change the look, then copy a prompt that carries your settings, or install one in a single command.</>}
        actions={<HeroActions href="#gallery" count={catalog.length} />}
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
