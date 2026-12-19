"use client";

import Link from "next/link";
import { posterSrc } from "@/animations/catalog";

/** Posters of the animations a release brought, each a link to its page: one wide, or up to four in a row. */
export function ReleaseArt({ pieces }: { pieces: { slug: string; name: string }[] }) {
  if (!pieces.length) return null;
  const shown = pieces.slice(0, 4), more = pieces.length - shown.length;
  return (
    <>
      <ul className={`mt-3 grid gap-x-1 gap-y-2 sm:gap-x-2 ${shown.length === 1 ? "" : shown.length === 3 ? "grid-cols-3" : shown.length === 2 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"}`}>
        {shown.map((p) => (
          <li key={p.slug} className="min-w-0">
            <Link href={`/animations/${p.slug}/`} className="group block">
              {/* eslint-disable-next-line @next/next/no-img-element -- a static export: images aren't optimised at request time */}
              <img src={posterSrc(p.slug)} alt="" width={1200} height={675} loading="lazy" className={`h-auto w-full border border-line object-cover transition-colors duration-150 group-hover:border-ink-2 ${shown.length === 1 ? "aspect-[21/9] rounded-lg" : "aspect-[4/3] rounded-md"}`} />
              <span className="mt-1 block truncate text-[14px] text-ink-2 transition-colors duration-150 group-hover:text-ink">{p.name}</span>
            </Link>
          </li>
        ))}
      </ul>
      {more > 0 && <p className="mt-1 text-[14px] text-ink-2">and {more} more <Link href="/animations/" className="text-ink underline decoration-ink-2 underline-offset-[3px] hover:decoration-ink">animations</Link></p>}
    </>
  );
}
