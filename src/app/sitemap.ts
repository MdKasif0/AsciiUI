import { TEMPLATES } from "@/lib/templates";
import type { MetadataRoute } from "next";
import { META } from "@/ascii/meta";
import { pieceSlugs } from "@/lib/animation-meta";
import { CHANNELS } from "@/lib/install";
import { site } from "@/lib/site";
import { TOOLS } from "@/lib/tools";

export const dynamic = "force-static";

/** Home, the library, every component page, the animations, every animation page, the templates and every template page, the tools and the install guides (trailing slashes match the exported URLs). */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${site.url}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${site.url}/components/`, changeFrequency: "weekly", priority: 0.9 },
    ...META.map((m) => ({ url: `${site.url}/components/${m.slug}/`, changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${site.url}/animations/`, changeFrequency: "weekly", priority: 0.9 },
    ...pieceSlugs().map((slug) => ({ url: `${site.url}/animations/${slug}/`, changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${site.url}/templates/`, changeFrequency: "weekly", priority: 0.9 },
    ...TEMPLATES.map((t) => ({ url: `${site.url}/templates/${t.slug}/`, changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${site.url}/tools/`, changeFrequency: "weekly", priority: 0.9 },
    ...TOOLS.map((t) => ({ url: `${site.url}/tools/${t.slug}/`, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${site.url}/install/`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${site.url}/license/`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site.url}/privacy/`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site.url}/about/`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${site.url}/changelog/`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${site.url}/showcase/`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${site.url}/custom/`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${site.url}/pro/`, changeFrequency: "monthly", priority: 0.3 },
    ...(CHANNELS.mcp ? [{ url: `${site.url}/mcp/`, changeFrequency: "monthly" as const, priority: 0.6 }] : []),
  ];
}
