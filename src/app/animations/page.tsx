import { Suspense } from "react";
import { pieceSlugs, readCatalog } from "@/lib/animation-meta";
import { pageMeta } from "@/lib/site";
import { Gallery, GalleryView } from "./Gallery";

export const metadata = pageMeta({
  title: "Animations",
  description: `${pieceSlugs().length} animated ASCII pieces for real websites: hero backgrounds, logos, image cards, loaders, 404 pages and more. Change the look, then copy a prompt with your settings.`,
  path: "/animations/",
});

export default function AnimationsPage() {
  const catalog = readCatalog();
  return (
    <section className="mx-auto max-w-content px-2 pt-6 pb-10 font-ui text-ink sm:px-3 sm:pt-8 sm:pb-14">
      <h1 className="text-[clamp(36px,5vw,64px)] leading-[1.02] font-medium tracking-[-0.02em]">Animations</h1>
      <p className="mt-2 max-w-[60ch] text-[17px] leading-relaxed text-ink-2">
        {pieceSlugs().length} animated pieces, each made for a job on a real website. Hover a card to play it. Open one to change its look, then copy a prompt that carries your settings.
      </p>
      {/* Filters live in the URL; useSearchParams needs a Suspense boundary in a static export. */}
      <Suspense fallback={<GalleryView catalog={catalog} initialQuery="" initialJob="all" initialStyle="" />}>
        <Gallery catalog={catalog} />
      </Suspense>
    </section>
  );
}
