import type { MetadataRoute } from "next";
import { META } from "@/ascii/meta";
import { pieceSlugs } from "@/lib/animation-meta";
import { ANIMATION_PAGES, COMPONENT_PAGES } from "@/lib/categories";
import { readChangelog } from "@/lib/changelog";
import { CHANNELS } from "@/lib/install";
import { addedOn } from "@/lib/new";
import { poster, still } from "@/lib/poster";
import { releaseArt } from "@/lib/release-art";
import { site } from "@/lib/site";
import { TEMPLATES } from "@/lib/templates";
import { TOOLS } from "@/lib/tools";

export const dynamic = "force-static";

/** The day every page last changed together: its title, its description, the facts it gives search engines. Raise it only when that happens again, since a search engine ignores dates that turn out to be wrong. */
const WHOLE_SITE = "2026-12-29";
const latest = (...days: (string | undefined)[]) => days.reduce<string>((a, b) => (b && b > a ? b : a), WHOLE_SITE);

/** When each page last changed: a release in CHANGELOG.md names what it touched in bold. */
function releases() {
  const { pageOf } = releaseArt(), all = readChangelog().filter((r) => r.date.length === 10), day = new Map<string, string>();
  for (const r of all) for (const { kind, text } of r.items.flat()) {
    const path = kind === "bold" ? pageOf(text) : undefined;
    if (path) day.set(path, latest(day.get(path), r.date));
  }
  return { newest: all[0]?.date, touched: (path: string) => day.get(path) };
}

/** Every page to find, with its last change and its picture (addresses end in a slash, as the export writes them). No priorities or frequencies: search engines ignore them. */
export default function sitemap(): MetadataRoute.Sitemap {
  const { newest, touched } = releases();
  const page = (path: string, day?: string, picture?: string) => ({ url: site.url + path, lastModified: latest(day, touched(path)), ...(picture && { images: [site.url + picture] }) });
  const hub = (path: string) => page(path, newest); // these list what is new
  return [
    hub("/"),
    hub("/templates/"), ...TEMPLATES.map((t) => page(`/templates/${t.slug}/`, addedOn("template", t.slug), still(t.slug))),
    hub("/animations/"), ...Object.values(ANIMATION_PAGES).map((c) => hub(`/animations/${c.slug}/`)),
    ...pieceSlugs().map((slug) => page(`/animations/${slug}/`, addedOn("animation", slug), poster(slug))),
    hub("/components/"), ...Object.values(COMPONENT_PAGES).map((c) => hub(`/components/${c.slug}/`)),
    ...META.map((m) => page(`/components/${m.slug}/`, addedOn("component", m.slug))),
    hub("/tools/"), ...TOOLS.map((t) => page(`/tools/${t.slug}/`, undefined, `/media/tools/${t.slug}.webp`)),
    hub("/changelog/"),
    ...["/install/", "/showcase/", "/about/", "/custom/", "/pro/", "/license/", "/privacy/"].map((path) => page(path)),
    ...(CHANNELS.mcp ? [page("/mcp/")] : []),
  ];
}
