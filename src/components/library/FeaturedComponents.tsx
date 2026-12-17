"use client";

import { CATEGORIES, META } from "@/ascii/meta";
import { ArtPreview } from "./ArtPreview";
import { FeatureFrame, type FeatureItem } from "./FeatureFrame";

/** Wide pieces that hold up at hero size, one from each kind of job. */
const PICKS = ["process-monitor", "split-flap", "ranked-bars", "git-graph", "terminal-window", "orbiting-box", "file-tree"];

const ITEMS: FeatureItem[] = PICKS.map((slug) => META.find((m) => m.slug === slug)!).filter(Boolean)
  .map((m) => ({ key: m.slug, name: m.name, note: CATEGORIES[m.category], href: `/components/${m.slug}/` }));

/** The /components hero: a component live at hero size, with a step-through list. */
export function FeaturedComponents() {
  return (
    <FeatureFrame label="Featured components" items={ITEMS}
      stage={(item) => <ArtPreview slug={item.key} maxFont={18} className="aspect-[16/10] h-full w-full p-3 sm:p-4" />} />
  );
}
