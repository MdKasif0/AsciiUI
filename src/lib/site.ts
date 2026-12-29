import type { Metadata } from "next";

export const site = {
  name: "AsciiUI",
  domain: "asciiui.site",
  url: "https://asciiui.site",
  description:
    "A free library of ASCII art UI components. Preview a component, copy its prompt, paste it into your AI coding tool.",
  github: "https://github.com/MdKasif0/AsciiUI",
} as const;

/** The site's social card: public/og.jpg, drawn by `node scripts/posters.ts --site` (SiteCard, on /lab/poster?site=1). Raise v when it changes: apps keep the old one for weeks. */
export const ogImage = { url: "/og.jpg?v=4", width: 1200, height: 630, alt: "AsciiUI: ASCII art for your website. The name stands in the dark disc of an eclipsed sun over glowing violet dunes, all drawn in characters." };

type OgImage = { url: string; width: number; height: number; alt: string };
type OgVideo = { url: string; width: number; height: number; type: string };

/**
 * Title, description, canonical URL and Open Graph for one page. Keep a title under 60 characters with " · AsciiUI" and a
 * description between 80 and 160: search results cut longer ones (tests/search.spec.ts).
 * `path` is the site path with its trailing slash, e.g. "/components/". `image` replaces the site's card; `video` adds an
 * og:video (a short muted loop). `markdown` is the page's .md twin (scripts/llms.ts writes it), linked as
 * rel="alternate" type="text/markdown".
 */
export function pageMeta({ title, description, path, absoluteTitle = false, image = ogImage, video, markdown }: { title: string; description: string; path: string; absoluteTitle?: boolean; image?: OgImage; video?: OgVideo; markdown?: string }): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} · ${site.name}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    // The changelog feed on every page, so feed readers find it from any address.
    alternates: { canonical: path, types: { "application/rss+xml": [{ url: "/changelog.xml", title: "AsciiUI changelog" }], ...(markdown && { "text/markdown": markdown }) } },
    openGraph: { type: "website", siteName: site.name, locale: "en_US", url: path, title: fullTitle, description, images: [image], ...(video && { videos: [video] }) },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [image.url] },
  };
}
