"use client";

import { useRef, useState } from "react";
import { posterThumb } from "@/animations/catalog";
import { LiveAnimation } from "@/components/home/LiveAnimation";
import { OnShowBar, PickStrip, type Pick } from "@/components/library/OnShow";
import { cn } from "@/lib/cn";
import { FILL, useWholeCells } from "@/lib/use-whole-cells";

/** The Animations page's opening: one piece running large, and the pictures that switch it. */
export function PiecesOnShow({ picks }: { picks: Pick[] }) {
  const [slug, setSlug] = useState(picks[0].slug), pick = picks.find((p) => p.slug === slug)!;
  const box = useRef<HTMLDivElement>(null), size = useWholeCells(box, 0, 190);
  return (
    <div>
      <PickStrip label="Animation on show" picks={picks} value={slug} onPick={setSlug}
        // eslint-disable-next-line @next/next/no-img-element -- static export: posters are plain WebP files
        picture={(s) => <img src={posterThumb(s)} alt="" width={160} height={100} decoding="async" className="h-full w-full object-cover" />} />
      <div className="overflow-hidden rounded-lg border border-line bg-panel">
        <OnShowBar pick={pick} href={`/animations/${slug}/`} />
        <div ref={box} style={size.vars} className="relative aspect-video overflow-hidden bg-stage">
          {size.cols > 0 && (
            <LiveAnimation key={slug} slug={slug} name={pick.name} use={pick.use} settings={{ cols: size.cols }} poster={false} className="absolute inset-0" stage={cn("h-full", FILL)}
              controls="right-1 bottom-1 rounded-full bg-stage/80 px-[12px] text-ink! [&>a]:hidden [&>button]:w-auto" />
          )}
        </div>
      </div>
    </div>
  );
}
