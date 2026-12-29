// Everything the site's search finds (src/components/CommandMenu.tsx), each with the picture it shows. scripts/llms.ts
// writes the list to public/search.json, and the panel reads it when someone reaches for search: in the header, which is
// on every page, it would add 150 KB to each. Server and scripts only.
import type { Job } from "../animations/catalog.ts";
import { CATEGORIES, META, type AsciiCategory } from "../ascii/meta.ts";
import { pieceSlugs, readPieceMeta } from "./animation-meta.ts";
import { ANIMATION_PAGES, COMPONENT_PAGES, animationJobPath, componentCategoryPath } from "./categories.ts";
import { PIECE_LEADS } from "./library-notes.ts";
import { poster, still } from "./poster.ts";
import { TEMPLATES } from "./templates.ts";
import { TOOLS } from "./tools.ts";

export type Kind = "Templates" | "Animations" | "Components" | "Tools" | "Pages";
/** `art` is a picture's address; `show` is a component, drawn live. */
export type SearchItem = { id: string; kind: Kind; label: string; hint: string; note: string; href: string; keywords: string; art?: string; show?: string };

/** What the panel opens with, before anything is typed: a few of each kind, by id. */
const OPENING = ["t-coast-hero", "t-park-hero", "t-shield-hero", "a-koi-pond", "a-record-player", "a-little-town", "treemap", "seat-map", "tool-image-to-ascii", "tool-text-to-ascii", "p-/install/", "p-/changelog/"];

/** All of it, in the order the panel lists it. */
export function searchItems(): SearchItem[] {
  const page = (label: string, href: string, note: string, keywords: string, piece: string): SearchItem => ({ id: `p-${href}`, kind: "Pages", label, hint: "Page", note, href, keywords, art: poster(piece) });
  const pieces = pieceSlugs().map(readPieceMeta);
  return [
    ...TEMPLATES.map((t): SearchItem => ({ id: `t-${t.slug}`, kind: "Templates", label: t.name, hint: "Template", note: t.use, href: `/templates/${t.slug}/`, keywords: [t.description, ...t.tags].join(" "), art: still(t.slug) })),
    ...pieces.map((m): SearchItem => ({ id: `a-${m.slug}`, kind: "Animations", label: m.name, hint: m.job, note: m.use, href: `/animations/${m.slug}/`, keywords: [m.description, ...m.tags].join(" "), art: poster(m.slug) })),
    ...META.map((m): SearchItem => ({ id: m.slug, kind: "Components", label: m.name, hint: CATEGORIES[m.category], note: m.description, href: `/components/${m.slug}/`, keywords: m.tags.join(" "), show: m.slug })),
    ...TOOLS.map((t): SearchItem => ({ id: `tool-${t.slug}`, kind: "Tools", label: t.name, hint: "Tool", note: t.use, href: `/tools/${t.slug}/`, keywords: [t.description, ...t.tags].join(" "), art: poster(t.slug === "text-to-ascii" ? "logo-3d" : "ascii-video") })),
    page("All templates", "/templates/", "Whole hero sections, words and scene in place.", "hero sections landing page zip", "quiet-coast"),
    page("All animations", "/animations/", "Living scenes and moving parts, with a studio for each.", "animated pieces studio backgrounds", "koi-pond"),
    page("All components", "/components/", "Single files, from buttons to charts.", "library browse", "bookshelf"),
    page("All tools", "/tools/", "Turn your own pictures, clips and words into ASCII.", "free generator converter text image video", "ascii-video"),
    page("Install", "/install/", "A prompt, a command or a script tag.", "shadcn webflow framer wordpress setup html", "ringed-planet"),
    page("Changelog", "/changelog/", "Every release, newest first.", "new updates releases rss", "record-player"),
    page("Showcase", "/showcase/", "Sites made with AsciiUI, and how to add yours.", "examples submit", "stage-curtain"),
    page("About", "/about/", "The two people who make AsciiUI.", "people team founder contributor kasif sarthak contact", "aurora-range"),
    page("Licence", "/license/", "MIT: free for anything, no credit needed.", "license commercial legal", "logo-3d"),
    page("Privacy", "/privacy/", "What the site counts, and how to turn it off.", "cookies analytics tracking", "solar-eclipse"),
    page("Home", "/", "Back to the start.", "start", "tokyo-fireworks"),
    ...(Object.entries(CATEGORIES) as [AsciiCategory, string][]).map(([id, label]): SearchItem => {
      const all = META.filter((m) => m.category === id);
      return { id: `c-${id}`, kind: "Pages", label, hint: "Category", note: `All ${all.length} of them, on one page.`, href: componentCategoryPath(id), keywords: COMPONENT_PAGES[id].title, show: all[0]?.slug };
    }),
    ...(Object.keys(ANIMATION_PAGES) as Job[]).map((job): SearchItem => {
      const all = pieces.filter((m) => m.job === job);
      return { id: `j-${ANIMATION_PAGES[job].slug}`, kind: "Pages", label: job, hint: "Animations", note: `All ${all.length} of them, on one page.`, href: animationJobPath(job), keywords: ANIMATION_PAGES[job].title, art: poster(all.find((m) => PIECE_LEADS.includes(m.slug))?.slug ?? all[0].slug) };
    }),
  ];
}

/** What every page carries: the rows the panel opens with, and how many there are of each kind, in order. */
export function searchOpening(items = searchItems()) {
  const counts = new Map<Kind, number>();
  for (const i of items) counts.set(i.kind, (counts.get(i.kind) ?? 0) + 1);
  return { opening: OPENING.map((id) => items.find((i) => i.id === id)!), counts: [...counts] };
}
