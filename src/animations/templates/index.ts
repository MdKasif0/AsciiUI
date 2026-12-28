// The templates' components by slug, for the preview pages. The site's lists and prompts read src/lib/templates.ts.
// Each loads on its own (next/dynamic), so a preview page carries one template and its piece, not the whole library.
import dynamic from "next/dynamic";
import type { ComponentType } from "react";

/** Every template takes `scene`, the props for the piece behind it. */
type Template = ComponentType<{ scene?: { paused?: boolean; onStats?: () => void } }>;
const lazy = (load: () => Promise<{ default: Template }>) => dynamic(load);

/** One loader per template. Each import() is written out so the bundler makes one chunk per template. */
export const TEMPLATE_COMPONENTS: Record<string, Template> = {
  "meadow-hero": lazy(() => import("./meadow-hero")),
  "lakeside-hero": lazy(() => import("./lakeside-hero")),
  "galleon-hero": lazy(() => import("./galleon-hero")),
  "branch-hero": lazy(() => import("./branch-hero")),
  "dusk-hero": lazy(() => import("./dusk-hero")),
  "trail-hero": lazy(() => import("./trail-hero")),
  "podium-hero": lazy(() => import("./podium-hero")),
  "agency-hero": lazy(() => import("./agency-hero")),
  "studio-hero": lazy(() => import("./studio-hero")),
  "market-hero": lazy(() => import("./market-hero")),
  "ride-hero": lazy(() => import("./ride-hero")),
  "motion-hero": lazy(() => import("./motion-hero")),
  "launch-hero": lazy(() => import("./launch-hero")),
  "fizz-hero": lazy(() => import("./fizz-hero")),
  "series-hero": lazy(() => import("./series-hero")),
  "editor-hero": lazy(() => import("./editor-hero")),
  "ink-hero": lazy(() => import("./ink-hero")),
  "kitchen-hero": lazy(() => import("./kitchen-hero")),
  "flock-hero": lazy(() => import("./flock-hero")),
  "koi-hero": lazy(() => import("./koi-hero")),
  "cinema-hero": lazy(() => import("./cinema-hero")),
  "standout-hero": lazy(() => import("./standout-hero")),
  "valley-hero": lazy(() => import("./valley-hero")),
  "capital-hero": lazy(() => import("./capital-hero")),
  "coast-hero": lazy(() => import("./coast-hero")),
  "shield-hero": lazy(() => import("./shield-hero")),
  "alpine-hero": lazy(() => import("./alpine-hero")),
  "grove-hero": lazy(() => import("./grove-hero")),
  "park-hero": lazy(() => import("./park-hero")),
  "fibre-hero": lazy(() => import("./fibre-hero")),
  "mind-hero": lazy(() => import("./mind-hero")),
  "pond-hero": lazy(() => import("./pond-hero")),
  "track-hero": lazy(() => import("./track-hero")),
  "river-hero": lazy(() => import("./river-hero")),
  "pup-hero": lazy(() => import("./pup-hero")),
  "ramen-hero": lazy(() => import("./ramen-hero")),
  "spectrum-hero": lazy(() => import("./spectrum-hero")),
  "writer-hero": lazy(() => import("./writer-hero")),
  "eclipse-hero": lazy(() => import("./eclipse-hero")),
  "orbit-hero": lazy(() => import("./orbit-hero")),
  "glow-hero": lazy(() => import("./glow-hero")),
};
