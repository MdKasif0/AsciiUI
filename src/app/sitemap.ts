import type { MetadataRoute } from "next";
import { META } from "@/ascii/meta";
import { site } from "@/lib/site";

export const dynamic = "force-static";

/** Home, the library and every component page (trailing slashes match the exported URLs). */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${site.url}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${site.url}/components/`, changeFrequency: "weekly", priority: 0.9 },
    ...META.map((m) => ({ url: `${site.url}/components/${m.slug}/`, changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
