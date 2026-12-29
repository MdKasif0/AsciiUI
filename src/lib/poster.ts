import VERSIONS from "../animations/poster-versions.json" with { type: "json" }; // plain Node (scripts/llms.ts) needs the attribute
import STILLS from "../data/template-stills.json" with { type: "json" };

/** A piece's poster, for pages built on the server and for scripts (the catalog's `posterSrc` is client code). The version in the address lets it be cached for a year. */
export const poster = (slug: string) => {
  const v = (VERSIONS as Record<string, string>)[slug];
  return `/posters/${slug}.webp${v ? `?v=${v}` : ""}`;
};
/** The same for a template's picture (`pnpm stills`), 960 px wide. */
export const still = (slug: string) => `/posters/templates/${slug}.webp?v=${(STILLS as Record<string, { v: string }>)[slug]?.v ?? "0"}`;
