// "Most copied" and "Popular", from src/data/popularity.json (pnpm stats writes it from Umami). It holds only an order
// and the top 10%, never counts, and both stay hidden until there are at least 200 copies in all.
import data from "@/data/popularity.json";

export type Kind = "component" | "animation";
const key = (kind: Kind, slug: string) => `${kind}:${slug}`;
const ranked: string[] = data.ranked, popular = new Set<string>(data.popular);

/** False until there are enough copies (200) for an order that means something. */
export const POPULARITY_READY = data.ready && ranked.length > 0;

/** Position in the "Most copied" order; anything never copied sorts after, in library order. */
export const copyRank = (kind: Kind, slug: string) => { const i = ranked.indexOf(key(kind, slug)); return i < 0 ? Infinity : i; };

/** In the top 10% of everything by copies. */
export const isPopular = (kind: Kind, slug: string) => POPULARITY_READY && popular.has(key(kind, slug));

/** A stable sort by copies: ties keep their order. */
export const byCopies = <T,>(items: T[], kind: Kind, slug: (t: T) => string) =>
  items.map((t, i) => ({ t, i, r: copyRank(kind, slug(t)) })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.t);
