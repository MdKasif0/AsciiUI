import type { Metadata } from "next";

export const site = {
  name: "AsciiUI",
  domain: "asciiui.site",
  url: "https://asciiui.site",
  description:
    "A free library of ASCII art UI components. Preview a component, copy its prompt, paste it into your AI coding tool.",
  github: "https://github.com/MdKasif0/AsciiUI",
} as const;

/**
 * Title, description, canonical URL and Open Graph for one page.
 * `path` is the site path with its trailing slash, e.g. "/components/".
 */
/** The site's social card: public/og.jpg, the owner's picture (the full-size one is .github/readme/banner.webp). Raise v when it changes: apps keep the old one for weeks. */
export const ogImage = { url: "/og.jpg?v=3", width: 1200, height: 630, alt: "AsciiUI: ASCII art for your website. Below the name, a yellow sun sets behind mountains and a lit cabin by a lake, all drawn in characters." };

type OgImage = { url: string; width: number; height: number; alt: string };
type OgVideo = { url: string; width: number; height: number; type: string };

/** image replaces the site's card; video adds an og:video (a short muted loop). */
/** markdown: the page's .md twin (scripts/llms.ts writes it), linked as rel="alternate" type="text/markdown". */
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
