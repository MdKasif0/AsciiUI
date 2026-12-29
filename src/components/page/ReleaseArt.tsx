"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { posterSet, posterSrc } from "@/animations/catalog";

/** Posters of the animations a release brought, each a link to its page: four in a square, or (`lead`) one large with three beside it. */
export function ReleaseArt({ pieces, lead = false }: { pieces: { slug: string; name: string }[]; lead?: boolean }) {
  if (!pieces.length) return null;
  const shown = pieces.slice(0, 4), more = pieces.length - shown.length, mosaic = lead && shown.length === 4;
  return (
    <div className="min-w-0">
      <ul className={cn("grid gap-1", mosaic ? "grid-cols-3 sm:gap-2 lg:grid-cols-4 lg:grid-rows-3" : shown.length === 1 ? "" : "grid-cols-2")}>
        {shown.map((p, i) => (
          <li key={p.slug} className={cn("min-w-0", mosaic && i === 0 && "col-span-3 lg:row-span-3")}>
            <Link href={`/animations/${p.slug}/`} className="group relative block h-full overflow-hidden rounded-md border border-line transition-colors duration-150 hover:border-ink-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- a static export: images aren't optimised at request time */}
              <img src={posterSrc(p.slug)} srcSet={posterSet(p.slug)} sizes={mosaic && !i ? "(min-width: 1024px) 940px, 100vw" : "(min-width: 1024px) 310px, 34vw"} alt="" width={1200} height={675} loading={mosaic ? "eager" : "lazy"} className={cn("w-full object-cover", mosaic && i === 0 ? "aspect-video h-full" : mosaic ? "aspect-video h-full" : "aspect-[16/10] h-auto")} />
              <span className="absolute bottom-[8px] left-[8px] max-w-[calc(100%-16px)] truncate rounded-full bg-stage/80 px-[10px] py-[3px] text-[12px] leading-[18px] text-ink max-sm:hidden">{p.name}</span>
              <span className="sr-only sm:hidden">{p.name}</span>
            </Link>
          </li>
        ))}
      </ul>
      {more > 0 && <p className="mt-1 text-[14px] text-ink-2">and {more} more <Link href="/animations/" className="text-ink underline decoration-ink-2 underline-offset-[3px] hover:decoration-ink">animations</Link></p>}
    </div>
  );
}
