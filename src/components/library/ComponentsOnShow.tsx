"use client";

import { useState } from "react";
import { ArtPreview } from "./ArtPreview";
import { OnShowBar, PickStrip, type Pick } from "./OnShow";

/** The Components page's opening: one component at a large size, working, and the small live ones that switch it. */
export function ComponentsOnShow({ picks }: { picks: Pick[] }) {
  const [slug, setSlug] = useState(picks[0].slug), pick = picks.find((p) => p.slug === slug)!;
  return (
    <div>
      <PickStrip label="Component on show" picks={picks} value={slug} onPick={setSlug}
        picture={(s) => <ArtPreview slug={s} maxFont={12} inert paused className="h-full w-full rounded-sm border border-line p-1" />} />
      <div className="overflow-hidden rounded-lg border border-line bg-panel">
        <OnShowBar pick={pick} href={`/components/${slug}/`} />
        <ArtPreview key={slug} slug={slug} maxFont={30} className="fade-in h-[clamp(260px,52vw,640px)] bg-stage p-2 sm:p-5 [&_*]:touch-pan-y!" />
      </div>
    </div>
  );
}
