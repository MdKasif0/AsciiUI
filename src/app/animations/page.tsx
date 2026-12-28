import { Suspense } from "react";
import { PiecesOnShow } from "@/components/animations/PiecesOnShow";
import { LibraryTop } from "@/components/library/Shell";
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
/** The pieces to switch between at the top of the page: none leads a section below, and none is behind a template. */
const SHOW = ["autumn-leaves", "window-seat", "castle-strength", "ringed-planet", "first-snow", "summit-trail", "storm-front", "desert-highway"];

export default function AnimationsPage() {
  const catalog = readCatalog();
  const picks = SHOW.map((slug) => catalog.find((e) => e.meta.slug === slug)!.meta).map((m) => ({ slug: m.slug, name: m.name, use: m.use }));

  return (
    <div className="mx-auto max-w-content px-2 pb-10 font-ui text-ink sm:px-3 sm:pb-14">
      <LibraryTop title={<>Animated <span className="text-accent">ASCII</span>.</>} browse={{ href: "#gallery", label: `Browse all ${catalog.length}` }}
        lede={`${catalog.length} pieces for ${new Set(catalog.map((e) => e.meta.job)).size} real jobs, each in ${Object.keys(STYLE_SWATCHES).length} looks. Copy one prompt and it is on your site.`}>
        <PiecesOnShow picks={picks} />
      </LibraryTop>
      <div className="mt-7 sm:mt-10">
        {/* Filters live in the URL; useSearchParams needs a Suspense boundary in a static export. */}
        <Suspense fallback={<GalleryView catalog={catalog} initialQuery="" initialJob="all" initialStyle="" />}>
          <Gallery catalog={catalog} />
        </Suspense>
      </div>
    </div>
  );
}
