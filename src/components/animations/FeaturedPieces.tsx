"use client";

import { PREVIEWS } from "@/animations/catalog";
import { FeatureFrame, type FeatureItem } from "@/components/library/FeatureFrame";
import { LazyPiece } from "./LazyPiece";

/**
 * The /animations hero: one piece live at hero size, stepped through by hand. Each piece brings its own
 * Pause button and reduced-motion poster through AsciiStage.
 */
export function FeaturedPieces({ items }: { items: FeatureItem[] }) {
  return (
    <FeatureFrame label="Featured animations" items={items}
      stage={(item) => <div className="absolute inset-0"><LazyPiece slug={item.key} {...(PREVIEWS[item.key] ?? {})} className="h-full w-full" /></div>} />
  );
}
