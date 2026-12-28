import VERSIONS from "@/animations/poster-versions.json";

/** A piece's poster, for pages built on the server (the catalog's `posterSrc` is client code). The version in the address lets it be cached for a year. */
export const poster = (slug: string) => {
  const v = (VERSIONS as Record<string, string>)[slug];
  return `/posters/${slug}.webp${v ? `?v=${v}` : ""}`;
};
