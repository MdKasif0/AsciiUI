// What a release in CHANGELOG.md brought, worked out from the names it sets in bold (and its title): each name of a
// component, animation or template links to its page, and the animations among them give the release its artwork.
// Server only.
import { META } from "@/ascii/meta";
import type { Release } from "@/lib/changelog";
import { pieceSlugs, readPieceMeta } from "@/lib/animation-meta";
import { TEMPLATES } from "@/lib/templates";

const key = (s: string) => s.trim().toLowerCase().replace(/[.:,]$/, "");

export function releaseArt() {
  const pieces = new Map(pieceSlugs().map((slug) => { const { name } = readPieceMeta(slug); return [key(name), { slug, name }]; }));
  const pages = new Map<string, string>([
    ...META.map((m) => [key(m.name), `/components/${m.slug}/`] as const),
    ...TEMPLATES.map((t) => [key(t.name), `/templates/${t.slug}/`] as const),
    ...[...pieces].map(([k, p]) => [k, `/animations/${p.slug}/`] as const),
  ]);
  return {
    /** The page a bold name belongs to. */
    pageOf: (name: string) => pages.get(key(name)),
    /** The animations a release names, in its order, each once. */
    artOf: (r: Release) => {
      const names = [r.title, ...r.items.flatMap((i) => i.filter((p) => p.kind === "bold").map((p) => p.text))];
      return [...new Map(names.flatMap((n) => { const p = pieces.get(key(n)); return p ? [[p.slug, p] as const] : []; })).values()];
    },
  };
}
