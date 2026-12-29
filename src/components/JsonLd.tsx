import { profileUrl } from "@/lib/credits";
import { site } from "@/lib/site";

// Facts about a page for search engines (schema.org), as a script tag. They say only what the page itself shows: no
// ratings, no numbers that are not on it.

const abs = (path: string) => (path.startsWith("/") ? site.url + path : path);

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />;
}

/** A step on the way to a page: its name and path. */
export type Crumb = readonly [name: string, path: string];

const ORG = { "@id": `${site.url}/#organization` };
const breadcrumbs = (trail: readonly Crumb[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: ([["AsciiUI", "/"], ...trail] as const).map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: abs(path) })),
});
const questions = (faq: readonly (readonly [question: string, answer: string])[]) => ({
  "@type": "FAQPage",
  mainEntity: faq.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
});

/** The home page: the site's name as results should show it, and who is behind it. */
export function HomeJsonLd({ description }: { description: string }) {
  return (
    <JsonLd data={{ "@graph": [
      { "@type": "WebSite", "@id": `${site.url}/#website`, url: `${site.url}/`, name: site.name, alternateName: ["Ascii UI", site.domain], description, inLanguage: "en", publisher: ORG },
      { "@type": "Organization", ...ORG, name: site.name, url: `${site.url}/`, logo: { "@type": "ImageObject", url: `${site.url}/apple-icon.png`, width: 180, height: 180 }, sameAs: [site.github] },
    ] }} />
  );
}

/** A page that lists things: a library, one of its categories, or the tools. `trail` ends with the page itself. */
export function ListJsonLd({ trail, name, description, items, faq }: { trail: readonly Crumb[]; name: string; description: string; items: readonly Crumb[]; faq?: readonly (readonly [string, string])[] }) {
  const path = trail[trail.length - 1][1];
  return (
    <JsonLd data={{ "@graph": [
      breadcrumbs(trail),
      {
        "@type": "CollectionPage", name, description, url: abs(path), isPartOf: { "@id": `${site.url}/#website` },
        mainEntity: { "@type": "ItemList", numberOfItems: items.length, itemListElement: items.map(([n, p], i) => ({ "@type": "ListItem", position: i + 1, name: n, url: abs(p) })) },
      },
      ...(faq ? [questions(faq)] : []),
    ] }} />
  );
}

/** A detail page: where it sits in the site, the source code it gives away, who made it, and the picture on it. */
export function DetailJsonLd({ trail, name, description, tags, by, picture }: {
  trail: readonly Crumb[];
  name: string;
  description: string;
  tags: readonly string[];
  /** GitHub handle, as in "Made by @handle" on the page. */
  by: string;
  /** The page's own picture, with what it shows. */
  picture?: { src: string; alt: string; width: number; height: number };
}) {
  const path = trail[trail.length - 1][1], license = abs("/license/"), author = { "@type": "Person", name: by, url: profileUrl(by) };
  return (
    <JsonLd data={{ "@graph": [
      breadcrumbs(trail),
      {
        "@type": "SoftwareSourceCode", name, description, url: abs(path), programmingLanguage: "TypeScript", runtimePlatform: "React", codeRepository: site.github,
        license, keywords: tags.join(", "), isAccessibleForFree: true, author, publisher: ORG,
        // The licence lets image search say the picture may be used, and where to read how.
        ...(picture && { image: { "@type": "ImageObject", contentUrl: abs(picture.src), width: picture.width, height: picture.height, caption: picture.alt, creator: author, creditText: site.name, license, acquireLicensePage: license } }),
      },
    ] }} />
  );
}

/** A tool's page: a free app that runs in the browser, and the questions it answers. */
export function ToolJsonLd({ trail, name, description, faq }: { trail: readonly Crumb[]; name: string; description: string; faq: readonly (readonly [string, string])[] }) {
  return (
    <JsonLd data={{ "@graph": [
      breadcrumbs(trail),
      {
        "@type": "WebApplication", name, description, url: abs(trail[trail.length - 1][1]), applicationCategory: "MultimediaApplication", operatingSystem: "Any", browserRequirements: "Needs JavaScript",
        isAccessibleForFree: true, offers: { "@type": "Offer", price: 0, priceCurrency: "USD" }, publisher: ORG,
      },
      questions(faq),
    ] }} />
  );
}
