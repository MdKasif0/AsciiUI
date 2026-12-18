"use client";

import { CATEGORIES, META } from "@/ascii/meta";
import { ArtPreview } from "./ArtPreview";
import { FeatureFrame, type FeatureItem } from "./FeatureFrame";

/** Wide pieces that hold up at hero size, one from each kind of job. */
export const FEATURED_COMPONENTS = ["process-monitor", "split-flap", "ranked-bars", "git-graph", "terminal-window", "orbiting-box", "file-tree"];

const ITEMS: FeatureItem[] = FEATURED_COMPONENTS.map((slug) => META.find((m) => m.slug === slug)!).filter(Boolean)
  .map((m) => ({ key: m.slug, name: m.name, note: CATEGORIES[m.category], href: `/components/${m.slug}/` }));

/** The /components hero: a component live at hero size, with a step-through list. */
export function FeaturedComponents() {
  return (
    <FeatureFrame caption="Live component" label="Featured components" items={ITEMS}
      stage={(item) => <ArtPreview slug={item.key} maxFont={18} className="absolute inset-0 p-3 sm:p-5" />} />
  );
}
