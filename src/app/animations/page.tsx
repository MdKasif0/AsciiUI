import { PiecesOnShow } from "@/components/animations/PiecesOnShow";
import { ListJsonLd } from "@/components/JsonLd";
import { LibraryTop } from "@/components/library/Shell";
import { pieceSlugs, readCatalog } from "@/lib/animation-meta";
import { STYLE_SWATCHES } from "@/lib/library-notes";
import { pageMeta } from "@/lib/site";
import { Gallery } from "./Gallery";

const TITLE = "ASCII animations and backgrounds for React";
const DESCRIPTION = `${pieceSlugs().length} animated ASCII scenes for real websites: hero backgrounds, logos, loaders, 404 pages and more. Change the look, then copy a prompt with your settings.`;

export const metadata = pageMeta({ title: TITLE, description: DESCRIPTION, path: "/animations/" });

// The catalog is a client module: on the server its lists are references, so counts come from the data here.
/** The pieces to switch between at the top of the page: none leads a section below, and none is behind a template. */
const SHOW = ["autumn-leaves", "window-seat", "castle-strength", "ringed-planet", "first-snow", "summit-trail", "storm-front", "desert-highway"];

export default function AnimationsPage() {
  const catalog = readCatalog();
  const picks = SHOW.map((slug) => catalog.find((e) => e.meta.slug === slug)!.meta).map((m) => ({ slug: m.slug, name: m.name, use: m.use }));

  return (
    <div className="mx-auto max-w-content px-2 pb-10 font-ui text-ink sm:px-3 sm:pb-14">
      <ListJsonLd trail={[["Animations", "/animations/"]]} name={TITLE} description={DESCRIPTION} items={catalog.map((e) => [e.meta.name, `/animations/${e.meta.slug}/`])} />
      <LibraryTop title={<>Animated <span className="text-accent">ASCII</span>.</>} browse={{ href: "#gallery", label: `Browse all ${catalog.length}` }}
        lede={`${catalog.length} pieces for ${new Set(catalog.map((e) => e.meta.job)).size} real jobs, each in ${Object.keys(STYLE_SWATCHES).length} looks. Copy one prompt and it is on your site.`}>
        <PiecesOnShow picks={picks} />
      </LibraryTop>
      <div className="mt-7 sm:mt-10">
        <Gallery catalog={catalog} />
      </div>
    </div>
  );
}
