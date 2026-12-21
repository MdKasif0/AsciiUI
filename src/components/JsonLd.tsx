import { site } from "@/lib/site";

/** Facts about a page for search engines (schema.org), as a script tag. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />;
}

/** A detail page: where it sits in the site, and the source code it gives away. */
export function DetailJsonLd({ section, name, description, path, tags }: { section: readonly [name: string, path: string]; name: string; description: string; path: string; tags: readonly string[] }) {
  const crumbs = [["AsciiUI", "/"], section, [name, path]] as const;
  return (
    <JsonLd data={{ "@graph": [
      { "@type": "BreadcrumbList", itemListElement: crumbs.map(([n, p], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: site.url + p })) },
      { "@type": "SoftwareSourceCode", name, description, url: site.url + path, programmingLanguage: "TypeScript", runtimePlatform: "React", codeRepository: site.github, license: `${site.url}/license/`, keywords: tags.join(", "), isAccessibleForFree: true },
    ] }} />
  );
}
