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
/** Built from src/app/og/opengraph-image.tsx and copied to /og.png after the build. */
export const ogImage = { url: "/og.png", width: 1200, height: 630, alt: "AsciiUI: ASCII art components for your website" };

export function pageMeta({ title, description, path, absoluteTitle = false }: { title: string; description: string; path: string; absoluteTitle?: boolean }): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} · ${site.name}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: site.name, locale: "en_US", url: path, title: fullTitle, description, images: [ogImage] },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [ogImage.url] },
  };
}
